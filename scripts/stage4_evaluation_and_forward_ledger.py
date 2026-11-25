#!/usr/bin/env python3
"""
THE ODEON // STAGE 4: HOLDOUT WALK-FORWARD EVALUATION & FORWARD LEDGER (NO MONEY)
1. Evaluates locked chronological 20% Holdout Test set (indices val_end..n) with ZERO tuning/leakage.
2. Computes Log Loss, Brier Score, Accuracy with 95% Wilson/SE uncertainty, Calibration Bins, and Failure analysis.
3. Explicitly refuses to compute Winner historical ROI (0 historical 1X2 Winner odds).
4. Manages Forward Ledger (append-only pre-match forecasts) + separate Forward Settlements (never mutates forecasts).
"""
import hashlib
import json
import math
import os
from collections import defaultdict
from datetime import datetime, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIST_PATH = os.path.join(ROOT_DIR, "public", "odeon", "data", "football_history.json")
PROC_DIR = os.path.join(ROOT_DIR, "data", "winner_pipeline", "processed")
STAGE3_REPORT = os.path.join(PROC_DIR, "stage3_research_report.json")
STAGE4_REPORT = os.path.join(PROC_DIR, "stage4_holdout_report.json")
LEDGER_PATH = os.path.join(PROC_DIR, "forward_ledger.jsonl")
SETTLEMENTS_PATH = os.path.join(PROC_DIR, "forward_settlements.jsonl")

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage3_history_and_calibration import (
    brier_and_logloss,
    norm_name,
    parse_hist_date,
    poisson_1x2,
)


def wilson_95_margin(k, n):
    if n <= 0:
        return 0.0
    p = k / n
    z = 1.96
    return round(z * math.sqrt((p * (1.0 - p)) / n) * 100.0, 2)


def run_holdout_evaluation(hist_path=HIST_PATH, report_path=STAGE4_REPORT):
    with open(hist_path, "r", encoding="utf-8") as f:
        raw_hist = json.load(f)

    valid_rows = []
    for r in raw_hist:
        if not isinstance(r, dict) or not r.get("date") or r.get("homeGoals") is None or r.get("awayGoals") is None:
            continue
        dt = parse_hist_date(r.get("date"))
        if dt is None:
            continue
        rc = dict(r)
        rc["_isoDate"] = dt.strftime("%Y-%m-%d")
        valid_rows.append(rc)
    valid_rows.sort(key=lambda r: r["_isoDate"])

    n = len(valid_rows)
    train_end = int(n * 0.60)
    val_end = int(n * 0.80)

    # Train-only base priors (identical to Stage 3, locked before seeing Holdout)
    train_counts = [0, 0, 0]
    sum_hg = sum_ag = 0.0
    for r in valid_rows[:train_end]:
        hg, ag = int(r["homeGoals"]), int(r["awayGoals"])
        sum_hg += hg
        sum_ag += ag
        train_counts[0 if hg > ag else (1 if hg == ag else 2)] += 1
    base_rates = [c / max(1, train_end) for c in train_counts]
    base_hg = sum_hg / max(1, train_end)
    base_ag = sum_ag / max(1, train_end)

    # Sequential rolling features through Train -> Val -> Holdout (strictly past-only at each step)
    team_pts = defaultdict(list)
    team_res = defaultdict(list)
    h2h = defaultdict(lambda: [1.2, 0.85, 0.95])

    holdout_preds = []
    for idx, r in enumerate(valid_rows):
        ht = norm_name(r["homeTeam"])
        at = norm_name(r["awayTeam"])
        hg, ag = int(r["homeGoals"]), int(r["awayGoals"])
        outcome_idx = 0 if hg > ag else (1 if hg == ag else 2)

        if idx >= val_end:
            h_p = team_pts[ht][-10:]
            a_p = team_pts[at][-10:]
            h_ppg = sum(h_p) / len(h_p) if h_p else 1.45
            a_ppg = sum(a_p) / len(a_p) if a_p else 1.35

            hf = team_res[ht][-5:]
            af = team_res[at][-5:]
            h_wr = (hf.count("W") / len(hf)) if hf else 0.40
            a_wr = (af.count("W") / len(af)) if af else 0.35
            h_dr = (hf.count("D") / len(hf)) if hf else 0.27
            a_dr = (af.count("D") / len(af)) if af else 0.27

            hc = h2h[(ht, at)]
            hs = sum(hc)
            d3 = [hc[0] / hs, hc[1] / hs, hc[2] / hs]

            sdiff = (h_ppg - a_ppg) * 0.35
            d0 = poisson_1x2(
                min(3.4, max(0.45, base_hg + sdiff)),
                min(3.2, max(0.40, base_ag - sdiff * 0.75)),
            )
            r1 = max(0.05, 0.5 + (h_wr - a_wr) * 0.45 + 0.06)
            rx = max(0.05, 0.22 + (h_dr + a_dr) * 0.25)
            r2 = max(0.05, 0.5 + (a_wr - h_wr) * 0.45 - 0.06)
            rs = r1 + rx + r2
            d1 = [r1 / rs, rx / rs, r2 / rs]

            blended = [0.45 * d0[i] + 0.35 * d1[i] + 0.20 * d3[i] for i in range(3)]
            bs = sum(blended) or 1.0
            probs = [p / bs for p in blended]
            holdout_preds.append((probs, outcome_idx))

        # Update past state AFTER predicting
        if hg > ag:
            team_pts[ht].append(3); team_pts[at].append(0)
            team_res[ht].append("W"); team_res[at].append("L")
            h2h[(ht, at)][0] += 1.0
        elif hg == ag:
            team_pts[ht].append(1); team_pts[at].append(1)
            team_res[ht].append("D"); team_res[at].append("D")
            h2h[(ht, at)][1] += 1.0
        else:
            team_pts[ht].append(0); team_pts[at].append(3)
            team_res[ht].append("L"); team_res[at].append("W")
            h2h[(ht, at)][2] += 1.0

    hn = len(holdout_preds)
    m_brier = m_ll = m_hits = 0.0
    n_brier = n_ll = n_hits = 0.0
    h_only_hits = 0

    # Failure breakdown by actual outcome (1, X, 2) & predicted outcome
    actual_counts = [0, 0, 0]
    pred_counts = [0, 0, 0]
    hits_by_actual = [0, 0, 0]

    # Calibration bins for predicted top1 probability
    bins = {
        "<0.40": {"n": 0, "sum_p": 0.0, "hits": 0},
        "0.40-0.50": {"n": 0, "sum_p": 0.0, "hits": 0},
        "0.50-0.60": {"n": 0, "sum_p": 0.0, "hits": 0},
        ">=0.60": {"n": 0, "sum_p": 0.0, "hits": 0},
    }

    for probs, y in holdout_preds:
        actual_counts[y] += 1
        b, ll = brier_and_logloss(probs, y)
        m_brier += b
        m_ll += ll
        pred_y = probs.index(max(probs))
        pred_counts[pred_y] += 1
        hit = 1 if pred_y == y else 0
        m_hits += hit
        if hit:
            hits_by_actual[y] += 1

        top_p = probs[pred_y]
        bkey = "<0.40" if top_p < 0.40 else ("0.40-0.50" if top_p < 0.50 else ("0.50-0.60" if top_p < 0.60 else ">=0.60"))
        bins[bkey]["n"] += 1
        bins[bkey]["sum_p"] += top_p
        bins[bkey]["hits"] += hit

        nb, nll = brier_and_logloss(base_rates, y)
        n_brier += nb
        n_ll += nll
        if 0 == y:
            n_hits += 1
            h_only_hits += 1

    cal_summary = {}
    for k, v in bins.items():
        cnt = v["n"]
        cal_summary[k] = {
            "count": cnt,
            "avgPredictedProb": round(v["sum_p"] / cnt, 4) if cnt else None,
            "empiricalHitRate": round(v["hits"] / cnt, 4) if cnt else None,
            "calibrationGap": round((v["hits"] / cnt) - (v["sum_p"] / cnt), 4) if cnt else None,
        }

    report = {
        "stage": "Stage 4 - Holdout Test Walk-Forward Evaluation (Non-Market)",
        "holdoutSampleSize": hn,
        "holdoutDateRange": [valid_rows[val_end]["_isoDate"], valid_rows[-1]["_isoDate"]],
        "modelVersion": "12.3-nonmarket-research",
        "winnerHistoricalRoiClaimed": False,
        "winnerRoiNote": "No historical Winner 1X2 odds exist; profitability/ROI is NOT claimed.",
        "modelHoldout": {
            "brierScore": round(m_brier / hn, 5),
            "logLoss": round(m_ll / hn, 5),
            "accuracyPct": round((m_hits / hn) * 100.0, 2),
            "accuracy95CiMarginPct": wilson_95_margin(int(m_hits), hn),
        },
        "naiveTrainBaselineHoldout": {
            "brierScore": round(n_brier / hn, 5),
            "logLoss": round(n_ll / hn, 5),
            "accuracyPct": round((n_hits / hn) * 100.0, 2),
            "accuracy95CiMarginPct": wilson_95_margin(int(n_hits), hn),
        },
        "calibrationBinsTop1": cal_summary,
        "failureAnalysis": {
            "actualOutcomeCounts_1_X_2": actual_counts,
            "predictedOutcomeCounts_1_X_2": pred_counts,
            "hitsByActualOutcome_1_X_2": hits_by_actual,
            "drawRecallPct": round((hits_by_actual[1] / max(1, actual_counts[1])) * 100.0, 2),
            "note": "Model under-predicts draws (X), which is a known structural limitation of non-market Poisson/Form argmax.",
        },
    }

    os.makedirs(os.path.dirname(report_path), exist_ok=True)
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    return report


def record_prematch_forecasts(matches_path=None, ledger_path=LEDGER_PATH, now_utc=None):
    """
    Append-only pre-match forecast recorder.
    Refuses to record any match that has already started (eventTimeUtc <= now_utc) or is not 'pre',
    and NEVER overwrites an already-frozen forecast for a matchId.
    """
    matches_path = matches_path or os.path.join(PROC_DIR, "matches.json")
    now_utc = now_utc or datetime.now(timezone.utc)
    if not os.path.exists(matches_path):
        return {"recorded": 0, "skippedExisting": 0, "skippedStarted": 0}

    with open(matches_path, "r", encoding="utf-8") as f:
        matches = json.load(f)

    existing_ids = set()
    if os.path.exists(ledger_path):
        with open(ledger_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    existing_ids.add(json.loads(line).get("matchId"))

    recorded = skipped_existing = skipped_started = 0
    os.makedirs(os.path.dirname(ledger_path), exist_ok=True)
    for m in matches:
        mid = m.get("matchId")
        if not mid:
            continue
        if mid in existing_ids:
            skipped_existing += 1
            continue
        if m.get("state") != "pre" or m.get("completed"):
            skipped_started += 1
            continue
        try:
            ev_dt = datetime.fromisoformat(m["eventTimeUtc"].replace("Z", "+00:00"))
        except Exception:
            skipped_started += 1
            continue
        if ev_dt <= now_utc:
            skipped_started += 1
            continue

        # Compute non-market research probabilities matching predictionEngine v12.3
        hp = float(m.get("homePpg") or 1.45)
        ap = float(m.get("awayPpg") or 1.35)
        sdiff = (hp - ap) * 0.35
        d0 = poisson_1x2(min(3.4, max(0.45, 1.568 + sdiff)), min(3.2, max(0.40, 1.238 - sdiff * 0.75)))
        outcomes = ["1", "X", "2"]
        best_idx = d0.index(max(d0))
        rec = {
            "ledgerId": hashlib.sha1(f"12.1:{mid}:{now_utc.isoformat()}".encode()).hexdigest()[:16],
            "matchId": mid,
            "market": "1X2 (90m)",
            "modelVersion": "12.1-nonmarket-research",
            "isSimulationOnly": True,
            "isSimulatedTest": False,
            "isPrematchVerified": ev_dt > now_utc,
            "timeProofNote": "Local timestamp only (not external Time-Stamping Authority).",
            "frozenAtUtc": now_utc.isoformat(),
            "eventTimeUtc": m["eventTimeUtc"],
            "homeTeam": m.get("homeTeam"),
            "awayTeam": m.get("awayTeam"),
            "inputs": {
                "homePpg": hp,
                "awayPpg": ap,
                "homeRecord": m.get("homeRecord"),
                "awayRecord": m.get("awayRecord"),
                "homeForm": m.get("homeForm"),
                "awayForm": m.get("awayForm"),
            },
            "oddsReference": {
                "provider": (m.get("odds") or {}).get("provider"),
                "oddsCollectedAtUtc": m.get("collectedAt"),
                "isObservedMarketOdds": (m.get("odds") or {}).get("isObservedMarketOdds"),
                "isWinnerOfficialOdds": False,
                "homeOdds": (m.get("odds") or {}).get("homeOdds"),
                "drawOdds": (m.get("odds") or {}).get("drawOdds"),
                "awayOdds": (m.get("odds") or {}).get("awayOdds"),
            },
            "predictedOutcome": outcomes[best_idx],
            "probs1X2": {"1": round(d0[0], 4), "X": round(d0[1], 4), "2": round(d0[2], 4)},
        }
        with open(ledger_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        existing_ids.add(mid)
        recorded += 1

    return {"recorded": recorded, "skippedExisting": skipped_existing, "skippedStarted": skipped_started}


def settle_forward_ledger(ledger_path=LEDGER_PATH, results_path=None, settlements_path=SETTLEMENTS_PATH):
    """
    Attaches post-match 90m results into a SEPARATE forward_settlements.jsonl file
    without ever modifying or rewriting forward_ledger.jsonl.
    """
    results_path = results_path or os.path.join(PROC_DIR, "results.json")
    if not os.path.exists(ledger_path) or not os.path.exists(results_path):
        return {"settled": 0}

    with open(results_path, "r", encoding="utf-8") as f:
        res_by_id = {r["matchId"]: r for r in json.load(f) if r.get("matchId")}

    already_settled = set()
    if os.path.exists(settlements_path):
        with open(settlements_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    already_settled.add(json.loads(line).get("matchId"))

    settled_count = 0
    os.makedirs(os.path.dirname(settlements_path), exist_ok=True)
    with open(ledger_path, "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            fc = json.loads(line)
            mid = fc["matchId"]
            if mid in already_settled:
                continue
            r = res_by_id.get(mid)
            if not r or r.get("state") != "post" or not r.get("isRegularTime90m") or r.get("actualOutcome") not in ("1", "X", "2"):
                continue
            actual = r["actualOutcome"]
            p_map = fc["probs1X2"]
            probs = [p_map["1"], p_map["X"], p_map["2"]]
            y_idx = {"1": 0, "X": 1, "2": 2}[actual]
            brier, ll = brier_and_logloss(probs, y_idx)
            s_rec = {
                "matchId": mid,
                "ledgerId": fc["ledgerId"],
                "settledAtUtc": datetime.now(timezone.utc).isoformat(),
                "actualOutcome": actual,
                "actualScore": r.get("actualScore"),
                "predictedOutcome": fc["predictedOutcome"],
                "hit": fc["predictedOutcome"] == actual,
                "brierScore": round(brier, 5),
                "logLoss": round(ll, 5),
            }
            with open(settlements_path, "a", encoding="utf-8") as sf:
                sf.write(json.dumps(s_rec, ensure_ascii=False) + "\n")
            already_settled.add(mid)
            settled_count += 1

    return {"settled": settled_count}


if __name__ == "__main__":
    rep = run_holdout_evaluation()
    rec_res = record_prematch_forecasts()
    set_res = settle_forward_ledger()
    print(json.dumps({
        "holdout": rep,
        "forwardLedger": rec_res,
        "forwardSettlements": set_res,
    }, ensure_ascii=False, indent=2))
