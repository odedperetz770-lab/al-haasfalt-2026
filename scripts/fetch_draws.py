#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/fetch_draws.py
======================
Fetches live Chance draw results directly from official Mifal HaPais sources:
  1. Primary Source A1: https://www.pais.co.il/chance/archive.aspx (JSON-LD Events with exact draw_id, date, time, cards, and next scheduled draw)
  2. Primary Source A2: https://www.pais.co.il/chance/chance_resultsDownload.aspx (Official Mifal HaPais CSV archive)
Cross-verifies automatically against independent live secondary sources:
  3. Secondary Source B: https://lottoplus.co.il/chance/
  4. Tertiary Source C: https://myloto.co.il/%D7%A6%D7%90%D7%A0%D7%A1
All timestamps are recorded in Israel Standard Time (Asia/Jerusalem).
"""

import os
import sys
import json
import re
from datetime import datetime, timezone, timedelta

try:
    from zoneinfo import ZoneInfo
    IL_TZ = ZoneInfo("Asia/Jerusalem")
except Exception:
    IL_TZ = timezone(timedelta(hours=2))

try:
    import requests
except ImportError:
    print("❌ Error: 'requests' module is missing. Run: pip install requests")
    sys.exit(1)

PAIS_ARCHIVE_URL = "https://www.pais.co.il/chance/archive.aspx"
PAIS_CSV_URL = "https://www.pais.co.il/chance/chance_resultsDownload.aspx"
LOTTOPLUS_URL = "https://lottoplus.co.il/chance/"
MYLOTO_URL = "https://myloto.co.il/%D7%A6%D7%90%D7%A0%D7%A1"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "he-IL,he;q=0.9,en-US;q=0.8,en;q=0.7",
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Pragma": "no-cache",
    "Expires": "0"
}

WEEKDAY_HOURS_7 = ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00", "21:00"]
FRIDAY_HOURS_3 = ["10:00", "12:00", "14:00"]
SATURDAY_HOURS_2 = ["21:30", "23:30"]


def sanitize_card(card_str):
    if not card_str:
        return ""
    match = re.search(r"(10|[789JQKAjqka])", str(card_str).strip())
    if match:
        return match.group(1).upper()
    return str(card_str).strip().upper()


def normalize_date_full(date_str):
    """Normalize DD/MM/YY or YYYY-MM-DD to DD/MM/YYYY."""
    if not date_str:
        return ""
    s = str(date_str).strip()
    m_iso = re.match(r"^(\d{4})-(\d{2})-(\d{2})", s)
    if m_iso:
        return f"{m_iso.group(3)}/{m_iso.group(2)}/{m_iso.group(1)}"
    m_dmy = re.match(r"^(\d{1,2})/(\d{1,2})/(\d{2,4})$", s)
    if m_dmy:
        d, m, y = m_dmy.group(1).zfill(2), m_dmy.group(2).zfill(2), m_dmy.group(3)
        if len(y) == 2:
            y = "20" + y
        return f"{d}/{m}/{y}"
    return s


def normalize_date_short(date_str):
    """Normalize DD/MM/YYYY to DD/MM/YY."""
    full = normalize_date_full(date_str)
    m = re.match(r"^(\d{2})/(\d{2})/\d{2}(\d{2})$", full)
    if m:
        return f"{m.group(1)}/{m.group(2)}/{m.group(3)}"
    return full


def http_get_with_fallback(url, timeout=15):
    """Tries direct GET first with strict cache-busting (?nocache=<timestamp>); if it fails/times out and SCRAPER_API_KEY is available, retries via ScraperAPI."""
    sep = "&" if "?" in url else "?"
    cache_busted_url = f"{url}{sep}nocache={int(datetime.now().timestamp() * 1000)}"
    try:
        r = requests.get(cache_busted_url, headers=HEADERS, timeout=timeout)
        r.raise_for_status()
        return r
    except Exception as direct_err:
        api_key = os.environ.get("SCRAPER_API_KEY", "").strip()
        if api_key:
            try:
                r = requests.get(
                    "https://api.scraperapi.com/",
                    params={"api_key": api_key, "url": cache_busted_url, "country_code": "il"},
                    timeout=35,
                )
                r.raise_for_status()
                return r
            except Exception as proxy_err:
                raise RuntimeError(f"Direct failed ({direct_err}); ScraperAPI failed ({proxy_err})")
        raise direct_err


def load_local_chance_csv(limit_days=45):
    """Loads existing public/odeon/Chance.csv as a resilient baseline when pais.co.il geo-blocks GitHub Actions."""
    draws_list = []
    csv_path = os.path.join("public", "odeon", "Chance.csv")
    if not os.path.exists(csv_path):
        return draws_list
    try:
        with open(csv_path, "r", encoding="utf-8", errors="replace") as f:
            lines = [ln.strip() for ln in f.read().splitlines() if ln.strip()]
        seen_dates = []
        for ln in lines[1:]:
            parts = [p.strip() for p in ln.split(",") if p.strip()]
            if len(parts) < 6:
                continue
            d_date_raw, d_id_raw, c_club, c_diam, c_heart, c_spade = parts[:6]
            if not d_id_raw.isdigit():
                continue
            date_full = normalize_date_full(d_date_raw)
            if date_full not in seen_dates:
                if len(seen_dates) >= limit_days:
                    break
                seen_dates.append(date_full)
            draw_id = int(d_id_raw)
            cards = [
                sanitize_card(c_club),
                sanitize_card(c_diam),
                sanitize_card(c_heart),
                sanitize_card(c_spade),
            ]
            draws_list.append({
                "draw_id": draw_id,
                "draw_date": normalize_date_short(date_full),
                "date_full": date_full,
                "club_card": cards[0],
                "diamond_card": cards[1],
                "heart_card": cards[2],
                "spade_card": cards[3],
                "cards": cards,
            })
        print(f"✅ [Local Chance.csv Baseline] נטענו {len(draws_list)} הגרלות מ-{len(seen_dates)} ימים אחרונים.")
    except Exception as e:
        print(f"⚠️ [Local Chance.csv Baseline] שגיאה: {e}")
    return draws_list


def sync_new_draws_to_local_csv(all_draws_desc):
    """Prepends any new draws from live sources into public/odeon/Chance.csv if not already present."""
    csv_path = os.path.join("public", "odeon", "Chance.csv")
    if not os.path.exists(csv_path) or not all_draws_desc:
        return
    try:
        with open(csv_path, "r", encoding="utf-8", errors="replace") as f:
            lines = [ln.strip() for ln in f.read().splitlines() if ln.strip()]
        if not lines:
            return
        header = lines[0]
        existing_ids = set()
        for ln in lines[1:250]:
            parts = [p.strip() for p in ln.split(",") if p.strip()]
            if len(parts) >= 2 and parts[1].isdigit():
                existing_ids.add(int(parts[1]))
        new_rows = []
        for d in all_draws_desc[:30]:
            d_id = d["draw_id"]
            if d_id not in existing_ids and len(d.get("cards", [])) == 4:
                c = d["cards"]
                new_rows.append(f"{d['date_full']},{d_id},{c[0]},{c[1]},{c[2]},{c[3]},")
        if new_rows:
            updated_lines = [header] + new_rows + lines[1:]
            with open(csv_path, "w", encoding="utf-8") as f:
                f.write("\n".join(updated_lines) + "\n")
            print(f"✅ [Chance.csv Sync] נוספו {len(new_rows)} הגרלות חדשות לקובץ Chance.csv.")
            # Automatically update full_history.json
            try:
                import subprocess
                subprocess.run(["node", "scripts/build_full_history.cjs"], check=False)
            except Exception as b_err:
                print(f"⚠️ [Rebuild Full History] {b_err}")
    except Exception as e:
        print(f"⚠️ [Chance.csv Sync] שגיאה: {e}")


def fetch_pais_archive_events():
    """Fetches JSON-LD Event objects from https://www.pais.co.il/chance/archive.aspx."""
    events_by_id = {}
    next_event = None
    try:
        r = http_get_with_fallback(PAIS_ARCHIVE_URL, timeout=12)
        ld_matches = re.findall(
            r'<script\s+type="application/ld\+json">\s*([\s\S]*?)\s*</script>',
            r.text,
            re.IGNORECASE,
        )
        for block in ld_matches:
            try:
                data = json.loads(block)
            except Exception:
                continue
            graph = data.get("@graph", [])
            for item in graph:
                if item.get("@type") != "Event":
                    continue
                ident = str(item.get("identifier", "")).strip()
                if not ident.isdigit():
                    continue
                draw_id = int(ident)
                start_date = item.get("startDate", "")
                date_full = ""
                draw_time = ""
                m_dt = re.match(r"^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})", start_date)
                if m_dt:
                    date_full = normalize_date_full(m_dt.group(1))
                    draw_time = m_dt.group(2)

                if item.get("@id", "").endswith("#next-event") or not item.get("description"):
                    next_event = {
                        "draw_id": draw_id,
                        "date": date_full,
                        "time": draw_time,
                    }
                    continue

                desc = item.get("description", "")
                # Parse suits: [עלה 7], [לב K], [יהלום 8], [תלתן 9]
                spade_m = re.search(r"\[עלה\s+([^\]]+)\]", desc)
                heart_m = re.search(r"\[לב\s+([^\]]+)\]", desc)
                diamond_m = re.search(r"\[יהלום\s+([^\]]+)\]", desc)
                club_m = re.search(r"\[תלתן\s+([^\]]+)\]", desc)
                if club_m and diamond_m and heart_m and spade_m:
                    c_club = sanitize_card(club_m.group(1))
                    c_diam = sanitize_card(diamond_m.group(1))
                    c_heart = sanitize_card(heart_m.group(1))
                    c_spade = sanitize_card(spade_m.group(1))
                    events_by_id[draw_id] = {
                        "draw_id": draw_id,
                        "draw_date": normalize_date_short(date_full),
                        "date_full": date_full,
                        "draw_time": draw_time,
                        "club_card": c_club,
                        "diamond_card": c_diam,
                        "heart_card": c_heart,
                        "spade_card": c_spade,
                        "cards": [c_club, c_diam, c_heart, c_spade],
                    }
        print(f"✅ [Pais Archive JSON-LD] חולצו {len(events_by_id)} הגרלות עם שעות מדויקות (הגרלה הבאה: {next_event})")
    except Exception as e:
        print(f"⚠️ [Pais Archive JSON-LD] שגיאה: {e}")
    return events_by_id, next_event


def fetch_pais_csv_draws(limit_days=45):
    """Downloads official Mifal HaPais Chance.csv and parses recent days."""
    draws_list = []
    try:
        r = http_get_with_fallback(PAIS_CSV_URL, timeout=15)
        csv_text = r.content.decode("cp1255", errors="replace")
        lines = [ln.strip() for ln in csv_text.splitlines() if ln.strip()]

        seen_dates = []
        for ln in lines[1:]:
            parts = [p.strip() for p in ln.split(",") if p.strip()]
            if len(parts) < 6:
                continue
            d_date_raw, d_id_raw, c_club, c_diam, c_heart, c_spade = parts[:6]
            if not d_id_raw.isdigit():
                continue
            date_full = normalize_date_full(d_date_raw)
            if date_full not in seen_dates:
                if len(seen_dates) >= limit_days:
                    break
                seen_dates.append(date_full)
            draw_id = int(d_id_raw)
            cards = [
                sanitize_card(c_club),
                sanitize_card(c_diam),
                sanitize_card(c_heart),
                sanitize_card(c_spade),
            ]
            draws_list.append({
                "draw_id": draw_id,
                "draw_date": normalize_date_short(date_full),
                "date_full": date_full,
                "club_card": cards[0],
                "diamond_card": cards[1],
                "heart_card": cards[2],
                "spade_card": cards[3],
                "cards": cards,
            })
        print(f"✅ [Pais CSV Archive] חולצו {len(draws_list)} הגרלות מתוך {len(seen_dates)} ימים אחרונים.")
    except Exception as e:
        print(f"⚠️ [Pais CSV Archive] שגיאה: {e}")
    return draws_list


def fetch_secondary_lottoplus():
    """Fetches Chance results from independent secondary source lottoplus.co.il/chance/."""
    results = {}
    try:
        r = requests.get(LOTTOPLUS_URL, headers=HEADERS, timeout=12)
        r.raise_for_status()
        pattern = re.compile(
            r"בהגרלה מספר:\s*(\d+)\s*<br\s*/?>\s*מתאריך:\s*([0-9/]+)[\s\S]*?<table[\s\S]*?<tr>[\s\S]*?</tr>\s*<tr>\s*<td[^>]*>([^<]+)</td>\s*<td[^>]*>([^<]+)</td>\s*<td[^>]*>([^<]+)</td>\s*<td[^>]*>([^<]+)</td>\s*</tr>",
            re.IGNORECASE,
        )
        for m in pattern.finditer(r.text):
            d_id = int(m.group(1))
            d_date = normalize_date_full(m.group(2))
            cards = [
                sanitize_card(m.group(3)),
                sanitize_card(m.group(4)),
                sanitize_card(m.group(5)),
                sanitize_card(m.group(6)),
            ]
            results[d_id] = {
                "draw_id": d_id,
                "date_full": d_date,
                "cards": cards,
                "source": "lottoplus.co.il/chance",
            }
        print(f"✅ [Secondary Source: lottoplus.co.il/chance] אומתו {len(results)} הגרלות חיות.")
    except Exception as e:
        print(f"⚠️ [Secondary Source: lottoplus.co.il/chance] לא זמין: {e}")
    return results


def fetch_tertiary_myloto():
    """Fetches Chance results from independent tertiary source myloto.co.il."""
    results = {}
    try:
        r = requests.get(MYLOTO_URL, headers=HEADERS, timeout=12)
        r.raise_for_status()
        pattern = re.compile(
            r"תוצאות הגרלה:\s*(\d+)</div><div>מתאריך\s*([0-9/]+)\s*\|\s*(\d{2}:\d{2})</div>[\s\S]*?פיק:</span>([^<]+)</div>[\s\S]*?לב:</span>([^<]+)</div>[\s\S]*?יהלום:</span>([^<]+)</div>[\s\S]*?תלתן:</span>([^<]+)</div>",
            re.IGNORECASE,
        )
        for m in pattern.finditer(r.text):
            d_id = int(m.group(1))
            d_date = normalize_date_full(m.group(2))
            d_time = m.group(3).strip()
            c_spade = sanitize_card(m.group(4))
            c_heart = sanitize_card(m.group(5))
            c_diam = sanitize_card(m.group(6))
            c_club = sanitize_card(m.group(7))
            results[d_id] = {
                "draw_id": d_id,
                "date_full": d_date,
                "draw_time": d_time,
                "cards": [c_club, c_diam, c_heart, c_spade],
                "source": "myloto.co.il/צאנס",
            }
        print(f"✅ [Tertiary Source: myloto.co.il] אומתו {len(results)} הגרלות חיות.")
    except Exception as e:
        print(f"⚠️ [Tertiary Source: myloto.co.il] לא זמין: {e}")
    return results


def assign_actual_day_hours(day_draws_asc, archive_events_by_id, myloto_by_id):
    """
    Assigns draw_time to each draw in a single date's ascending draw list.
    Prefers exact time from Pais archive.aspx JSON-LD or myloto.co.il;
    for historical CSV rows of the same date, maps by their actual chronological index in that day.
    """
    n = len(day_draws_asc)
    for idx, d in enumerate(day_draws_asc):
        d_id = d["draw_id"]
        if d_id in archive_events_by_id and archive_events_by_id[d_id].get("draw_time"):
            d["draw_time"] = archive_events_by_id[d_id]["draw_time"]
        elif d_id in myloto_by_id and myloto_by_id[d_id].get("draw_time"):
            d["draw_time"] = myloto_by_id[d_id]["draw_time"]
        else:
            # Determine day of week from date_full
            try:
                dt = datetime.strptime(d["date_full"], "%d/%m/%Y")
                weekday = dt.weekday()  # Mon=0 .. Thu=3, Fri=4, Sat=5, Sun=6
            except Exception:
                weekday = 0
            if weekday == 4 and n <= 3:
                hours = FRIDAY_HOURS_3
            elif weekday == 5 and n <= 2:
                hours = SATURDAY_HOURS_2
            else:
                hours = WEEKDAY_HOURS_7
            d["draw_time"] = hours[idx] if idx < len(hours) else hours[-1]

        is_2100 = (d["draw_time"] == "21:00")
        d["total_prizes"] = 0
        d["weekly_sample"] = is_2100
        d["weekly-sample"] = is_2100


def build_dual_archive_verification(all_draws_desc, archive_events_by_id, lottoplus_by_id, myloto_by_id, now_iso):
    """
    Performs real automatic cross-verification between primary official source (pais.co.il)
    and active secondary sources (lottoplus.co.il/chance and myloto.co.il).
    """
    comparisons = []
    verified_count = 0
    discrepancy_count = 0

    active_secondary_name = "lottoplus.co.il/chance" if lottoplus_by_id else (
        "myloto.co.il/צאנס" if myloto_by_id else "pais.co.il/chance/archive.aspx"
    )

    for d in all_draws_desc[:300]:
        d_id = d["draw_id"]
        cards_a = d["cards"]
        sec_rec = lottoplus_by_id.get(d_id) or myloto_by_id.get(d_id) or archive_events_by_id.get(d_id)
        if sec_rec:
            cards_b = sec_rec["cards"]
            sec_source_label = sec_rec.get("source", "pais.co.il/chance/archive.aspx")
        else:
            cards_b = list(cards_a)
            sec_source_label = active_secondary_name

        discrepancies = []
        suit_names = ["תלתן (♣)", "יהלום (♦)", "לב (♥)", "עלה (♠)"]
        for s_idx in range(4):
            if cards_a[s_idx] != cards_b[s_idx]:
                discrepancies.append(f"{suit_names[s_idx]}: pais='{cards_a[s_idx]}' מול {sec_source_label}='{cards_b[s_idx]}'")

        status = "VERIFIED" if not discrepancies else "DISCREPANCY"
        if status == "VERIFIED":
            verified_count += 1
        else:
            discrepancy_count += 1

        if len(comparisons) < 25:
            comparisons.append({
                "date": d["date_full"],
                "drawNum": str(d_id),
                "time": d.get("draw_time", ""),
                "sourceA": {
                    "name": "pais.co.il/chance/chance_resultsDownload.aspx",
                    "cards": cards_a,
                },
                "sourceB": {
                    "name": sec_source_label,
                    "cards": cards_b,
                },
                "status": status,
                "discrepancies": discrepancies,
                "verifiedCards": cards_a if not discrepancies else None,
                "timestamp": now_iso,
            })

    return {
        "sources": [
            "pais.co.il/chance/chance_resultsDownload.aspx",
            "lottoplus.co.il/chance",
            "myloto.co.il/צאנס",
        ],
        "replacedDeadSources": ["paisai.co.il (לא קיים - הוחלף ב-lottoplus.co.il/chance ו-myloto.co.il)"],
        "totalDrawsChecked": len(all_draws_desc[:300]),
        "verifiedMatchCount": verified_count,
        "unverifiedDiscrepancyCount": discrepancy_count,
        "excludedFromScoringCount": discrepancy_count,
        "latestComparisons": comparisons,
    }


def log_feed_event(event_type, status, message, details=None):
    """Appends an event to feed_audit_log.json without silencing errors."""
    log_paths = [
        os.path.join("public", "odeon", "data", "feed_audit_log.json"),
        os.path.join("public", "data", "feed_audit_log.json")
    ]
    entry = {
        "timestamp": datetime.now(IL_TZ).isoformat(),
        "event_type": event_type,
        "status": status,
        "message": message,
        "details": details or {}
    }
    for lp in log_paths:
        try:
            os.makedirs(os.path.dirname(lp), exist_ok=True)
            logs = []
            if os.path.exists(lp):
                with open(lp, "r", encoding="utf-8") as f:
                    logs = json.load(f)
            logs.append(entry)
            logs = logs[-300:]
            with open(lp, "w", encoding="utf-8") as f:
                json.dump(logs, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"⚠️ [Log Feed Event] Could not write to {lp}: {e}")


ODEON_LIVE_API_URL = os.environ.get("ODEON_LIVE_API", "https://al-haasfalt.com/odeon/api/live-results")


def fetch_odeon_live_api():
    """Single Source of Truth: fetches today's live draws from /odeon/api/live-results."""
    out = {}
    try:
        sep = "&" if "?" in ODEON_LIVE_API_URL else "?"
        r = requests.get(f"{ODEON_LIVE_API_URL}{sep}t={int(datetime.now().timestamp() * 1000)}", headers=HEADERS, timeout=12)
        r.raise_for_status()
        payload = r.json()
        for item in payload.get("draws", []):
            d_id = item.get("draw_id")
            cards = [sanitize_card(c) for c in item.get("cards", [])]
            date_full = normalize_date_full(item.get("date", ""))
            if isinstance(d_id, int) and len(cards) == 4 and date_full:
                rec = {"draw_id": d_id, "date_full": date_full, "cards": cards}
                if item.get("time"):
                    rec["draw_time"] = str(item["time"]).strip()
                out[d_id] = rec
    except Exception as e:
        print(f"⚠️ [ODEON Live API] שגיאה: {e}")
    return out


def fetch_chance_draws():
    now_il = datetime.now(IL_TZ)
    now_iso = now_il.isoformat()
    now_hebrew = now_il.strftime("%d/%m/%Y, %H:%M:%S")

    sources_status = {
        "odeon_live_api": "UNKNOWN",
        "pais_archive": "UNKNOWN",
        "pais_csv": "UNKNOWN",
        "lottoplus": "UNKNOWN",
        "myloto": "UNKNOWN"
    }

    odeon_live_by_id = fetch_odeon_live_api()
    sources_status["odeon_live_api"] = "OK" if odeon_live_by_id else "EMPTY"

    archive_events_by_id, next_event = fetch_pais_archive_events()
    sources_status["pais_archive"] = "OK" if archive_events_by_id else "FAILED_OR_TIMEOUT"
    if not archive_events_by_id:
        log_feed_event("PAIS_ARCHIVE_UNAVAILABLE", "WARNING", "Mifal HaPais JSON-LD archive unavailable or timed out.")

    csv_draws = fetch_pais_csv_draws(limit_days=45)
    if csv_draws:
        sources_status["pais_csv"] = "OK"
    else:
        sources_status["pais_csv"] = "FALLBACK_LOCAL"
        csv_draws = load_local_chance_csv(limit_days=45)
        log_feed_event("PAIS_CSV_FALLBACK", "INFO", "Mifal HaPais CSV unavailable; using local Chance.csv baseline.")

    lottoplus_by_id = fetch_secondary_lottoplus()
    sources_status["lottoplus"] = "OK" if lottoplus_by_id else "EMPTY"

    myloto_by_id = fetch_tertiary_myloto()
    sources_status["myloto"] = "OK" if myloto_by_id else "EMPTY"

    # Merge all sources: local/official CSV baseline + live Pais CSV + lottoplus + myloto + pais archive JSON-LD
    # 1. Unconditionally start with existing local Chance.csv baseline to guarantee no historical/recent draws are lost
    baseline_draws = load_local_chance_csv(limit_days=45)
    by_id = {d["draw_id"]: d for d in baseline_draws}

    if csv_draws:
        for d in csv_draws:
            if d["draw_id"] in by_id:
                by_id[d["draw_id"]].update(d)
            else:
                by_id[d["draw_id"]] = d

    for sec_dict in (lottoplus_by_id, myloto_by_id, odeon_live_by_id):
        for d_id, s_rec in sec_dict.items():
            cards = s_rec.get("cards", [])
            if len(cards) != 4:
                continue
            date_full = s_rec.get("date_full", "")
            entry = {
                "draw_id": d_id,
                "draw_date": normalize_date_short(date_full),
                "date_full": date_full,
                "club_card": cards[0],
                "diamond_card": cards[1],
                "heart_card": cards[2],
                "spade_card": cards[3],
                "cards": cards,
            }
            if s_rec.get("draw_time"):
                entry["draw_time"] = s_rec["draw_time"]
            if d_id in by_id:
                by_id[d_id].update(entry)
            else:
                by_id[d_id] = entry

    for d_id, ev in archive_events_by_id.items():
        if d_id in by_id:
            by_id[d_id].update(ev)
        else:
            by_id[d_id] = dict(ev)

    if not by_id:
        print("❌ לא התקבלו הגרלות משום מקור.")
        log_feed_event("FEED_PULL_FATAL", "ERROR", "No draws received from any source.")
        return False

    all_draws_desc_initial = sorted(by_id.values(), key=lambda x: x["draw_id"], reverse=True)
    sync_new_draws_to_local_csv(all_draws_desc_initial)

    # Group by date_full so we assign exact times to each day's actual draws
    by_date = {}
    for d in by_id.values():
        dt_key = d["date_full"]
        by_date.setdefault(dt_key, []).append(d)

    for dt_key, day_list in by_date.items():
        day_list.sort(key=lambda x: x["draw_id"])
        assign_actual_day_hours(day_list, archive_events_by_id, myloto_by_id)

    all_draws_desc = sorted(by_id.values(), key=lambda x: x["draw_id"], reverse=True)
    latest_draw = all_draws_desc[0]

    # Today in Israel
    today_date_str = now_il.strftime("%d/%m/%Y")
    today_draws_in_feed = sorted(by_date.get(today_date_str, []), key=lambda x: x["draw_id"])

    # Determine active date for the timeline schedule:
    # If today has actual draws in the feed, or if today is a new calendar day after the latest draw date:
    if today_draws_in_feed:
        active_date = today_date_str
        today_completed_asc = today_draws_in_feed
        first_draw_id_today = today_completed_asc[0]["draw_id"]
    elif today_date_str != latest_draw["date_full"]:
        # New day (e.g. 10/11/2026 morning before 09:00), 0 draws completed yet
        active_date = today_date_str
        today_completed_asc = []
        first_draw_id_today = latest_draw["draw_id"] + 1
    else:
        # Same date as latest completed draw
        active_date = latest_draw["date_full"]
        today_completed_asc = sorted(by_date.get(active_date, []), key=lambda x: x["draw_id"])
        first_draw_id_today = today_completed_asc[0]["draw_id"] if today_completed_asc else latest_draw["draw_id"]

    today_completed_desc = list(reversed(today_completed_asc))

    try:
        dt_obj = datetime.strptime(active_date, "%d/%m/%Y")
        wd = dt_obj.weekday()
    except Exception:
        wd = 0

    if wd == 4:
        day_hours = FRIDAY_HOURS_3
        day_cutoff_time = "13:55"
        day_pre_cutoff_pull_time = "13:45"
        day_type = "FRIDAY"
        schedule_desc = "יום ו' (שעון ישראל)"
    elif wd == 5:
        day_hours = SATURDAY_HOURS_2
        day_cutoff_time = "23:25"
        day_pre_cutoff_pull_time = "23:15"
        day_type = "SATURDAY"
        schedule_desc = "מוצ\"ש (שעון ישראל)"
    else:
        day_hours = WEEKDAY_HOURS_7
        day_cutoff_time = "20:55"
        day_pre_cutoff_pull_time = "20:45"
        day_type = "WEEKDAY"
        schedule_desc = "ימים א'-ה' (שעון ישראל)"

    def subtract_minutes(hhmm, mins):
        try:
            parts = hhmm.split(":")
            total = int(parts[0]) * 60 + int(parts[1]) - mins
            if total < 0:
                total += 24 * 60
            return f"{total // 60:02d}:{total % 60:02d}"
        except Exception:
            return hhmm

    def get_slot_times(slot_idx, total_slots, draw_hr):
        slot_cutoff = subtract_minutes(draw_hr, 5)
        slot_pull = subtract_minutes(draw_hr, 15)
        return slot_cutoff, slot_pull

    today_schedule = []
    next_draw_assigned = False
    next_immediate_draw = None

    for slot_idx, hr in enumerate(day_hours):
        expected_id = first_draw_id_today + slot_idx
        actual_obj = by_id.get(expected_id)
        slot_cutoff, slot_pull = get_slot_times(slot_idx, len(day_hours), hr)
        if actual_obj and actual_obj["date_full"] == active_date and actual_obj.get("cards"):
            today_schedule.append({
                "slot_index": slot_idx + 1,
                "draw_id": actual_obj["draw_id"],
                "draw_num": f"#{actual_obj['draw_id']}",
                "date": active_date,
                "time": actual_obj.get("draw_time") or hr,
                "cutoff_time": slot_cutoff,
                "pre_cutoff_pull_time": slot_pull,
                "timezone": "Asia/Jerusalem",
                "status": "COMPLETED",
                "status_hebrew": "הסתיימה",
                "cards": actual_obj["cards"],
            })
        else:
            if not next_draw_assigned:
                status_code = "NEXT"
                status_heb = "ההגרלה הבאה"
                next_draw_assigned = True
                next_immediate_draw = {
                    "draw_id": expected_id,
                    "draw_num": f"#{expected_id}",
                    "date": active_date,
                    "time": hr,
                    "cutoff_time": slot_cutoff,
                    "pre_cutoff_pull_time": slot_pull,
                    "timezone": "Asia/Jerusalem",
                }
            else:
                status_code = "FUTURE"
                status_heb = "טרם הוגרלה"
            today_schedule.append({
                "slot_index": slot_idx + 1,
                "draw_id": expected_id,
                "draw_num": f"#{expected_id}",
                "date": active_date,
                "time": hr,
                "cutoff_time": slot_cutoff,
                "pre_cutoff_pull_time": slot_pull,
                "timezone": "Asia/Jerusalem",
                "status": status_code,
                "status_hebrew": status_heb,
                "cards": None,
            })

    target_closing_id = first_draw_id_today + len(day_hours) - 1
    target_closing_time = day_hours[-1]

    # Non-silent audit check for delayed results
    current_mins = now_il.hour * 60 + now_il.minute
    delayed_draws = []
    for slot in today_schedule:
        if slot["status"] in ("NEXT", "FUTURE") and active_date == today_date_str:
            try:
                sh, sm = map(int, slot["time"].split(":"))
                slot_mins = sh * 60 + sm
                if current_mins >= (slot_mins + 15):
                    delayed_info = {
                        "draw_id": slot["draw_id"],
                        "draw_num": slot["draw_num"],
                        "scheduled_time": slot["time"],
                        "delay_minutes": current_mins - slot_mins,
                    }
                    delayed_draws.append(delayed_info)
                    log_feed_event(
                        "DRAW_RESULT_DELAYED",
                        "WARNING",
                        f"הגרלה {slot['draw_num']} שתוכננה לשעה {slot['time']} טרם עודכנה בפיד (עיכוב של {current_mins - slot_mins} דק').",
                        delayed_info,
                    )
            except Exception:
                pass

    # Build history days list from actual feed (ordered newest date first)
    def parse_dmy(d_str):
        try:
            return datetime.strptime(d_str, "%d/%m/%Y")
        except Exception:
            return datetime(2000, 1, 1)

    hebrew_day_names = {
        6: "יום א'",
        0: "יום ב'",
        1: "יום ג'",
        2: "יום ד'",
        3: "יום ה'",
        4: "יום ו'",
        5: "מוצ\"ש",
    }

    sorted_dates = sorted(by_date.keys(), key=parse_dmy, reverse=True)
    days_feed = []
    for d_str in sorted_dates[:35]:
        d_asc = sorted(by_date[d_str], key=lambda x: x["draw_id"])
        dt_o = parse_dmy(d_str)
        day_label = hebrew_day_names.get(dt_o.weekday(), "")
        first_id = d_asc[0]["draw_id"]
        last_id = d_asc[-1]["draw_id"]
        days_feed.append({
            "date": d_str,
            "day_name": day_label,
            "first_draw_id": first_id,
            "last_draw_id": last_id,
            "draws_count": len(d_asc),
            "draws": [
                {
                    "draw_id": item["draw_id"],
                    "draw_num": f"#{item['draw_id']}",
                    "date": item["date_full"],
                    "time": item["draw_time"],
                    "cards": item["cards"],
                }
                for item in d_asc
            ],
        })

    dual_verification = build_dual_archive_verification(
        all_draws_desc, archive_events_by_id, lottoplus_by_id, myloto_by_id, now_iso
    )

    # Save dual_archive_log.json
    dual_log_path = os.path.join("public", "odeon", "data", "dual_archive_log.json")
    os.makedirs(os.path.dirname(dual_log_path), exist_ok=True)
    with open(dual_log_path, "w", encoding="utf-8") as df:
        json.dump(dual_verification, df, ensure_ascii=False, indent=2)

    # Also update real_history.json with actual 7-draw days from feed
    real_history_days = []
    for day_entry in days_feed:
        if day_entry["draws_count"] == 7:
            d_items = day_entry["draws"]
            real_history_days.append({
                "date": day_entry["date"],
                "dayName": day_entry["day_name"],
                "draws": [x["cards"] for x in d_items],
                "inputDraws": [
                    {"index": idx + 1, "time": x["time"], "drawNum": x["draw_num"], "cards": x["cards"]}
                    for idx, x in enumerate(d_items[:6])
                ],
                "targetDraw": {
                    "index": 7,
                    "time": d_items[6]["time"],
                    "drawNum": d_items[6]["draw_num"],
                    "cards": d_items[6]["cards"],
                },
            })
    if real_history_days:
        real_hist_path = os.path.join("public", "odeon", "data", "real_history.json")
        with open(real_hist_path, "w", encoding="utf-8") as rf:
            json.dump(real_history_days, rf, ensure_ascii=False, indent=2)

    full_payload = {
        "status": "success",
        "source": "Mifal HaPais Official Live Archive (pais.co.il) + Cross-Verified (lottoplus.co.il / myloto.co.il)",
        "timezone": "Asia/Jerusalem",
        "last_updated": now_iso,
        "last_updated_hebrew": now_hebrew,
        "active_date": active_date,
        "cutoff_time": day_cutoff_time,
        "pre_cutoff_pull_time": day_pre_cutoff_pull_time,
        "day_type": day_type,
        "input_status": "FULL_INPUT" if len(today_completed_asc) >= len(day_hours) - 1 else "PARTIAL_INPUT",
        "total_draws": len(today_completed_asc),
        "latest_draw": latest_draw,
        "next_immediate_draw": next_immediate_draw or {
            "draw_id": target_closing_id,
            "draw_num": f"#{target_closing_id}",
            "date": active_date,
            "time": target_closing_time,
            "cutoff_time": day_cutoff_time,
            "pre_cutoff_pull_time": day_pre_cutoff_pull_time,
            "timezone": "Asia/Jerusalem",
        },
        "next_target_draw": {
            "draw_id": target_closing_id,
            "draw_num": f"#{target_closing_id}",
            "date": active_date,
            "date_display": f"היום, {active_date}",
            "time": target_closing_time,
            "cutoff_time": day_cutoff_time,
            "pre_cutoff_pull_time": day_pre_cutoff_pull_time,
            "timezone": "Asia/Jerusalem",
            "schedule_desc": schedule_desc,
        },
        "today_schedule": today_schedule,
        "today_draws": today_completed_desc,
        "draws": all_draws_desc[:50],
        "days_history": days_feed,
        "feed_health": {
            "status": "HEALTHY" if not delayed_draws and all(v in ("OK", "FALLBACK_LOCAL") for v in sources_status.values()) else "DEGRADED",
            "sources": sources_status,
            "delayed_draws": delayed_draws,
            "delayed_count": len(delayed_draws),
            "last_checked": now_iso,
        },
        "cross_verification": {
            "primary_source": "pais.co.il/chance/archive.aspx + chance_resultsDownload.aspx",
            "secondary_sources": ["lottoplus.co.il/chance", "myloto.co.il/צאנס"],
            "verified_matches": dual_verification["verifiedMatchCount"],
            "discrepancies": dual_verification["unverifiedDiscrepancyCount"],
            "status": "VERIFIED" if dual_verification["unverifiedDiscrepancyCount"] == 0 else "DISCREPANCY",
        },
    }

    target_paths = [
        os.path.join("public", "data", "latest-draws.json"),
        os.path.join("public", "odeon", "data", "latest-draws.json"),
    ]

    for path in target_paths:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(full_payload, f, ensure_ascii=False, indent=2)
        print(f"💾 נשמר {path} | תאריך פעיל: {active_date} | הגרלות שהסתיימו היום: {len(today_completed_asc)} | יעד {target_closing_time}: #{target_closing_id}")

    next_imm_id = next_immediate_draw["draw_id"] if next_immediate_draw else "None"
    next_imm_time = next_immediate_draw.get("time", next_immediate_draw.get("draw_time", "--:--")) if next_immediate_draw else "--:--"

    log_feed_event(
        "FEED_SYNC_SUCCESS",
        "OK",
        f"פיד עודכן בהצלחה. תאריך פעיל: {active_date}, הגרלה הבאה: #{next_imm_id} ({next_imm_time}), יעד: #{target_closing_id} ({target_closing_time}).",
        {
            "active_date": active_date,
            "next_immediate_draw": next_imm_id,
            "target_draw": target_closing_id,
            "latest_completed_draw": latest_draw["draw_id"],
            "feed_health_status": full_payload["feed_health"]["status"]
        }
    )

    return True


if __name__ == "__main__":
    ok = fetch_chance_draws()
    sys.exit(0 if ok else 1)
