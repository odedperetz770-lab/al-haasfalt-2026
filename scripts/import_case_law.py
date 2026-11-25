"""
Builds SQL batches for the case_law table from the open Supreme Court of
Israel dataset (LevMuchnik/SupremeCourtOfIsrael, 2022 snapshot, OpenRAIL;
court decisions carry no copyright under s.6 of the Copyright Act 2007).

Keeps only substantive verdicts ("פסק-דין", non-technical, 3+ pages) that
match one of the site's legal topics, and stores an excerpt: the opening of
the reasoning plus the conclusion. Output: out/case_law_NNN.sql files.

Usage: python scripts/import_case_law.py <cases_all.parquet> [out_dir] [per_topic_cap]
"""
import os
import re
import sys

import pyarrow.parquet as pq

TOPICS = {
    "labor": r"פיצויי פיטורים|הלנת שכר|יחסי עובד ומעביד|יחסי עובד-מעביד|בית הדין (הארצי )?לעבודה|הגנת השכר|הודעה מוקדמת|שעות נוספות|עמלות",
    "consumer": r"חוק הגנת הצרכן|הטעיה צרכנית|ביטול עסקה|עוסק וצרכן|תובענה ייצוגית",
    "contracts": r"הפרת חוזה|חוק החוזים|תום לב במשא ומתן|אכיפת חוזה|ביטול החוזה|פיצויים מוסכמים",
    "torts": r"פקודת הנזיקין|רשלנות|חובת זהירות|נזק גוף|עוולת|אחריות נזיקית",
    "traffic": r"פקודת התעבורה|עבירת תעבורה|ברירת קנס|בית המשפט לתעבורה|שלילת רישיון|נהיגה בשכרות|מצלמת מהירות",
    "municipal": r"חוק עזר|פקודת העיריות|הרשות המקומית|ארנונה|פיקוח עירוני",
    "inheritance": r"חוק הירושה|צוואה|צו ירושה|עיזבון|יורשים",
    "rental": r"חוק השכירות|חוק הגנת הדייר|דמי מפתח|פינוי מושכר|שוכר|משכיר",
    "debts": r"הוצאה לפועל|חדלות פירעון|פשיטת רגל|עיקול|שיקום כלכלי",
    "defamation": r"לשון הרע",
    "privacy_evidence": r"הגנת הפרטיות|האזנת סתר|קבילות|פקודת הראיות",
    "criminal_rights": r"זכות השתיקה|חוק סדר הדין הפלילי|מעצר|כתב אישום|סנגור|הסנגוריה הציבורית",
    "military": r"שיפוט צבאי|בית הדין הצבאי|חוק שירות ביטחון|הפרקליטות הצבאית|שירות מילואים",
}
TOPIC_RE = {k: re.compile(v) for k, v in TOPICS.items()}
MIN_HITS = 3
OPEN_CHARS = 1300
CLOSE_CHARS = 900

COLUMNS = ["CaseDesc", "CaseName", "meta_case_nm", "meta_mador_nm", "meta_court_nm", "VerdictDt",
           "meta_judge_nm_last", "Type", "Technical", "Pages", "text"]


def sql_str(s):
    if s is None:
        return "NULL"
    return "'" + str(s).replace("'", "''") + "'"


def clean(text):
    text = re.sub(r"[ \t‎‏]+", " ", text or "")
    return re.sub(r"\n\s*\n+", "\n", text).strip()


def excerpt(text):
    """Opening of the reasoning + the conclusion, without the header and signatures."""
    t = clean(text)
    start = re.search(r"פסק[ -]דין", t)
    body = t[start.end():] if start and start.start() < 4000 else t
    end = re.search(r"ניתן היום|ניתנה היום|ניתן\s+ב?יום", body)
    if end and end.start() > len(body) * 0.6:
        body = body[:end.start()]
    body = body.strip()
    if len(body) <= OPEN_CHARS + CLOSE_CHARS + 50:
        return body
    return body[:OPEN_CHARS].rstrip() + "\n[…]\n" + body[-CLOSE_CHARS:].lstrip()


def best_topic(text):
    best, hits = None, 0
    for topic, rx in TOPIC_RE.items():
        n = len(rx.findall(text))
        if n > hits:
            best, hits = topic, n
    return (best, hits) if hits >= MIN_HITS else (None, 0)


def main():
    src = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) > 2 else "out"
    cap = int(sys.argv[3]) if len(sys.argv) > 3 else 3000
    os.makedirs(out_dir, exist_ok=True)

    pf = pq.ParquetFile(src)
    have = set(pf.schema_arrow.names)
    cols = [c for c in COLUMNS if c in have]
    kept = {t: [] for t in TOPICS}
    seen = set()
    scanned = 0
    # Small batches: a whole row group of full verdict texts exceeds the runner's memory.
    for bi, batch_rb in enumerate(pf.iter_batches(batch_size=200, columns=cols)):
        for r in batch_rb.to_pylist():
            scanned += 1
            if (r.get("Type") or "").strip() not in ("פסק-דין", "פסק דין"):
                continue
            if r.get("Technical"):
                continue
            if (r.get("Pages") or 0) < 3:
                continue
            text = r.get("text") or ""
            if len(text) < 3000:
                continue
            topic, hits = best_topic(text)
            if not topic:
                continue
            case_number = (r.get("CaseDesc") or "").strip()
            date = str(r.get("VerdictDt") or "")[:10] or None
            key = (case_number, date)
            if not case_number or key in seen:
                continue
            seen.add(key)
            judges = r.get("meta_judge_nm_last")
            kept[topic].append({
                "case_number": case_number,
                "case_name": (r.get("meta_case_nm") or r.get("CaseName") or "").strip()[:300],
                "court": (r.get("meta_court_nm") or "בית המשפט העליון").strip(),
                "mador": (r.get("meta_mador_nm") or "").strip(),
                "date": date,
                "judges": ", ".join(judges) if isinstance(judges, list) else (judges or ""),
                "topic": topic,
                "pages": r.get("Pages") or 0,
                "hits": hits,
                "excerpt": excerpt(text),
            })
        del batch_rb
        if bi % 50 == 0:
            print(f"batch {bi}: scanned {scanned}", flush=True)

    rows = []
    for topic, items in kept.items():
        # Most relevant first, then most recent; cap per topic to keep the DB small.
        items.sort(key=lambda x: (x["hits"], x["date"] or ""), reverse=True)
        chosen = items[:cap]
        print(f"topic {topic}: {len(items)} matched, keeping {len(chosen)}")
        rows.extend(chosen)

    batch, n_file, size = [], 0, 0
    def flush():
        nonlocal batch, n_file, size
        if not batch:
            return
        with open(os.path.join(out_dir, f"case_law_{n_file:03d}.sql"), "w", encoding="utf-8") as f:
            f.write("\n".join(batch) + "\n")
        n_file += 1
        batch, size = [], 0

    for r in rows:
        court = r["court"] + (f" ({r['mador']})" if r["mador"] and r["mador"] not in r["court"] else "")
        stmt = (
            "INSERT OR IGNORE INTO case_law (case_number, case_name, court, decision_date, judges, topic, pages, excerpt) VALUES ("
            + ", ".join([sql_str(r["case_number"]), sql_str(r["case_name"]), sql_str(court), sql_str(r["date"]),
                         sql_str(r["judges"]), sql_str(r["topic"]), str(int(r["pages"])), sql_str(r["excerpt"])])
            + ");"
        )
        batch.append(stmt)
        size += len(stmt.encode("utf-8"))
        if size > 4_000_000:
            flush()
    flush()
    print(f"TOTAL rows: {len(rows)} in {n_file} files")


if __name__ == "__main__":
    main()
