// Builds docs/marketing/fb-profile-kit/: the 24 approved official-round posts as a manual scheduling kit
// for Oded's professional-mode profile (facebook.com/ASPHALTodedperetz), which the Graph API cannot post to.
// Images are copied in posting order (01-..., 02-...), and index.html shows each post with its date,
// image and a copy button. Source: docs/marketing/official-page-round.json (approved 6.11.2026).
// Run: node scripts/make-fb-profile-kit.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const round = JSON.parse(readFileSync(new URL("docs/marketing/official-page-round.json", root), "utf8"));
const out = new URL("docs/marketing/fb-profile-kit/", root);
mkdirSync(new URL("images/", out), { recursive: true });

const days = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const he = (d) => d.split("-").reverse().join(".");

const posts = round.map((p) => {
  const file = `${String(p.order).padStart(2, "0")}-${p.date}-${p.slug}.jpg`;
  copyFileSync(new URL(`public/og/${p.slug}.jpg`, root), new URL(`images/${file}`, out));
  return { ...p, file, day: days[new Date(`${p.date}T00:00:00Z`).getUTCDay()] };
});

// Week headers between Sunday groups, so the long list reads as five short weeks.
let week = 0;
const cards = posts
  .map((p, i) => {
    const sunday = i === 0 || p.day === "ראשון";
    if (sunday) week += 1;
    const head = sunday ? `<h2 class="week"><span>שבוע ${week}</span></h2>` : "";
    const dow = new Date(`${p.date}T00:00:00Z`).getUTCDay();
    return `${head}<article class="post" data-dow="${dow}" id="p${p.order}">
  <header>
    <div class="date"><span class="day">יום ${p.day}</span><span class="dm">${he(p.date).slice(0, 5)}</span></div>
    <div class="meta"><span class="time">18:00</span><span class="n">פוסט ${p.order} מתוך ${posts.length}</span></div>
    <label class="done"><input type="checkbox" data-id="${p.order}"><span>תוזמן</span></label>
  </header>
  <div class="body">
    <img src="images/${p.file}" alt="${esc(p.slug)}" loading="lazy">
    <div class="file">קובץ: <code>images/${p.file}</code></div>
    <textarea readonly rows="4">${esc(p.message)}</textarea>
    <button type="button" class="copy">העתקת הטקסט</button>
  </div>
</article>`;
  })
  .join("\n");

const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ערכת תזמון: 24 פוסטים לפרופיל ASPHALTodedperetz</title>
<style>
/* Site palette (cream, ink, brick) plus earthy day colours. No navy, gold, strong orange or light blue (CLAUDE.md rule 3). */
:root{--cream:#FBF7F1;--sand:#EFE4D2;--ink:#2E2118;--brown:#54453A;--brick:#6E3226;--line:#E3D6C2}
*{box-sizing:border-box}
body{margin:0;background:linear-gradient(180deg,#F1E7D8 0,#FBF7F1 420px);color:var(--ink);font-family:Heebo,Arial,sans-serif;line-height:1.5}
.hero{background:var(--ink);color:var(--cream);padding:28px 18px 34px;position:relative;overflow:hidden}
.hero::after{content:"";position:absolute;left:0;right:0;bottom:12px;height:6px;background:repeating-linear-gradient(90deg,#B9A48E 0 46px,transparent 46px 80px);opacity:.7}
.hero .in{max-width:760px;margin:0 auto}
.brand{font-weight:900;font-size:15px;letter-spacing:.5px;color:#D9C7AE}
h1{font-size:30px;line-height:1.15;margin:6px 0 8px;font-weight:900}
.hero p{margin:0;color:#E6D9C6;font-size:16px}
main{max-width:760px;margin:0 auto;padding:0 14px 80px}
.bar{background:#fff;border-radius:18px;margin:-18px 0 18px;padding:14px 16px;box-shadow:0 10px 28px rgba(46,33,24,.12);position:relative}
.bar .t{display:flex;justify-content:space-between;font-weight:800;margin-bottom:8px}
.bar .t b{color:var(--brick)}
.track{height:10px;border-radius:99px;background:var(--sand);overflow:hidden}
.fill{height:100%;width:0;background:linear-gradient(90deg,#6E3226,#9C4A35);border-radius:99px;transition:width .3s}
.steps{background:#fff;border:1px solid var(--line);border-radius:18px;padding:16px 18px;margin:0 0 8px}
.steps strong{font-size:17px}
.steps ol{margin:10px 0 0;padding:0;list-style:none;counter-reset:s}
.steps li{counter-increment:s;position:relative;padding:4px 40px 8px 0}
.steps li::before{content:counter(s);position:absolute;right:0;top:3px;width:28px;height:28px;border-radius:50%;background:var(--sand);color:var(--brick);font-weight:900;display:flex;align-items:center;justify-content:center}
.week{display:flex;align-items:center;gap:10px;margin:26px 2px 12px;font-size:15px;color:var(--brown)}
.week::after{content:"";flex:1;height:1px;background:var(--line)}
.week span{font-weight:900;background:var(--sand);padding:4px 14px;border-radius:99px}
.post{--c:var(--brick);background:#fff;border-radius:18px;margin-bottom:16px;overflow:hidden;box-shadow:0 6px 18px rgba(46,33,24,.08);border:1px solid var(--line)}
.post[data-dow="0"]{--c:#6E3226}.post[data-dow="1"]{--c:#4F6131}.post[data-dow="2"]{--c:#6A3B5A}.post[data-dow="3"]{--c:#2F5A4C}.post[data-dow="4"]{--c:#7E4A2E}
header{display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--c);color:#fff}
.date{display:flex;flex-direction:column;line-height:1.1;min-width:84px}
.day{font-size:14px;opacity:.9;font-weight:700}
.dm{font-size:28px;font-weight:900;letter-spacing:-.5px}
.meta{flex:1;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.time{background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);padding:2px 12px;border-radius:99px;font-weight:900;font-size:15px;direction:ltr}
.n{font-size:13px;opacity:.85}
.done{display:flex;align-items:center;gap:6px;font-weight:800;cursor:pointer;background:rgba(255,255,255,.15);padding:6px 12px;border-radius:99px}
.done input{width:18px;height:18px;accent-color:#fff;margin:0}
.body{padding:14px}
img{width:100%;border-radius:12px;display:block;border:1px solid var(--line)}
.file{font-size:12.5px;color:var(--brown);margin:8px 0}
code{direction:ltr;unicode-bidi:embed;background:var(--cream);padding:1px 6px;border-radius:6px}
textarea{width:100%;font:inherit;font-size:16px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--cream);color:var(--ink);resize:vertical}
.copy{display:block;width:100%;margin-top:10px;background:var(--c);color:#fff;border:0;border-radius:12px;padding:13px 22px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.copy.ok{background:var(--ink)}
.post.is-done{opacity:.6}
.post.is-done header{background:#8C7F72}
.post.is-done .copy{background:#8C7F72}
@media (min-width:700px){.copy{width:auto;display:inline-block}}
</style></head><body>
<div class="hero"><div class="in"><div class="brand">על האספלט · ערכת תזמון</div>
<h1>24 פוסטים לפרופיל, שירות אחד ביום</h1>
<p>ראשון עד חמישי ב-18:00. בכל פוסט: תמונת השירות, הקישור ו"אתר בהרצה". הלוח אושר ב-6.11.2026.</p></div></div>
<main>
<div class="bar"><div class="t"><span>התקדמות</span><b id="progress"></b></div><div class="track"><div class="fill" id="fill"></div></div></div>
<div class="steps"><strong>איך מתזמנים פוסט (במחשב)</strong><ol>
<li>להיכנס לפרופיל: facebook.com/ASPHALTodedperetz ← "כאן אפשר לשתף מחשבה...".</li>
<li>ללחוץ כאן על <b>העתקת הטקסט</b> ולהדביק בחלון הפוסט.</li>
<li>תמונה/סרטון ← לבחור את הקובץ שכתוב בכרטיס (מתיקיית <code>images</code> שליד הקובץ הזה).</li>
<li>ללחוץ על אפשרויות התזמון (סמל השעון או "תזמון") ← לבחור את התאריך ואת 18:00 ← <b>תזמון</b>.</li>
<li>לסמן כאן <b>תוזמן</b>. הסימון נשמר בדפדפן הזה.</li>
</ol></div>

${cards}
</main>
<script>
const KEY = "fb-profile-kit-done";
const done = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
const total = document.querySelectorAll(".post").length;
function render() {
  document.querySelectorAll('.done input').forEach((cb) => {
    cb.checked = done.has(cb.dataset.id);
    cb.closest(".post").classList.toggle("is-done", cb.checked);
  });
  document.getElementById("progress").textContent = done.size + " מתוך " + total;
  document.getElementById("fill").style.width = (100 * done.size / total) + "%";
}
document.addEventListener("change", (e) => {
  if (!e.target.matches(".done input")) return;
  e.target.checked ? done.add(e.target.dataset.id) : done.delete(e.target.dataset.id);
  localStorage.setItem(KEY, JSON.stringify([...done]));
  render();
});
document.addEventListener("click", async (e) => {
  if (!e.target.matches(".copy")) return;
  const text = e.target.previousElementSibling.value;
  try { await navigator.clipboard.writeText(text); } catch { e.target.previousElementSibling.select(); document.execCommand("copy"); }
  e.target.textContent = "הועתק"; e.target.classList.add("ok");
  setTimeout(() => { e.target.textContent = "העתקת הטקסט"; e.target.classList.remove("ok"); }, 1500);
});
render();
</script></body></html>
`;
writeFileSync(new URL("index.html", out), html);
console.log(`${posts.length} posts -> docs/marketing/fb-profile-kit/`);
