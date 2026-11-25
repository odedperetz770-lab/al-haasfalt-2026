#!/usr/bin/env python3
"""Build D1-ready catalogs from Oded's owner Excel/CSV using Avnei Sela rules.

- One business entity (name+city). Extra categories go to secondary_categories.
- Promote only: non-empty name+city AND (phone or address), mapped 16-cat id.
- Generic "חומרי בניין" / tambour-only stays in the review queue, not sold as ceramics.
- Inactive ERP rows stay in the queue.
- Does not scrape Waze / Dapei Zahav / Easy. Waze deep-links are search URLs only.
"""
from __future__ import annotations

import csv
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from pathlib import Path

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
UPLOADS = Path("/home/ubuntu/.cursor/projects/workspace/uploads")
OUT = Path("/workspace/src/data")
ROOT = Path("/workspace")

SITE_CATS = {
    "cnc_machining",
    "industrial_machines",
    "work_tools",
    "ceramics_sanitary",
    "claddings",
    "iron_metals",
    "dental_implants",
    "dentists",
    "medical_equipment",
    "fuels_oils",
}

DENY_NAME = (
    "לקוח דוגמא",
    "אגד חברה",
    "מכון ויצמן",
    "אוניברסיט",
    "בית חולים",
    "הלל יפה",
    "קופת חול",
    "צה\"ל",
    "משרד הביטחון",
    "עיריית",
    "לא פעיל -",
)

NORTH = re.compile(
    r"חיפה|קריות|קרית אתא|קרית ביאליק|נהריה|עכו|כרמיאל|טבריה|עפולה|נצרת|נוף הגליל|"
    r"טמרה|שפרעם|אום אל|סכנין|מעלות|יקנעם|בית שאן|זכרון|חדרה|פרדס חנה|קיסריה|"
    r"מג'ד|דיר אל|בענה|נחף|אעבלין|עילוט|טורען|ירכא|כפר יאסיף|מגדל העמק|צפת|"
    r"קרית שמונה|שלומי|עכו|נהריה|אלון תבור|בר לב|קדמת גליל|טירת הכרמל|עתלית|"
    r"דלית|עוספיה|נשר|קצרין|גולן|מעיליא|בית ג'אן|כסרא|כאבול|גילון|ריינה",
    re.I,
)
SOUTH = re.compile(
    r"באר שבע|אשדוד|אשקלון|שדרות|קרית גת|קרית מלאכי|אופקים|נתיבות|דימונה|ערד|"
    r"אילת|רהט|יבנה|גן יבנה|עד הלום|כנות|שער הנגב",
    re.I,
)
JERU = re.compile(r"ירושלים|בית שמש|מבשרת|מעלה אדומים|אבו גוש|צור הדסה", re.I)

HEADERISH = {"כרטיס", "כתובת", "איש קשר", "עודד", "ריכוז שבועי"}


def norm_name(value: str) -> str:
    v = unicodedata.normalize("NFKC", value or "").lower()
    v = v.replace("״", " ").replace("׳", " ").replace('"', " ").replace("'", " ")
    v = re.sub(r"בע\"?מ|ltd|limited", " ", v, flags=re.I)
    v = re.sub(r"[^\w\u0590-\u05ff]+", " ", v)
    words = [w for w in v.split() if w]
    out = []
    for w in words:
        if not out or w != out[-1]:
            out.append(w)
    return " ".join(out)


def region_of(city: str, address: str = "", phone: str = "", file_region: str = "") -> str:
    blob = f"{city} {address} {file_region}"
    if "ירושל" in file_region or JERU.search(blob):
        return "jerusalem"
    if "דרום" in file_region or SOUTH.search(blob):
        return "south"
    if "צפון" in file_region or NORTH.search(blob):
        return "north"
    # No phone-prefix guess and no "center" default (31.10.2026): unknown -> "" -> review queue.
    return ""


def denied(name: str) -> bool:
    return any(tok in name for tok in DENY_NAME)


def classify_text(text: str) -> tuple[str | None, list[str]]:
    """Primary 16-cat + extra tags. None = not promotable as a sold pack."""
    t = text
    extra: list[str] = []
    ceram = any(k in t for k in ("קרמיקה", "סניטר", "אריח", "ריצוף", "פורצלן"))
    tools = any(k in t for k in ("אספקה טכנית", "כלי עבודה", "ציוד טכני", "כלים לעיבוד מתכת"))
    cnc = any(k in t for k in ("עיבוד שבבי", "CNC", "cnc", "כרסום", "חריטה", "מבלט"))
    machines = any(k in t for k in ("ספק מכונות", "מכונות לעיבוד", "מכונות עיבוד שבבי", "מכונות תעשי"))
    iron = "ברזל" in t and "מסילות" not in t
    build = any(k in t for k in ("חומרי בניין", "חומרי בניה", "חומרי בנין", "חנויות לחומרי", "הכל לבניין"))
    paint = "טמבור" in t or (("צבע" in t) and "כלי עבודה" not in t and not ceram)

    if ceram:
        extra.append("ceramics_sanitary")
    if tools:
        extra.append("work_tools")
    if cnc and not machines:
        extra.append("cnc_machining")
    if machines:
        extra.append("industrial_machines")
    if iron and not cnc:
        extra.append("iron_metals")
    if build:
        extra.append("building_materials_hold")
    if paint and not tools:
        extra.append("paint_hold")

    extra = list(dict.fromkeys(extra))
    for cand in extra:
        if cand in SITE_CATS:
            return cand, [x for x in extra if x != cand]
    return None, extra


def waze_url(name: str, address: str) -> str:
    from urllib.parse import quote

    q = quote(f"{name} {address}".strip())
    return f"https://www.waze.com/ul?q={q}&navigate=yes"


def load_ss(z: zipfile.ZipFile) -> list[str]:
    root = ET.fromstring(z.read("xl/sharedStrings.xml"))
    strings = []
    for si in root.findall("m:si", NS):
        strings.append("".join(t.text or "" for t in si.findall(".//m:t", NS)))
    return strings


def col_of(ref: str) -> str:
    m = re.match(r"[A-Z]+", ref or "")
    return m.group(0) if m else ""


def cell_val(c, strings: list[str]) -> str:
    t = c.attrib.get("t")
    v = c.find("m:v", NS)
    if t == "s" and v is not None and v.text:
        i = int(v.text)
        return strings[i] if i < len(strings) else ""
    return (v.text if v is not None else "") or ""


def parse_sheet(z: zipfile.ZipFile, path: str, strings: list[str]) -> list[dict]:
    sroot = ET.fromstring(z.read(path))
    rows = []
    for row in sroot.findall("m:sheetData/m:row", NS):
        d = {}
        for c in row.findall("m:c", NS):
            ref = c.attrib.get("r", "")
            if ref:
                d[col_of(ref)] = cell_val(c, strings)
        if any(str(x).strip() for x in d.values()):
            rows.append(d)
    return rows


def xlsx_sheets(path: Path):
    z = zipfile.ZipFile(path)
    strings = load_ss(z) if "xl/sharedStrings.xml" in z.namelist() else []
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    rid = {rel.attrib.get("Id"): rel.attrib.get("Target") for rel in rels}
    for sh in wb.findall("m:sheets/m:sheet", NS):
        name = sh.attrib.get("name")
        r = sh.attrib.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
        t = rid.get(r, "")
        if t and not t.startswith("xl/"):
            t = "xl/" + t.lstrip("/")
        yield name, parse_sheet(z, t, strings)


def row_out(
    *,
    prefix: str,
    n: int,
    name: str,
    city: str,
    address: str,
    phone: str,
    category: str,
    source: str,
    extras: list[str],
    email: str = "",
    notes: str = "",
    status: str = "",
    quality: float = 0.85,
    verified: int = 1,
) -> dict:
    return {
        "id": f"{prefix}-{n:05d}",
        "business_name": name,
        "city": city,
        "address": address,
        "region": region_of(city, address, phone),
        "category": category,
        "secondary_categories": extras,
        "phone": phone,
        "email": email,
        "source_type": source,
        "notes": notes,
        "status": status,
        "quality_score": quality,
        "is_verified": verified,
        "needs_review": 0 if verified else 1,
        "waze_url": waze_url(name, address or city),
    }


def from_aviad(path: Path) -> tuple[list[dict], list[dict]]:
    promo, queue = [], []
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    n_p = n_q = 0
    for r in rows:
        name = (r.get("שם לקוח") or "").strip()
        if not name or denied(name):
            continue
        city = (r.get("עיר") or r.get("עיר ומדינה") or "").strip()
        addr = (r.get("כתובת") or "").strip()
        phone = (r.get("טלפון") or "").strip()
        status = (r.get("סטטוס") or "").strip()
        field = (r.get("תחום עיסוק") or "").strip()
        kind = (r.get("תאור סוג לקוח") or "").strip()
        file_reg = (r.get("תאור איזור") or "").strip()
        text = f"{name} {field} {kind}"
        primary, extra = classify_text(text)
        rec_city = city.split(",")[0].strip() or city
        if not rec_city:
            rec_city = ""
        region_hint = region_of(rec_city, addr, phone, file_reg)
        base = dict(
            prefix="AVD",
            name=name,
            city=rec_city or "ישראל",
            address=addr,
            phone=phone,
            extras=extra,
            email=(r.get("e-mail") or "").strip(),
            notes=field,
            status=status,
        )
        promotable = (
            status == "פעיל"
            and primary in SITE_CATS
            and rec_city
            and rec_city != "ישראל"
            and region_hint
            and (phone or addr)
        )
        if promotable:
            n_p += 1
            rec = row_out(n=n_p, category=primary, source="OwnerAccountingExport", quality=0.9, verified=1, **base)
            rec["region"] = region_hint
            promo.append(rec)
        else:
            n_q += 1
            reason = []
            if status != "פעיל":
                reason.append(f"status:{status or 'empty'}")
            if not primary:
                reason.append("no-16-cat")
            if not rec_city:
                reason.append("no-city")
            if not (phone or addr):
                reason.append("no-contact")
            rec = row_out(
                n=n_q,
                category=primary or "unmapped",
                source="OwnerAccountingExport",
                quality=0.4,
                verified=0,
                **base,
            )
            rec["review_reason"] = ",".join(reason)
            rec["region"] = region_hint
            queue.append(rec)
    return promo, queue


def from_accounting(path: Path) -> tuple[list[dict], list[dict]]:
    promo, queue = [], []
    n_p = n_q = 0
    for sheet, rows in xlsx_sheets(path):
        for r in rows[1:]:
            name = (r.get("C") or "").strip()
            if not name or denied(name):
                continue
            addr = (r.get("D") or "").strip()
            city = (r.get("E") or "").strip()
            phone = (r.get("G") or "").strip()
            email = (r.get("K") or "").strip()
            primary, extra = classify_text(name)
            # Accounting file has no industry column — name-only CNC/machines.
            rec_city = city or ""
            base = dict(
                prefix="ACC",
                name=name,
                city=rec_city or "ישראל",
                address=addr,
                phone=phone,
                extras=extra,
                email=email,
                notes="",
                status="",
            )
            if primary in SITE_CATS and rec_city and rec_city != "ישראל" and (phone or addr):
                n_p += 1
                rec = row_out(n=n_p, category=primary, source="OwnerAccountingExport", quality=0.88, verified=1, **base)
                promo.append(rec)
            else:
                n_q += 1
                rec = row_out(
                    n=n_q,
                    category=primary or "unmapped",
                    source="OwnerAccountingExport",
                    quality=0.4,
                    verified=0,
                    **base,
                )
                rec["review_reason"] = "name-only-unmapped" if not primary else "thin-or-no-city"
                queue.append(rec)
    return promo, queue


def from_weekly(path: Path) -> tuple[list[dict], list[dict]]:
    promo, queue = [], []
    n_p = n_q = 0
    skip_sheets = {"ריכוז שבועי", "גיליון2"}
    for sheet, rows in xlsx_sheets(path):
        if sheet in skip_sheets:
            continue
        for r in rows:
            name = (r.get("A") or "").strip()
            if not name or name in HEADERISH or name.startswith("יום "):
                continue
            if len(name) < 3:
                continue
            addr = (r.get("B") or "").strip()
            notes = " ".join(filter(None, [(r.get("D") or "").strip(), (r.get("E") or "").strip()]))
            primary, extra = classify_text(f"{name} {addr} {notes}")
            city = addr.split()[0] if addr else ""
            # Prefer a locality token from address
            for part in re.split(r"[,\s]+", addr):
                if len(part) >= 3:
                    city = part
                    break
            base = dict(
                prefix="FLD",
                name=name,
                city=city or "ישראל",
                address=addr,
                phone="",
                extras=extra,
                notes=notes,
                status=f"route:{sheet}",
            )
            if primary in SITE_CATS and addr and city:
                n_p += 1
                rec = row_out(
                    n=n_p,
                    category=primary,
                    source="FieldRouteCard",
                    quality=0.82,
                    verified=1,
                    **base,
                )
                promo.append(rec)
            else:
                n_q += 1
                rec = row_out(
                    n=n_q,
                    category=primary or "unmapped",
                    source="FieldRouteCard",
                    quality=0.35,
                    verified=0,
                    **base,
                )
                rec["review_reason"] = "building-or-unlabeled" if not primary else "thin"
                queue.append(rec)
    return promo, queue


def merge_unique(rows: list[dict]) -> list[dict]:
    best: dict[tuple[str, str], dict] = {}
    for r in rows:
        key = (norm_name(r["business_name"]), norm_name(r["city"]))
        if key not in best:
            best[key] = r
            continue
        cur = best[key]
        secs = list(dict.fromkeys((cur.get("secondary_categories") or []) + (r.get("secondary_categories") or [])))
        if r["category"] != cur["category"] and r["category"] not in secs:
            secs.append(r["category"])
        if (r.get("phone") or "") and not (cur.get("phone") or ""):
            cur["phone"] = r["phone"]
        if (r.get("address") or "") and not (cur.get("address") or ""):
            cur["address"] = r["address"]
        cur["secondary_categories"] = secs
        cur["quality_score"] = max(float(cur.get("quality_score") or 0), float(r.get("quality_score") or 0))
    return list(best.values())


def main() -> None:
    aviad = UPLOADS / "________________.xlsx_-_DataSheet_c2cc.csv"
    acc = UPLOADS / "150801586716202512892138336986.xls_68c8.xlsx"
    weekly = UPLOADS / "____________________________a750.xlsx"

    p1, q1 = from_aviad(aviad)
    p2, q2 = from_accounting(acc)
    p3, q3 = from_weekly(weekly)

    promo = merge_unique(p1 + p2 + p3)
    queue = q1 + q2 + q3

    cnc = [r for r in promo if r["category"] in ("cnc_machining", "industrial_machines")]
    tools = [r for r in promo if r["category"] == "work_tools"]
    ceram = [r for r in promo if r["category"] == "ceramics_sanitary"]
    other = [r for r in promo if r["category"] not in ("cnc_machining", "industrial_machines", "work_tools", "ceramics_sanitary")]

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "industrial_cnc_catalog.json").write_text(json.dumps(cnc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "technical_supplies_catalog.json").write_text(json.dumps(tools, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "owner_export_review_queue.json").write_text(
        json.dumps(
            {
                "rule": "Avnei Sela: NULL > GUESS. building_materials/paint holds are not sold 16-cat packs.",
                "note": "Do not commit per-row queue PII. Re-run this script locally for the full queue.",
                "promoted": {
                    "cnc_and_machines": len(cnc),
                    "work_tools": len(tools),
                    "ceramics_from_routes": len(ceram),
                    "other_16": len(other),
                    "total_unique_promoted": len(promo),
                },
                "queue_rows": len(queue),
                "by_reason": dict(Counter(r.get("review_reason", "") for r in queue)),
                "by_category_promoted": dict(Counter(r["category"] for r in promo)),
                "by_region_promoted": dict(Counter(r["region"] for r in promo)),
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    summary = {
        "promoted_unique": len(promo),
        "cnc_catalog": len(cnc),
        "work_tools_catalog": len(tools),
        "ceramics_from_these_files": len(ceram),
        "review_queue": len(queue),
        "by_category": dict(Counter(r["category"] for r in promo)),
        "by_region": dict(Counter(r["region"] for r in promo)),
        "sources": {"aviad_promoted": len(p1), "accounting_promoted": len(p2), "weekly_promoted": len(p3)},
    }
    (OUT / "owner_export_build_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
