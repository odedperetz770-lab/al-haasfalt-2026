#!/usr/bin/env python3
"""
THE ODEON - Chance Manager v14.0 Autonomous Master Engine (Pure-Python Zero-Regression)
======================================================================================
1. כיול משקולות דינמי מתגלגל לכל סדרה בנפרד (Per-Suit Dynamic Weighting via Log Loss, gamma=2.5).
2. בוסטר תהודה רוחבית (Cross-Suit Resonance Booster +15%).
3. כיול טמפרטורה (P^1.35) ושער רמזור מבוסס אנטרופיה וציון עוצמה (Traffic Light Gate >= 11.5).
4. סלקטור משחקים ותקציב אוטומטי (צ'אנס 1 מול צ'אנס 2 בפיצול גידור 10 ₪).
5. אינטגרציה חלקה מול public/odeon/data.json תחת פרוטוקול Zero-Regression.
"""
import csv
import datetime
import json
import math
import os
import shutil
from collections import Counter, defaultdict

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
CSV_PATH = os.path.join(REPO_ROOT, "public", "odeon", "Chance.csv")
JSON_OUT_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data.json")
JSON_BACKUP_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data", "data.json")

CARDS = ["7", "8", "9", "10", "J", "Q", "K", "A"]
CARD_TO_IDX = {c: i for i, c in enumerate(CARDS)}
SUITS = ["spade_card", "heart_card", "diamond_card", "club_card"]
SUIT_NAMES_HEB = ["עלה ♠", "לב ♥", "יהלום ♦", "תלתן ♣"]


class PerSuitDynamicWeighting:
    def __init__(self, gamma=2.5, eps=1e-12):
        self.gamma = gamma
        self.eps = eps

    def compute_weights(self, rolling_history, target_idx):
        """
        מחשב משקולות דינמיות פר-סדרה לפי Log Loss על 30 ימי הפעילות האחרונים.
        rolling_history: list of (7, 4) int matrices
        """
        n_days = len(rolling_history)
        if n_days < 10:
            return [[0.55, 0.30, 0.15] for _ in range(4)]

        eval_window = min(30, n_days - 1)
        losses = [[0.0, 0.0, 0.0] for _ in range(4)]

        for d in range(n_days - eval_window, n_days):
            past = rolling_history[:d]
            today = rolling_history[d]
            actual = today[target_idx]

            # Precompute prefix similarity scores once for day d
            sims = []
            for p_idx, p_day in enumerate(past):
                s_val = 0
                for pos in range(target_idx):
                    row_p = p_day[pos]
                    row_t = today[pos]
                    if row_p[0] == row_t[0]:
                        s_val += 1
                    if row_p[1] == row_t[1]:
                        s_val += 1
                    if row_p[2] == row_t[2]:
                        s_val += 1
                    if row_p[3] == row_t[3]:
                        s_val += 1
                sims.append((s_val, p_idx))

            sims.sort(key=lambda x: x[0], reverse=True)
            top30_indices = [idx for _, idx in sims[:30]]

            for s in range(4):
                # מודל 1: ימים תאומים
                c_twins = Counter(past[idx][target_idx][s] for idx in top30_indices)
                p_twins = (c_twins.get(actual[s], 0) + 1.0) / (len(top30_indices) + 8.0)
                losses[s][0] += -math.log(max(p_twins, self.eps))

                # מודל 2: מרקוב סדר 2
                if target_idx >= 2:
                    pair = (today[target_idx - 2][s], today[target_idx - 1][s])
                    m_matches = [
                        p_day[target_idx][s]
                        for p_day in past
                        if (p_day[target_idx - 2][s], p_day[target_idx - 1][s]) == pair
                    ]
                    c_m = Counter(m_matches)
                    p_markov = (c_m.get(actual[s], 0) + 1.0) / (len(m_matches) + 8.0)
                else:
                    p_markov = 0.125
                losses[s][1] += -math.log(max(p_markov, self.eps))

                # מודל 3: בצורת
                app = {today[pos][s] for pos in range(target_idx)}
                p_drought = (1.25 if actual[s] not in app else 0.90) / 8.0
                losses[s][2] += -math.log(max(p_drought, self.eps))

        weights = []
        for s in range(4):
            avg_l = [v / eval_window for v in losses[s]]
            min_l = min(avg_l)
            exp_neg = [math.exp(-self.gamma * (v - min_l)) for v in avg_l]
            e_sum = sum(exp_neg) or 1.0
            weights.append([v / e_sum for v in exp_neg])
        return weights


def apply_cross_suit_resonance(raw_probs, boost_rate=0.15):
    """בוסטר תהודה רוחבי בין סדרות עבור ערכי Top-2 מקבילים"""
    overlap_counts = {c: 0 for c in range(8)}
    for s in range(4):
        for c in sorted(range(8), key=lambda x: raw_probs[s][x], reverse=True)[:2]:
            overlap_counts[c] += 1

    multipliers = [
        1.0 + (boost_rate * (overlap_counts[c] - 1)) if overlap_counts[c] >= 2 else 1.0
        for c in range(8)
    ]

    boosted = []
    for s in range(4):
        scaled = [raw_probs[s][c] * multipliers[c] for c in range(8)]
        total = sum(scaled) or 1.0
        boosted.append([v / total for v in scaled])
    return boosted


def analyze_v14_decision(today_draws, historical_days):
    n_draws = len(today_draws)
    if n_draws == 0:
        return {
            "traffic_light": "RED_LIGHT_SKIP",
            "recommended_budget": 0,
            "status_heb": "🛑 רמזור אדום (אין נתונים להיום)",
            "action": "אין נתוני הגרלות זמינים להיום - שמירת תקציב",
            "ranked_suits": [],
            "tickets": [],
        }

    target_idx = min(n_draws, 6)
    weighting_engine = PerSuitDynamicWeighting(gamma=2.5)

    if len(historical_days) >= 20:
        suit_weights = weighting_engine.compute_weights(historical_days, target_idx)
        raw_probs = [[0.125] * 8 for _ in range(4)]

        if n_draws == 1:
            time_w = [0.4]
        else:
            step = (2.5 - 0.4) / (n_draws - 1)
            time_w = [0.4 + i * step for i in range(n_draws)]

        sim_scores = []
        for idx, day in enumerate(historical_days):
            sim = 0.0
            for pos in range(n_draws):
                w_pos = time_w[pos]
                row_h = day[pos]
                row_t = today_draws[pos]
                for s in range(4):
                    if row_h[s] == row_t[s]:
                        sim += w_pos
            sim_scores.append((sim, idx))

        sim_scores.sort(key=lambda x: x[0], reverse=True)
        top_k_indices = [idx for _, idx in sim_scores[:80]]

        for s in range(4):
            # 1. ימים תאומים
            c_twins = Counter(historical_days[idx][target_idx][s] for idx in top_k_indices)
            p_twins = [(c_twins.get(c, 0) + 1.0) / (len(top_k_indices) + 8.0) for c in range(8)]

            # 2. מרקוב סדר 2
            if n_draws >= 2:
                last_two = (today_draws[-2][s], today_draws[-1][s])
                m_list = [
                    d[target_idx][s]
                    for d in historical_days
                    if (d[n_draws - 2][s], d[n_draws - 1][s]) == last_two
                ]
                c_m = Counter(m_list)
                p_markov = [(c_m.get(c, 0) + 1.0) / (len(m_list) + 8.0) for c in range(8)]
            else:
                p_markov = [0.125] * 8

            # 3. בצורת
            appeared = {today_draws[pos][s] for pos in range(n_draws)}
            d_w = [1.25 if c not in appeared else 0.90 for c in range(8)]
            d_sum = sum(d_w)
            p_drought = [v / d_sum for v in d_w]

            w = suit_weights[s]
            blended = [
                (w[0] * p_twins[c]) + (w[1] * p_markov[c]) + (w[2] * p_drought[c])
                for c in range(8)
            ]
            b_sum = sum(blended) or 1.0
            raw_probs[s] = [v / b_sum for v in blended]
    else:
        raw_probs = [[0.125] * 8 for _ in range(4)]
        suit_weights = [[0.55, 0.30, 0.15] for _ in range(4)]

    # בוסטר תהודה רוחבי
    boosted_probs = apply_cross_suit_resonance(raw_probs, boost_rate=0.15)

    # כיול טמפרטורה (1.35) ומדדי אי-ודאות
    suit_reports = []
    for s in range(4):
        sharpened = [math.pow(max(1e-12, v), 1.35) for v in boosted_probs[s]]
        s_sum = sum(sharpened) or 1.0
        p = [v / s_sum for v in sharpened]
        entropy = -sum(v * math.log2(v + 1e-12) for v in p) / 3.0
        sorted_idx = sorted(range(8), key=lambda c: p[c], reverse=True)
        c1, c2 = sorted_idx[0], sorted_idx[1]
        p1, p2 = p[c1], p[c2]
        edge = p1 - 0.125
        gap = p1 - p2
        dominance = (edge * 100.0) + (gap * 50.0) + ((1.0 - entropy) * 20.0)

        suit_reports.append(
            {
                "suit_idx": s,
                "suit_key": SUITS[s],
                "suit_name": SUIT_NAMES_HEB[s],
                "top1_card": CARDS[c1],
                "top1_prob": round(float(p1) * 100.0, 1),
                "top2_card": CARDS[c2],
                "top2_prob": round(float(p2) * 100.0, 1),
                "edge": round(float(edge) * 100.0, 2),
                "entropy": round(float(entropy), 3),
                "dominance": round(float(dominance), 2),
                "weights_used": [round(float(x), 2) for x in suit_weights[s]],
            }
        )

    ranked = sorted(suit_reports, key=lambda x: x["dominance"], reverse=True)
    s1, s2 = ranked[0], ranked[1]

    # שער הרמזור וסלקטור המשחקים
    min_dominance_threshold = 11.5
    if s1["dominance"] < min_dominance_threshold:
        return {
            "traffic_light": "RED_LIGHT_SKIP",
            "recommended_budget": 0,
            "status_heb": "🛑 רמזור אדום (דלג על הגרלה זו)",
            "action": f"רעש אקראי גבוה (עוצמה {s1['dominance']} < 11.5) - שמור את הקופה",
            "ranked_suits": ranked,
            "tickets": [],
        }

    use_chance_2 = (s2["top1_prob"] / 100.0) >= 0.165
    if use_chance_2:
        return {
            "traffic_light": "GREEN_LIGHT_PLAY",
            "game_mode": "CHANCE_2_10NIS_SPLIT",
            "status_heb": "🟢 רמזור ירוק: צ'אנס 2 מפוצל בגידור",
            "recommended_budget": 10,
            "action": f"צ'אנס 2 בגידור: נעילת {s1['suit_name']} ({s1['top1_card']}) ופיצול {s2['suit_name']} ({s2['top1_card']}/{s2['top2_card']})",
            "ranked_suits": ranked,
            "tickets": [
                {"cost": 5, "type": "כרטיס א'", "cards": {s1["suit_name"]: s1["top1_card"], s2["suit_name"]: s2["top1_card"]}},
                {"cost": 5, "type": "כרטיס ב'", "cards": {s1["suit_name"]: s1["top1_card"], s2["suit_name"]: s2["top2_card"]}},
            ],
        }
    return {
        "traffic_light": "GREEN_LIGHT_PLAY",
        "game_mode": "CHANCE_1_10NIS_SPLIT",
        "status_heb": "🟢 רמזור ירוק: צ'אנס 1 מפוצל (עקביות)",
        "recommended_budget": 10,
        "action": f"צ'אנס 1 מפוצל ב-10 ₪ על הסדרה המובילה: {s1['suit_name']} (מקומות 1 ו-2)",
        "ranked_suits": ranked,
        "tickets": [
            {"cost": 5, "type": "כרטיס א'", "cards": {s1["suit_name"]: s1["top1_card"]}},
            {"cost": 5, "type": "כרטיס ב'", "cards": {s1["suit_name"]: s1["top2_card"]}},
        ],
    }


def load_chance_csv_days(csv_path):
    """Loads Chance.csv chronologically ascending; returns (historical_7draw_days, today_draws)."""
    grouped = defaultdict(list)
    with open(csv_path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        next(reader, None)
        for row in reader:
            if len(row) < 6:
                continue
            try:
                dt = datetime.datetime.strptime(row[0].strip(), "%d/%m/%Y").date()
                d_id = int(row[1].strip())
                c_club = CARD_TO_IDX.get(row[2].strip().upper())
                c_diam = CARD_TO_IDX.get(row[3].strip().upper())
                c_heart = CARD_TO_IDX.get(row[4].strip().upper())
                c_spade = CARD_TO_IDX.get(row[5].strip().upper())
                if None in (c_club, c_diam, c_heart, c_spade):
                    continue
                grouped[dt].append((d_id, [c_spade, c_heart, c_diam, c_club]))
            except ValueError:
                continue

    sorted_dates = sorted(grouped.keys())
    historical_days = []
    today_draws = []

    for i, dt in enumerate(sorted_dates):
        if dt.weekday() not in (6, 0, 1, 2, 3):
            continue
        day_draws = [x[1] for x in sorted(grouped[dt], key=lambda x: x[0])]
        if i == len(sorted_dates) - 1 and len(day_draws) < 7:
            today_draws = day_draws
        elif len(day_draws) >= 7:
            historical_days.append(day_draws[:7])

    if not today_draws and historical_days:
        today_draws = historical_days[-1][:6]

    return historical_days, today_draws


def main():
    existing_data = {}
    if os.path.exists(JSON_OUT_PATH):
        try:
            with open(JSON_OUT_PATH, "r", encoding="utf-8") as f:
                existing_data = json.load(f)
        except Exception:
            existing_data = {}

    historical_days, today_draws = load_chance_csv_days(CSV_PATH)
    decision = analyze_v14_decision(today_draws, historical_days)

    existing_data["sniper_decision"] = decision
    existing_data["version"] = "v14.0_Autonomous_Master"
    existing_data["last_execution"] = datetime.datetime.now().isoformat()

    with open(JSON_OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(existing_data, f, ensure_ascii=False, indent=2)
    shutil.copyfile(JSON_OUT_PATH, JSON_BACKUP_PATH)

    print("==================================================================")
    print("🚀 THE ODEON v14.0 Autonomous Master Engine הוטמע בהצלחה!")
    print(f"🚦 סטטוס: {decision.get('status_heb', decision['traffic_light'])}")
    print(f"💰 תקציב מומלץ: {decision['recommended_budget']} ₪")
    print(f"📌 הנחיית פעולה: {decision['action']}")
    if decision.get("tickets"):
        print("🎫 כרטיסים להעתקה:")
        for t in decision["tickets"]:
            print(f"   • {t['type']} ({t['cost']} ₪): {t['cards']}")
    print("==================================================================")


if __name__ == "__main__":
    main()
