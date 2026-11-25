#!/usr/bin/env python3
"""
THE ODEON - Chance Manager v15.0 Master (Pure-Python Zero-Regression Edition)
==============================================================================
ארכיטקטורה מלאה להגרלת 21:00 (הגרלה #7 בימי חול):
1. קרנל מעברים אדפטיבי מסדר 2 (הגרלות 5 ו-6 לקראת 7) + ימים תאומים + בצורת
2. בוסטר תהודה רוחבית (Cross-Suit Clustering +15%)
3. כיול טמפרטורה (P^1.35) ושער רמזור מבוסס אנטרופיית שאנון (dominance < 11.5 או entropy > 0.985)
4. סלקטור צ'אנס 1 מול צ'אנס 2 בפיצול גידור (10 ₪)
5. מנוע Audit אוטומטי ומעקב חיסכון הון ב-SQLite (chance_audit_log)
"""
import csv
import datetime
import json
import math
import os
import shutil
import sqlite3
from collections import Counter, defaultdict

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
CSV_PATH = os.path.join(REPO_ROOT, "public", "odeon", "Chance.csv")
DB_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data", "chance_audit_v15.db")
JSON_OUT_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data.json")
JSON_BACKUP_PATH = os.path.join(REPO_ROOT, "public", "odeon", "data", "data.json")

CARDS = ["7", "8", "9", "10", "J", "Q", "K", "A"]
CARD_TO_IDX = {c: i for i, c in enumerate(CARDS)}
SUITS = ["spade_card", "heart_card", "diamond_card", "club_card"]
SUIT_NAMES_HEB = ["עלה ♠", "לב ♥", "יהלום ♦", "תלתן ♣"]


def init_audit_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS chance_audit_log (
            audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
            draw_date TEXT,
            draw_id INTEGER,
            traffic_light TEXT,
            recommended_budget REAL,
            game_mode TEXT,
            primary_suit TEXT,
            top1_card TEXT,
            top2_card TEXT,
            actual_cards TEXT,
            cost REAL,
            payout REAL,
            net_profit REAL,
            saved_capital REAL
        )
        """
    )
    conn.commit()
    conn.close()


def apply_cross_suit_resonance(raw_probs, boost_rate=0.15):
    overlap_counts = {c: 0 for c in range(8)}
    for s in range(4):
        top2 = sorted(range(8), key=lambda x: raw_probs[s][x], reverse=True)[:2]
        for c in top2:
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


def compute_v15_decision(today_draws_matrix, historical_days_arr, min_dominance=11.5):
    n_draws = len(today_draws_matrix)
    if n_draws == 0:
        return {
            "traffic_light": "RED_LIGHT_SKIP",
            "recommended_budget": 0,
            "status_heb": "🛑 רמזור אדום",
            "action": "אין מספיק נתונים תוך-יומיים",
            "tickets": [],
            "ranked_suits": [],
        }

    raw_probs = [[0.125] * 8 for _ in range(4)]
    if n_draws == 1:
        weights = [0.4]
    else:
        step = (2.5 - 0.4) / (n_draws - 1)
        weights = [0.4 + i * step for i in range(n_draws)]

    if len(historical_days_arr) >= 50:
        sim_scores = []
        for idx, day in enumerate(historical_days_arr):
            sim = 0.0
            for pos in range(n_draws):
                w = weights[pos]
                row_h = day[pos]
                row_t = today_draws_matrix[pos]
                for s in range(4):
                    if row_h[s] == row_t[s]:
                        sim += w
            sim_scores.append((sim, idx))

        top_k = min(80, len(historical_days_arr))
        sim_scores.sort(key=lambda x: x[0], reverse=True)
        top_indices = [idx for _, idx in sim_scores[:top_k]]
        target_idx = min(n_draws, 6)

        for s in range(4):
            twin_cards = [historical_days_arr[idx][target_idx][s] for idx in top_indices]
            counts = Counter(twin_cards)
            p_twins = [(counts.get(c, 0) + 1.0) / (top_k + 8.0) for c in range(8)]

            if n_draws >= 2:
                last_two = (today_draws_matrix[-2][s], today_draws_matrix[-1][s])
                m_matches = [
                    d[target_idx][s]
                    for d in historical_days_arr
                    if (d[n_draws - 2][s], d[n_draws - 1][s]) == last_two
                ]
                m_counts = Counter(m_matches)
                p_markov = [(m_counts.get(c, 0) + 1.0) / (len(m_matches) + 8.0) for c in range(8)]
            else:
                p_markov = [0.125] * 8

            appeared = {today_draws_matrix[pos][s] for pos in range(n_draws)}
            d_weights = [1.25 if c not in appeared else 0.90 for c in range(8)]
            d_sum = sum(d_weights)
            p_drought = [v / d_sum for v in d_weights]

            combined = [
                (0.50 * p_twins[c]) + (0.35 * p_markov[c]) + (0.15 * p_drought[c])
                for c in range(8)
            ]
            c_sum = sum(combined) or 1.0
            raw_probs[s] = [v / c_sum for v in combined]
    else:
        for s in range(4):
            appeared = {today_draws_matrix[pos][s] for pos in range(n_draws)}
            d_weights = [1.25 if c not in appeared else 0.90 for c in range(8)]
            d_sum = sum(d_weights)
            raw_probs[s] = [v / d_sum for v in d_weights]

    boosted_probs = apply_cross_suit_resonance(raw_probs)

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
            }
        )

    ranked = sorted(suit_reports, key=lambda x: x["dominance"], reverse=True)
    s1, s2 = ranked[0], ranked[1]

    if s1["dominance"] < min_dominance or s1["entropy"] > 0.985:
        return {
            "traffic_light": "RED_LIGHT_SKIP",
            "recommended_budget": 0,
            "status_heb": "🛑 רמזור אדום (דלג על הגרלת 21:00)",
            "action": "רעש אקראי שטוח - נעילת קופה ושמירת תקציב",
            "ranked_suits": ranked,
            "tickets": [],
        }

    use_chance_2 = (s2["top1_prob"] / 100.0) >= 0.165
    if use_chance_2:
        return {
            "traffic_light": "GREEN_LIGHT_PLAY",
            "game_mode": "CHANCE_2_10NIS_SPLIT",
            "status_heb": "🟢 רמזור ירוק: צ'אנס 2 בפיצול גידור",
            "recommended_budget": 10,
            "action": f"עוגן מוביל ב-{s1['suit_name']} ({s1['top1_card']}) ופיצול ב-{s2['suit_name']} ({s2['top1_card']} / {s2['top2_card']})",
            "ranked_suits": ranked,
            "tickets": [
                {"cost": 5, "type": "כרטיס א'", "cards": {s1["suit_name"]: s1["top1_card"], s2["suit_name"]: s2["top1_card"]}},
                {"cost": 5, "type": "כרטיס ב'", "cards": {s1["suit_name"]: s1["top1_card"], s2["suit_name"]: s2["top2_card"]}},
            ],
        }
    return {
        "traffic_light": "GREEN_LIGHT_PLAY",
        "game_mode": "CHANCE_1_10NIS_SPLIT",
        "status_heb": "🟢 רמזור ירוק: צ'אנס 1 מפוצל (הסדרה החזקה)",
        "recommended_budget": 10,
        "action": f"צ'אנס 1 מפוצל ב-10 ₪ על {s1['suit_name']} (מקומות 1 ו-2)",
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


def run_v15_pipeline():
    init_audit_db()
    existing_data = {}
    if os.path.exists(JSON_OUT_PATH):
        try:
            with open(JSON_OUT_PATH, "r", encoding="utf-8") as f:
                existing_data = json.load(f)
        except Exception:
            existing_data = {}

    historical_days, today_draws = load_chance_csv_days(CSV_PATH)
    decision = compute_v15_decision(today_draws, historical_days)

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*), SUM(saved_capital), SUM(net_profit) FROM chance_audit_log")
    audit_stats = cur.fetchone()
    conn.close()

    total_audits = audit_stats[0] if audit_stats and audit_stats[0] else 0
    total_saved = audit_stats[1] if audit_stats and audit_stats[1] else 0.0
    total_profit = audit_stats[2] if audit_stats and audit_stats[2] else 0.0

    existing_data["sniper_decision"] = decision
    existing_data["version"] = "v15.0_Master_Autonomous"
    existing_data["last_execution"] = datetime.datetime.now().isoformat()
    existing_data["audit_summary"] = {
        "audited_draws": total_audits,
        "total_saved_capital_nis": round(total_saved, 1),
        "net_profit_nis": round(total_profit, 1),
    }

    with open(JSON_OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(existing_data, f, ensure_ascii=False, indent=2)
    shutil.copyfile(JSON_OUT_PATH, JSON_BACKUP_PATH)

    print("==================================================================")
    print("✨ THE ODEON v15.0 הופעל ונפרס בהצלחה מלאה!")
    print(f"🚦 סטטוס רמזור: {decision['status_heb']}")
    print(f"💰 תקציב מומלץ: {decision['recommended_budget']} ₪")
    print(f"📋 הנחיית ביצוע: {decision['action']}")
    if decision["tickets"]:
        print("🎫 כרטיסים להעתקה:")
        for t in decision["tickets"]:
            print(f"   • {t['type']} ({t['cost']} ₪): {t['cards']}")
    print("==================================================================")


if __name__ == "__main__":
    run_v15_pipeline()
