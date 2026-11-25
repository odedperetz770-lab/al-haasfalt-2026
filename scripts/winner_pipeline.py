#!/usr/bin/env python3
"""
THE ODEON // WINNER DATA PIPELINE (Stage 2)
- Strict separation between RAW source captures and PROCESSED entities:
    teams, matches, results, team_stats, odds_snapshots (append-only, never overwritten),
    ambiguous_queue, pipeline_runs.log, health.json.
- Declared-format odds conversion (NO guessing by magnitude).
- Atomic writes (.tmp -> os.replace), lockfile concurrency guard, stale-data protection on failures.
- Target product: Israeli Winner Line (1X2 - 90m). External stats: ESPN. Official Winner odds: awaiting_source.
"""
import concurrent.futures
import hashlib
import json
import os
import re
import time
import urllib.request
from datetime import datetime, timedelta, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_PIPELINE_DIR = os.path.join(ROOT_DIR, "data", "winner_pipeline")
DEFAULT_OUT_MAIN = os.path.join(ROOT_DIR, "public", "odeon", "data.json")
DEFAULT_OUT_SUB = os.path.join(ROOT_DIR, "public", "odeon", "data", "data.json")

LEAGUES = [
    ("fifa.worldq.uefa", "FIFA World Cup Qualifiers (UEFA)"),
    ("fifa.worldq.conmebol", "FIFA World Cup Qualifiers (CONMEBOL)"),
    ("fifa.worldq.caf", "FIFA World Cup Qualifiers (CAF)"),
    ("fifa.worldq.afc", "FIFA World Cup Qualifiers (AFC)"),
    ("fifa.worldq.concacaf", "FIFA World Cup Qualifiers (CONCACAF)"),
    ("uefa.nations", "UEFA Nations League"),
    ("fifa.friendly", "International Friendly"),
    ("eng.1", "Premier League"),
    ("eng.2", "EFL Championship"),
    ("esp.1", "La Liga"),
    ("esp.2", "La Liga 2"),
    ("ita.1", "Serie A"),
    ("ger.1", "Bundesliga"),
    ("fra.1", "Ligue 1"),
    ("ned.1", "Eredivisie"),
    ("por.1", "Primeira Liga"),
    ("bra.1", "Brasileirao Serie A"),
    ("arg.1", "Liga Profesional Argentina"),
    ("usa.1", "MLS"),
]

LEAGUE_HE = {
    "fifa.worldq.uefa": "מוקדמות מונדיאל (אירופה)",
    "fifa.worldq.conmebol": "מוקדמות מונדיאל (דרום אמריקה)",
    "fifa.worldq.caf": "מוקדמות מונדיאל (אפריקה)",
    "fifa.worldq.afc": "מוקדמות מונדיאל (אסיה)",
    "fifa.worldq.concacaf": "מוקדמות מונדיאל (צפון/מרכז אמריקה)",
    "uefa.nations": "ליגת האומות (UEFA)",
    "fifa.friendly": "משחק ידידות בינלאומי",
    "eng.1": "פרמייר ליג (אנגליה)",
    "eng.2": "צ'מפיונשיפ (אנגליה)",
    "esp.1": "לה ליגה (ספרד)",
    "esp.2": "לה ליגה 2 (ספרד)",
    "ita.1": "סרייה A (איטליה)",
    "ger.1": "בונדסליגה (גרמניה)",
    "fra.1": "ליג 1 (צרפת)",
    "ned.1": "ארדיוויזיה (הולנד)",
    "por.1": "ליגה פורטוגלית",
    "bra.1": "ברזילייראו (ברזיל)",
    "arg.1": "ליגה ארגנטינאית",
    "usa.1": "MLS (ארה\"ב)",
}

WINNER_RULES_STATUS = {
    "targetSite": "https://www.winner.co.il/",
    "product": "Winner Line (1X2 - 90m Regular Time)",
    "rules": [
        {
            "id": "market_1x2_90m",
            "name": "תוצאת סיום 1X2 בזמן חוקי (90 דקות + תוספת שופט)",
            "sourceUrl": "https://www.winner.co.il/",
            "status": "טרם אומת בזמן אמת (WAF חוסם גישה אוטומטית; נדרש חיבור מורשה)",
            "verifiedLive": False,
        },
        {
            "id": "postponement_midnight",
            "name": "דחיית תחרות (חצות היום שלמחרת)",
            "sourceUrl": "https://www.winner.co.il/",
            "status": "טרם אומת (לא יופק יישוב רווחיות כאילו אומת)",
            "verifiedLive": False,
        },
        {
            "id": "void_cancellation",
            "name": "ביטול תחרות / VOID (יחס 1.00)",
            "sourceUrl": "https://www.winner.co.il/",
            "status": "טרם אומת (לא יופק יישוב רווחיות כאילו אומת)",
            "verifiedLive": False,
        },
    ],
}

NON_SENIOR_PATTERNS = re.compile(
    r"\b(women|woman|ladies|fem|femenino|frauen|u-?17|u-?18|u-?19|u-?20|u-?21|u-?23|reserves|youth|academy)\b",
    re.IGNORECASE,
)


def atomic_write_json(path, payload):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp_path = f"{path}.tmp.{os.getpid()}"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp_path, path)


def append_jsonl_line(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(obj, ensure_ascii=False) + "\n")


def convert_odds_by_declared_format(raw_val, declared_format):
    """
    Convert odds strictly using the source-documented format ('american' or 'decimal').
    NEVER guesses format by magnitude. Unknown/undecided format returns None.
    """
    if raw_val is None or isinstance(raw_val, bool):
        return None
    if declared_format not in ("american", "decimal"):
        return None
    try:
        val = float(raw_val)
    except (TypeError, ValueError):
        return None
    if val != val or val == 0.0:  # NaN or 0
        return None

    if declared_format == "american":
        # Valid American odds are <= -100 or >= +100
        if val <= -100.0:
            return round(1.0 + (100.0 / abs(val)), 4)
        if val >= 100.0:
            return round(1.0 + (val / 100.0), 4)
        return None

    if declared_format == "decimal":
        if val > 1.0 and val < 1000.0:
            return round(val, 4)
        return None

    return None


def classify_team_category(team_name, league_code=""):
    text = f"{team_name} {league_code}"
    if NON_SENIOR_PATTERNS.search(text):
        return "non_senior_or_women"
    return "senior_men"


def normalize_team_name(name):
    return re.sub(r"[^a-z0-9]", "", (name or "").lower())


def validate_match_identity(match_info, existing_by_id):
    """
    Checks for ambiguous identity:
    - Women/youth category mismatch against senior league
    - Home/away swap compared to existing matchId
    - Schedule jump > 24h vs existing matchId
    Returns (is_valid, reason_or_none)
    """
    home_cat = classify_team_category(match_info.get("homeTeam", ""), match_info.get("league", ""))
    away_cat = classify_team_category(match_info.get("awayTeam", ""), match_info.get("league", ""))
    if home_cat != "senior_men" or away_cat != "senior_men":
        return False, f"category_mismatch:{home_cat}/{away_cat}"

    if normalize_team_name(match_info.get("homeTeam")) == normalize_team_name(match_info.get("awayTeam")):
        return False, "identical_home_away_team"

    prev = existing_by_id.get(match_info.get("matchId"))
    if prev:
        prev_h = normalize_team_name(prev.get("homeTeam"))
        prev_a = normalize_team_name(prev.get("awayTeam"))
        cur_h = normalize_team_name(match_info.get("homeTeam"))
        cur_a = normalize_team_name(match_info.get("awayTeam"))
        if prev_h == cur_a and prev_a == cur_h:
            return False, "home_away_swapped"
        try:
            t_prev = datetime.fromisoformat(prev["eventTimeUtc"].replace("Z", "+00:00"))
            t_cur = datetime.fromisoformat(match_info["eventTimeUtc"].replace("Z", "+00:00"))
            if abs((t_cur - t_prev).total_seconds()) > 86400:
                return False, "kickoff_shifted_over_24h"
        except Exception:
            pass

    return True, None


def fetch_espn_url(url, timeout=12):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; ODEON-WINNER-PIPELINE/2.0)"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        status = getattr(resp, "status", 200)
        data = json.loads(resp.read().decode("utf-8"))
        return status, data


def parse_record_summary(competitor):
    recs = competitor.get("records") or []
    for r in recs:
        if isinstance(r, dict) and (r.get("type") == "total" or r.get("name") == "overall"):
            return r.get("summary") or ""
    if recs and isinstance(recs[0], dict):
        return recs[0].get("summary") or ""
    return ""


def parse_form_string(competitor):
    form = competitor.get("form")
    if isinstance(form, str) and form.strip():
        return form.strip().upper()[:5]
    return ""


def record_to_strength(rec_str):
    try:
        parts = [int(x) for x in rec_str.replace("-", " ").split()[:3]]
        if len(parts) == 3 and sum(parts) > 0:
            w, d, l = parts
            return round((w * 3 + d) / (w + d + l), 2)
    except Exception:
        pass
    return 1.45


def extract_documented_odds(comp, home_ppg, away_ppg):
    """
    In ESPN Scoreboard JSON, moneyline.*.odds and *Odds.moneyLine are documented as American odds.
    If format cannot be determined or conversion fails, do NOT feed into analysis.
    """
    odds_list = comp.get("odds") or []
    for o in odds_list:
        if not isinstance(o, dict):
            continue
        prov_name = (o.get("provider") or {}).get("name")
        ml = o.get("moneyline") or {}
        if ml and prov_name:
            h_raw = (ml.get("home") or {}).get("close", {}).get("odds") or (ml.get("home") or {}).get("open", {}).get("odds")
            d_raw = (ml.get("draw") or {}).get("close", {}).get("odds") or (ml.get("draw") or {}).get("open", {}).get("odds")
            a_raw = (ml.get("away") or {}).get("close", {}).get("odds") or (ml.get("away") or {}).get("open", {}).get("odds")
            # ESPN moneyline odds are documented as American format
            h_dec = convert_odds_by_declared_format(h_raw, "american")
            d_dec = convert_odds_by_declared_format(d_raw, "american")
            a_dec = convert_odds_by_declared_format(a_raw, "american")
            if h_dec and d_dec and a_dec:
                h_open = convert_odds_by_declared_format((ml.get("home") or {}).get("open", {}).get("odds"), "american")
                d_open = convert_odds_by_declared_format((ml.get("draw") or {}).get("open", {}).get("odds"), "american")
                a_open = convert_odds_by_declared_format((ml.get("away") or {}).get("open", {}).get("odds"), "american")
                return {
                    "provider": prov_name,
                    "oddsSourceType": "external_reference_odds",
                    "isObservedMarketOdds": True,
                    "isWinnerOfficialOdds": False,
                    "oddsFormat": "decimal",
                    "rawFormat": "american",
                    "formatDetermination": "provider_convention_american_espn",
                    "rawValues": {"home": h_raw, "draw": d_raw, "away": a_raw},
                    "market": "1X2 (90m)",
                    "homeOdds": h_dec,
                    "drawOdds": d_dec,
                    "awayOdds": a_dec,
                    "openOdds": {"home": h_open, "draw": d_open, "away": a_open},
                }

    # No observed odds available: compute internal PPG fair-value estimate (clearly marked NOT observed)
    diff = (home_ppg - away_ppg) * 0.22
    p1 = min(0.72, max(0.14, 0.42 + diff))
    pX = 0.27
    p2 = min(0.72, max(0.14, 1.0 - p1 - pX))
    s = p1 + pX + p2
    return {
        "provider": "Model PPG Estimate (Not Observed Odds)",
        "oddsSourceType": "model_ppg_estimate",
        "isObservedMarketOdds": False,
        "isWinnerOfficialOdds": False,
        "oddsFormat": "decimal",
        "rawFormat": "model_ppg",
        "rawValues": None,
        "market": "1X2 (90m)",
        "homeOdds": round(s / p1, 2),
        "drawOdds": round(s / pX, 2),
        "awayOdds": round(s / p2, 2),
        "openOdds": None,
    }


def iso_to_il_date_time(iso_str):
    try:
        dt_utc = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        dt_il = dt_utc.astimezone(timezone(timedelta(hours=2)))
        return dt_il.strftime("%d/%m/%Y"), dt_il.strftime("%H:%M")
    except Exception:
        return "", "20:00"


def load_existing_json(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def load_last_snapshots(snap_path):
    last_by_key = {}
    if not os.path.exists(snap_path):
        return last_by_key
    try:
        with open(snap_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                rec = json.loads(line)
                k = (rec.get("matchId"), rec.get("provider"), rec.get("market"), rec.get("selection"))
                last_by_key[k] = rec
    except Exception:
        pass
    return last_by_key


def verify_snapshot_referential_integrity(snap_path, matches_list):
    """Verify every snapshot in odds_snapshots.jsonl maps to a known matchId & 1X2 (90m) market with 0 orphans."""
    valid_ids = {m["matchId"] for m in matches_list if m.get("matchId")}
    orphans = []
    total = 0
    if not os.path.exists(snap_path):
        return {"totalSnapshots": 0, "orphanCount": 0, "orphans": []}
    with open(snap_path, "r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            line = line.strip()
            if not line:
                continue
            total += 1
            rec = json.loads(line)
            if rec.get("matchId") not in valid_ids or rec.get("market") != "1X2 (90m)" or rec.get("selection") not in ("1", "X", "2"):
                orphans.append({"line": idx, "matchId": rec.get("matchId"), "market": rec.get("market")})
    return {"totalSnapshots": total, "orphanCount": len(orphans), "orphans": orphans[:10]}


def build_slates(matches, slate_size=4):
    active_matches = sorted([m for m in matches if not m["completed"]], key=lambda m: m.get("startTime") or "")
    completed_matches = sorted([m for m in matches if m["completed"]], key=lambda m: m.get("startTime") or "", reverse=True)
    slates = []
    for i in range(0, len(active_matches), slate_size):
        chunk = active_matches[i:i + slate_size]
        if len(chunk) < slate_size:
            continue
        idx = len(slates) + 1
        slates.append({
            "slateId": f"#W{100 + idx}",
            "slateNumber": 100 + idx,
            "date": chunk[0].get("dateKey") or "",
            "time": chunk[0].get("timeIl") or "20:00",
            "status": "ACTIVE",
            "matches": chunk,
        })
    for i in range(0, len(completed_matches), slate_size):
        chunk = completed_matches[i:i + slate_size]
        if len(chunk) < slate_size:
            continue
        idx = len(slates) + 1
        slates.append({
            "slateId": f"#W{100 + idx}",
            "slateNumber": 100 + idx,
            "date": chunk[0].get("dateKey") or "",
            "time": chunk[0].get("timeIl") or "20:00",
            "status": "COMPLETED",
            "matches": chunk,
        })
    return slates


def run_pipeline(
    pipeline_dir=DEFAULT_PIPELINE_DIR,
    out_main=DEFAULT_OUT_MAIN,
    out_sub=DEFAULT_OUT_SUB,
    fetcher=None,
    leagues=None,
):
    fetcher = fetcher or fetch_espn_url
    leagues = leagues or LEAGUES
    now_utc = datetime.now(timezone.utc)
    now_il = now_utc.astimezone(timezone(timedelta(hours=2)))
    run_id = f"run_{now_utc.strftime('%Y%m%dT%H%M%SZ')}_{os.getpid()}"

    raw_dir = os.path.join(pipeline_dir, "raw")
    proc_dir = os.path.join(pipeline_dir, "processed")
    log_dir = os.path.join(pipeline_dir, "logs")
    os.makedirs(raw_dir, exist_ok=True)
    os.makedirs(proc_dir, exist_ok=True)
    os.makedirs(log_dir, exist_ok=True)

    lock_path = os.path.join(pipeline_dir, "pipeline.lock")
    log_path = os.path.join(log_dir, "pipeline_runs.log")

    # Concurrency guard
    try:
        fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(fd, run_id.encode("utf-8"))
        os.close(fd)
    except FileExistsError:
        append_jsonl_line(log_path, {"runId": run_id, "event": "SKIPPED_LOCKED", "tsUtc": now_utc.isoformat()})
        return {"ok": False, "status": "LOCKED", "runId": run_id}

    append_jsonl_line(log_path, {"runId": run_id, "event": "START", "tsUtc": now_utc.isoformat()})

    try:
        start_ymd = (now_il - timedelta(days=4)).strftime("%Y%m%d")
        end_ymd = (now_il + timedelta(days=4)).strftime("%Y%m%d")

        existing_matches_arr = load_existing_json(os.path.join(proc_dir, "matches.json"), [])
        existing_by_id = {m["matchId"]: m for m in existing_matches_arr if isinstance(m, dict) and m.get("matchId")}
        snap_path = os.path.join(proc_dir, "odds_snapshots.jsonl")
        last_snaps = load_last_snapshots(snap_path)

        raw_capture = {"runId": run_id, "collectedAtUtc": now_utc.isoformat(), "leagues": {}}
        leagues_ok = 0
        leagues_failed = 0
        schema_errors = 0

        teams_map = {}
        matches_list = []
        results_list = []
        stats_list = []
        ambiguous_list = []
        seen_ids = set()
        duplicates_skipped = 0
        snapshots_appended = 0

        def _fetch_lg(item):
            code, lg_name = item
            url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{code}/scoreboard?dates={start_ymd}-{end_ymd}"
            try:
                status, data = fetcher(url)
                if not isinstance(data, dict) or not isinstance(data.get("events"), list):
                    return code, lg_name, url, status, None, "invalid_schema_missing_events"
                return code, lg_name, url, status, data.get("events"), None
            except Exception as exc:
                # Fallback to day-by-day only when multi-day range fails
                events = []
                any_ok = False
                d0 = datetime.strptime(start_ymd, "%Y%m%d")
                d1 = datetime.strptime(end_ymd, "%Y%m%d")
                cur = d0
                while cur <= d1:
                    day_u = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{code}/scoreboard?dates={cur.strftime('%Y%m%d')}"
                    try:
                        st_d, d_d = fetcher(day_u)
                        if isinstance(d_d, dict) and isinstance(d_d.get("events"), list):
                            events.extend(d_d["events"])
                            any_ok = True
                    except Exception:
                        pass
                    cur += timedelta(days=1)
                if any_ok:
                    return code, lg_name, url, 200, events, None
                return code, lg_name, url, 0, None, str(exc)

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            results_iter = list(ex.map(_fetch_lg, leagues))

        for code, lg_name, url, http_st, events, err in results_iter:
            raw_capture["leagues"][code] = {
                "url": url,
                "httpStatus": http_st,
                "collectedAtUtc": now_utc.isoformat(),
                "error": err,
                "eventsCount": len(events) if isinstance(events, list) else 0,
                "events": events if isinstance(events, list) else [],
            }
            if err:
                if "invalid_schema" in err:
                    schema_errors += 1
                leagues_failed += 1
                continue
            leagues_ok += 1

            for ev in events:
                eid = str(ev.get("id") or "").strip()
                if not eid:
                    continue
                match_id = f"espn:match:{eid}"
                if match_id in seen_ids:
                    duplicates_skipped += 1
                    continue
                seen_ids.add(match_id)

                comps = ev.get("competitions") or []
                if not comps:
                    continue
                comp = comps[0]
                competitors = comp.get("competitors") or []
                home = next((c for c in competitors if c.get("homeAway") == "home"), None)
                away = next((c for c in competitors if c.get("homeAway") == "away"), None)
                if not home or not away:
                    continue

                home_team = ((home.get("team") or {}).get("shortDisplayName") or (home.get("team") or {}).get("displayName") or "").strip()
                away_team = ((away.get("team") or {}).get("shortDisplayName") or (away.get("team") or {}).get("displayName") or "").strip()
                if not home_team or not away_team:
                    continue

                start_iso = ev.get("date") or ""
                date_key, time_hhmm = iso_to_il_date_time(start_iso)

                status_obj = (comp.get("status") or ev.get("status") or {}).get("type") or {}
                state = status_obj.get("state") or "pre"
                status_name = status_obj.get("name") or ""
                status_detail = (status_obj.get("shortDetail") or status_obj.get("detail") or "").upper()
                completed = (state == "post") or bool(status_obj.get("completed"))
                has_extra_or_pen = (
                    status_name in ("STATUS_FINAL_AET", "STATUS_FINAL_PEN")
                    or any(tok in status_detail for tok in ("AET", "PEN", "ET", "PK"))
                )
                is_reg_90m = (not has_extra_or_pen) and status_name in (
                    "", "STATUS_SCHEDULED", "STATUS_FULL_TIME", "STATUS_IN_PROGRESS",
                    "STATUS_HALFTIME", "STATUS_FIRST_HALF", "STATUS_SECOND_HALF"
                )

                candidate_info = {
                    "matchId": match_id,
                    "eventId": eid,
                    "espnId": eid,
                    "source": "espn_scoreboard_api",
                    "collectedAt": now_utc.isoformat(),
                    "eventTimeUtc": start_iso,
                    "league": code,
                    "homeTeam": home_team,
                    "awayTeam": away_team,
                }
                is_valid_id, amb_reason = validate_match_identity(candidate_info, existing_by_id)
                if not is_valid_id:
                    ambiguous_list.append({**candidate_info, "reason": amb_reason})
                    continue

                home_tid = f"espn:team:{code}:{(home.get('team') or {}).get('id') or normalize_team_name(home_team)}"
                away_tid = f"espn:team:{code}:{(away.get('team') or {}).get('id') or normalize_team_name(away_team)}"
                teams_map[home_tid] = {
                    "teamId": home_tid,
                    "source": "espn_scoreboard_api",
                    "collectedAt": now_utc.isoformat(),
                    "canonicalName": home_team,
                    "league": code,
                    "category": "senior_men",
                }
                teams_map[away_tid] = {
                    "teamId": away_tid,
                    "source": "espn_scoreboard_api",
                    "collectedAt": now_utc.isoformat(),
                    "canonicalName": away_team,
                    "league": code,
                    "category": "senior_men",
                }

                home_rec = parse_record_summary(home)
                away_rec = parse_record_summary(away)
                home_form = parse_form_string(home)
                away_form = parse_form_string(away)
                home_ppg = record_to_strength(home_rec)
                away_ppg = record_to_strength(away_rec)
                odds_info = extract_documented_odds(comp, home_ppg, away_ppg)

                # Append-only odds snapshots for observed market odds (NEVER overwrite previous snapshots)
                if odds_info["isObservedMarketOdds"]:
                    for sel, field, raw_k in [("1", "homeOdds", "home"), ("X", "drawOdds", "draw"), ("2", "awayOdds", "away")]:
                        dec_v = odds_info[field]
                        raw_v = (odds_info.get("rawValues") or {}).get(raw_k)
                        key = (match_id, odds_info["provider"], odds_info["market"], sel)
                        prev_s = last_snaps.get(key)
                        if not prev_s or prev_s.get("decimalOdds") != dec_v:
                            snap = {
                                "snapshotId": hashlib.sha1(f"{run_id}:{match_id}:{sel}:{dec_v}".encode()).hexdigest()[:16],
                                "runId": run_id,
                                "matchId": match_id,
                                "provider": odds_info["provider"],
                                "market": odds_info["market"],
                                "selection": sel,
                                "rawValue": raw_v,
                                "rawFormat": odds_info["rawFormat"],
                                "formatDetermination": odds_info.get("formatDetermination"),
                                "decimalOdds": dec_v,
                                "isWinnerOfficialOdds": False,
                                "collectedAt": now_utc.isoformat(),
                                "eventTimeUtc": start_iso,
                            }
                            append_jsonl_line(snap_path, snap)
                            last_snaps[key] = snap
                            snapshots_appended += 1

                home_score = None
                away_score = None
                actual_outcome = None
                actual_score_str = None
                if state == "post" and completed:
                    try:
                        home_score = int(float(home.get("score")))
                        away_score = int(float(away.get("score")))
                        actual_score_str = f"{home_score}:{away_score}"
                        if is_reg_90m:
                            if home_score > away_score:
                                actual_outcome = "1"
                            elif home_score == away_score:
                                actual_outcome = "X"
                            else:
                                actual_outcome = "2"
                        else:
                            # Extra time or penalties: 90m regulation outcome is NOT verified by final score alone
                            actual_outcome = None
                    except (TypeError, ValueError):
                        pass
                elif state == "in":
                    try:
                        home_score = int(float(home.get("score")))
                        away_score = int(float(away.get("score")))
                        actual_score_str = f"{home_score}:{away_score}"
                    except (TypeError, ValueError):
                        pass

                results_list.append({
                    "matchId": match_id,
                    "source": "espn_scoreboard_api",
                    "collectedAt": now_utc.isoformat(),
                    "eventTimeUtc": start_iso,
                    "state": state,
                    "statusName": status_name,
                    "statusDetail": status_detail,
                    "isRegularTime90m": is_reg_90m,
                    "excludeFrom90mCalibration": not is_reg_90m,
                    "homeScore": home_score,
                    "awayScore": away_score,
                    "actualScore": actual_score_str,
                    "actualOutcome": actual_outcome,
                    "regulation90mOutcome": actual_outcome if is_reg_90m else None,
                })

                inv_h = 1.0 / max(1.01, float(odds_info["homeOdds"]))
                inv_d = 1.0 / max(1.01, float(odds_info["drawOdds"]))
                inv_a = 1.0 / max(1.01, float(odds_info["awayOdds"]))
                inv_sum = inv_h + inv_d + inv_a
                mkt_h = (inv_h / inv_sum) * 100.0
                mkt_a = (inv_a / inv_sum) * 100.0
                home_power = max(1, min(100, round(0.45 * ((home_ppg / 3.0) * 100.0) + 0.55 * mkt_h)))
                away_power = max(1, min(100, round(0.45 * ((away_ppg / 3.0) * 100.0) + 0.55 * mkt_a)))

                stats_list.append({
                    "matchId": match_id,
                    "source": "espn_scoreboard_api",
                    "collectedAt": now_utc.isoformat(),
                    "homeTeamId": home_tid,
                    "awayTeamId": away_tid,
                    "homeRecord": home_rec,
                    "awayRecord": away_rec,
                    "homeForm": home_form,
                    "awayForm": away_form,
                    "homePpg": home_ppg,
                    "awayPpg": away_ppg,
                    "homePower": home_power,
                    "awayPower": away_power,
                })

                matches_list.append({
                    "matchId": match_id,
                    "eventId": eid,
                    "espnId": eid,
                    "source": "espn_scoreboard_api",
                    "collectedAt": now_utc.isoformat(),
                    "eventTimeUtc": start_iso,
                    "league": code,
                    "leagueName": lg_name,
                    "leagueHe": LEAGUE_HE.get(code, lg_name),
                    "startTime": start_iso,
                    "dateKey": date_key,
                    "dateStr": date_key,
                    "timeIl": time_hhmm,
                    "kickoffTime": time_hhmm,
                    "homeTeamId": home_tid,
                    "awayTeamId": away_tid,
                    "homeTeam": home_team,
                    "awayTeam": away_team,
                    "homeRecord": home_rec,
                    "awayRecord": away_rec,
                    "homeForm": home_form,
                    "awayForm": away_form,
                    "homePower": home_power,
                    "awayPower": away_power,
                    "homePpg": home_ppg,
                    "awayPpg": away_ppg,
                    "odds": odds_info,
                    "state": state,
                    "statusName": status_name,
                    "isRegularTime90m": is_reg_90m,
                    "status": "COMPLETED" if completed else "ACTIVE",
                    "completed": completed,
                    "homeScore": home_score,
                    "awayScore": away_score,
                    "actualScore": actual_score_str,
                    "actualOutcome": actual_outcome,
                })

        # Save dated raw evidence + latest raw capture + ambiguous queue (for full auditability)
        raw_hist_dir = os.path.join(raw_dir, "history")
        os.makedirs(raw_hist_dir, exist_ok=True)
        atomic_write_json(os.path.join(raw_hist_dir, f"espn_raw_{run_id}.json"), raw_capture)
        atomic_write_json(os.path.join(raw_dir, "espn_raw_latest.json"), raw_capture)
        atomic_write_json(os.path.join(proc_dir, "ambiguous_queue.json"), ambiguous_list)

        # If complete source failure (0 leagues succeeded or 0 matches), do NOT overwrite good processed data!
        if leagues_ok == 0 or not matches_list:
            prev_data = load_existing_json(out_main, None)
            stale_age_min = None
            if prev_data and prev_data.get("generated_at_iso"):
                try:
                    prev_ts = datetime.fromisoformat(prev_data["generated_at_iso"].replace("Z", "+00:00"))
                    stale_age_min = round(max(0.0, (now_utc - prev_ts).total_seconds() / 60.0), 1)
                except Exception:
                    pass
            health = {
                "runId": run_id,
                "checkedAtUtc": now_utc.isoformat(),
                "sourceAvailability": {
                    "espn": "DOWN",
                    "winnerOfficial": "AWAITING_SOURCE (WAF_BLOCKED_DIRECT)",
                },
                "ingestionSuccess": {
                    "status": "FAILED",
                    "leaguesOk": leagues_ok,
                    "leaguesFailed": leagues_failed,
                    "schemaErrors": schema_errors,
                },
                "analysisReadiness": {
                    "readyForResearch": False,
                    "readyForWinnerOfficial": False,
                    "isStale": True,
                    "staleAgeMinutes": stale_age_min,
                    "blockedReasons": ["espn_source_failed_preserving_previous_data", "winner_official_odds_awaiting_source"],
                },
            }
            atomic_write_json(os.path.join(proc_dir, "health.json"), health)
            if prev_data:
                prev_data["isStale"] = True
                prev_data["staleAgeMinutes"] = stale_age_min
                prev_data["health"] = health
                atomic_write_json(out_main, prev_data)
                if out_sub:
                    atomic_write_json(out_sub, prev_data)
            append_jsonl_line(log_path, {"runId": run_id, "event": "FAILED_PRESERVED_STALE", "tsUtc": now_utc.isoformat(), "leaguesFailed": leagues_failed})
            return {"ok": False, "status": "FAILED_PRESERVED_STALE", "runId": run_id, "health": health}

        # Atomic writes for all separated processed entities
        atomic_write_json(os.path.join(proc_dir, "teams.json"), list(teams_map.values()))
        atomic_write_json(os.path.join(proc_dir, "matches.json"), matches_list)
        atomic_write_json(os.path.join(proc_dir, "results.json"), results_list)
        atomic_write_json(os.path.join(proc_dir, "team_stats.json"), stats_list)
        atomic_write_json(os.path.join(proc_dir, "ambiguous_queue.json"), ambiguous_list)

        slates = build_slates(matches_list, slate_size=4)
        active_slates = [s for s in slates if s["status"] == "ACTIVE"]
        completed_slates = [s for s in slates if s["status"] == "COMPLETED"]

        live_intel = []
        for m in matches_list:
            if m.get("completed"):
                continue
            o = m.get("odds") or {}
            if not o.get("isObservedMarketOdds"):
                continue
            op = o.get("openOdds") or {}
            for side_key, label, close_val in [("home", "1 (בית)", o.get("homeOdds")), ("draw", "X (תיקו)", o.get("drawOdds")), ("away", "2 (חוץ)", o.get("awayOdds"))]:
                ov = op.get(side_key)
                if ov and close_val and abs(float(ov) - float(close_val)) >= 0.12:
                    changes_decision = abs(float(ov) - float(close_val)) >= 0.2
                    live_intel.append({
                        "eventId": m.get("eventId"),
                        "matchName": f"{m['homeTeam']} - {m['awayTeam']}",
                        "type": "sharp_money",
                        "severity": "high" if changes_decision else "medium",
                        "message": f"📊 שינוי סיכויי ייחוס ({o.get('provider')}): {m['homeTeam']} - {m['awayTeam']} ({label}) זז מ-{ov:.2f} ל-{float(close_val):.2f}",
                        "changesDecision": changes_decision,
                    })

        snapshot_integrity = verify_snapshot_referential_integrity(snap_path, matches_list)
        health = {
            "runId": run_id,
            "checkedAtUtc": now_utc.isoformat(),
            "sourceAvailability": {
                "espn": "UP" if leagues_failed == 0 else "DEGRADED",
                "winnerOfficial": "AWAITING_SOURCE (WAF_BLOCKED_DIRECT)",
            },
            "ingestionSuccess": {
                "status": "OK" if leagues_failed == 0 else "PARTIAL",
                "leaguesOk": leagues_ok,
                "leaguesFailed": leagues_failed,
                "schemaErrors": schema_errors,
                "duplicatesSkipped": duplicates_skipped,
                "ambiguousStopped": len(ambiguous_list),
                "snapshotsAppended": snapshots_appended,
                "snapshotIntegrity": snapshot_integrity,
            },
            "analysisReadiness": {
                "readyForResearch": True,
                "readyForWinnerOfficial": False,
                "isStale": False,
                "staleAgeMinutes": 0.0,
                "blockedReasons": ["winner_official_odds_awaiting_source"],
            },
        }
        atomic_write_json(os.path.join(proc_dir, "health.json"), health)

        payload = {
            "system": "THE ODEON // WINNER RESEARCH",
            "version": "12.2",
            "runId": run_id,
            "identity_verified": True,
            "target_product": "Winner Line (1X2 - 90m Regular Time)",
            "winner_official_odds_status": "awaiting_source",
            "winner_official_odds_label": "ממתינה למקור Winner רשמי",
            "winner_rules": WINNER_RULES_STATUS,
            "isStale": False,
            "staleAgeMinutes": 0.0,
            "health": health,
            "generated_at_israel": now_il.strftime("%d/%m/%Y %H:%M:%S"),
            "generated_at_iso": now_utc.isoformat(),
            "liveIntelligence": live_intel,
            "source": f"ESPN Public Soccer Scoreboard API ({start_ymd}-{end_ymd})",
            "odds_reference_note": "Observed odds are external reference lines (e.g. DraftKings via ESPN) and NOT Winner official odds; remaining matches use internal PPG fair-value estimates.",
            "leagues": [c for c, _ in leagues],
            "total_matches": len(matches_list),
            "total_slates": len(slates),
            "active_slates_count": len(active_slates),
            "completed_slates_count": len(completed_slates),
            "slates": slates,
            "matches": matches_list,
            "target_draw": (active_slates[0]["slateNumber"] if active_slates else (slates[0]["slateNumber"] if slates else 101)),
            "target_date": (active_slates[0]["date"] if active_slates else now_il.strftime("%d/%m/%Y")),
            "target_time": (active_slates[0]["time"] if active_slates else "20:00"),
        }

        atomic_write_json(out_main, payload)
        if out_sub:
            atomic_write_json(out_sub, payload)

        append_jsonl_line(log_path, {
            "runId": run_id,
            "event": "SUCCESS" if leagues_failed == 0 else "PARTIAL",
            "tsUtc": now_utc.isoformat(),
            "matches": len(matches_list),
            "snapshotsAppended": snapshots_appended,
            "ambiguousStopped": len(ambiguous_list),
        })
        return {"ok": True, "status": "OK", "runId": run_id, "matches": len(matches_list), "health": health}
    finally:
        if os.path.exists(lock_path):
            try:
                os.remove(lock_path)
            except Exception:
                pass


if __name__ == "__main__":
    res = run_pipeline()
    print(json.dumps(res, ensure_ascii=False, indent=2))
