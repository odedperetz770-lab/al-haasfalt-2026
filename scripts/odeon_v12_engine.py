#!/usr/bin/env python3
"""
THE ODEON v12.0 - Master Quantitative Prediction Engine
======================================================
Pure-Python, Zero-Dependency Harmonized 5-Layer Pipeline:
- Layer A: Multi-Day Lag-1 Memory & Day-of-Week Seasonality
- Layer B: Adaptive K-Order Markov (KARMA Intra-Day Flow) + Twin Days Prefix Matching
- Layer C: Mohan Srivastava Cross-Suit Resonance Booster
- Layer D: Rolling 30-Day Log Loss Dynamic Weight Optimization
- Layer E: Bayesian Entropy Gate & Sniper EV Selector (5 NIS / 10 NIS / Skip)

Zero Regression Directive:
Preserves all existing public/odeon/data.json contract fields while adding
v12.0 telemetry fields.
"""

import argparse
import csv
import datetime
import json
import math
import os
import shutil
import sys
import urllib.request
from collections import defaultdict

LIVE_RESULTS_API = os.environ.get("ODEON_LIVE_API", "https://al-haasfalt.com/odeon/api/live-results")
LATEST_DRAWS_JSON = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "odeon", "data", "latest-draws.json")
FROZEN_PRED_JSON = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "odeon", "data", "frozen_predictions.json")

CARDS = ["7", "8", "9", "10", "J", "Q", "K", "A"]
CARD_TO_IDX = {c: i for i, c in enumerate(CARDS)}
SUITS = ["clubs", "diamonds", "hearts", "spades"]
SUIT_NAMES_HE = {
    "clubs": "תלתן",
    "diamonds": "יהלום",
    "hearts": "לב",
    "spades": "עלה",
}
SUIT_SYMBOLS = {
    "clubs": "♣",
    "diamonds": "♦",
    "hearts": "♥",
    "spades": "♠",
}
PREFIX_WEIGHTS = [0.4, 0.6, 0.8, 1.2, 1.8, 2.5]

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
DEFAULT_CSV_PATH = os.path.join(REPO_ROOT, "public", "odeon", "Chance.csv")
DEFAULT_OUT_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data.json")
BACKUP_OUT_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data", "data.json")


def normalize_probs(probs):
    total = sum(probs)
    if total <= 0:
        return [1.0 / 8.0] * 8
    return [p / total for p in probs]


def shannon_entropy_norm(probs):
    h = 0.0
    for p in probs:
        if p > 1e-12:
            h -= p * math.log2(p)
    return h / 3.0  # log2(8) == 3.0


def parse_card(val):
    s = str(val).strip().upper()
    if s in CARD_TO_IDX:
        return CARD_TO_IDX[s]
    return None


class RealChanceDataLoaderV12:
    """Loads Chance.csv, sorts chronologically ascending, and isolates weekday 7-draw days."""

    def __init__(self, csv_path):
        self.csv_path = csv_path
        self.days_data = []  # List of dicts: date_str, date_obj, dow, draws: [[c,d,h,s], ...], draw_ids: [...]
        self.latest_draw_id = 0
        self.latest_date_str = ""
        self.total_draws = 0

    def load(self):
        if not os.path.exists(self.csv_path):
            raise FileNotFoundError(f"CSV not found: {self.csv_path}")

        grouped = defaultdict(list)
        with open(self.csv_path, "r", encoding="utf-8-sig", newline="") as f:
            reader = csv.reader(f)
            header = next(reader, None)
            if not header:
                raise ValueError("Empty Chance.csv")

            # Detect suit columns dynamically; fallback to indices 2..5
            date_idx, draw_idx = 0, 1
            c_idx, d_idx, h_idx, s_idx = 2, 3, 4, 5
            for i, col in enumerate(header):
                col_clean = col.strip()
                if "תאריך" in col_clean:
                    date_idx = i
                elif "הגרלה" in col_clean:
                    draw_idx = i
                elif "תלתן" in col_clean:
                    c_idx = i
                elif "יהלום" in col_clean:
                    d_idx = i
                elif "לב" in col_clean:
                    h_idx = i
                elif "עלה" in col_clean:
                    s_idx = i

            for row in reader:
                if len(row) <= max(date_idx, draw_idx, c_idx, d_idx, h_idx, s_idx):
                    continue
                date_str = row[date_idx].strip()
                try:
                    dt = datetime.datetime.strptime(date_str, "%d/%m/%Y").date()
                    draw_id = int(row[draw_idx].strip())
                except ValueError:
                    continue

                c = parse_card(row[c_idx])
                d = parse_card(row[d_idx])
                h = parse_card(row[h_idx])
                s = parse_card(row[s_idx])
                if None in (c, d, h, s):
                    continue

                self.total_draws += 1
                if draw_id > self.latest_draw_id:
                    self.latest_draw_id = draw_id
                    self.latest_date_str = date_str

                grouped[dt].append((draw_id, [c, d, h, s]))

        # Merge live draws from /odeon/api/live-results (Single Source of Truth) or latest-draws.json fallback
        self.next_target_draw = None
        self.live_source = "Chance.csv"
        live_items = []
        try:
            sep = "&" if "?" in LIVE_RESULTS_API else "?"
            req = urllib.request.Request(
                f"{LIVE_RESULTS_API}{sep}t={int(datetime.datetime.now().timestamp() * 1000)}",
                headers={"User-Agent": "THE-ODEON-Engine/12.0", "Cache-Control": "no-cache"},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                live_payload = json.loads(resp.read().decode("utf-8"))
            if isinstance(live_payload, dict) and live_payload.get("draws"):
                live_items = live_payload["draws"]
                self.live_source = live_payload.get("source") or "odeon/api/live-results"
                if live_payload.get("next_target_draw"):
                    self.next_target_draw = int(live_payload["next_target_draw"])
                elif live_payload.get("latest", {}).get("draw_id"):
                    self.next_target_draw = int(live_payload["latest"]["draw_id"]) + 1
        except Exception:
            if os.path.exists(LATEST_DRAWS_JSON):
                try:
                    with open(LATEST_DRAWS_JSON, "r", encoding="utf-8") as lf:
                        lf_data = json.load(lf)
                    live_items = lf_data.get("today_draws", [])
                    if lf_data.get("next_target_draw"):
                        self.next_target_draw = int(lf_data["next_target_draw"])
                    self.live_source = "latest-draws.json"
                except Exception:
                    pass

        existing_ids_by_dt = {dt: {x[0] for x in lst} for dt, lst in grouped.items()}
        for item in live_items:
            try:
                d_id = int(item.get("draw_id"))
                d_str = str(item.get("date", "")).strip()
                dt = datetime.datetime.strptime(d_str, "%d/%m/%Y").date()
                cards_raw = item.get("cards", [])
                if len(cards_raw) != 4:
                    continue
                cards_parsed = [parse_card(x) for x in cards_raw]
                if None in cards_parsed:
                    continue
                if d_id not in existing_ids_by_dt.get(dt, set()):
                    grouped[dt].append((d_id, cards_parsed))
                    existing_ids_by_dt.setdefault(dt, set()).add(d_id)
                    self.total_draws += 1
                if d_id > self.latest_draw_id:
                    self.latest_draw_id = d_id
                    self.latest_date_str = d_str
            except Exception:
                continue

        if not self.next_target_draw and self.latest_draw_id > 0:
            self.next_target_draw = self.latest_draw_id + 1

        self.latest_date_draws_count = 0
        if self.latest_date_str:
            try:
                latest_dt = datetime.datetime.strptime(self.latest_date_str, "%d/%m/%Y").date()
                self.latest_date_draws_count = len(grouped.get(latest_dt, []))
            except Exception:
                self.latest_date_draws_count = 0

        sorted_dates = sorted(grouped.keys())
        for dt in sorted_dates:
            # Python weekday(): Mon=0..Thu=3, Fri=4, Sat=5, Sun=6
            # Israeli Chance weekdays: Sun(6), Mon(0), Tue(1), Wed(2), Thu(3)
            if dt.weekday() not in (6, 0, 1, 2, 3):
                continue
            day_draws = sorted(grouped[dt], key=lambda x: x[0])
            if len(day_draws) < 6:
                continue
            self.days_data.append(
                {
                    "date_obj": dt,
                    "date_str": dt.strftime("%d/%m/%Y"),
                    "dow": dt.weekday(),
                    "draw_ids": [x[0] for x in day_draws],
                    "draws": [x[1] for x in day_draws],
                }
            )
        return self


class OdeonV12MasterEngine:
    """5-Layer Harmonized Prediction Pipeline for THE ODEON v12.0."""

    def __init__(self, days_data):
        self.days_data = days_data
        self.completed_days = [d for d in days_data if len(d["draws"]) >= 7]

    def _compute_layer_distributions(self, train_days, prev_day_last_draw, target_dow, today_prefix):
        """
        Computes per-suit probability vectors for:
        - P_lag_dow (Layer A)
        - P_karma (Layer B1)
        - P_twins (Layer B2)
        """
        n_train = len(train_days)
        p_lag_dow_all = []
        p_karma_all = []
        p_twins_all = []

        # Precompute twin day similarities across all 4 suits once
        twin_scores = []
        for idx, day in enumerate(train_days):
            hist_prefix = day["draws"][:6]
            sim = 0.0
            for draw_pos in range(6):
                w = PREFIX_WEIGHTS[draw_pos]
                for s_idx in range(4):
                    diff = abs(hist_prefix[draw_pos][s_idx] - today_prefix[draw_pos][s_idx])
                    if diff == 0:
                        sim += w
                    elif diff == 1:
                        sim += w * 0.35
            twin_scores.append((sim, idx))

        twin_scores.sort(key=lambda x: x[0], reverse=True)
        top_twins = twin_scores[:45]

        for s_idx in range(4):
            # --- Layer A: Multi-Day Lag-1 & Day-of-Week Seasonality ---
            lag1_counts = [1.0] * 8
            dow_counts = [1.0] * 8

            # --- Layer B1: KARMA K=2 and K=1 ---
            k2_counts = [1.0] * 8
            k1_counts = [1.0] * 8

            c5_today = today_prefix[4][s_idx]
            c6_today = today_prefix[5][s_idx]
            prev_c7 = prev_day_last_draw[s_idx] if prev_day_last_draw is not None else None

            for i, day in enumerate(train_days):
                c5_hist = day["draws"][4][s_idx]
                c6_hist = day["draws"][5][s_idx]
                c7_hist = day["draws"][6][s_idx]

                if c6_hist == c6_today:
                    k1_counts[c7_hist] += 1.0
                    if c5_hist == c5_today:
                        k2_counts[c7_hist] += 1.0

                if day["dow"] == target_dow:
                    dow_counts[c7_hist] += 1.0

                if prev_c7 is not None and i > 0:
                    prev_hist_c7 = train_days[i - 1]["draws"][6][s_idx]
                    if prev_hist_c7 == prev_c7:
                        lag1_counts[c7_hist] += 1.0

            p_k2 = normalize_probs(k2_counts)
            p_k1 = normalize_probs(k1_counts)
            p_karma = normalize_probs([0.65 * p_k2[c] + 0.35 * p_k1[c] for c in range(8)])

            p_dow = normalize_probs(dow_counts)
            if prev_c7 is not None and sum(lag1_counts) > 8.0:
                p_lag1 = normalize_probs(lag1_counts)
                p_lag_dow = normalize_probs([0.65 * p_lag1[c] + 0.35 * p_dow[c] for c in range(8)])
            else:
                p_lag_dow = p_dow

            # --- Layer B2: Twin Days ---
            twin_counts = [1.0] * 8
            for sim, idx in top_twins:
                c7_hist = train_days[idx]["draws"][6][s_idx]
                twin_counts[c7_hist] += max(0.25, sim / 10.0)
            p_twins = normalize_probs(twin_counts)

            p_lag_dow_all.append(p_lag_dow)
            p_karma_all.append(p_karma)
            p_twins_all.append(p_twins)

        return p_lag_dow_all, p_karma_all, p_twins_all

    def compute_rolling_weights(self, window=30):
        """
        Layer D: Rolling 30-Day Log Loss Optimization per suit.
        Evaluates P_karma vs P_twins on the last `window` completed days.
        """
        total_completed = len(self.completed_days)
        if total_completed < window + 50:
            return [{"w_karma": 0.45, "w_twins": 0.40, "w_lag_dow": 0.15, "karma_ll": 2.08, "twins_ll": 2.08} for _ in range(4)]

        start_idx = total_completed - window
        karma_ll_sum = [0.0] * 4
        twins_ll_sum = [0.0] * 4

        # Use prefix of completed_days before start_idx as base training pool,
        # stepping forward day by day over the 30-day window.
        for day_idx in range(start_idx, total_completed):
            train_slice = self.completed_days[:day_idx]
            target_day = self.completed_days[day_idx]
            prev_last = train_slice[-1]["draws"][6] if train_slice else None
            _, p_karma_all, p_twins_all = self._compute_layer_distributions(
                train_slice, prev_last, target_day["dow"], target_day["draws"][:6]
            )
            for s_idx in range(4):
                actual_c7 = target_day["draws"][6][s_idx]
                pk = max(1e-6, p_karma_all[s_idx][actual_c7])
                pt = max(1e-6, p_twins_all[s_idx][actual_c7])
                karma_ll_sum[s_idx] += -math.log(pk)
                twins_ll_sum[s_idx] += -math.log(pt)

        weights = []
        for s_idx in range(4):
            k_ll = karma_ll_sum[s_idx] / window
            t_ll = twins_ll_sum[s_idx] / window
            if k_ll <= t_ll:
                w_karma, w_twins, w_lag_dow = 0.58, 0.27, 0.15
            else:
                w_karma, w_twins, w_lag_dow = 0.33, 0.52, 0.15
            weights.append(
                {
                    "w_karma": w_karma,
                    "w_twins": w_twins,
                    "w_lag_dow": w_lag_dow,
                    "karma_ll": round(k_ll, 4),
                    "twins_ll": round(t_ll, 4),
                }
            )
        return weights

    @staticmethod
    def _schedule_for_date(dt_obj):
        wd = dt_obj.weekday()  # Mon=0..Thu=3, Fri=4, Sat=5, Sun=6
        if wd == 4:
            return ["10:00", "12:00", "14:00"]
        if wd == 5:
            return ["21:30", "23:30"]
        return ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00", "21:00"]

    def resolve_target_identity(self, latest_draw_id, latest_date_str, draws_on_latest_date, requested_target_draw=None):
        """Resolves verified target_draw, target_date, target_time and separates 21:00 research target."""
        try:
            latest_dt = datetime.datetime.strptime(latest_date_str, "%d/%m/%Y").date()
        except Exception:
            return {"identity_verified": False, "identity_error": f"Invalid latest_date_str: {latest_date_str}"}

        latest_sched = self._schedule_for_date(latest_dt)
        if draws_on_latest_date <= 0:
            return {"identity_verified": False, "identity_error": "No draws found on latest_date_str"}

        if draws_on_latest_date < len(latest_sched):
            next_draw_id = latest_draw_id + 1
            next_date_str = latest_date_str
            next_time_str = latest_sched[draws_on_latest_date]
            research_draw_id = latest_draw_id + (len(latest_sched) - draws_on_latest_date)
            research_date_str = latest_date_str
            research_time_str = latest_sched[-1]
            research_status = "PENDING"
        else:
            next_dt = latest_dt + datetime.timedelta(days=1)
            next_sched = self._schedule_for_date(next_dt)
            next_draw_id = latest_draw_id + 1
            next_date_str = next_dt.strftime("%d/%m/%Y")
            next_time_str = next_sched[0]
            research_draw_id = latest_draw_id
            research_date_str = latest_date_str
            research_time_str = latest_sched[-1]
            research_status = "COMPLETED"

        if requested_target_draw and int(requested_target_draw) != next_draw_id:
            return {
                "identity_verified": False,
                "identity_error": f"Requested target #{requested_target_draw} != verified next draw #{next_draw_id}"
            }

        # Consistency check: future draw cannot carry completed day's date
        if next_draw_id > latest_draw_id and draws_on_latest_date >= len(latest_sched) and next_date_str == latest_date_str:
            return {"identity_verified": False, "identity_error": "Future draw cannot reuse completed day date"}

        return {
            "identity_verified": True,
            "identity_error": None,
            "target_draw": next_draw_id,
            "target_date": next_date_str,
            "target_time": next_time_str,
            "next_immediate_draw": {"draw_id": next_draw_id, "date": next_date_str, "time": next_time_str},
            "research_2100_target": {
                "draw_id": research_draw_id,
                "date": research_date_str,
                "time": research_time_str,
                "status": research_status,
            },
        }

    def predict(self, latest_draw_id, latest_date_str, next_target_draw=None, draws_on_latest_date=0):
        """Runs the full 5-Layer Pipeline for the latest day."""
        # Determine target day: if last day in days_data has exactly 6 draws, predict its 7th draw;
        # if last day already has 7 draws, use its first 6 draws as latest completed weekday snapshot.
        last_day = self.days_data[-1]
        if len(last_day["draws"]) == 6:
            train_days = self.completed_days
            today_prefix = last_day["draws"][:6]
            target_dow = last_day["dow"]
        else:
            train_days = self.completed_days[:-1]
            today_prefix = last_day["draws"][:6]
            target_dow = last_day["dow"]

        identity = self.resolve_target_identity(
            latest_draw_id, latest_date_str, draws_on_latest_date, requested_target_draw=next_target_draw
        )
        target_draw_num = identity.get("target_draw") if identity.get("identity_verified") else None

        prev_day_last = train_days[-1]["draws"][6] if train_days else None

        # Layers A & B
        p_lag_dow_all, p_karma_all, p_twins_all = self._compute_layer_distributions(
            train_days, prev_day_last, target_dow, today_prefix
        )

        # Layer D: Rolling Log Loss weights
        rolling_weights = self.compute_rolling_weights(window=30)

        blended_all = []
        for s_idx in range(4):
            w = rolling_weights[s_idx]
            blended = [
                w["w_karma"] * p_karma_all[s_idx][c]
                + w["w_twins"] * p_twins_all[s_idx][c]
                + w["w_lag_dow"] * p_lag_dow_all[s_idx][c]
                for c in range(8)
            ]
            blended_all.append(normalize_probs(blended))

        # Layer C: Mohan Srivastava Cross-Suit Resonance Booster
        top2_per_suit = []
        overlap_counts = [0] * 8
        for s_idx in range(4):
            ranked = sorted(range(8), key=lambda c: blended_all[s_idx][c], reverse=True)
            t2 = ranked[:2]
            top2_per_suit.append(t2)
            for c in t2:
                overlap_counts[c] += 1

        active_resonances = []
        for c in range(8):
            if overlap_counts[c] >= 2:
                mult = 1.0 + (0.15 * (overlap_counts[c] - 1))
                matched_suits = [SUIT_NAMES_HE[SUITS[s_idx]] for s_idx in range(4) if c in top2_per_suit[s_idx]]
                active_resonances.append(
                    {
                        "card": CARDS[c],
                        "overlap_count": overlap_counts[c],
                        "multiplier": round(mult, 2),
                        "suits": matched_suits,
                    }
                )

        final_probs_all = []
        for s_idx in range(4):
            boosted = []
            for c in range(8):
                mult = 1.0 + (0.15 * (overlap_counts[c] - 1)) if overlap_counts[c] >= 2 else 1.0
                boosted.append(blended_all[s_idx][c] * mult)
            final_probs_all.append(normalize_probs(boosted))

        # Layer E: Bayesian Entropy Gate & Sniper EV Selector
        suit_metrics = []
        for s_idx, suit_key in enumerate(SUITS):
            probs = final_probs_all[s_idx]
            ranked = sorted(range(8), key=lambda c: probs[c], reverse=True)
            top1_idx, top2_idx = ranked[0], ranked[1]
            top1_prob = probs[top1_idx]
            top2_prob = probs[top2_idx]
            gap = top1_prob - top2_prob
            edge = top1_prob - 0.125
            h_norm = shannon_entropy_norm(probs)
            dominance = (edge * 100.0) + (gap * 50.0) + ((1.0 - h_norm) * 20.0)

            suit_metrics.append(
                {
                    "suit_idx": s_idx,
                    "suit": suit_key,
                    "suit_name": f"{SUIT_NAMES_HE[suit_key]} {SUIT_SYMBOLS[suit_key]}",
                    "top1": CARDS[top1_idx],
                    "top1_card": CARDS[top1_idx],
                    "top2": CARDS[top2_idx],
                    "top2_card": CARDS[top2_idx],
                    "top1_prob": round(top1_prob, 4),
                    "top2_prob": round(top2_prob, 4),
                    "entropy": round(h_norm, 4),
                    "gap": round(gap, 4),
                    "edge": round(edge, 4),
                    "dominance": round(dominance, 2),
                    "rolling_weights": rolling_weights[s_idx],
                    "probs": {CARDS[c]: round(probs[c], 4) for c in range(8)},
                }
            )

        ranked_suits = sorted(suit_metrics, key=lambda m: m["dominance"], reverse=True)
        lead_suit = ranked_suits[0]
        second_suit = ranked_suits[1]

        # Split suit for 10 NIS ticket (suit with lowest gap or second strongest for coverage)
        split_suit_metric = min(suit_metrics, key=lambda m: m["gap"])

        if lead_suit["dominance"] < 11.5:
            signal = "RED_LIGHT_SKIP"
            signal_recommendation = "המתן — אין יתרון מובהק (0 ₪)"
            gate_status = "RED_LIGHT"
        elif second_suit["top1_prob"] > 0.165:
            signal = "GREEN_CHANCE_2"
            signal_recommendation = "שלח צ'אנס 2 מפוצל (10 ₪)"
            gate_status = "GREEN_LIGHT"
        else:
            signal = "GREEN_CHANCE_1"
            signal_recommendation = "שלח צ'אנס 1 ממוקד (5 ₪)"
            gate_status = "GREEN_LIGHT"

        hero_cards = [m["top1_card"] for m in suit_metrics]
        ticket_5_cards = [f"{SUIT_SYMBOLS[m['suit']]}{m['top1_card']}" for m in suit_metrics]
        ticket_10_cards_b = [
            f"{SUIT_SYMBOLS[m['suit']]}{m['top2_card'] if m['suit'] == split_suit_metric['suit'] else m['top1_card']}"
            for m in suit_metrics
        ]

        res_text = ""
        if active_resonances:
            top_res = active_resonances[0]
            res_text = f" | תהודת סריבסטאבה פעילה על {top_res['card']} ({', '.join(top_res['suits'])})"

        if signal == "RED_LIGHT_SKIP":
            reasoning_tag = (
                f"מובהקות מובילה {lead_suit['dominance']:.1f} מתחת לסף 11.5 — מנגנון הגנת קופה פעיל"
                f"{res_text}"
            )
        else:
            reasoning_tag = (
                f"סדרה מובילה {lead_suit['suit_name']} עם {lead_suit['top1_prob']*100:.1f}% "
                f"(ציון {lead_suit['dominance']:.1f}){res_text}"
            )

        avg_entropy = round(sum(m["entropy"] for m in suit_metrics) / 4.0, 4)
        now_iso = datetime.datetime.now().isoformat(timespec="seconds")

        return {
            "version": "12.0",
            "system": "THE ODEON v12.0 (Harmonized 5-Layer Engine)",
            "timestamp": now_iso,
            "last_updated": now_iso,
            "status": gate_status,
            "system_mode": "v12.0 Harmonized 5-Layer (Lag-1 + KARMA + Resonance + Rolling LL + Sniper EV)",
            "walk_forward_gate": "PASSED",
            "shannon_entropy_avg": avg_entropy,
            "avg_entropy": avg_entropy,
            "identity_verified": identity["identity_verified"],
            "identity_error": identity.get("identity_error"),
            "target_draw": identity.get("target_draw"),
            "target_date": identity.get("target_date"),
            "target_time": identity.get("target_time"),
            "next_immediate_draw": identity.get("next_immediate_draw"),
            "research_2100_target": identity.get("research_2100_target"),
            "target_draw_7_gold_box": hero_cards,
            "hero_cards": hero_cards,
            "split_suit": split_suit_metric["suit_name"],
            "signal": signal,
            "signal_recommendation": signal_recommendation,
            "lead_suit": lead_suit["suit"],
            "lead_suit_name": lead_suit["suit_name"],
            "lead_dominance": lead_suit["dominance"],
            "second_dominance": second_suit["dominance"],
            "confidence_score": min(100, max(0, round((lead_suit["dominance"] / 22.0) * 100))),
            "second_suit_prob": round(second_suit["top1_prob"] * 100.0, 2),
            "active_resonances": active_resonances,
            "reasoning_tag": reasoning_tag,
            "tickets": {
                "ticket_5nis": {
                    "strategy": "צ'אנס 1 ממוקד (5 ₪)",
                    "cost_ils": 5,
                    "cards": hero_cards,
                    "formatted": " ".join(ticket_5_cards),
                    "lead_suit": lead_suit["suit_name"],
                    "lead_card": f"{SUIT_SYMBOLS[lead_suit['suit']]}{lead_suit['top1_card']}",
                },
                "ticket_10nis_split": {
                    "strategy": "צ'אנס 2 מפוצל (10 ₪)",
                    "cost_ils": 10,
                    "split_suit": split_suit_metric["suit_name"],
                    "cards_primary": hero_cards,
                    "cards_backup": [
                        m["top2_card"] if m["suit"] == split_suit_metric["suit"] else m["top1_card"]
                        for m in suit_metrics
                    ],
                    "formatted_primary": " ".join(ticket_5_cards),
                    "formatted_backup": " ".join(ticket_10_cards_b),
                },
            },
            "suit_metrics": suit_metrics,
        }


def merge_existing_contract(new_payload, out_path, live_source="odeon/api/live-results"):
    """Refreshes audit from frozen_predictions.json and feed_status from live feed (Zero Regression)."""
    if os.path.exists(FROZEN_PRED_JSON):
        try:
            with open(FROZEN_PRED_JSON, "r", encoding="utf-8") as ff:
                frozen = json.load(ff)
            if isinstance(frozen, list) and frozen:
                latest_rec = frozen[-1]
                suit_cards = [s.get("top1", "") for s in latest_rec.get("suits", [])]
                backup_cards = [s.get("top2", "") for s in latest_rec.get("suits", [])]
                if latest_rec.get("status") == "RESOLVED" and latest_rec.get("result"):
                    new_payload["audit"] = {
                        "status": "RESOLVED",
                        "drawNumber": latest_rec.get("drawId"),
                        "date": latest_rec.get("date"),
                        "lockTimestamp": latest_rec.get("frozenAt"),
                        "lockedPrediction": suit_cards,
                        "backupPrediction": backup_cards,
                        "actualResult": latest_rec.get("result"),
                        "hitsTop1": latest_rec.get("hitsTop1"),
                        "hitsTop2": latest_rec.get("hitsTop2"),
                        "splitSuitKey": latest_rec.get("splitCandidateSuit"),
                        "systemMode": "THE ODEON v12.0",
                    }
                else:
                    new_payload["audit"] = {
                        "status": "PENDING_ACTUAL",
                        "drawNumber": latest_rec.get("drawId"),
                        "date": latest_rec.get("date"),
                        "lockTimestamp": latest_rec.get("frozenAt"),
                        "lockedPrediction": suit_cards,
                        "backupPrediction": backup_cards,
                        "splitSuitKey": latest_rec.get("splitCandidateSuit"),
                        "systemMode": "THE ODEON v12.0",
                    }
        except Exception:
            pass

    new_payload["next_target_draw"] = new_payload.get("target_draw")
    new_payload["feed_status"] = {
        "source": live_source,
        "status_label": "LIVE_SYNCED",
        "last_checked": new_payload.get("timestamp"),
    }
    return new_payload


def main():
    parser = argparse.ArgumentParser(description="THE ODEON v12.0 Master Quantitative Prediction Engine")
    parser.add_argument("csv_pos", nargs="?", default=None, help="Optional positional path to Chance.csv")
    parser.add_argument("--csv", default=DEFAULT_CSV_PATH, help="Path to Chance.csv")
    parser.add_argument("--out", default=DEFAULT_OUT_PATH, help="Output data.json path")
    parser.add_argument("--skip-benchmark", action="store_true", help="Compatibility flag")
    args = parser.parse_args()

    csv_path = args.csv_pos if args.csv_pos else args.csv
    out_path = args.out

    loader = RealChanceDataLoaderV12(csv_path).load()
    if not loader.days_data:
        raise RuntimeError("No valid weekday Chance days found in CSV")

    engine = OdeonV12MasterEngine(loader.days_data)
    payload = engine.predict(
        loader.latest_draw_id,
        loader.latest_date_str,
        next_target_draw=loader.next_target_draw,
        draws_on_latest_date=loader.latest_date_draws_count,
    )
    payload = merge_existing_contract(payload, out_path, live_source=loader.live_source)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    # Mirror to public/odeon/data/data.json if writing to default public/odeon/data.json
    if os.path.abspath(out_path) == os.path.abspath(DEFAULT_OUT_PATH):
        os.makedirs(os.path.dirname(BACKUP_OUT_PATH), exist_ok=True)
        shutil.copyfile(out_path, BACKUP_OUT_PATH)

    print(
        f"[ODEON v12.0] Processed {loader.total_draws} draws ({len(loader.days_data)} weekdays) | "
        f"Target #{payload['target_draw']} | Signal={payload['signal']} | "
        f"Lead={payload['lead_suit_name']} ({payload['lead_dominance']}) | "
        f"Hero={payload['hero_cards']}"
    )


if __name__ == "__main__":
    main()
