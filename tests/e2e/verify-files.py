"""Opens every generated PDF/DOCX and checks: real text (not an image), Hebrew in logical order,
page count, file size, RTL markers in Word. Usage: python3 verify_files.py <dir> [<dir>...]"""
import sys, os, re, json, zipfile, glob
import pdfplumber, docx, subprocess

HEB = re.compile(r"[֐-׿]")
# Words that must read correctly when the text is in logical order; reversed text yields e.g. "ןויסינ".
PROBES = ["להעתקה לטופס הרשמי", "הצהרה", "חמש תביעות", "מגן נהג", "ניסיון", "השכלה", "כישורים", "תביעה", "התובע", "נספח", "שפות", "תקציר", "חוויה", "Experience", "Education"]

def check_pdf(path):
    r = {"file": os.path.basename(path), "type": "pdf", "bytes": os.path.getsize(path)}
    with pdfplumber.open(path) as pdf:
        r["pages"] = len(pdf.pages)
        text = "\n".join((p.extract_text() or "") for p in pdf.pages)
        r["images"] = sum(len(p.images) for p in pdf.pages)
        # A page that is one big image with no text is a scan, not a text PDF.
        r["image_only_pages"] = sum(1 for p in pdf.pages if not (p.extract_text() or "").strip() and p.images)
        fonts = set()
        for p in pdf.pages:
            for c in p.chars[:400]:
                fonts.add(c.get("fontname", "").split("+")[-1])
        r["fonts"] = sorted(f for f in fonts if f)[:4]
    # pdfplumber returns Hebrew in visual order, so the text check uses poppler (pdftotext), which
    # applies bidi like the parsers ATS systems use. pdfplumber is kept for images and fonts only.
    text = subprocess.run(["pdftotext", "-enc", "UTF-8", path, "-"], capture_output=True, text=True).stdout
    text = re.sub(r"[\u200e\u200f\u202a-\u202e]", "", text)
    r["chars"] = len(text)
    r["hebrew_chars"] = len(HEB.findall(text))
    r["probes_found"] = [w for w in PROBES if w in text]
    r["probes_reversed"] = [w for w in PROBES if HEB.search(w) and w[::-1] in text and w not in text]
    r["replacement_chars"] = text.count("�") + text.count("□")
    r["ok"] = r["chars"] > 200 and r["image_only_pages"] == 0 and not r["probes_reversed"] and r["replacement_chars"] == 0 and r["bytes"] > 2000
    return r

def check_docx(path):
    r = {"file": os.path.basename(path), "type": "docx", "bytes": os.path.getsize(path)}
    d = docx.Document(path)
    text = "\n".join(p.text for p in d.paragraphs)
    for t in d.tables:
        for row in t.rows:
            for cell in row.cells:
                text += "\n" + cell.text
    xml = zipfile.ZipFile(path).read("word/document.xml").decode("utf8")
    r["paragraphs"] = len(d.paragraphs)
    r["chars"] = len(text)
    r["hebrew_chars"] = len(HEB.findall(text))
    r["bidi_paragraphs"] = xml.count("<w:bidi/>") + xml.count("<w:bidi ")
    r["rtl_runs"] = xml.count("<w:rtl/>") + xml.count("<w:rtl ")
    r["tables"] = len(d.tables)
    r["tables_rtl"] = xml.count("<w:bidiVisual")
    r["probes_found"] = [w for w in PROBES if w in text]
    hebrew = r["hebrew_chars"] > 50
    r["ok"] = r["chars"] > 200 and (not hebrew or r["bidi_paragraphs"] > 0) and (not hebrew or r["tables"] == 0 or r["tables_rtl"] >= r["tables"]) and r["bytes"] > 2000
    return r

out = []
for d in sys.argv[1:]:
    for path in sorted(glob.glob(os.path.join(d, "**", "*"), recursive=True)):
        try:
            if path.endswith(".pdf"): out.append(check_pdf(path))
            elif path.endswith(".docx"): out.append(check_docx(path))
        except Exception as e:
            out.append({"file": os.path.basename(path), "error": str(e)[:120], "ok": False})
json.dump(out, open("/tmp/qa/files-report.json", "w"), ensure_ascii=False, indent=1)
bad = [x for x in out if not x.get("ok")]
for x in out:
    flag = "OK " if x.get("ok") else "BAD"
    if x.get("type") == "pdf":
        print(f"{flag} {x['file'][:44]:44} pdf  {x['bytes']//1024:>4}KB p={x['pages']} he={x['hebrew_chars']:>5} imgOnly={x['image_only_pages']} rev={x['probes_reversed']} fonts={x['fonts'][:2]}")
    elif x.get("type") == "docx":
        print(f"{flag} {x['file'][:44]:44} docx {x['bytes']//1024:>4}KB he={x['hebrew_chars']:>5} bidi={x['bidi_paragraphs']} rtlRuns={x['rtl_runs']} tables={x['tables']}/{x['tables_rtl']}")
    else:
        print(flag, x)
print(f"\n{len(out)} files, {len(bad)} failed")
