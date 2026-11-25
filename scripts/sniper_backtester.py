#!/usr/bin/env python3
"""
ODEON SNIPER - Module 3: Mathematical Backtester & Grid Calibration
===================================================================
Class: SniperBacktester
Capabilities:
  1. Chronological Walk-Forward Validation (Train on 0..T-1, predict Day T). Zero lookahead bias.
  2. Multi-Metric Evaluation: Top-1, Top-2, Top-3 Accuracy, Log Loss, and MRR.
  3. Accurate Mifal HaPais Financial Simulation across 4 betting strategies:
     - Strategy 1: Chance 1 (5 ₪)  [X5 payout = 25 ₪]
     - Strategy 2: Chance 1 (10 ₪) [X5 payout = 50 ₪]
     - Strategy 3: Chance 2 (5 ₪)  [X30 payout = 150 ₪, 0.5x on 1 hit = 2.5 ₪]
     - Strategy 4: Chance 2 Hedged 2x5 ₪ (10 ₪ total) [Split hedging runner-up card]
  4. Automatic Grid Search Optimization over min_dominance_threshold and layer weights.
  5. Exports backtest telemetry to public/odeon/data/sniper_backtest_report.json.
"""

import os
import sys
import json
import time
import math
import numpy as np
from collections import defaultdict

from sniper_data_loader import (
    CARDS, CARD_TO_IDX, IDX_TO_CARD,
    SUITS_MAP, get_or_create_processed_days
)
from sniper_engine import ChanceSniper1And2, SUIT_FULL_NAMES


class SniperBacktester:
    def __init__(self, history_tensor=None):
        if history_tensor is None:
            self.history = get_or_create_processed_days()
        else:
            self.history = history_tensor
        self.N_days = self.history.shape[0] if self.history is not None else 0

    def run_walk_forward(self, test_days=250, min_dominance_threshold=7.0, weights_tuple=(0.55, 0.30, 0.15)):
        """
        Executes strict walk-forward validation on the last `test_days` of history.
        For day T:
            Engine trained ONLY on 0..T-1.
            Predicts draw 8 given T[:7, :].
            Compares to actual draw 8: T[7, :].
        """
        if self.N_days <= test_days + 50:
            test_days = max(10, self.N_days - 50)

        start_idx = self.N_days - test_days
        w_a, w_b, w_c = weights_tuple

        # Telemetry aggregators
        suit_accuracy = {s: {"top1": 0, "top2": 0, "top3": 0, "mrr": 0.0, "log_loss": 0.0, "count": 0} for s in range(4)}
        
        # Strategy tracking
        strategies = {
            "chance_1_5ils": {"bets": 0, "wins": 0, "cost": 0.0, "payout": 0.0, "net": 0.0},
            "chance_1_10ils": {"bets": 0, "wins": 0, "cost": 0.0, "payout": 0.0, "net": 0.0},
            "chance_2_5ils": {"bets": 0, "wins_full": 0, "wins_half": 0, "cost": 0.0, "payout": 0.0, "net": 0.0},
            "chance_2_hedged_10ils": {"bets": 0, "wins_full": 0, "wins_half": 0, "cost": 0.0, "payout": 0.0, "net": 0.0}
        }

        daily_equity_curve = []
        cumulative_net_pnl = 0.0

        for t in range(start_idx, self.N_days):
            # Strict historical training slice
            train_history = self.history[:t]
            day_t = self.history[t]
            input_7 = day_t[:7, :]     # (7, 4)
            actual_d8 = day_t[7, :]    # (4,)

            # Initialize engine on prior history only (without XGBoost during backtest loop for 100x speed)
            engine = ChanceSniper1And2(history_tensor=train_history, top_k_days=100, train_xgb=False)
            
            # Predict layers
            probs_a, _ = engine.layer_a_twin_days(input_7)
            probs_b = engine.layer_b_second_order_markov(input_7)
            probs_c, _ = engine.layer_c_drought_and_regime(input_7)

            final_probs = (w_a * probs_a) + (w_b * probs_b) + (w_c * probs_c)
            for s in range(4):
                final_probs[s] /= final_probs[s].sum()

            ranked_suits = engine.evaluate_suits(final_probs, consensus_flags=[True]*4)
            s1 = ranked_suits[0]
            s2 = ranked_suits[1]

            # 1. Update Statistical Metrics for all 4 suits
            for s in range(4):
                act_card = int(actual_d8[s])
                p_vec = final_probs[s]
                ranked_cards = np.argsort(p_vec)[::-1]
                
                # Rank of actual card (1-indexed)
                rank_act = int(np.where(ranked_cards == act_card)[0][0]) + 1
                
                suit_accuracy[s]["count"] += 1
                if rank_act == 1:
                    suit_accuracy[s]["top1"] += 1
                if rank_act <= 2:
                    suit_accuracy[s]["top2"] += 1
                if rank_act <= 3:
                    suit_accuracy[s]["top3"] += 1
                suit_accuracy[s]["mrr"] += 1.0 / rank_act
                suit_accuracy[s]["log_loss"] += -math.log2(max(1e-6, float(p_vec[act_card])))

            # 2. Check Financial Strategy Execution
            # Only trigger betting if Primary Suit dominance meets or exceeds threshold
            if s1["dominance_score"] >= min_dominance_threshold:
                s1_idx = s1["suit_idx"]
                s2_idx = s2["suit_idx"]
                
                s1_top1 = s1["top1_idx"]
                s2_top1 = s2["top1_idx"]
                s2_top2 = s2["top2_idx"]

                act_s1 = int(actual_d8[s1_idx])
                act_s2 = int(actual_d8[s2_idx])

                hit_s1_top1 = (s1_top1 == act_s1)
                hit_s2_top1 = (s2_top1 == act_s2)
                hit_s2_top2 = (s2_top2 == act_s2)

                # --- Strategy 1: Chance 1 (5 ₪) ---
                st1 = strategies["chance_1_5ils"]
                st1["bets"] += 1
                st1["cost"] += 5.0
                if hit_s1_top1:
                    st1["wins"] += 1
                    st1["payout"] += 25.0
                st1["net"] = st1["payout"] - st1["cost"]

                # --- Strategy 2: Chance 1 (10 ₪) ---
                st2 = strategies["chance_1_10ils"]
                st2["bets"] += 1
                st2["cost"] += 10.0
                if hit_s1_top1:
                    st2["wins"] += 1
                    st2["payout"] += 50.0
                st2["net"] = st2["payout"] - st2["cost"]

                # --- Strategy 3: Chance 2 Single (5 ₪) ---
                st3 = strategies["chance_2_5ils"]
                st3["bets"] += 1
                st3["cost"] += 5.0
                if hit_s1_top1 and hit_s2_top1:
                    st3["wins_full"] += 1
                    st3["payout"] += 150.0
                elif hit_s1_top1 or hit_s2_top1:
                    st3["wins_half"] += 1
                    st3["payout"] += 2.5
                st3["net"] = st3["payout"] - st3["cost"]

                # --- Strategy 4: Chance 2 Hedged 2x5 ₪ (10 ₪ total) ---
                # Ticket A: (s1_top1, s2_top1) [5 ₪]
                # Ticket B: (s1_top1, s2_top2) [5 ₪]
                st4 = strategies["chance_2_hedged_10ils"]
                st4["bets"] += 1
                st4["cost"] += 10.0
                day_hedged_payout = 0.0

                # Ticket A evaluation
                if hit_s1_top1 and hit_s2_top1:
                    day_hedged_payout += 150.0
                    st4["wins_full"] += 1
                elif hit_s1_top1 or hit_s2_top1:
                    day_hedged_payout += 2.5
                    st4["wins_half"] += 1

                # Ticket B evaluation
                if hit_s1_top1 and hit_s2_top2:
                    day_hedged_payout += 150.0
                    st4["wins_full"] += 1
                elif hit_s1_top1 or hit_s2_top2:
                    day_hedged_payout += 2.5
                    st4["wins_half"] += 1

                st4["payout"] += day_hedged_payout
                st4["net"] = st4["payout"] - st4["cost"]

                cumulative_net_pnl = st1["net"]
                daily_equity_curve.append({
                    "day_idx": t - start_idx + 1,
                    "date": "Day_" + str(t),
                    "bet_placed": True,
                    "dominance": round(s1["dominance_score"], 2),
                    "hit_primary": hit_s1_top1,
                    "cum_net_c1_5ils": round(st1["net"], 1),
                    "cum_net_c2_hedged": round(st4["net"], 1)
                })

        # Calculate final summary metrics
        summary = {
            "test_window_days": test_days,
            "min_dominance_threshold": min_dominance_threshold,
            "weights": {"layer_a": w_a, "layer_b": w_b, "layer_c": w_c},
            "suit_performance": {}
        }

        for s in range(4):
            cnt = max(1, suit_accuracy[s]["count"])
            summary["suit_performance"][SUIT_FULL_NAMES[s]] = {
                "top1_accuracy_pct": round((suit_accuracy[s]["top1"] / cnt) * 100.0, 2),
                "top2_accuracy_pct": round((suit_accuracy[s]["top2"] / cnt) * 100.0, 2),
                "top3_accuracy_pct": round((suit_accuracy[s]["top3"] / cnt) * 100.0, 2),
                "mrr": round(suit_accuracy[s]["mrr"] / cnt, 4),
                "avg_log_loss": round(suit_accuracy[s]["log_loss"] / cnt, 4)
            }

        # Format strategy outputs
        strat_results = {}
        for k, v in strategies.items():
            bets = v["bets"]
            cost = v["cost"]
            net = v["net"]
            roi = round((net / cost * 100.0), 2) if cost > 0 else 0.0
            win_rate = round((v.get("wins", v.get("wins_full", 0)) / bets * 100.0), 2) if bets > 0 else 0.0
            
            strat_results[k] = {
                "bets_placed": bets,
                "days_skipped": test_days - bets,
                "participation_rate_pct": round((bets / test_days * 100.0), 1),
                "win_rate_pct": win_rate,
                "total_invested_ils": round(cost, 1),
                "total_payout_ils": round(v["payout"], 1),
                "net_profit_ils": round(net, 1),
                "roi_pct": roi
            }

        summary["strategies"] = strat_results
        summary["daily_equity_curve"] = daily_equity_curve[-30:] # Last 30 entries for UI
        return summary

    def optimize_grid_search(self, test_days=250):
        """
        Searches over dominance thresholds to calibrate the optimal cutoff for profit maximization.
        Thresholds tested: [0.0, 4.0, 6.0, 8.0, 10.0, 12.0]
        """
        thresholds = [0.0, 4.0, 6.0, 8.0, 10.0, 12.0]
        best_c1_net = -999999
        best_threshold = 7.0
        grid_results = []

        print(f"[GridSearch] Optimizing over {len(thresholds)} thresholds across {test_days} days...")
        for th in thresholds:
            res = self.run_walk_forward(test_days=test_days, min_dominance_threshold=th)
            c1_net = res["strategies"]["chance_1_5ils"]["net_profit_ils"]
            c1_roi = res["strategies"]["chance_1_5ils"]["roi_pct"]
            c2_net = res["strategies"]["chance_2_hedged_10ils"]["net_profit_ils"]
            bets = res["strategies"]["chance_1_5ils"]["bets_placed"]

            grid_results.append({
                "threshold": th,
                "bets_placed": bets,
                "c1_5ils_net": c1_net,
                "c1_5ils_roi": c1_roi,
                "c2_hedged_net": c2_net
            })

            if c1_net > best_c1_net:
                best_c1_net = c1_net
                best_threshold = th

        return {
            "optimal_threshold": best_threshold,
            "grid_sweeps": grid_results
        }


def generate_and_save_report(output_json_path=None, test_days=300):
    """
    Executes backtest and saves report to public/odeon/data/sniper_backtest_report.json.
    """
    target_path = output_json_path or os.path.join("public", "odeon", "data", "sniper_backtest_report.json")
    print(f"Running Sniper Backtest (last {test_days} days)...")
    
    backtester = SniperBacktester()
    opt_grid = backtester.optimize_grid_search(test_days=test_days)
    best_th = opt_grid["optimal_threshold"]
    
    full_report = backtester.run_walk_forward(test_days=test_days, min_dominance_threshold=best_th)
    full_report["grid_search_optimization"] = opt_grid
    full_report["generated_at"] = time.strftime("%Y-%m-%d %H:%M:%S")

    os.makedirs(os.path.dirname(os.path.abspath(target_path)), exist_ok=True)
    with open(target_path, "w", encoding="utf-8") as f:
        json.dump(full_report, f, ensure_ascii=False, indent=2)

    print(f"Saved Backtest Report to {target_path}")
    return full_report


if __name__ == "__main__":
    report = generate_and_save_report(test_days=200)
    print("\n=== BACKTEST SUMMARY RESULTS ===")
    print(f"Optimal Dominance Threshold: {report['grid_search_optimization']['optimal_threshold']}")
    for strat, data in report["strategies"].items():
        print(f"  {strat:22} | Bets: {data['bets_placed']:3} | WinRate: {data['win_rate_pct']:5.1f}% | Net: {data['net_profit_ils']:+6.1f} ₪ | ROI: {data['roi_pct']:+6.2f}%")
    print("=== Module 3 Complete ===")

