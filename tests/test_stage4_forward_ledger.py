#!/usr/bin/env python3
"""Unit tests for Stage 4 Holdout evaluation & Forward Ledger immutability."""
import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from scripts.stage4_evaluation_and_forward_ledger import (
    record_prematch_forecasts,
    settle_forward_ledger,
)


class TestStage4ForwardLedger(unittest.TestCase):
    def test_prematch_only_and_immutable_settlement(self):
        with tempfile.TemporaryDirectory() as tmp:
            now = datetime(2026, 11, 16, 12, 0, tzinfo=timezone.utc)
            future_iso = (now + timedelta(hours=4)).isoformat()
            past_iso = (now - timedelta(hours=1)).isoformat()

            matches_path = os.path.join(tmp, "matches.json")
            results_path = os.path.join(tmp, "results.json")
            ledger_path = os.path.join(tmp, "forward_ledger.jsonl")
            settle_path = os.path.join(tmp, "forward_settlements.jsonl")

            with open(matches_path, "w", encoding="utf-8") as f:
                json.dump([
                    {"matchId": "espn:match:1", "state": "pre", "completed": False, "eventTimeUtc": future_iso, "homeTeam": "A", "awayTeam": "B", "homePpg": 2.0, "awayPpg": 1.0},
                    {"matchId": "espn:match:2", "state": "pre", "completed": False, "eventTimeUtc": past_iso, "homeTeam": "C", "awayTeam": "D", "homePpg": 1.5, "awayPpg": 1.5},
                ], f)

            r1 = record_prematch_forecasts(matches_path=matches_path, ledger_path=ledger_path, now_utc=now)
            self.assertEqual(r1["recorded"], 1)
            self.assertEqual(r1["skippedStarted"], 1)

            # Second call must NOT duplicate or overwrite match:1
            r2 = record_prematch_forecasts(matches_path=matches_path, ledger_path=ledger_path, now_utc=now)
            self.assertEqual(r2["recorded"], 0)
            self.assertEqual(r2["skippedExisting"], 1)

            with open(ledger_path, "r", encoding="utf-8") as f:
                ledger_before = f.read()

            # Settle match:1 with 90m result
            with open(results_path, "w", encoding="utf-8") as f:
                json.dump([
                    {"matchId": "espn:match:1", "state": "post", "isRegularTime90m": True, "actualOutcome": "1", "actualScore": "2:0"}
                ], f)

            s1 = settle_forward_ledger(ledger_path=ledger_path, results_path=results_path, settlements_path=settle_path)
            self.assertEqual(s1["settled"], 1)

            with open(ledger_path, "r", encoding="utf-8") as f:
                ledger_after = f.read()
            # Ledger MUST remain byte-for-byte unchanged
            self.assertEqual(ledger_before, ledger_after)


if __name__ == "__main__":
    unittest.main(verbosity=2)
