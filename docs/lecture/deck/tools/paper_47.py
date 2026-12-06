# 47 (07.12.2026, Oded): slide 16 ("מוצרי חדירה") no longer carries the carousel / Golan-tubes story.
# New background photo (ODEDPIC), new "בשטח / נכנסים" text, notes and control card cleaned.
# Slide 23 presenter notes get slide 24's culture wording. Nothing else touched.
import base64, io, json, pathlib, sys
from PIL import Image
deck = pathlib.Path(__file__).resolve().parent.parent
src = deck / "src" / "index.html"; assets = deck / "src" / "assets.js"
s = src.read_text(encoding="utf-8")
if "paper-47" in s: sys.exit("already applied")
def once(old, new):
    global s
    assert s.count(old) == 1, (old[:70], s.count(old))
    s = s.replace(old, new, 1)

# background photo
im = Image.open("E:/HASFALT/LECTURE ASPHALT/NEON/ODEDPIC/Gemini_Generated_Image_lwiocclwiocclwio.jfif").convert("RGB")
im.thumbnail((1600, 1600))
buf = io.BytesIO(); im.save(buf, "JPEG", quality=78, optimize=True)
a = assets.read_text(encoding="utf-8")
if "penetration:" not in a:
    j = a.rindex("};")
    a = a[:j].rstrip() + ("" if a[:j].rstrip().endswith(",") else ",") + f'\n      penetration: "data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode()}",\n' + a[j:]
    assets.write_text(a, encoding="utf-8")
print("image", im.size, len(buf.getvalue()) // 1024, "KB")

once("bg: ASSETS.carousel,", "bg: ASSETS.penetration,")
once('title: "מוצרי חדירה & מקרוסלת ברגים לקרוסלת ממתקים",', 'title: "מוצרי חדירה: נכנסים עם אחד, יוצאים עם אחד",')
once("open: \"חבר כאן בין ההגדרה של 'מוצר חדירה' (50 השפורפרות בגולן) לבין היצירתיות המוצרית של קרוסלת הברגים בכרמיאל.\",",
     "open: \"פתח בהגדרה של 'מוצר חדירה': מוצר ייחודי מהקטלוג, במחיר סביר, שפותח דלת אצל הלקוח, גם אם הוא מרוויח מעט ולא הכי רווחי.\",")
once('            "סיפור כרמיאל: קרוסלת ברגים למוסכים + ידיות צבעוניות ממלאי עודף → הפכה לקרוסלת ממתקים ובלונים בפיצוציות.",\n', "")
once('f: "מערכת אחסון תעשייתית רב-תאית, שנועדה למוסכים ולחנויות ברגים. הוספתי לה ידיות צבעוניות ומכרתי אותה לחנויות ממתקים, צעצועים ואחסון לגו."',
     'f: "מחפשים בקטלוג של החברה מוצר ייחודי במחיר סביר, ופותחים איתו דלת אצל הלקוח. גם אם הוא מרוויח מעט ולא הכי רווחי."')
once('f: "כרמיאל: קרוסלת ברגים למוסכים הפכה לקרוסלת ממתקים בפיצוציות."',
     'f: "מוצר שעבד במגזר אחד אפשר לנסות גם במגזרים אחרים."')

# control cards
ca = s.index("const CONTROL_CARDS = ") + len("const CONTROL_CARDS = "); cb = s.index(";\n", ca)
cc = json.loads(s[ca:cb])
assert "קרוסל" in cc[15]["story"]
cc[15]["story"] = "מחפשים בקטלוג מוצר ייחודי במחיר סביר, ופותחים איתו דלת אצל הלקוח."
old = "מכבדים את המשפחה של הצד השני, גם כשהיא שונה משלך."
assert cc[22]["couple"] == old
cc[22]["couple"] = "מכבדים את התרבות, המנהגים והדעות של הצד השני, גם כשהם שונים משלך. נזהרים לא להיגרר: כשמנסים להכניס אותנו לשיחה על אמונה, דת, פוליטיקה או ביטחון, לא נכנסים."
s = s[:ca] + json.dumps(cc, ensure_ascii=False) + s[cb:]

# slide 23 playbook note
once("בכל שלב של הסיפור מופיעה שורה זוגית. בסוף: 'מכבדים את המשפחה של הצד השני, גם כשהיא שונה משלך.'",
     "בכל שלב של הסיפור מופיעה שורה זוגית. בסוף: 'מכבדים את התרבות, המנהגים והדעות של הצד השני, גם כשהם שונים משלך.' 'נזהרים לא להיגרר: כשמנסים להכניס אותנו לשיחה על אמונה, דת, פוליטיקה או ביטחון, לא נכנסים.'")
s = s.replace("  </style>", "    /* paper-47 */\n  </style>", 1)
src.write_text(s, encoding="utf-8")
print("paper-47 applied")
