#!/usr/bin/env python3
"""
ODEON SNIPER - Module 1: Data Loader & Historical Tensor Mapper
===============================================================
Maps historical Mifal HaPais Chance draws into a strict 3D tensor:
    Shape: (N_days, 8_draws, 4_suits)
    Suits (0..3): 0 = עלה ♠ (Spades), 1 = לב ♥ (Hearts), 2 = יהלום ♦ (Diamonds), 3 = תלתן ♣ (Clubs)
    Cards (0..7): 0='7', 1='8', 2='9', 3='10', 4='J', 5='Q', 6='K', 7='A'

Each training sample consists of:
    - Draws 0..6 (1st to 7th draws): The 7 input preceding draws of the session/day
    - Draw 7 (8th draw): The target draw to predict ("ההגרלה ה-8")
Filters partial days/sequences so only full sequences of 7 preceding draws + the 8th target draw are used.
Exports cached numpy tensor to public/odeon/data/processed_days.npy.
"""

import os
import sys
import csv
import json
from datetime import datetime
from collections import defaultdict
import numpy as np

# Strict mapping definitions
SUITS_MAP = [
    {"index": 0, "name": "עלה", "symbol": "♠", "col_idx": 5},     # עלה (Spades)
    {"index": 1, "name": "לב", "symbol": "♥", "col_idx": 4},      # לב (Hearts)
    {"index": 2, "name": "יהלום", "symbol": "♦", "col_idx": 3},   # יהלום (Diamonds)
    {"index": 3, "name": "תלתן", "symbol": "♣", "col_idx": 2},    # תלתן (Clubs)
]

CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A']
CARD_TO_IDX = {c: i for i, c in enumerate(CARDS)}
IDX_TO_CARD = {i: c for i, c in enumerate(CARDS)}
VALID_CARDS = set(CARDS)


def parse_card(val):
    """Normalizes and validates a card string."""
    if not val:
        return None
    val_clean = str(val).strip().upper()
    return val_clean if val_clean in VALID_CARDS else None


def load_chance_history(csv_path=None):
    """
    Loads raw draws from Chance.csv.
    Default locations checked:
    1. Specified csv_path
    2. public/odeon/Chance.csv
    3. public/Chance.csv
    4. Chance.csv
    """
    paths_to_check = [csv_path] if csv_path else [
        os.path.join("public", "odeon", "Chance.csv"),
        os.path.join("public", "Chance.csv"),
        "Chance.csv",
        os.path.join("..", "public", "odeon", "Chance.csv")
    ]

    resolved_path = None
    for p in paths_to_check:
        if p and os.path.exists(p):
            resolved_path = p
            break

    if not resolved_path:
        raise FileNotFoundError(f"Could not locate Chance.csv in paths: {paths_to_check}")

    records = []
    encodings = ['utf-8', 'utf-8-sig', 'cp1255', 'iso-8859-8']
    
    for enc in encodings:
        try:
            with open(resolved_path, mode='r', encoding=enc, errors='ignore') as f:
                reader = csv.reader(f)
                header = next(reader, None)
                for row in reader:
                    if len(row) < 6:
                        continue
                    date_str = row[0].strip()
                    draw_id_str = row[1].strip()
                    if not draw_id_str.isdigit():
                        continue

                    # Raw columns in Chance.csv:
                    # row[2] = Clubs (תלתן ♣) -> suit index 3
                    # row[3] = Diamonds (יהלום ♦) -> suit index 2
                    # row[4] = Hearts (לב ♥) -> suit index 1
                    # row[5] = Spades (עלה ♠) -> suit index 0
                    c_clubs = parse_card(row[2])
                    c_diamonds = parse_card(row[3])
                    c_hearts = parse_card(row[4])
                    c_spades = parse_card(row[5])

                    if c_spades and c_hearts and c_diamonds and c_clubs:
                        card_indices = [
                            CARD_TO_IDX[c_spades],
                            CARD_TO_IDX[c_hearts],
                            CARD_TO_IDX[c_diamonds],
                            CARD_TO_IDX[c_clubs]
                        ]
                        records.append({
                            "date": date_str,
                            "draw_id": int(draw_id_str),
                            "suits": card_indices,
                            "raw_cards": [c_spades, c_hearts, c_diamonds, c_clubs]
                        })
            if records:
                break
        except Exception:
            continue

    if not records:
        raise ValueError(f"Failed to load any valid Chance records from {resolved_path}")

    # Sort strictly chronological by draw_id ascending
    records.sort(key=lambda r: r["draw_id"])
    return records, resolved_path


def build_processed_days_tensor(records, output_npy_path=None):
    """
    Constructs the (N_days, 8, 4) tensor.
    Each sample represents 7 preceding draws (draws 0..6) + the 8th target draw (draw 7).
    
    We build samples using full days that have 7 draws, followed by the next chronological draw (draw 8).
    Also supports days that historically had 8 draws directly.
    """
    # Create index lookup for fast sequential access
    n_records = len(records)
    record_by_id = {r["draw_id"]: idx for idx, r in enumerate(records)}

    # Group by date
    days_dict = defaultdict(list)
    for r in records:
        days_dict[r["date"]].append(r)

    processed_days = []
    dates_list = []
    day_draw_ids = []

    # Get chronological unique dates
    seen_dates = []
    for r in records:
        if r["date"] not in seen_dates:
            seen_dates.append(r["date"])

    for d in seen_dates:
        d_records = days_dict[d]
        d_records.sort(key=lambda x: x["draw_id"])

        # Case 1: Day has 8 or more draws directly
        if len(d_records) >= 8:
            day_8 = d_records[:8]
            day_matrix = [item["suits"] for item in day_8]
            processed_days.append(day_matrix)
            dates_list.append(d)
            day_draw_ids.append([item["draw_id"] for item in day_8])
        # Case 2: Standard full day with 7 draws + the 8th target draw that immediately followed
        elif len(d_records) == 7:
            last_draw_id = d_records[-1]["draw_id"]
            last_idx = record_by_id.get(last_draw_id)
            if last_idx is not None and last_idx + 1 < n_records:
                target_8th_draw = records[last_idx + 1]
                day_8 = d_records + [target_8th_draw]
                day_matrix = [item["suits"] for item in day_8]
                processed_days.append(day_matrix)
                dates_list.append(d)
                day_draw_ids.append([item["draw_id"] for item in day_8])

    days_tensor = np.array(processed_days, dtype=np.int8)

    if output_npy_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_npy_path)), exist_ok=True)
        np.save(output_npy_path, days_tensor)
        meta_path = output_npy_path.replace(".npy", "_meta.json")
        with open(meta_path, "w", encoding="utf-8") as mf:
            json.dump({
                "n_days": len(processed_days),
                "shape": list(days_tensor.shape),
                "date_range": [dates_list[0], dates_list[-1]] if dates_list else [],
                "suits": ["עלה ♠", "לב ♥", "יהלום ♦", "תלתן ♣"],
                "cards": CARDS
            }, mf, ensure_ascii=False, indent=2)

    return days_tensor, dates_list, day_draw_ids


def get_or_create_processed_days(csv_path=None, cache_npy_path=None, force_rebuild=False):
    """
    Loads processed_days.npy if valid, else rebuilds it.
    """
    default_cache = os.path.join("public", "odeon", "data", "processed_days.npy")
    target_cache = cache_npy_path or default_cache

    if not force_rebuild and os.path.exists(target_cache):
        try:
            tensor = np.load(target_cache)
            if tensor.ndim == 3 and tensor.shape[1] == 8 and tensor.shape[2] == 4 and tensor.shape[0] > 0:
                return tensor
        except Exception:
            pass

    records, _ = load_chance_history(csv_path)
    days_tensor, _, _ = build_processed_days_tensor(records, output_npy_path=target_cache)
    return days_tensor


def sync_today_draws(csv_path=None, target_date=None):
    """
    Daily sync function:
    Extracts the 7 preceding draws of today (or target_date) as a matrix (7, 4).
    Returns:
        today_matrix: np.ndarray of shape (7, 4) with card indices 0..7
        meta: dict containing date, draw numbers, text representations
    """
    records, resolved_csv = load_chance_history(csv_path)
    days_dict = defaultdict(list)
    for r in records:
        days_dict[r["date"]].append(r)

    # Determine date
    date_to_use = target_date if target_date else records[-1]["date"]
    today_records = days_dict.get(date_to_use, [])
    today_records.sort(key=lambda x: x["draw_id"])

    # If today has < 7 draws in Chance.csv, check latest-draws.json
    if len(today_records) < 7:
        latest_json_path = os.path.join("public", "odeon", "data", "latest-draws.json")
        if os.path.exists(latest_json_path):
            try:
                with open(latest_json_path, "r", encoding="utf-8") as jf:
                    data = json.load(jf)
                    draws = data.get("draws", [])
                    for d in draws:
                        d_date = d.get("date")
                        if d_date == date_to_use or not date_to_use:
                            cards = d.get("cards", [])
                            draw_id = d.get("draw_id") or d.get("draw_num")
                            if len(cards) >= 4 and all(c in VALID_CARDS for c in cards):
                                if not any(r["draw_id"] == int(draw_id) for r in today_records):
                                    today_records.append({
                                        "date": d_date,
                                        "draw_id": int(draw_id),
                                        "suits": [
                                            CARD_TO_IDX[cards[3]], # Spades
                                            CARD_TO_IDX[cards[2]], # Hearts
                                            CARD_TO_IDX[cards[1]], # Diamonds
                                            CARD_TO_IDX[cards[0]]  # Clubs
                                        ],
                                        "raw_cards": [cards[3], cards[2], cards[1], cards[0]]
                                    })
                    today_records.sort(key=lambda x: x["draw_id"])
            except Exception:
                pass

    available_draws = today_records[:7]
    matrix = np.zeros((7, 4), dtype=np.int8)
    for i, draw in enumerate(available_draws):
        matrix[i] = draw["suits"]

    return matrix, {
        "date": date_to_use,
        "num_draws_found": len(available_draws),
        "draw_ids": [d["draw_id"] for d in available_draws],
        "draw_details": [
            {
                "draw_id": d["draw_id"],
                "spades": d["raw_cards"][0],
                "hearts": d["raw_cards"][1],
                "diamonds": d["raw_cards"][2],
                "clubs": d["raw_cards"][3]
            } for d in available_draws
        ]
    }


if __name__ == "__main__":
    print("=== Testing ODEON SNIPER Data Loader ===")
    records, csv_file = load_chance_history()
    print(f"Loaded {len(records)} raw draws from {csv_file}")
    
    tensor, dates, draw_ids = build_processed_days_tensor(
        records,
        output_npy_path=os.path.join("public", "odeon", "data", "processed_days.npy")
    )
    print(f"Processed days tensor shape: {tensor.shape} (N_days={tensor.shape[0]}, 8 draws, 4 suits)")
    if len(dates) > 0:
        print(f"Date range: {dates[0]} -> {dates[-1]}")
    
    today_mat, today_meta = sync_today_draws()
    print(f"Today sync ({today_meta['date']}): {today_meta['num_draws_found']} draws found.")
    print("Today 7-draws matrix (7, 4):")
    print(today_mat)
    print("=== Module 1 Test Complete ===")
