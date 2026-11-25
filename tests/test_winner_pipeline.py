#!/usr/bin/env python3
"""Unit & integration tests on isolated temp copies for Stage 2 winner_pipeline."""
import json
import os
import tempfile
import unittest

from scripts.winner_pipeline import (
    convert_odds_by_declared_format,
    run_pipeline,
    verify_snapshot_referential_integrity,
)


def make_espn_event(eid, home="Arsenal", away="Chelsea", h_odds="-125", d_odds="235", a_odds="350", date="2026-11-17T19:00Z"):
    return {
        "id": str(eid),
        "date": date,
        "competitions": [
            {
                "status": {"type": {"state": "pre", "name": "STATUS_SCHEDULED", "completed": False}},
                "competitors": [
                    {"homeAway": "home", "team": {"id": "1", "shortDisplayName": home}, "records": [{"type": "total", "summary": "7-2-1"}], "form": "WWDWW"},
                    {"homeAway": "away", "team": {"id": "2", "shortDisplayName": away}, "records": [{"type": "total", "summary": "5-3-2"}], "form": "WDWLW"},
                ],
                "odds": [
                    {
                        "provider": {"name": "DraftKings"},
                        "moneyline": {
                            "home": {"close": {"odds": h_odds}, "open": {"odds": h_odds}},
                            "draw": {"close": {"odds": d_odds}, "open": {"odds": d_odds}},
                            "away": {"close": {"odds": a_odds}, "open": {"odds": a_odds}},
                        },
                    }
                ],
            }
        ],
    }


class TestWinnerPipelineStage2(unittest.TestCase):
    def test_declared_format_odds_conversion(self):
        # Required edge cases: +100, -100, 2.15, 0, missing, invalid, unknown format
        self.assertEqual(convert_odds_by_declared_format("+100", "american"), 2.0)
        self.assertEqual(convert_odds_by_declared_format(100, "american"), 2.0)
        self.assertEqual(convert_odds_by_declared_format("-100", "american"), 2.0)
        self.assertEqual(convert_odds_by_declared_format(-125, "american"), 1.8)
        self.assertEqual(convert_odds_by_declared_format(2.15, "decimal"), 2.15)
        self.assertIsNone(convert_odds_by_declared_format(0, "american"))
        self.assertIsNone(convert_odds_by_declared_format(0, "decimal"))
        self.assertIsNone(convert_odds_by_declared_format(None, "american"))
        self.assertIsNone(convert_odds_by_declared_format("bad_value", "american"))
        self.assertIsNone(convert_odds_by_declared_format(-50, "american"))
        # Undecided/unknown format must NEVER enter analysis
        self.assertIsNone(convert_odds_by_declared_format(2.15, "unknown"))
        self.assertIsNone(convert_odds_by_declared_format(-125, None))

    def test_reingestion_snapshots_no_overwrite_and_dedup(self):
        with tempfile.TemporaryDirectory() as tmp:
            pdir = os.path.join(tmp, "pipe")
            out_m = os.path.join(tmp, "data.json")
            out_s = os.path.join(tmp, "sub", "data.json")
            ev = make_espn_event("9001", h_odds="-125")

            r1 = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=out_s,
                leagues=[("eng.1", "Premier League")],
                fetcher=lambda u: (200, {"events": [ev, ev]}),  # duplicate event in same feed
            )
            self.assertTrue(r1["ok"])
            self.assertEqual(r1["matches"], 1)
            self.assertEqual(r1["health"]["ingestionSuccess"]["duplicatesSkipped"], 1)
            self.assertEqual(r1["health"]["ingestionSuccess"]["snapshotsAppended"], 3)

            # Re-ingest same odds -> 0 new snapshots
            r2 = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=out_s,
                leagues=[("eng.1", "Premier League")],
                fetcher=lambda u: (200, {"events": [ev]}),
            )
            self.assertEqual(r2["health"]["ingestionSuccess"]["snapshotsAppended"], 0)

            # Re-ingest changed home odds -> appends new snapshot WITHOUT overwriting old one
            ev_changed = make_espn_event("9001", h_odds="-150")
            r3 = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=out_s,
                leagues=[("eng.1", "Premier League")],
                fetcher=lambda u: (200, {"events": [ev_changed]}),
            )
            self.assertEqual(r3["health"]["ingestionSuccess"]["snapshotsAppended"], 1)
            with open(os.path.join(pdir, "processed", "odds_snapshots.jsonl"), "r", encoding="utf-8") as f:
                lines = [json.loads(x) for x in f if x.strip()]
            self.assertEqual(len(lines), 4)
            self.assertEqual(lines[0]["rawValue"], "-125")
            self.assertEqual(lines[-1]["rawValue"], "-150")

    def test_source_failure_preserves_good_data_and_marks_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            pdir = os.path.join(tmp, "pipe")
            out_m = os.path.join(tmp, "data.json")
            ev = make_espn_event("9002")

            r_ok = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=None,
                leagues=[("eng.1", "Premier League")],
                fetcher=lambda u: (200, {"events": [ev]}),
            )
            self.assertTrue(r_ok["ok"])

            # Simulate schema break / source failure
            def broken_fetcher(u):
                return 500, {"unexpected": "schema"}

            r_fail = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=None,
                leagues=[("eng.1", "Premier League")],
                fetcher=broken_fetcher,
            )
            self.assertFalse(r_fail["ok"])
            self.assertEqual(r_fail["status"], "FAILED_PRESERVED_STALE")
            self.assertEqual(r_fail["health"]["sourceAvailability"]["espn"], "DOWN")
            self.assertEqual(r_fail["health"]["ingestionSuccess"]["status"], "FAILED")
            self.assertFalse(r_fail["health"]["analysisReadiness"]["readyForResearch"])

            with open(out_m, "r", encoding="utf-8") as f:
                saved = json.load(f)
            self.assertTrue(saved["isStale"])
            self.assertEqual(len(saved["matches"]), 1)

    def test_ambiguous_identity_stopped_in_queue(self):
        with tempfile.TemporaryDirectory() as tmp:
            pdir = os.path.join(tmp, "pipe")
            out_m = os.path.join(tmp, "data.json")
            ev_good = make_espn_event("9003", home="Arsenal", away="Chelsea")
            ev_women = make_espn_event("9004", home="Arsenal Women", away="Chelsea Women")

            r1 = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=None,
                leagues=[("eng.1", "Premier League")],
                fetcher=lambda u: (200, {"events": [ev_good, ev_women]}),
            )
            self.assertEqual(r1["matches"], 1)
            self.assertEqual(r1["health"]["ingestionSuccess"]["ambiguousStopped"], 1)

            # Now swap home/away for existing match 9003 -> must be stopped as ambiguous!
            ev_swapped = make_espn_event("9003", home="Chelsea", away="Arsenal")
            r3 = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=None,
                leagues=[("eng.1", "Premier League")],
                fetcher=lambda u: (200, {"events": [ev_swapped]}),
            )
            self.assertEqual(r3["status"], "FAILED_PRESERVED_STALE")
            with open(os.path.join(pdir, "processed", "ambiguous_queue.json"), "r", encoding="utf-8") as f:
                amb = json.load(f)
            self.assertEqual(amb[0]["reason"], "home_away_swapped")

    def test_extra_time_and_penalties_excluded_from_90m_calibration(self):
        with tempfile.TemporaryDirectory() as tmp:
            pdir = os.path.join(tmp, "pipe")
            out_m = os.path.join(tmp, "data.json")
            ev_aet = make_espn_event("9010", home="Spain", away="Italy")
            ev_aet["competitions"][0]["status"]["type"] = {
                "state": "post", "name": "STATUS_FINAL_AET", "completed": True, "shortDetail": "AET"
            }
            ev_aet["competitions"][0]["competitors"][0]["score"] = "2"
            ev_aet["competitions"][0]["competitors"][1]["score"] = "1"

            ev_ft = make_espn_event("9011", home="France", away="Germany")
            ev_ft["competitions"][0]["status"]["type"] = {
                "state": "post", "name": "STATUS_FULL_TIME", "completed": True, "shortDetail": "FT"
            }
            ev_ft["competitions"][0]["competitors"][0]["score"] = "1"
            ev_ft["competitions"][0]["competitors"][1]["score"] = "0"

            r = run_pipeline(
                pipeline_dir=pdir, out_main=out_m, out_sub=None,
                leagues=[("uefa.nations", "UEFA Nations League")],
                fetcher=lambda u: (200, {"events": [ev_aet, ev_ft]}),
            )
            self.assertTrue(r["ok"])
            with open(os.path.join(pdir, "processed", "results.json"), "r", encoding="utf-8") as f:
                res_list = json.load(f)
            by_id = {x["matchId"]: x for x in res_list}
            aet_row = by_id["espn:match:9010"]
            self.assertFalse(aet_row["isRegularTime90m"])
            self.assertTrue(aet_row["excludeFrom90mCalibration"])
            self.assertIsNone(aet_row["actualOutcome"])

            ft_row = by_id["espn:match:9011"]
            self.assertTrue(ft_row["isRegularTime90m"])
            self.assertFalse(ft_row["excludeFrom90mCalibration"])
            self.assertEqual(ft_row["actualOutcome"], "1")

            # Verify snapshot referential integrity (0 orphans)
            with open(os.path.join(pdir, "processed", "matches.json"), "r", encoding="utf-8") as f:
                m_list = json.load(f)
            integ = verify_snapshot_referential_integrity(os.path.join(pdir, "processed", "odds_snapshots.jsonl"), m_list)
            self.assertEqual(integ["orphanCount"], 0)
            self.assertGreater(integ["totalSnapshots"], 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
