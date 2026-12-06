# 48 (07.12.2026, Oded "להוסיף שקף חדש"): new slide "מתעשייתי לצרכני" right after slide 16 (42 slides).
# Wording is Oded's carousel story only (no added claims, no couple line).
import json, pathlib, re, sys
deck = pathlib.Path(__file__).resolve().parent.parent
p = deck / "src" / "index.html"
s = p.read_text(encoding="utf-8")
if "מתעשייתי לצרכני" in s: sys.exit("already applied")
HEAD = re.compile(r"\n[ \t]*\{[ \t]*\n[ \t]*act:")
end = s.index("const CONTROL_CARDS")
hs = [m.start() for m in HEAD.finditer(s[:end])] + [end]
nxt = hs[16]                       # start (newline) of slide 17
slide = '''
{
        act: "מערכה ג׳ · פתיחת דלתות ויצירתיות",
        section: "נושא 07ב · מתעשייתי לצרכני",
        duration: "3 דק׳",
        bg: ASSETS.carousel,
        bgClass: "vis-bright",
        scrim: "scrim-split",
        title: "מתעשייתי לצרכני",
        playbook: {
          open: "ספר את הסיפור: מוצר שנועד למגזר אחד, ומצא את דרכו למגזרים אחרים.",
          points: [
            "מערכת אחסון תעשייתית רב-תאית, שנועדה למוסכים ולחנויות ברגים.",
            "הוספנו לה ידיות צבעוניות, והיא נמכרה לחנויות ממתקים, צעצועים ואחסון לגו.",
            "המסקנה: מוצר שננעל בסגמנט אחד יכול להצליח גם בסגמנטים אחרים."
          ],
          bridge: "ומוצר שעובד במגזר חדש מגיע אל הלקוח הבא. עכשיו נחזור לסיפור שבו דלת סגורה נפתחת.",
          newAgent: "לסוכן חדש: מחר בבוקר בדוק איזה מוצר שלך נמכר רק במגזר אחד, ולאיזה מגזר נוסף הוא יכול להתאים.",
          vetMirror: "לוותיק: איזה מוצר אתה מוכר שנים לאותו סוג לקוח, בלי לבדוק מי עוד יכול לרצות אותו?",
          manager: "למנהל: שאל את הצוות מחר: לאיזה מגזר עוד לא ניסינו למכור את המוצר הכי חזק שלנו?"
        },
        render: () => `
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div class="lg:col-span-7 space-y-5">
              <div class="ae-clip ae-d1 text-xs font-black tracking-[0.2em] text-[#EDE4D8] uppercase">אותו מוצר · מגזר אחר</div>
              <h2 class="ae-clip ae-d2 text-4xl sm:text-6xl font-black text-white leading-[1.06] text-cinema-shadow">
                מתעשייתי<br/><span class="text-[#EDE4D8]">לצרכני.</span>
              </h2>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="ae-clip ae-d3 rounded-2xl bg-black/70 backdrop-blur-md border border-white/15 p-4 flex flex-col gap-2">
                  <div class="text-xs font-black text-white/55">01 · המוצר</div>
                  <p class="text-sm sm:text-base text-white/90 leading-relaxed">מערכת אחסון תעשייתית רב-תאית, שנועדה למוסכים ולחנויות ברגים.</p>
                </div>
                <div class="ae-clip ae-d4 rounded-2xl bg-black/70 backdrop-blur-md border border-white/15 p-4 flex flex-col gap-2">
                  <div class="text-xs font-black text-white/55">02 · מה הוספנו</div>
                  <p class="text-sm sm:text-base text-white/90 leading-relaxed">ידיות צבעוניות.</p>
                </div>
                <div class="ae-clip ae-d4 rounded-2xl bg-black/70 backdrop-blur-md border border-[#C9614A]/55 p-4 flex flex-col gap-2">
                  <div class="text-xs font-black text-white/55">03 · למי מכרנו</div>
                  <p class="text-sm sm:text-base text-white/90 leading-relaxed">לחנויות ממתקים, צעצועים ואחסון לגו.</p>
                </div>
              </div>
              <div class="ae-clip ae-d4 rounded-2xl bg-black/65 backdrop-blur-md border border-[#F2ECE4]/30 px-5 py-3.5">
                <div class="text-sm sm:text-base font-black text-white">מוצר שננעל בסגמנט אחד יכול להצליח גם בסגמנטים אחרים.</div>
              </div>
            </div>
            <div class="lg:col-span-5"></div>
          </div>
        `
      },
'''
s = s[:nxt + 1] + slide.lstrip("\n") + s[nxt + 1:]
ca = s.index("const CONTROL_CARDS = ") + len("const CONTROL_CARDS = "); cb = s.index(";\n", ca)
cc = json.loads(s[ca:cb])
cc.insert(16, {"n": 0, "say": ["מערכת אחסון תעשייתית רב-תאית, למוסכים ולחנויות ברגים.", "הוספנו ידיות צבעוניות, ומכרנו לחנויות ממתקים, צעצועים ואחסון לגו.", "מוצר שננעל בסגמנט אחד יכול להצליח גם בסגמנטים אחרים."],
  "story": "מתעשייתי לצרכני: אותו מוצר, מגזר אחר.", "couple": "", "bridge": "ומוצר שעובד במגזר חדש מגיע אל הלקוח הבא.",
  "ask": {"q": "איזה מוצר שלך נמכר רק במגזר אחד?", "a": "שואלים: לאיזה מגזר עוד לא ניסינו למכור את המוצר הכי חזק שלנו?"}})
for i, x in enumerate(cc): x["n"] = i + 1
s = s[:ca] + json.dumps(cc, ensure_ascii=False) + s[cb:]
s = s.replace("  </style>", "    /* paper-48 */\n  </style>", 1)
p.write_text(s, encoding="utf-8")
print("paper-48 applied; slides now", len(cc))
