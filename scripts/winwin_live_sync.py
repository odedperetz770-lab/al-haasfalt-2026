#!/usr/bin/env python3
"""
Legacy entrypoint wrapper -> delegates directly to scripts/winner_pipeline.py
so there are NEVER two competing pipelines overwriting data.json.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from winner_pipeline import convert_odds_by_declared_format, run_pipeline


def normalize_to_decimal_odds(raw_val, declared_format="american"):
    return convert_odds_by_declared_format(raw_val, declared_format)


if __name__ == "__main__":
    res = run_pipeline()
    print(json.dumps(res, ensure_ascii=False, indent=2))
