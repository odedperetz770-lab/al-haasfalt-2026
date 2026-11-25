"""
Builds SQL batches for the case_law table from the open dataset of Israeli
court judgments across all instances (guychuk/case-law-israel: magistrate,
district, traffic, small claims, labor, family and local affairs courts).
Court decisions carry no copyright under s.6 of the Copyright Act 2007.

Reuses the topic rules and excerpting of import_case_law.py. Judgments from
the traffic, small claims, labor and local affairs courts get their court's
topic when the text alone does not decide it.

Usage: python scripts/import_court_judgments.py <parquet_dir> [out_dir]
"""
import glob
import os
import re
import sys

import pyarrow.parquet as pq

sys.path.insert(0, os.path.dirname(__file__))
from import_case_law import TOPIC_RE, excerpt, sql_str  # noqa: E402

SOURCE = "hf:guychuk/case-law-israel"
COURTS = {
    1: "בית המשפט העליון", 2: "בית המשפט המחוזי", 3: "בית משפט השלום", 4: "בית המשפט לענייני משפחה",
    5: "בית המשפט לעניינים מקומיים", 6: "בית המשפט לתעבורה", 7: "בית המשפט לתביעות קטנות",
    8: "בית המשפט לנוער", 9: "בית הדין לעבודה", 10: "ועדת שחרורים",
}
DISTRICTS = {2: "צפון", 3: "חיפה", 4: "תל אביב", 5: "מרכז", 6: "ירושלים", 7: "דרום"}
COURT_TOPIC = {6: "traffic", 7: "small_claims", 9: "labor", 5: "municipal"}
SKIP_COURTS = {10}
MIN_HITS = 2


def topic_for(text, court_code):
    best, hits = None, 0
    for topic, rx in TOPIC_RE.items():
        n = len(rx.findall(text))
        if n > hits:
            best, hits = topic, n
    if court_code in COURT_TOPIC:
        # A court's own field wins unless the text is clearly about something else.
        own = COURT_TOPIC[court_code]
        return own if hits < 5 or best == own else best
    return best if hits >= MIN_HITS else None


def label(v):
    return v if isinstance(v, int) else None


def main():
    src_dir = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) > 2 else "out"
    os.makedirs(out_dir, exist_ok=True)
    files = sorted(glob.glob(os.path.join(src_dir, "**", "*.parquet"), recursive=True))
    print("files:", files)

    rows, seen, scanned = [], set(), 0
    for path in files:
        pf = pq.ParquetFile(path)
        for rb in pf.iter_batches(batch_size=200):
            for r in rb.to_pylist():
                scanned += 1
                text = r.get("document_text") or ""
                if len(text) < 1500:
                    continue
                court_code = label(r.get("court_type_label")) or label(r.get("court_type_code")) or 0
                if court_code in SKIP_COURTS:
                    continue
                topic = topic_for(text, court_code)
                if not topic:
                    continue
                case_number = (r.get("name_number") or r.get("title") or "").strip()[:120]
                date = (r.get("doc_create_date") or "")[:10] or None
                key = (case_number, date)
                if not case_number or key in seen:
                    continue
                seen.add(key)
                court = COURTS.get(court_code, "בית משפט")
                district = DISTRICTS.get(label(r.get("district_label")) or label(r.get("district_code")) or 0)
                if district and court_code not in (1,):
                    court += f" ({district})"
                rows.append((case_number, (r.get("title") or case_number).strip()[:300], court, date,
                             (r.get("judges_str") or "").strip()[:300], topic, excerpt(text)))
        print(f"{path}: scanned {scanned}, kept {len(rows)}", flush=True)

    by_topic = {}
    for r in rows:
        by_topic[r[5]] = by_topic.get(r[5], 0) + 1
    print("by topic:", by_topic)

    batch, n_file, size = [], 0, 0

    def flush():
        nonlocal batch, n_file, size
        if batch:
            with open(os.path.join(out_dir, f"judgments_{n_file:03d}.sql"), "w", encoding="utf-8") as f:
                f.write("\n".join(batch) + "\n")
            n_file += 1
            batch, size = [], 0

    for (case_number, name, court, date, judges, topic, exc) in rows:
        stmt = (
            "INSERT OR IGNORE INTO case_law (case_number, case_name, court, decision_date, judges, topic, pages, excerpt, source) VALUES ("
            + ", ".join([sql_str(case_number), sql_str(name), sql_str(court), sql_str(date), sql_str(judges),
                         sql_str(topic), "NULL", sql_str(exc), sql_str(SOURCE)])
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
