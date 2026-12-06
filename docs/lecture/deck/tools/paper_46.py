# 46 (07.12.2026, Oded): readability over the photos. A uniform light plate behind every block of text that
# sits directly on a photo (maximal "bare" subtrees; cards that already have a panel are left alone), dark text,
# and bigger small text (cards, quotes, labels). Structure and wording untouched.
import pathlib, sys
deck = pathlib.Path(__file__).resolve().parent.parent
p = deck / "src" / "index.html"
s = p.read_text(encoding="utf-8")
if "paper-46" in s:
    sys.exit("already applied")
def once(old, new):
    global s
    assert s.count(old) == 1, (old[:70], s.count(old))
    s = s.replace(old, new, 1)

css = """    /* ===== paper-46: readable over the photos ===== */
    body.paper.paper #slide-root .paper-plate { background: rgba(252,248,241,0.84); -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px); border-radius: 1.25rem; padding: 0.85rem 1.3rem; box-shadow: 0 6px 26px rgba(40,34,28,0.09); text-shadow: none; }
    body.paper.paper #slide-root .paper-plate :is(h1,h2,h3,p,div,span) { text-shadow: none !important; }
    body.paper.paper #slide-root :is([class*="text-xs"],[class*="text-[10px]"],[class*="text-[11px]"],[class*="text-[12px]"],[class*="text-[13px]"]) { font-size: 0.97rem !important; line-height: 1.5 !important; }
    body.paper.paper #slide-root [class*="text-sm"] { font-size: 1.1rem !important; line-height: 1.55 !important; }
    body.paper.paper #slide-root .card-photo { font-size: 0; }
  </style>"""
i = s.index("  </style>")
s = s[:i] + css + s[i + len("  </style>"):]

js = """
    // paper-46: one light plate behind each maximal block of bare text (text sitting directly on a photo)
    function paperPlates() {
      const root = document.getElementById('slide-root');
      if (!root) return;
      root.querySelectorAll('.paper-plate').forEach((e) => e.classList.remove('paper-plate'));
      const hasPanel = (e) => {
        const cs = getComputedStyle(e);
        const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
        const a = m ? (m[1].split(',').length > 3 ? parseFloat(m[1].split(',')[3]) : 1) : 0;
        return a >= 0.3 || (cs.backgroundImage && cs.backgroundImage !== 'none') || e.tagName === 'IMG' || e.tagName === 'SVG' || e.tagName === 'svg' || e.tagName === 'CANVAS' || e.tagName === 'BUTTON' || e.tagName === 'INPUT';
      };
      const walk = (el) => {
        if (el.offsetParent === null && el !== root) return;
        const kids = Array.from(el.children).filter((c) => c.offsetParent !== null);
        kids.forEach((c) => {
          const txt = (c.textContent || '').trim();
          if (!txt) return;
          const bare = !hasPanel(c) && !Array.from(c.querySelectorAll('*')).some((d) => d.offsetParent !== null && hasPanel(d));
          if (bare && txt.length > 3) { c.classList.add('paper-plate'); return; }
          if (!hasPanel(c)) walk(c);
        });
      };
      walk(root);
    }

    renderSlide(0);"""
once("\n    renderSlide(0);", js)
once("try { paperCoupleOne(); paperCoupleSoft(); paperCardPhotos(); paperFit(); }", "try { paperCoupleOne(); paperCoupleSoft(); paperCardPhotos(); paperPlates(); paperFit(); }")
once("      paperStrip();\n      paperCoupleOne();\n      paperCoupleSoft();\n      paperCardPhotos();\n", "      paperStrip();\n      paperCoupleOne();\n      paperCoupleSoft();\n      paperCardPhotos();\n      paperPlates();\n")
p.write_text(s, encoding="utf-8")
print("paper-46 applied")
