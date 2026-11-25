// Builds review/index.html: one local viewing page for the CV campaign (texts for approval + feed image + vertical videos).
// The post texts, links and ids come from the code (CV_DRAFTS, campaignLink, itemIdFor, checkCampaignText), so the page
// shows exactly what the queue would send. Nothing is uploaded or posted. No prices in posts (existing rule).
// Usage (from the repo root): node --experimental-strip-types --no-warnings --import <test-resolve-hook> marketing/cv-campaign/review/build-review.ts
import fs from "node:fs";
import path from "node:path";
import { CV_DRAFTS, CV_SERVICES, campaignLink, itemIdFor } from "../../../src/lib/marketing/cv-campaign.ts";
import { checkCampaignText } from "../../../src/lib/marketing/campaign-brief.ts";

const OUT = path.join("marketing", "cv-campaign", "review", "index.html");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const NAMES = { upgrade: "שדרוג מסמך קיים", scratch: "בנייה מאפס", tailored: "התאמה למשרה" } as const;

const rows = CV_DRAFTS.map((d) => {
  const s = CV_SERVICES.find((x) => x.id === d.service)!;
  const id = itemIdFor(s.id, d.variant, d.text, "facebook_page");
  const fbLink = campaignLink(s.url, id, "facebook");
  const fbText = d.text + fbLink;
  const fbProblems = checkCampaignText(fbText, { url: s.url, facts: s.facts });
  // TikTok: links in a TikTok caption are not clickable. Same body text; the link line is NOT added (proposal, not approved).
  const ttLink = campaignLink(s.url, id, "tiktok");
  const ttProblems = checkCampaignText(d.text, { url: s.url, facts: s.facts });
  return { d, s, id, fbText, fbProblems, ttLink, ttProblems };
});

const card = (r: (typeof rows)[number], i: number) => `
<article class="draft">
  <header><span class="num">${i + 1}</span><h3>${NAMES[r.d.variant]}</h3><span class="svc">${esc(r.s.name)}</span></header>
  <p class="todo">TODO: תוכן ממתין לאישור עודד</p>
  <div class="cols">
    <section><h4>פייסבוק: הטקסט המדויק שהתור ישלח</h4><pre dir="rtl">${esc(r.fbText)}</pre>
      <p class="chk ${r.fbProblems.length ? "bad" : "ok"}">בדיקת האתר (checkCampaignText): ${r.fbProblems.length ? esc(r.fbProblems.join(" · ")) : "עובר"}</p></section>
    <section><h4>טיקטוק: טקסט מוצע (בלי קישור בכיתוב)</h4><pre dir="rtl">${esc(r.d.text)}</pre>
      <p class="chk ${r.ttProblems.length ? "bad" : "ok"}">בדיקת האתר: ${r.ttProblems.length ? esc(r.ttProblems.join(" · ")) : "עובר"}</p>
      <p class="note">קישור מעקב מוכן, אם יוחלט על קישור בפרופיל: <code dir="ltr">${esc(r.ttLink)}</code></p></section>
  </div>
  <p class="meta">מזהה פריט: <code dir="ltr">${r.id}</code></p>
</article>`;

const html = `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>קמפיין קורות חיים: חבילת צפייה</title>
<style>
  :root { --bg:#F8F8F6; --ink:#222120; --muted:#5E5C57; --line:#E5E4E0; --ok:#2E7D4F; --bad:#A3305F; }
  * { box-sizing:border-box; } body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.6 Heebo,system-ui,sans-serif; }
  main { max-width:1180px; margin:0 auto; padding:24px 16px 64px; }
  h1 { font-size:28px; margin:0 0 6px; } h2 { font-size:21px; margin:36px 0 12px; border-bottom:1px solid var(--line); padding-bottom:6px; }
  .lead { color:var(--muted); margin:0 0 8px; }
  .status { background:#fff; border:1px solid var(--line); border-radius:12px; padding:12px 16px; }
  .status li { margin:2px 0; }
  .draft { background:#fff; border:1px solid var(--line); border-radius:14px; padding:16px; margin:14px 0; }
  .draft header { display:flex; gap:10px; align-items:baseline; flex-wrap:wrap; } .draft h3 { margin:0; font-size:19px; }
  .num { background:var(--ink); color:#fff; border-radius:999px; width:28px; height:28px; display:inline-grid; place-items:center; font-weight:700; }
  .svc { color:var(--muted); font-size:14px; } .todo { color:var(--bad); font-size:13px; margin:6px 0; }
  .cols { display:grid; grid-template-columns:1fr 1fr; gap:14px; } @media (max-width:760px) { .cols { grid-template-columns:1fr; } }
  h4 { margin:6px 0; font-size:15px; } pre { white-space:pre-wrap; word-break:break-word; background:var(--bg); border:1px solid var(--line); border-radius:10px; padding:12px; margin:0; font:15px/1.6 Heebo,system-ui,sans-serif; }
  .chk { font-size:14px; margin:6px 0 0; } .ok { color:var(--ok); } .bad { color:var(--bad); }
  .note, .meta { font-size:13px; color:var(--muted); } code { font-size:12px; word-break:break-all; }
  .media { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px; }
  figure { margin:0; background:#fff; border:1px solid var(--line); border-radius:12px; padding:10px; }
  figure img, figure video { width:100%; height:auto; display:block; border-radius:8px; background:#000; }
  figcaption { font-size:13px; color:var(--muted); margin-top:6px; }
  table { border-collapse:collapse; width:100%; background:#fff; font-size:14px; } td, th { border:1px solid var(--line); padding:6px 8px; text-align:right; vertical-align:top; }
</style></head><body><main>
<h1>קמפיין קורות חיים: חבילת צפייה</h1>
<p class="lead">מקומי בלבד. לא הועלה, לא פורסם ולא חובר דבר. נתוני דמה וסימון "דוגמה". בלי מחירים בפוסטים, ובלי הבטחת עבודה, ראיון או הצלחה.</p>
<ul class="status">
  <li><b>יעדים (לא מחוברים):</b> פייסבוק <code dir="ltr">facebook.com/ASPHALTodedperetz</code> · טיקטוק <code dir="ltr">tiktok.com/@odedperetz770</code></li>
  <li><b>פייסבוק:</b> היעד לא מופיע בחיבור Make הקיים. סוג הישות והרשאות הניהול לא אומתו.</li>
  <li><b>טיקטוק:</b> לא אומתו חיבור או כשירות לפרסום אוטומטי. מיפוי: <code>TIKTOK-MAPPING.md</code>.</li>
  <li><b>כתובות המדיה במעטפה:</b> מתוכננות, לא הוכחה שהקבצים הועלו.</li>
</ul>

<h2>1. שלוש הזוויות: הטקסטים המדויקים לאישור</h2>
${rows.map(card).join("\n")}

<h2>2. תמונת פיד (פייסבוק, 4:5)</h2>
<div class="media">
  <figure><img src="../out/cv-card-1080x1350.png" alt="תמונת פיד מקורית"><figcaption><b>המקור</b> (נשמר כפי שנבדק). הצבעים הישנים</figcaption></figure>
  <figure><img src="../out/variants/card-v2-proposed-1080x1350.png" alt="תמונת פיד בגרסה המוצעת"><figcaption><b>גרסה מוצעת, בנוסף:</b> אותו טקסט ואותה פריסה, בצבעי הצעת העיצוב (ניטרלי וירוק משפחת קורות החיים). לא אישור לפלטה</figcaption></figure>
</div>

<h2>3. סרטון אנכי 15 שניות, כתוביות בעברית</h2>
<div class="media">
  <figure><video src="../out/cv-reel-1080x1920.mp4" controls muted playsinline preload="metadata"></video><figcaption><b>המקור</b> (נשמר). הכיתובים בתחתית ובקצה הימני, באזור שכפתורי הערוץ עלולים לכסות</figcaption></figure>
  <figure><video src="../out/variants/reel-v2-original-1080x1920.mp4" controls muted playsinline preload="metadata"></video><figcaption><b>אזור בטוח, צבעים מקוריים:</b> לפייסבוק Reels ולטיקטוק. כל הטקסט בין y=269 ל-1248, ושוליים של 160px מימין</figcaption></figure>
  <figure><video src="../out/variants/reel-v2-proposed-1080x1920.mp4" controls muted playsinline preload="metadata"></video><figcaption><b>אזור בטוח, צבעי ההצעה:</b> כמו הקודם, בצבעי הצעת העיצוב. לא אישור לפלטה</figcaption></figure>
</div>
<figure style="margin-top:14px"><img src="../out/variants/safezone-check/safezone-proof-v2-fixed.png" alt="בדיקת אזור בטוח"><figcaption>בדיקת אזור בטוח מתוך פריימים של הסרטונים (21.11): למעלה צבעים מקוריים, למטה צבעי ההצעה. הקו הכחול: גבול עם מרווח 12px. הכיתוב בן שתי השורות מסתיים ב-y=1224, ונמדד בכל 450 הפריימים. אדום: אזור שמומלץ להשאיר בלי טקסט (Meta: ‏14% למעלה, 35% למטה, 6% בצדדים). כתום: שמורה לעמודת הכפתורים (הנחה, לא מספר רשמי של טיקטוק)</figcaption></figure>

<h2>4. מה שונה בין הערוצים</h2>
<table>
  <tr><th></th><th>פייסבוק</th><th>טיקטוק</th></tr>
  <tr><td>וידאו</td><td>אותו קובץ אנכי 1080×1920 (Reels)</td><td>אותו קובץ. אין צורך בגרסה נפרדת: H.264, ‏30fps, ‏15 שניות, בתוך המפרט</td></tr>
  <tr><td>תמונה</td><td>תמונת פיד 4:5</td><td>לא נדרשת</td></tr>
  <tr><td>קישור</td><td>בטקסט, עם UTM</td><td>קישור בכיתוב אינו לחיץ. נדרשת החלטה: קישור בפרופיל, או בלי קישור</td></tr>
  <tr><td>בדיקת הטקסט באתר</td><td>עובר</td><td><code>checkCampaignText</code> דוחה פוסט בלי קישור. לטיקטוק צריך החלטה: כלל נפרד או קישור. לא שיניתי את הכלל</td></tr>
  <tr><td>מוזיקה</td><td colspan="2">אין. לא נוספה מוזיקה בלי רישיון</td></tr>
</table>

<h2>5. נוסחים חדשים שממתינים לאישור</h2>
<ul>
  <li>שלוש טיוטות הפוסט (סעיף 1).</li>
  <li>כיתובי הסרטון שלא מגיעים מכרטיס שיתוף מאושר: "מעלים קובץ קיים, או מתחילים מאפס" ו"דוגמה עם נתוני דמה, לא לקוח אמיתי".</li>
  <li>טקסט הטיקטוק בלי קישור, ומה עושים עם הקישור.</li>
</ul>
</main></body></html>`;
fs.writeFileSync(OUT, html);
console.log(JSON.stringify(rows.map((r) => ({ id: r.id, fb: r.fbProblems, tt: r.ttProblems }))));
