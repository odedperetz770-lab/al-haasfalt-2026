# 45 (07.12.2026): slide 15 flicker. The odometer text and the caption changed width/height while counting
# (the counter box wrapped and un-wrapped, the slide refit 1.315 -> 1.159). Reserve the final width of the
# counter and the tallest caption before counting starts, so nothing reflows.
import pathlib, sys
deck = pathlib.Path(__file__).resolve().parent.parent
p = deck / "src" / "index.html"
s = p.read_text(encoding="utf-8")
if "paper-45" in s:
    sys.exit("already applied")
def once(old, new):
    global s
    assert s.count(old) == 1, (old[:70], s.count(old))
    s = s.replace(old, new)
once("""      const btns = document.getElementById('golan-triggers');

      function animateCount(""",
"""      const btns = document.getElementById('golan-triggers');
      // paper-45: reserve the widest counter text and the tallest caption up front (no reflow while counting)
      (function reserve() {
        const fin = steps.reduce((a, st) => { const t = `${st.prefix}${st.target.toLocaleString()}${st.suffix}`; return t.length > a.length ? t : a; }, '');
        const keep = counterEl.textContent;
        counterEl.style.display = 'inline-block'; counterEl.textContent = fin;
        counterEl.style.minWidth = counterEl.offsetWidth + 'px'; counterEl.style.textAlign = 'right';
        counterEl.textContent = keep;
        let tall = 0; const kc = capEl.textContent;
        steps.forEach((st) => { capEl.textContent = st.caption; tall = Math.max(tall, capEl.offsetHeight); });
        capEl.textContent = kc; capEl.style.minHeight = tall + 'px';
        const wrap = counterEl.closest('.border-y'); if (wrap) wrap.style.flexWrap = 'nowrap';
      })();

      function animateCount(""")
s = s.replace("  </style>", "    /* paper-45 */\n  </style>", 1)
p.write_text(s, encoding="utf-8")
print("paper-45 applied")
