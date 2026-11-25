#!/usr/bin/env python3
"""
THE ODEON // STAGE 3: HISTORY RESEARCH & LEAK-FREE CHRONOLOGICAL CALIBRATION
- Audits public/odeon/data/football_history.json (date range, leagues, sample size, gaps).
- Explicitly separates results vs Over/Under 2.5 odds vs missing 1X2 / Winner historical odds.
- Splits chronologically: 60% Train | 20% Validation (used here) | 20% Holdout Test (locked for Stage 4).
- Computes rolling pre-match PPG, 5-match form, and H2H strictly from prior matches (ZERO future leakage).
- Evaluates non-market sub-models (d0_poisson_elo, d1_markov_form, d3_h2h_regime) using Log Loss & Brier Score
  against a chronological naive Train base-rate baseline.
"""
import json
import math
import os
import re
from collections import Counter, defaultdict

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIST_PATH = os.path.join(ROOT_DIR, "public", "odeon", "data", "football_history.json")
TEAMS_PATH = os.path.join(ROOT_DIR, "data", "winner_pipeline", "processed", "teams.json")
REPORT_PATH = os.path.join(ROOT_DIR, "data", "winner_pipeline", "processed", "stage3_research_report.json")


from datetime import datetime

def parse_hist_date(d_str):
    s = (d_str or "").strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            pass
    return None


def norm_name(s):
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def poisson_pmf(k, lam):
    if lam <= 0:
        return 1.0 if k == 0 else 0.0
    return math.exp(-lam) * (lam ** k) / math.factorial(k)


def poisson_1x2(lam_h, lam_a, max_goals=7):
    p1 = px = p2 = 0.0
    for h in range(max_goals + 1):
        ph = poisson_pmf(h, lam_h)
        for a in range(max_goals + 1):
            joint = ph * poisson_pmf(a, lam_a)
            if h > a:
                p1 += joint
            elif h == a:
                px += joint
            else:
                p2 += joint
    s = p1 + px + p2 or 1.0
    return [p1 / s, px / s, p2 / s]


def brier_and_logloss(probs, outcome_idx):
    # outcome_idx: 0='1', 1='X', 2='2'
    target = [1.0 if i == outcome_idx else 0.0 for i in range(3)]
    brier = sum((probs[i] - target[i]) ** 2 for i in range(3)) / 3.0
    p_true = max(1e-6, min(1.0, probs[outcome_idx]))
    logloss = -math.log(p_true)
    return brier, logloss


def run_stage3_research(hist_path=HIST_PATH, teams_path=TEAMS_PATH, report_path=REPORT_PATH):
    with open(hist_path, "r", encoding="utf-8") as f:
        raw_hist = json.load(f)

    # Sort chronologically strictly by parsed datetime (not lexicographic string!)
    valid_rows = []
    for r in raw_hist:
        if not isinstance(r, dict) or not r.get("date") or r.get("homeGoals") is None or r.get("awayGoals") is None:
            continue
        dt = parse_hist_date(r.get("date"))
        if dt is None:
            continue
        r_copy = dict(r)
        r_copy["_isoDate"] = dt.strftime("%Y-%m-%d")
        valid_rows.append(r_copy)
    valid_rows.sort(key=lambda r: r["_isoDate"])

    n = len(valid_rows)
    dates = [r["_isoDate"] for r in valid_rows]
    league_counts = Counter(r.get("league") or "unknown" for r in valid_rows)
    ou_pinnacle_count = sum(1 for r in valid_rows if r.get("pinnacleOver25Odds") and r.get("pinnacleUnder25Odds"))
    ou_b365_count = sum(1 for r in valid_rows if r.get("b365Over25Odds") and r.get("b365Under25Odds"))

    # Team overlap audit vs ESPN teams
    hist_teams = set()
    for r in valid_rows:
        hist_teams.add(norm_name(r.get("homeTeam")))
        hist_teams.add(norm_name(r.get("awayTeam")))

    espn_teams = []
    if os.path.exists(teams_path):
        with open(teams_path, "r", encoding="utf-8") as f:
            espn_teams = json.load(f)
    espn_norm = {norm_name(t.get("canonicalName")): t.get("canonicalName") for t in espn_teams}
    matched_teams = [name for k, name in espn_norm.items() if k in hist_teams]
    unmatched_teams = [name for k, name in espn_norm.items() if k not in hist_teams]

    # Chronological Split: 60% Train | 20% Validation | 20% Holdout Test (locked for Stage 4)
    train_end = int(n * 0.60)
    val_end = int(n * 0.80)
    train_rows = valid_rows[:train_end]
    val_rows = valid_rows[train_end:val_end]

    # Compute Train-only baseline priors (zero leakage from Val or Test)
    train_outcomes = Counter()
    sum_hg = 0.0
    sum_ag = 0.0
    for r in train_rows:
        hg, ag = int(r["homeGoals"]), int(r["awayGoals"])
        sum_hg += hg
        sum_ag += ag
        if hg > ag:
            train_outcomes[0] += 1
        elif hg == ag:
            train_outcomes[1] += 1
        else:
            train_outcomes[2] += 1

    base_rates = [train_outcomes[i] / max(1, len(train_rows)) for i in range(3)]
    base_hg = sum_hg / max(1, len(train_rows))
    base_ag = sum_ag / max(1, len(train_rows))

    # Build rolling pre-match features sequentially across Train + Val (strictly past-only)
    team_recent_pts = defaultdict(list)   # last 10 matches points
    team_recent_res = defaultdict(list)   # last 5 matches ('W'/'D'/'L')
    h2h_counts = defaultdict(lambda: [1.2, 0.85, 0.95])  # Laplace prior for unordered pair keyed by (A, B)

    val_features = []
    for idx, r in enumerate(valid_rows[:val_end]):
        ht = norm_name(r["homeTeam"])
        at = norm_name(r["awayTeam"])
        hg, ag = int(r["homeGoals"]), int(r["awayGoals"])
        outcome_idx = 0 if hg > ag else (1 if hg == ag else 2)

        if idx >= train_end:
            h_pts = team_recent_pts[ht][-10:]
            a_pts = team_recent_pts[at][-10:]
            h_ppg = sum(h_pts) / len(h_pts) if h_pts else 1.45
            a_ppg = sum(a_pts) / len(a_pts) if a_pts else 1.35

            h_form = team_recent_res[ht][-5:]
            a_form = team_recent_res[at][-5:]
            h_wr = (h_form.count("W") / len(h_form)) if h_form else 0.40
            a_wr = (a_form.count("W") / len(a_form)) if a_form else 0.35
            h_dr = (h_form.count("D") / len(h_form)) if h_form else 0.27
            a_dr = (a_form.count("D") / len(a_form)) if a_form else 0.27

            pair_key = (ht, at)
            hc = h2h_counts[pair_key]
            hs = sum(hc)
            d3 = [hc[0] / hs, hc[1] / hs, hc[2] / hs]

            val_features.append({
                "outcome_idx": outcome_idx,
                "h_ppg": h_ppg,
                "a_ppg": a_ppg,
                "h_wr": h_wr,
                "a_wr": a_wr,
                "h_dr": h_dr,
                "a_dr": a_dr,
                "d3": d3,
            })

        # Update rolling state AFTER capturing pre-match features
        if hg > ag:
            team_recent_pts[ht].append(3)
            team_recent_pts[at].append(0)
            team_recent_res[ht].append("W")
            team_recent_res[at].append("L")
            h2h_counts[(ht, at)][0] += 1.0
        elif hg == ag:
            team_recent_pts[ht].append(1)
            team_recent_pts[at].append(1)
            team_recent_res[ht].append("D")
            team_recent_res[at].append("D")
            h2h_counts[(ht, at)][1] += 1.0
        else:
            team_recent_pts[ht].append(0)
            team_recent_pts[at].append(3)
            team_recent_res[ht].append("L")
            team_recent_res[at].append("W")
            h2h_counts[(ht, at)][2] += 1.0

    # Evaluate Naive Train Baseline on Validation
    naive_brier = 0.0
    naive_ll = 0.0
    naive_hits = 0
    for vf in val_features:
        b, ll = brier_and_logloss(base_rates, vf["outcome_idx"])
        naive_brier += b
        naive_ll += ll
        if vf["outcome_idx"] == 0:
            naive_hits += 1
    vn = max(1, len(val_features))
    naive_metrics = {
        "brier": round(naive_brier / vn, 5),
        "logLoss": round(naive_ll / vn, 5),
        "accuracyPct": round((naive_hits / vn) * 100.0, 2),
    }

    # Calibrate non-market model weights & Poisson strength scale on Validation ONLY
    candidates = [
        {"name": "current_uncalibrated", "strengthScale": 0.35, "w0": 0.45, "w1": 0.35, "w3": 0.20},
        {"name": "poisson_heavy_028", "strengthScale": 0.28, "w0": 0.55, "w1": 0.30, "w3": 0.15},
        {"name": "balanced_025", "strengthScale": 0.25, "w0": 0.50, "w1": 0.30, "w3": 0.20},
        {"name": "form_focused_022", "strengthScale": 0.22, "w0": 0.40, "w1": 0.40, "w3": 0.20},
    ]
    eval_results = []
    for cand in candidates:
        tot_b = tot_ll = hits = 0.0
        for vf in val_features:
            sdiff = (vf["h_ppg"] - vf["a_ppg"]) * cand["strengthScale"]
            lh = min(3.4, max(0.45, base_hg + sdiff))
            la = min(3.2, max(0.40, base_ag - sdiff * 0.75))
            d0 = poisson_1x2(lh, la)

            r1 = max(0.05, 0.5 + (vf["h_wr"] - vf["a_wr"]) * 0.45 + 0.06)
            rx = max(0.05, 0.22 + (vf["h_dr"] + vf["a_dr"]) * 0.25)
            r2 = max(0.05, 0.5 + (vf["a_wr"] - vf["h_wr"]) * 0.45 - 0.06)
            rs = r1 + rx + r2
            d1 = [r1 / rs, rx / rs, r2 / rs]
            d3 = vf["d3"]

            blended = [
                cand["w0"] * d0[i] + cand["w1"] * d1[i] + cand["w3"] * d3[i]
                for i in range(3)
            ]
            bs = sum(blended) or 1.0
            probs = [p / bs for p in blended]
            b, ll = brier_and_logloss(probs, vf["outcome_idx"])
            tot_b += b
            tot_ll += ll
            if probs.index(max(probs)) == vf["outcome_idx"]:
                hits += 1
        eval_results.append({
            **cand,
            "brier": round(tot_b / vn, 5),
            "logLoss": round(tot_ll / vn, 5),
            "accuracyPct": round((hits / vn) * 100.0, 2),
        })

    eval_results.sort(key=lambda x: x["logLoss"])
    best_cand = eval_results[0]

    report = {
        "stage": "Stage 3 - History Research & Chronological Calibration (Non-Market)",
        "historySource": "public/odeon/data/football_history.json",
        "totalMatches": n,
        "dateRange": {"minDate": dates[0] if dates else None, "maxDate": dates[-1] if dates else None},
        "leaguesCount": len(league_counts),
        "topLeagues": dict(league_counts.most_common(12)),
        "marketCoverageAndGaps": {
            "matchResults90mAvailable": n,
            "overUnder25PinnacleOddsAvailable": ou_pinnacle_count,
            "overUnder25Bet365OddsAvailable": ou_b365_count,
            "historical1X2OddsAvailable": 0,
            "historicalWinnerOfficialOddsAvailable": 0,
            "explicitGapNote": "football_history.json contains results & Over/Under 2.5 odds only. ZERO historical 1X2 or Winner odds exist; no retrospective Winner ROI can be claimed.",
        },
        "teamOverlapVsEspn": {
            "espnTeamsCount": len(espn_norm),
            "matchedInHistoryCount": len(matched_teams),
            "unmatchedCount": len(unmatched_teams),
            "sampleUnmatched": sorted(unmatched_teams)[:15],
            "missingTeamContext": ["injuries", "lineups", "weather", "schedule_congestion_official"],
        },
        "chronologicalSplit": {
            "trainCount": len(train_rows),
            "trainRange": [train_rows[0]["_isoDate"], train_rows[-1]["_isoDate"]],
            "validationCount": len(val_rows),
            "validationRange": [val_rows[0]["_isoDate"], val_rows[-1]["_isoDate"]],
            "holdoutTestCount": n - val_end,
            "holdoutTestRange": [valid_rows[val_end]["_isoDate"], valid_rows[-1]["_isoDate"]],
            "holdoutLockedForStage4": True,
        },
        "trainBasePriors": {
            "baseHomeGoals": round(base_hg, 4),
            "baseAwayGoals": round(base_ag, 4),
            "outcomeRates1X2": [round(x, 4) for x in base_rates],
        },
        "validationComparisonNonMarket": {
            "naiveTrainBaseline": naive_metrics,
            "candidates": eval_results,
            "selectedCalibrated": best_cand,
            "beatsNaiveLogLoss": best_cand["logLoss"] < naive_metrics["logLoss"],
        },
    }

    os.makedirs(os.path.dirname(report_path), exist_ok=True)
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    return report


if __name__ == "__main__":
    rep = run_stage3_research()
    print(json.dumps({
        "totalMatches": rep["totalMatches"],
        "dateRange": rep["dateRange"],
        "leaguesCount": rep["leaguesCount"],
        "historical1X2OddsAvailable": rep["marketCoverageAndGaps"]["historical1X2OddsAvailable"],
        "teamOverlap": {
            "espn": rep["teamOverlapVsEspn"]["espnTeamsCount"],
            "matched": rep["teamOverlapVsEspn"]["matchedInHistoryCount"],
            "unmatched": rep["teamOverlapVsEspn"]["unmatchedCount"],
        },
        "trainBaseGoals": [rep["trainBasePriors"]["baseHomeGoals"], rep["trainBasePriors"]["baseAwayGoals"]],
        "naiveVal": rep["validationComparisonNonMarket"]["naiveTrainBaseline"],
        "selectedVal": rep["validationComparisonNonMarket"]["selectedCalibrated"],
        "beatsNaiveLogLoss": rep["validationComparisonNonMarket"]["beatsNaiveLogLoss"],
    }, ensure_ascii=False, indent=2))
