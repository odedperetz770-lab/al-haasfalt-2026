/** Oded's screen: who waits for whom, the client's material in one place, and one button per stage. */
import { ADDONS, DEMOS } from "../../data/business-website.ts";
import { ACCESS, comesToBusiness, GOALS, PHOTOS, pulseOf, REACH, STAGES, waitsForClient, type SiteAnswers } from "../../data/site-order.ts";
import { listEvents, listFiles, listPayments, type Db, type OrderRow } from "./db.ts";
import { esc, projectUrl } from "./emails.ts";
import { amountOf } from "./payments.ts";

const when = (iso: string) => new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });
const mb = (n: number) => `${(n / 1048576).toFixed(1)}MB`;
const br = (v: string) => esc(v).replace(/\n/g, "<br>");

const frame = (title: string, body: string) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${esc(title)}</title><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#222120;font:17px/1.6 Assistant,Arial,sans-serif}main{max-width:1080px;margin:0 auto;padding:28px 16px 80px}
h1{margin:0 0 4px;font-size:34px;line-height:1.1}h2{margin:44px 0 12px;font-size:22px}a{color:#3f4a28;font-weight:700}
table{width:100%;border-collapse:collapse}td,th{padding:12px 8px;border-top:1px solid #cfcdc6;text-align:start;vertical-align:top}
.now{margin:20px 0;padding:24px;background:#e4e3de;border-top:4px solid #222120}.now h2{margin-top:0}
label{display:block;margin:12px 0 4px;font-weight:700}input:not([type=checkbox]),textarea{width:100%;min-height:48px;padding:10px 12px;border:1px solid #8a887f;font:inherit}textarea{min-height:110px}
button{min-height:50px;margin-top:14px;padding:0 24px;border:2px solid #3f4a28;background:#3f4a28;color:#fff;font:inherit;font-weight:800;cursor:pointer}button.line{background:none;color:#3f4a28}
.check{display:flex;gap:10px;align-items:center;font-weight:400}.check input{width:22px;height:22px}.msg{padding:12px 16px;background:#222120;color:#fff}dl{display:grid;grid-template-columns:170px 1fr;margin:0}dt,dd{margin:0;padding:10px 0;border-top:1px solid #cfcdc6}dt{font-weight:700}.quiet{color:#54524c}
@media(max-width:640px){dl{grid-template-columns:1fr}dd{border:0;padding-top:0}th{display:none}td{display:block;padding:4px 0;border:0}tr{display:block;padding:14px 0;border-top:1px solid #cfcdc6}}
</style></head><body><main>${body}</main></body></html>`;

export function adminList(orders: OrderRow[], pay: { on: boolean; ready: boolean; live: boolean }): string {
  const group = (title: string, rows: OrderRow[]) =>
    rows.length
      ? `<h2>${title} (${rows.length})</h2><table><tr><th>לקוח</th><th>שלב</th><th>עודכן</th><th></th></tr>${rows
          .map((o) => `<tr><td><strong>${esc((JSON.parse(o.answers) as SiteAnswers).bizName)}</strong><br>${esc(o.name)}</td><td>${STAGES[o.stage].title}${o.on_hold ? " (בהמתנה)" : ""}</td><td>${when(o.updated_at)}</td><td><a href="/admin/site-orders?id=${o.id}">לפתוח</a></td></tr>`)
          .join("")}</table>`
      : "";
  const ended = (o: OrderRow) => STAGES[o.stage].client === "done";
  const owes = (o: OrderRow) => !!o.refund_due && !o.refunded_at;
  const body =
    group("מחכים לך", orders.filter((o) => owes(o) || (!ended(o) && !waitsForClient(o.stage)))) +
    group("מחכים ללקוח", orders.filter((o) => waitsForClient(o.stage))) +
    group("הסתיימו", orders.filter((o) => ended(o) && !owes(o)));
  const sw = !pay.ready
    ? "<p>התשלום המקוון עוד לא מחובר. לחצני התשלום מוצגים, ואף אחד לא מחויב.</p>"
    : `<p>התשלום המקוון <strong>${pay.on ? "פתוח" : "סגור"}</strong>, ${pay.live ? "מסוף אמיתי" : "סביבת בדיקה, בלי כסף אמיתי"}.</p><form method="post" action="/admin/site-orders"><input type="hidden" name="act" value="switch"><input type="hidden" name="to" value="${pay.on ? "off" : "on"}">${pay.on ? "" : `<label class="check"><input type="checkbox" name="sure" value="1"> לפתוח תשלומים ללקוחות</label>`}<button class="line">${pay.on ? "לסגור תשלומים עכשיו" : "לפתוח תשלומים"}</button></form>`;
  return frame("הזמנות אתרים", `<h1>הזמנות אתרים</h1><div class="now">${sw}</div>${body || "<p>עוד אין הזמנות.</p>"}`);
}

/** Everything needed to build the site, as plain text to paste into Claude. */
export function buildBrief(o: OrderRow, files: { name: string; kind: string }[], notes: string[]): string {
  const a = JSON.parse(o.answers) as SiteAnswers;
  const t = o.texts ? JSON.parse(o.texts) : {};
  const reach = REACH.find((r) => r.id === a.reach)!;
  const demo = DEMOS.find((d) => d.id === o.style)!;
  return [
    `אתר תדמית: ${a.bizName}`,
    `מה העסק עושה: ${a.what}`,
    `סגנון בסיס: ${demo.name} (${demo.id}), ${demo.mood}`,
    `איפה הלקוחות פוגשים את העסק: ${reach.title}. ${a.place}`,
    `צבעים שהלקוח רוצה: ${a.colors || "לא נמסר, להציע"}`,
    `פונט לכותרות: ${a.letters || "לבחירתנו"}`,
    `מה מוביל באתר: ${reach.lead}`,
    `הפעולה החשובה: ${GOALS.find((g) => g.id === a.goal)!.title}`,
    `מה מייחד את העסק (להבליט, בלי קלישאות): ${t.special || a.special || "לא נמסר, לשאול בשיחת ההיכרות"}`,
    `האתר שהלקוח רוצה, במילים שלו: ${a.wish || "לא נמסר"}`,
    `מילים שרוצה שימצאו אותו בגוגל: ${a.search || "לא נמסר"}`,
    ...(comesToBusiness(a.reach) ? [`נגישות המקום (לכתוב באתר ובהצהרת הנגישות רק מה שסומן): ${(a.access ?? []).map((id) => ACCESS.find((x) => x.id === id)?.title).join(", ") || "לא נמסר, חובה לשאול"}`] : []),
    `לוגו: ${a.logo === "yes" ? "יש, צריך להעלות" : a.logo === "no" ? "אין. לכתוב את השם בעיצוב נקי, כלול במחיר" : "לא נמסר"}`,
    `כתובת: ${a.ownDomain ? "יש דומיין קיים, " : ""}${a.domain || "עוד לא נבחרה"}`,
    `הטופס באתר שולח אל: ${a.inbox || o.email}`,
    ...(a.bizEmail ? ["רוצה כתובת מייל עם שם העסק: להגדיר העברה (Cloudflare Email Routing) אל התיבה שלמעלה, כלול במחיר"] : []),
    `כפתור וואטסאפ באתר: ${a.whatsapp === "yes" ? "כן" : a.whatsapp === "no" ? "לא" : "לא נמסר"}`,
    `תמונות: ${PHOTOS.find((p) => p.id === a.photos)!.title}`,
    `תוספות: ${(JSON.parse(o.addons) as string[]).map((id) => ADDONS.find((x) => x.id === id)?.title).join(", ") || "אין"}`,
    "",
    `כותרת: ${t.headline ?? ""}`,
    `אודות: ${t.about ?? ""}`,
    ...(t.services ?? []).map((s: { title: string; text: string }) => `שירות: ${s.title}. ${s.text}`),
    `חיפושים בגוגל: ${(t.searches ?? []).join(" | ")}`,
    `טלפון באתר: ${t.phone ?? ""}`,
    `שעות: ${t.hours ?? ""}`,
    `קישורים: ${t.links ?? ""}`,
    `עוד: ${t.more ?? ""}`,
    `המלצות${t.reviewsOk ? " (הלקוח אישר שהן אמיתיות ומותרות לפרסום; להסתיר טלפונים)" : ""}:`,
    t.reviews ?? "",
    "",
    ...(t.bigFiles ? [`קבצים גדולים בקישור: ${t.bigFiles}`] : []),
    `קבצים: ${files.map((f) => f.name).join(", ") || "אין"}`,
    ...(notes.length ? ["", "הערות הלקוח, מהחדש לישן:", ...notes] : []),
  ].join("\n");
}

export async function adminDetail(db: Db, o: OrderRow, origin: string, msg: string | null): Promise<string> {
  const [files, events, pays] = await Promise.all([listFiles(db, o.id), listEvents(db, o.id), listPayments(db, o.id)]);
  const a = JSON.parse(o.answers) as SiteAnswers;
  const form = (act: string, inner: string) => `<form method="post" action="/admin/site-orders?id=${o.id}"><input type="hidden" name="act" value="${act}">${inner}</form>`;
  const pulse = pulseOf(o.stage);
  const work = ["sketch_work", "sketch_fix", "full_work", "full_fix"].includes(o.stage);
  const start = o.stage === "full_work" && !o.build_started_at ? form("start", `<p>לפני שרושמים דומיין או מתחילים לבנות, לוחצים כאן. עד אז הלקוח יכול לעצור ולקבל את התשלום השני בחזרה.</p><button class="line">מתחילים לבנות</button>`) : "";
  const now = o.refund_due && !o.refunded_at
    ? `<p>צריך להחזיר ללקוח <strong>${o.refund_due} ₪</strong>, עד 14 ימים מ-${when(o.waiting_since)}.</p>${form("refunded", `<label for="how">איך הוחזר</label><input id="how" name="how"><label class="check"><input type="checkbox" name="sure" value="1"> החזרתי את הכסף</label><button>לרשום החזר</button>`)}`
    : work
    ? start + form("show", `<label for="url">קישור ל${o.stage.startsWith("sketch") ? "סקיצה" : "אתר המלא"}</label><input id="url" name="url" type="url" dir="ltr" required placeholder="https://"><label for="note">הערה ללקוח, לא חובה</label><textarea id="note" name="note"></textarea><button>לשלוח ללקוח</button>`)
    : o.stage === "launch"
      ? form("live", `<label for="url">כתובת האתר</label><input id="url" name="url" type="url" dir="ltr" required placeholder="https://" value="${a.domain ? `https://${esc(a.domain)}/` : ""}"><button>האתר באוויר, לעדכן את הלקוח</button>`)
      : pulse !== null
        ? `<p>מחכים לתשלום ${pulse + 1}: <strong>${amountOf(o, pulse)} ₪</strong>.</p>${form("paid", `<p class="quiet">הכסף הגיע בביט או בהעברה? רושמים כאן, והלקוח ממשיך לשלב הבא.</p><label for="amount">סכום שהתקבל</label><input id="amount" name="amount" inputmode="decimal" required><label for="how">איך התקבל</label><input id="how" name="how" placeholder="ביט, העברה, אסמכתא"><label class="check"><input type="checkbox" name="sure" value="1"> ראיתי את הכסף בחשבון</label><button>לרשום תשלום</button>`)}`
        : waitsForClient(o.stage)
          ? `<p>הכדור אצל הלקוח. ${o.nudges ? `נשלחו ${o.nudges} תזכורות.` : "תזכורת תצא פעם בשבוע, 3 לכל היותר."}</p>`
          : "<p>אין מה לעשות כאן.</p>";
  const notes = events.filter((e) => e.what.startsWith("הערות")).map((e) => `${e.what}: ${e.detail}`);
  const brief = buildBrief(o, files, notes);
  return frame(
    a.bizName,
    `${msg ? `<p class="msg" role="status">${esc(msg)}</p>` : ""}<p><a href="/admin/site-orders">כל ההזמנות</a></p><h1>${esc(a.bizName)}</h1><p class="quiet">${o.id}, ${when(o.created_at)}</p>
<div class="now"><h2>${STAGES[o.stage].title}</h2>${now}</div>
${notes.length ? `<h2>הערות הלקוח</h2>${notes.map((n) => `<p>${br(n)}</p>`).join("")}` : ""}
<h2>פרטים</h2><dl><dt>לקוח</dt><dd>${esc(o.name)}<br><span dir="ltr">${esc(o.phone)}</span><br>${esc(o.email)}</dd><dt>סה״כ</dt><dd>${o.total} ₪</dd><dt>תשלומים</dt><dd>${pays.filter((p) => p.status === "PAID").map((p) => `${p.pulse + 1}: ${p.amount} ₪, ${when(p.paid_at!)}, ${esc(p.provider)}${p.ref ? ` ${esc(p.ref)}` : ""}`).join("<br>") || "עוד לא"}</dd><dt>דף הלקוח</dt><dd><a href="${esc(projectUrl(origin, o))}">לפתוח כמו הלקוח</a></dd></dl>
<h2>קבצים (${files.length})</h2>${files.length ? `<table>${files.map((f) => `<tr><td>${esc(f.name)}</td><td>${mb(f.size)}</td><td>${f.done ? `<a href="/admin/site-orders/file?id=${o.id}&file=${f.id}">להורדה</a>` : "עוד עולה"}</td></tr>`).join("")}</table>` : `<p>${o.files_purged_at ? "הקבצים נמחקו, 90 יום אחרי הסיום." : "אין."}</p>`}
<h2>חבילת הבנייה</h2><p class="quiet">כל מה שצריך כדי לבנות את האתר, להעתקה ל-Claude.</p><textarea readonly style="min-height:320px" id="brief">${esc(brief)}</textarea><button class="line" type="button" onclick="navigator.clipboard.writeText(document.getElementById('brief').value).then(()=>this.textContent='הועתק')">להעתיק</button>
<h2>יומן</h2><table>${events.map((e) => `<tr><td>${when(e.at)}</td><td>${esc(e.what)}</td><td>${br(e.detail ?? "")}</td></tr>`).join("")}</table>
${STAGES[o.stage].client !== "done" ? `<h2>עצירה</h2>${form("stop", `<label class="check"><input type="checkbox" name="sure" value="1"> הלקוח ביקש לעצור</label><button class="line">לעצור את הפרויקט</button>`)}` : ""}`,
  );
}
