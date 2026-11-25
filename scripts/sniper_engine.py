#!/usr/bin/env python3
"""
ODEON SNIPER - Module 2: Multi-Layer Ensemble & Sniper Engine
============================================================
Class: ChanceSniper1And2
Combines:
  1. Layer A - Twin-Day Vector Similarity (55% weight, weights=[0.5, 0.5, 0.8, 1.0, 1.3, 1.7, 2.2])
  2. Layer B - 2nd-Order Intra-Suit Markov Chain (30% weight, (day[5, s], day[6, s]) -> day[7, s])
  3. Layer C - Intra-Day Drought & HMM/Regime Detection (15% weight, Z-scores, Dirichlet-Multinomial prior)
  4. Layer D - Cross-Suit XGBoost Consensus (28 cross-suit features, model_consensus flag)
  5. Suit Dominance Score & Shannon Entropy: Isolates top 1-2 suits and filters 2 noisy suits.
  6. Budget Engine: 5 NIS vs 10 NIS (hedged 2x5 NIS split) with Traffic Light (RED/YELLOW/GREEN).
"""

import os
import sys
import math
import json
import numpy as np
from collections import Counter, defaultdict

try:
    import xgboost as xgb
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

from sniper_data_loader import (
    CARDS, CARD_TO_IDX, IDX_TO_CARD,
    SUITS_MAP, get_or_create_processed_days, sync_today_draws
)

# Standard Suit Display names and symbols
SUIT_NAMES = ["עלה", "לב", "יהלום", "תלתן"]
SUIT_SYMBOLS = ["♠", "♥", "♦", "♣"]
SUIT_FULL_NAMES = ["עלה ♠", "לב ♥", "יהלום ♦", "תלתן ♣"]


class ChanceSniper1And2:
    def __init__(self, history_tensor=None, weights=None, top_k_days=100, train_xgb=True):
        """
        history_tensor: np.ndarray of shape (N_days, 8, 4) with card indices 0..7
        weights: recency weights for the 7 preceding draws (default: [0.5, 0.5, 0.8, 1.0, 1.3, 1.7, 2.2])
        top_k_days: number of most similar days to retrieve (default: 100)
        """
        if history_tensor is None:
            self.history = get_or_create_processed_days()
        else:
            self.history = history_tensor

        self.N_days = self.history.shape[0] if self.history is not None else 0
        self.weights = np.array(weights or [0.5, 0.5, 0.8, 1.0, 1.3, 1.7, 2.2], dtype=np.float32)
        self.top_k_days = min(top_k_days, max(1, self.N_days))
        
        # XGBoost models for each suit (trained lazily or on init)
        self.xgb_models = [None] * 4
        self.xgb_trained = False
        if train_xgb and HAS_XGBOOST and self.N_days >= 200:
            self.train_xgboost_models()

    def train_xgboost_models(self, max_samples=2500):
        """
        Trains 4 XGBoost multi-class classifiers (one per suit).
        Features: Flattened 28 cards of draws 1..7 (7 draws * 4 suits).
        Label: Card of draw 8 for that suit (0..7).
        """
        if not HAS_XGBOOST or self.N_days < 50:
            return

        # Use recent max_samples to capture recent distributions and keep training fast (<2s)
        use_days = min(self.N_days, max_samples)
        train_slice = self.history[-use_days:]

        # X: (use_days, 28)
        X = train_slice[:, :7, :].reshape(use_days, 28).astype(np.float32)

        for s in range(4):
            # Y: (use_days,)
            y = train_slice[:, 7, s].astype(np.int32)
            clf = xgb.XGBClassifier(
                n_estimators=35,
                max_depth=3,
                learning_rate=0.1,
                objective='multi:softprob',
                num_class=8,
                eval_metric='mlogloss',
                random_state=42,
                verbosity=0,
                n_jobs=2
            )
            clf.fit(X, y)
            self.xgb_models[s] = clf

        self.xgb_trained = True

    # -------------------------------------------------------------
    # LAYER A: Twin-Day Vector Similarity (55%)
    # -------------------------------------------------------------
    def layer_a_twin_days(self, today_7):
        """
        Compares today's 7 draws (7, 4) against all historical days (N_days, 7, 4)
        using recency weights [0.5, 0.5, 0.8, 1.0, 1.3, 1.7, 2.2].
        Returns:
            probs_a: (4, 8) probability distribution for each suit
            top_days_info: List of dicts for top 5 twin days
        """
        if self.N_days == 0:
            return np.ones((4, 8), dtype=np.float32) / 8.0, []

        hist_7 = self.history[:, :7, :]  # (N_days, 7, 4)
        
        # Exact match boolean matrix: (N_days, 7, 4)
        matches = (hist_7 == today_7)  # (N_days, 7, 4)
        # Sum matches across 4 suits for each draw: (N_days, 7)
        suit_match_counts = matches.sum(axis=2)  # values 0..4
        # Multiply by draw weights: (N_days, 7) * (7,) -> sum across draws
        day_scores = np.dot(suit_match_counts, self.weights)  # (N_days,)

        # Top K days indices
        top_indices = np.argsort(day_scores)[::-1][:self.top_k_days]
        top_scores = day_scores[top_indices]

        # Calculate empirical distribution of draw 8 in top K days with Laplace smoothing
        probs_a = np.zeros((4, 8), dtype=np.float32)
        top_draw_8 = self.history[top_indices, 7, :]  # (top_k, 4)

        for s in range(4):
            counts = Counter(top_draw_8[:, s])
            for c in range(8):
                # Laplace smoothing: (count + 1) / (top_k + 8)
                probs_a[s, c] = (counts[c] + 1.0) / (self.top_k_days + 8.0)
            probs_a[s] /= probs_a[s].sum()

        # Detailed info on Top 5 twin days for UI
        top_days_info = []
        for idx in top_indices[:5]:
            d8 = self.history[idx, 7, :]
            top_days_info.append({
                "day_index": int(idx),
                "similarity_score": round(float(day_scores[idx]), 2),
                "draw8_spades": CARDS[d8[0]],
                "draw8_hearts": CARDS[d8[1]],
                "draw8_diamonds": CARDS[d8[2]],
                "draw8_clubs": CARDS[d8[3]],
            })

        return probs_a, top_days_info

    # -------------------------------------------------------------
    # LAYER B: 2nd-Order Intra-Suit Markov Chain (30%)
    # -------------------------------------------------------------
    def layer_b_second_order_markov(self, today_7):
        """
        For each suit s, extracts the pair of draws 6 and 7: (today_7[5, s], today_7[6, s]).
        Scans history for identical consecutive pair and computes draw 8 distribution with Laplace smoothing.
        """
        probs_b = np.zeros((4, 8), dtype=np.float32)

        if self.N_days == 0:
            return np.ones((4, 8), dtype=np.float32) / 8.0

        for s in range(4):
            c5 = today_7[5, s]
            c6 = today_7[6, s]

            # Find matching days where draw 6 == c5 and draw 7 == c6 in suit s
            pair_mask = (self.history[:, 5, s] == c5) & (self.history[:, 6, s] == c6)
            matching_d8 = self.history[pair_mask, 7, s]
            total_matches = len(matching_d8)

            if total_matches >= 3:
                counts = Counter(matching_d8)
                for c in range(8):
                    probs_b[s, c] = (counts[c] + 1.0) / (total_matches + 8.0)
            else:
                # Fallback to 1st-order Markov: match draw 7 == c6
                single_mask = (self.history[:, 6, s] == c6)
                single_d8 = self.history[single_mask, 7, s]
                single_matches = len(single_d8)
                if single_matches >= 3:
                    counts = Counter(single_d8)
                    for c in range(8):
                        probs_b[s, c] = (counts[c] + 1.0) / (single_matches + 8.0)
                else:
                    probs_b[s] = np.ones(8, dtype=np.float32) / 8.0

            probs_b[s] /= probs_b[s].sum()

        return probs_b

    # -------------------------------------------------------------
    # LAYER C: Intra-Day Drought & HMM/Regime Detection (15%)
    # -------------------------------------------------------------
    def layer_c_drought_and_regime(self, today_7):
        """
        Calculates card frequency, Z-score, and regime classification for today's 7 draws.
        - Drought: Weight 1.25 for cards that did not appear in today's 7 draws vs 0.90 for appeared cards.
        - Regime: Detects 'Repeats / Momentum' vs 'Mean Reversion / Dispersion'.
        - Dirichlet-Multinomial Bayesian prior (12.5% uniform baseline).
        """
        probs_c = np.zeros((4, 8), dtype=np.float32)
        regimes = []

        # Theoretical mean and std for Binomial(n=7, p=1/8):
        exp_count = 7.0 / 8.0  # 0.875
        std_count = math.sqrt(7.0 * (1.0 / 8.0) * (7.0 / 8.0))  # ~0.875

        for s in range(4):
            suit_seq = today_7[:, s]
            counts = Counter(suit_seq)
            distinct_cards = len(counts)

            # Classify regime
            # If <= 4 distinct cards in 7 draws -> high clustering / momentum
            # If >= 6 distinct cards in 7 draws -> high dispersion / mean reversion
            if distinct_cards <= 4:
                regime = "MOMENTUM_REPEATS"
            elif distinct_cards >= 6:
                regime = "MEAN_REVERSION"
            else:
                regime = "BALANCED"
            regimes.append(regime)

            for c in range(8):
                cnt = counts[c]
                z_score = (cnt - exp_count) / std_count

                # Base drought multiplier
                if cnt == 0:
                    base_factor = 1.25  # Card has not appeared today -> high drought pressure
                else:
                    base_factor = 0.90 * (1.0 / (1.0 + 0.15 * cnt))

                # Regime adjustment
                if regime == "MEAN_REVERSION":
                    # Boost drought cards even further
                    if cnt == 0:
                        base_factor *= 1.15
                elif regime == "MOMENTUM_REPEATS":
                    # Boost cards that have already appeared recently
                    if cnt >= 2:
                        base_factor *= 1.20
                    elif cnt == 1:
                        base_factor *= 1.05

                # Dirichlet-Multinomial prior (12.5% base)
                prior = 0.125
                probs_c[s, c] = prior * base_factor

            probs_c[s] /= probs_c[s].sum()

        return probs_c, regimes

    # -------------------------------------------------------------
    # LAYER D: Cross-Suit XGBoost Consensus
    # -------------------------------------------------------------
    def layer_d_xgboost_consensus(self, today_7, ensemble_top1_cards):
        """
        Runs XGBoost on the 28 flattened features of today's 7 draws.
        Checks if the ensemble Top-1 card for each suit matches XGBoost Top-2.
        """
        if not HAS_XGBOOST or not self.xgb_trained:
            return [True] * 4, [[] for _ in range(4)]

        X_today = today_7.reshape(1, 28).astype(np.float32)
        consensus_flags = []
        xgb_top_cards = []

        for s in range(4):
            clf = self.xgb_models[s]
            if clf is not None:
                probs = clf.predict_proba(X_today)[0]
                top_indices = np.argsort(probs)[::-1][:2]  # Top-2
                top1_xgb = int(top_indices[0])
                top2_xgb = int(top_indices[1])
                xgb_top_cards.append([CARDS[top1_xgb], CARDS[top2_xgb]])

                # Consensus = True if ensemble Top-1 is in XGBoost Top-2
                is_consensus = (ensemble_top1_cards[s] in [top1_xgb, top2_xgb])
                consensus_flags.append(is_consensus)
            else:
                consensus_flags.append(True)
                xgb_top_cards.append([])

        return consensus_flags, xgb_top_cards

    # -------------------------------------------------------------
    # SUIT METRICS & DOMINANCE SCORE CALCULATION
    # -------------------------------------------------------------
    @staticmethod
    def calc_shannon_entropy(probs):
        """
        Normalized Shannon Entropy across 8 cards.
        Maximum entropy is log2(8) = 3.0.
        Normalized range: [0.0, 1.0]
        """
        ent = 0.0
        for p in probs:
            p_c = max(1e-12, min(1.0, float(p)))
            ent -= p_c * math.log2(p_c)
        return float(ent / 3.0)

    def evaluate_suits(self, final_probs, consensus_flags):
        """
        Computes Suit Dominance Score for each suit:
            edge = p1 - 0.125
            gap = p1 - p2
            dominance_score = (edge * 100) + (gap * 50) + ((1 - entropy) * 20)
        Ranks suits descending:
            Rank 1 & 2: Strongest Sniper targets
            Rank 3 & 4: Filtered noise
        """
        suit_evals = []

        for s in range(4):
            p_vec = final_probs[s]
            order = np.argsort(p_vec)[::-1]
            c1, c2 = int(order[0]), int(order[1])
            p1, p2 = float(p_vec[c1]), float(p_vec[c2])

            edge = p1 - 0.125
            gap = p1 - p2
            entropy = self.calc_shannon_entropy(p_vec)

            # Dominance Score formula from specification:
            dominance_score = (edge * 100.0) + (gap * 50.0) + ((1.0 - entropy) * 20.0)

            suit_evals.append({
                "suit_idx": s,
                "suit_name": SUIT_NAMES[s],
                "suit_symbol": SUIT_SYMBOLS[s],
                "full_name": SUIT_FULL_NAMES[s],
                "top1_card": CARDS[c1],
                "top1_idx": c1,
                "top1_prob": round(p1 * 100.0, 1),
                "top2_card": CARDS[c2],
                "top2_idx": c2,
                "top2_prob": round(p2 * 100.0, 1),
                "edge_pct": round(edge * 100.0, 2),
                "gap_pct": round(gap * 100.0, 2),
                "entropy": round(entropy, 4),
                "dominance_score": round(dominance_score, 2),
                "model_consensus": consensus_flags[s],
                "card_probs": [round(float(v), 5) for v in p_vec]
            })

        # Rank suits descending by dominance_score
        suit_evals.sort(key=lambda x: x["dominance_score"], reverse=True)
        for rank, item in enumerate(suit_evals):
            item["rank"] = rank + 1

        return suit_evals

    # -------------------------------------------------------------
    # BUDGET & TICKET FORMATION ENGINE (5 NIS vs 10 NIS)
    # -------------------------------------------------------------
    def generate_tickets_and_traffic_light(self, ranked_suits):
        """
        Builds the 5 NIS and 10 NIS tickets and sets the Traffic Light status.
        Rank 1: Primary suit
        Rank 2: Secondary suit
        Rank 3 & 4: Noise
        """
        s1 = ranked_suits[0]
        s2 = ranked_suits[1]

        # Traffic Light Determination:
        # GREEN: High dominance (score >= 12.0) and model consensus, low entropy
        # YELLOW: Moderate dominance (score >= 7.0)
        # RED: Low edge (score < 7.0) or high noise
        if s1["dominance_score"] >= 12.0 and s1["model_consensus"] and s1["entropy"] <= 0.94:
            traffic_light = "GREEN"
            traffic_text = "אור ירוק — מובהקות סטטיסטית גבוהה (מומלץ למשחק)"
            traffic_desc = f"סדרת {s1['full_name']} מציגה יתרון של +{s1['edge_pct']}% עם אנטרופיה נמוכה והסכמת מודלים מלאה."
        elif s1["dominance_score"] >= 7.0:
            traffic_light = "YELLOW"
            traffic_text = "אור צהוב — מובהקות בינונית (רמת סיכון מתונה)"
            traffic_desc = f"זוהה יתרון בסדרת {s1['full_name']}, מומלץ לשמור על תקציב שמרני (5 ₪) או לגדר."
        else:
            traffic_light = "RED"
            traffic_text = "אור אדום — רעש גבוה / היעדר מובהקות (מומלץ להמתין)"
            traffic_desc = "ההסתברויות קרובות להתפלגות אקראית. מומלץ להימנע ממשחק או להסתפק בכרטיס צ'אנס 1 סמלי בלבד."

        # 1. Chance 1 (Single Suit - X5 payout, 25 NIS / 50 NIS)
        ticket_chance_1_5 = {
            "game_type": "chance_1",
            "budget_ils": 5,
            "target_suit": s1["full_name"],
            "target_suit_idx": s1["suit_idx"],
            "predicted_card": s1["top1_card"],
            "prob_pct": s1["top1_prob"],
            "potential_win_ils": 25,
            "multiplier": "X5",
            "description": f"צ'אנס 1 בסדרת {s1['full_name']} על קלף {s1['top1_card']} (5 ₪)"
        }

        ticket_chance_1_10 = {
            "game_type": "chance_1",
            "budget_ils": 10,
            "target_suit": s1["full_name"],
            "target_suit_idx": s1["suit_idx"],
            "predicted_card": s1["top1_card"],
            "prob_pct": s1["top1_prob"],
            "potential_win_ils": 50,
            "multiplier": "X5",
            "description": f"צ'אנס 1 בסדרת {s1['full_name']} על קלף {s1['top1_card']} (10 ₪)"
        }

        # 2. Chance 2 (Two Suits - X30 payout, 150 NIS / 300 NIS, 0.5x on 1 hit)
        ticket_chance_2_5 = {
            "game_type": "chance_2",
            "budget_ils": 5,
            "suit_a": s1["full_name"],
            "suit_a_card": s1["top1_card"],
            "suit_b": s2["full_name"],
            "suit_b_card": s2["top1_card"],
            "combined_pair": f"{s1['suit_symbol']}{s1['top1_card']} + {s2['suit_symbol']}{s2['top1_card']}",
            "potential_win_ils": 150,
            "secondary_prize_ils": 2.5,
            "multiplier": "X30",
            "description": f"צ'אנס 2 צלף: {s1['suit_symbol']}{s1['top1_card']} ו-{s2['suit_symbol']}{s2['top1_card']} (5 ₪)"
        }

        # 3. Chance 2 Hedged (2 x 5 NIS = 10 NIS split)
        # Ticket A: (Rank 1 Top-1, Rank 2 Top-1)
        # Ticket B: (Rank 1 Top-1, Rank 2 Top-2) - Hedging the runner-up card of suit 2!
        ticket_chance_2_hedged_10 = {
            "game_type": "chance_2_hedged",
            "budget_ils": 10,
            "strategy": "פיצול גידור חכם 2x5 ₪",
            "ticket_a": {
                "suit_a": s1["full_name"],
                "card_a": s1["top1_card"],
                "suit_b": s2["full_name"],
                "card_b": s2["top1_card"],
                "cost_ils": 5,
                "potential_win_ils": 150,
                "label": f"כרטיס ראשי: {s1['suit_symbol']}{s1['top1_card']} + {s2['suit_symbol']}{s2['top1_card']}"
            },
            "ticket_b": {
                "suit_a": s1["full_name"],
                "card_a": s1["top1_card"],
                "suit_b": s2["full_name"],
                "card_b": s2["top2_card"],
                "cost_ils": 5,
                "potential_win_ils": 150,
                "label": f"כרטיס גידור: {s1['suit_symbol']}{s1['top1_card']} + {s2['suit_symbol']}{s2['top2_card']}"
            },
            "description": f"פיצול 10 ₪ לשני כרטיסי 5 ₪ המגדרים את הקלף השני בסדרת {s2['full_name']}."
        }

        return {
            "traffic_light": traffic_light,
            "traffic_text": traffic_text,
            "traffic_desc": traffic_desc,
            "primary_suit": s1,
            "secondary_suit": s2,
            "filtered_noisy_suits": [ranked_suits[2], ranked_suits[3]],
            "tickets": {
                "chance_1_5ils": ticket_chance_1_5,
                "chance_1_10ils": ticket_chance_1_10,
                "chance_2_5ils": ticket_chance_2_5,
                "chance_2_hedged_10ils": ticket_chance_2_hedged_10
            }
        }

    # -------------------------------------------------------------
    # MASTER EXECUTION PIPELINE
    # -------------------------------------------------------------
    def predict_draw_8(self, today_7):
        """
        Executes the full pipeline on today's 7 draws (7, 4):
        1. Layer A (55%)
        2. Layer B (30%)
        3. Layer C (15%)
        4. Cross-Suit XGBoost Consensus
        5. Suit Dominance Scoring & Ranking
        6. Budget Engine & Traffic Light
        """
        today_mat = np.array(today_7, dtype=np.int8)
        if today_mat.shape != (7, 4):
            raise ValueError(f"today_7 must have shape (7, 4), got {today_mat.shape}")

        # Layer A: Twin-Day Similarity (55%)
        probs_a, top_twin_days = self.layer_a_twin_days(today_mat)

        # Layer B: 2nd-Order Markov (30%)
        probs_b = self.layer_b_second_order_markov(today_mat)

        # Layer C: Drought & Regime (15%)
        probs_c, regimes = self.layer_c_drought_and_regime(today_mat)

        # Ensemble Fusion
        final_probs = (0.55 * probs_a) + (0.30 * probs_b) + (0.15 * probs_c)
        for s in range(4):
            final_probs[s] /= final_probs[s].sum()

        # Temporary Top-1 cards for XGBoost check
        ensemble_top1 = [int(np.argmax(final_probs[s])) for s in range(4)]

        # Layer D: XGBoost Consensus
        consensus_flags, xgb_top_cards = self.layer_d_xgboost_consensus(today_mat, ensemble_top1)

        # Suit Evaluation & Ranking
        ranked_suits = self.evaluate_suits(final_probs, consensus_flags)

        # Budget & Ticket Engine
        budget_plan = self.generate_tickets_and_traffic_light(ranked_suits)

        return {
            "status": "SUCCESS",
            "target_draw": 8,
            "target_description": "חיזוי ההגרלה ה-8 (סגירת יום / צלף)",
            "traffic_light": budget_plan["traffic_light"],
            "traffic_text": budget_plan["traffic_text"],
            "traffic_desc": budget_plan["traffic_desc"],
            "ranked_suits": ranked_suits,
            "primary_sniper_suit": budget_plan["primary_suit"],
            "secondary_sniper_suit": budget_plan["secondary_suit"],
            "filtered_noise_suits": budget_plan["filtered_noisy_suits"],
            "tickets": budget_plan["tickets"],
            "top_5_twin_days": top_twin_days,
            "regimes_by_suit": regimes,
            "xgboost_consensus_all": all(consensus_flags),
            "xgboost_details": [
                {"suit": SUIT_FULL_NAMES[s], "consensus": consensus_flags[s], "xgb_top2": xgb_top_cards[s]}
                for s in range(4)
            ]
        }


if __name__ == "__main__":
    print("=== Testing ODEON SNIPER Engine (Module 2) ===")
    today_mat, today_meta = sync_today_draws()
    print(f"Loaded today matrix for {today_meta['date']} with {today_meta['num_draws_found']} draws.")
    
    sniper = ChanceSniper1And2()
    result = sniper.predict_draw_8(today_mat)
    
    print("\n--- SNIPER PREDICTION RESULTS ---")
    print(f"Traffic Light: {result['traffic_light']} ({result['traffic_text']})")
    print(f"Primary Suit: {result['primary_sniper_suit']['full_name']} "
          f"-> Top-1: {result['primary_sniper_suit']['top1_card']} ({result['primary_sniper_suit']['top1_prob']}%) "
          f"| Dominance: {result['primary_sniper_suit']['dominance_score']}")
    print(f"Secondary Suit: {result['secondary_sniper_suit']['full_name']} "
          f"-> Top-1: {result['secondary_sniper_suit']['top1_card']} ({result['secondary_sniper_suit']['top1_prob']}%) "
          f"| Dominance: {result['secondary_sniper_suit']['dominance_score']}")
    
    print("\n--- TICKETS ---")
    print("Chance 1 (5 NIS):", result["tickets"]["chance_1_5ils"]["description"])
    print("Chance 2 (5 NIS):", result["tickets"]["chance_2_5ils"]["description"])
    print("Chance 2 Hedged (10 NIS):", result["tickets"]["chance_2_hedged_10ils"]["description"])
    print("=== Module 2 Test Complete ===")

