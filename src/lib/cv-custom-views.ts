/**
 * Customer pages for the job-tailored CV (/cv-custom/view/<token>):
 *  - review: match report, before/after with changes marked, questions, and
 *    "approve" / "send a correction" — nothing is produced before approval;
 *  - delivered: the files to download (open 30 days from delivery).
 */
import type { CvData } from "./cv-model";
import type { MatchReport } from "./cv-job-match";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const PAGE_CSS = `
:root{--ink:#16202f;--muted:#5a6476;--line:#dfe3ea;--bg:#f5f6f8;--card:#fff;--accent:#1e3a8a;--ok:#1f7a4d;--okbg:#e6f4ec;--mid:#8a6400;--midbg:#fbf3dc;--no:#a1312a;--nobg:#fbe9e7;--chg:#fff3c4}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:Heebo,Arial,sans-serif;font-size:17px;line-height:1.6}
.wrap{max-width:860px;margin:0 auto;padding:24px 16px 60px;display:grid;gap:18px}
h1{font-size:1.6rem;margin:0}h2{font-size:1.2rem;margin:0 0 8px}p{margin:0 0 8px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;min-width:0}
.score{font-size:2.4rem;font-weight:900;color:var(--accent)}
ul.m{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}ul.m li{display:flex;flex-wrap:wrap;gap:4px 10px;padding:8px 12px;border-radius:10px}
ul.m em{font-style:normal;font-weight:700;margin-inline-start:auto}.ok{background:var(--okbg)}.mid{background:var(--midbg)}.no{background:var(--nobg)}
.ba{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.ba>div{background:var(--bg);border-radius:10px;padding:12px;min-width:0}
.ba ul{padding-inline-start:20px;margin:6px 0}.chg{background:var(--chg);border-radius:4px}.small{color:var(--muted);font-size:.92rem}
textarea{width:100%;min-height:110px;font:inherit;font-size:18px;border:2px solid #94a3b8;border-radius:12px;padding:10px}
.btns{display:flex;flex-wrap:wrap;gap:10px}button,.btn{min-height:52px;border-radius:12px;font:inherit;font-weight:800;font-size:1.05rem;padding:0 22px;cursor:pointer;border:0;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.primary{background:var(--accent);color:#fff}.secondary{background:#fff;color:var(--ink);border:2px solid var(--line)}
.files{display:grid;gap:10px}.files a{justify-content:space-between;background:var(--card);border:2px solid var(--line);color:var(--ink)}
#msg{font-weight:700}`;

function shell(title: string, body: string): string {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>${PAGE_CSS}</style></head><body><div class="wrap">${body}</div></body></html>`;
}

const STATUS: Record<string, [string, string]> = { prominent: ["כבר מופיע ובולט", "ok"], buried: ["קיים אצלך — הדגשנו אותו", "mid"], missing: ["חסר — לא הוספנו (לא ממציאים)", "no"] };

function lines(list: string[], other: string[]): string {
  const o = new Set(other);
  return list.map((x) => `<li${o.has(x) ? "" : ' class="chg"'}>${esc(x)}</li>`).join("");
}

function beforeAfter(before: CvData, after: CvData): string {
  const side = (cv: CvData, other: CvData, title: string) => `<div><h2>${title}</h2>
<p><b${cv.basics.label !== other.basics.label ? ' class="chg"' : ""}>${esc(cv.basics.label)}</b></p>
<p${cv.basics.summary !== other.basics.summary ? ' class="chg"' : ""}>${esc(cv.basics.summary)}</p>
${cv.work.map((w, i) => `<p style="margin-top:8px"><b>${esc(w.position)}</b> · ${esc(w.name)}</p><ul>${lines(w.highlights, other.work[i]?.highlights ?? [])}</ul>`).join("")}
<p class="small">${cv.skills.map(esc).join(" · ")}</p></div>`;
  return `<div class="ba">${side(before, after, "לפני")}${side(after, before, "אחרי — מותאם למשרה")}</div>`;
}

export function renderCvCustomReview(args: {
  token: string;
  orderNo: string;
  jobTitle: string;
  report: MatchReport;
  before: CvData;
  after: CvData;
  englishIncluded: boolean;
  removedCount: number;
  revisionsLeft: number;
}): string {
  const r = args.report;
  const items = r.items.map((i) => `<li class="${STATUS[i.status][1]}"><b>${esc(i.keyword)}</b><span class="small">${i.level === "must" ? "דרישת חובה" : "יתרון"}</span><em>${STATUS[i.status][0]}</em></li>`).join("");
  const questions = r.questions.length
    ? `<div class="card"><h2>שאלה קצרה במקום לנחש</h2><ul>${r.questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ul><p class="small">אם התשובה כן — כתבו אותה למטה ונעדכן. אם לא — פשוט אשרו.</p></div>`
    : "";
  const body = `
<header><p class="small">הזמנה ${esc(args.orderNo)}</p><h1>${r.items.length ? "קורות החיים שלך מותאמים למשרה" : "קורות החיים שלך לתפקיד"}: ${esc(args.jobTitle || "המשרה שבחרת")}</h1>
<p>בדקו את השינויים. בצהוב: מה שנוסח או סודר מחדש. העובדות לא השתנו. הקבצים יופקו רק אחרי האישור שלך.</p></header>
${r.items.length ? `<div class="card"><h2>כמה קורות החיים מתאימים למשרה</h2><p class="score">${r.score}%</p><ul class="m">${items}</ul>
${args.removedCount ? `<p class="small" style="margin-top:8px">הסרנו ${args.removedCount} ניסוחים שהכילו פרט שלא מופיע בקורות החיים המקוריים.</p>` : ""}</div>` : args.removedCount ? `<div class="card"><p class="small">הסרנו ${args.removedCount} ניסוחים שהכילו פרט שלא מסרתם.</p></div>` : ""}
${questions}
<div class="card">${beforeAfter(args.before, args.after)}${args.englishIncluded ? '<p class="small" style="margin-top:8px">הגרסה באנגלית תיכתב מאותו נוסח אחרי האישור.</p>' : ""}</div>
<div class="card"><h2>הכול נכון?</h2>
<label for="notes" class="small">תיקונים או תשובות (לא חובה). אפשר לכתוב רק עובדות נכונות — מה שתכתבו כאן נכנס לקורות החיים.</label>
<textarea id="notes" maxlength="3000" placeholder="למשל: כן, עבדתי עם SAP שנתיים בחברת X"></textarea>
<div class="btns" style="margin-top:10px"><button class="primary" id="approve">מאשר/ת — הפיקו את הקבצים</button>
${args.revisionsLeft > 0 ? `<button class="secondary" id="revise">שלחו תיקון ועדכנו (נשארו ${args.revisionsLeft})</button>` : ""}</div>
<p id="msg" role="status" aria-live="polite"></p></div>
<script>
(function(){var t=${JSON.stringify(args.token)};var m=document.getElementById("msg");
function go(action){var notes=document.getElementById("notes").value.trim();if(action==="revise"&&!notes){m.textContent="כתבו מה לתקן, ואז לחצו שוב.";return;}
document.querySelectorAll("button").forEach(function(b){b.disabled=true});m.textContent=action==="approve"?"מפיקים את הקבצים…":"שולחים את התיקון…";
fetch("/api/cv-custom/decision",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:t,action:action,notes:notes})}).then(function(r){return r.json()}).then(function(d){
if(d.ok){m.textContent=d.message||"התקבל.";setTimeout(function(){location.reload()},action==="approve"?3000:1500)}else{m.textContent=d.error||"משהו לא עבד. נסו שוב.";document.querySelectorAll("button").forEach(function(b){b.disabled=false})}})
.catch(function(){m.textContent="אין חיבור. נסו שוב.";document.querySelectorAll("button").forEach(function(b){b.disabled=false})})}
document.getElementById("approve").onclick=function(){go("approve")};var rv=document.getElementById("revise");if(rv)rv.onclick=function(){go("revise")};})();
</script>`;
  return shell("קורות חיים מותאמים — לאישורך", body);
}

export function renderCvCustomWaiting(orderNo: string, text: string): string {
  return shell("קורות חיים מותאמים", `<header><p class="small">הזמנה ${esc(orderNo)}</p><h1>אנחנו על זה</h1></header><div class="card"><p>${esc(text)}</p><p class="small">הדף מתעדכן לבד. אפשר גם לסגור — נשלח מייל.</p></div><script>setTimeout(function(){location.reload()},20000)</script>`);
}

export function renderCvCustomDelivered(args: { orderNo: string; token: string; files: Array<{ name: string; label: string; hint: string }>; open: boolean; daysLeft: number }): string {
  const files = args.open
    ? `<div class="files">${args.files.map((f) => `<a class="btn" href="/cv-custom/file/${esc(args.token)}/${esc(f.name)}"><span>${esc(f.label)}</span><span class="small">${esc(f.hint)}</span></a>`).join("")}</div>
<p class="small" style="margin-top:10px">הקבצים פתוחים להורדה עוד ${args.daysLeft} ימים. כדאי לשמור עותק.</p>`
    : `<p>תקופת ההורדה (30 יום) הסתיימה. אם צריך עותק — כתבו לנו בטופס יצירת הקשר עם מספר ההזמנה.</p>`;
  return shell("קורות החיים שלך מוכנים", `<header><p class="small">הזמנה ${esc(args.orderNo)}</p><h1>קורות החיים שלך מוכנים</h1></header>
<div class="card"><h2>הקבצים</h2>${files}</div>
<div class="card"><h2>איזה קובץ לשלוח?</h2><ul><li><b>PDF מעוצב</b> — כששולחים לאדם (מייל למגייס, וואטסאפ).</li><li><b>גרסת ATS</b> — כשמעלים לאתר משרות או למערכת גיוס. טקסט נקי שמערכות קוראות טוב.</li><li><b>Word</b> — אם רוצים לערוך בעצמכם, וגם הכי בטוח למערכות גיוס בעברית.</li></ul></div>
<div class="card" style="border:2px solid #3F4A28;background:#FFFBF4">
  <p class="small" style="color:#3F4A28;font-weight:800;margin:0 0 6px">השלב הבא אחרי קורות החיים · 29 ₪ חד-פעמי (ללא מנוי)</p>
  <h2 style="margin:0 0 8px">ערכת הכנה לראיון + הודעת וואטסאפ ומייל למגייס</h2>
  <p style="margin:0 0 12px">בלי למלא פרטים מחדש — מבוסס על קורות החיים והמשרה שכבר יצרת: 9 שאלות ראיון ממוקדות עם נקודות תשובה מהשטח, 3 נקודות תורפה אפשריות ואיך לענות עליהן, והודעת וואטסאפ + מייל מוכנים לשליחה ישירה למגייס.</p>
  <a class="btn" style="background:#3F4A28;color:#fff;border-color:#3F4A28;justify-content:center" href="/services/interview-pack/?token=${esc(args.token)}"><span>לתצוגה מקדימה של ערכת ההכנה (29 ₪) ←</span></a>
</div>`);
}
