import { renderNextStepBannerHtml } from "../data/serviceRecommendations";

/**
 * The customer's personal order page (/order/<token>): status, downloads,
 * correction and refund links, and the 30-day access window after delivery.
 */
export const ACCESS_DAYS = 30;
export const ACCESS_REMINDER_DAY = 25;
const DAY = 24 * 60 * 60 * 1000;

/** Where each service's finished document lives (same secure token). */
const DOC_PATHS: Record<string, string> = {
  goready: "/goready/report/",
  employer_claim: "/goready/report/",
  driver_shield: "/driver-shield/letter/",
  small_claim_filing: "/small-claim-filing/report/",
  statement_of_defense: "/statement-of-defense/report/",
  before_sign: "/before-you-sign/report/",
  worsened_terms: "/legal-demand/letter/",
  deposit_recovery: "/legal-demand/letter/",
  deal_cancellation: "/legal-demand/letter/",
  right_timing: "/right-timing/view/",
  contract_generation: "/contract-generation/view/",
  doc_document: "/documents/view/",
  cv_polish: "/cv-polish/portal/",
  cv_executive: "/cv-polish/portal/",
  cv_custom: "/cv-custom/view/",
  cv_custom_bilingual: "/cv-custom/view/",
  // Served by the paywall gate (paid requests only); the secure order token is resolved server-side.
  flight_compensation: "/api/services/flight-compensation/download?token=",
  demand_letter_response: "/api/services/demand-letter-response/download?token=",
};

export function documentPathFor(serviceType: string, token: string): string | null {
  const base = DOC_PATHS[serviceType];
  return base ? `${base}${token}` : null;
}

export interface AccessState {
  delivered: boolean;
  open: boolean;
  daysLeft: number;
  endsAt: string | null;
}

export function accessState(deliveredAt: string | null | undefined, nowMs = Date.now()): AccessState {
  const t = deliveredAt ? Date.parse(deliveredAt) : NaN;
  if (!Number.isFinite(t)) return { delivered: false, open: true, daysLeft: ACCESS_DAYS, endsAt: null };
  const ends = t + ACCESS_DAYS * DAY;
  return { delivered: true, open: nowMs < ends, daysLeft: Math.max(0, Math.ceil((ends - nowMs) / DAY)), endsAt: new Date(ends).toISOString() };
}

/**
 * The CV portal's downloads follow the same 30-day window as the custom CV files.
 * Version 0 is the customer's own upload and is never blocked; produced versions (1+) are.
 */
export function portalDownloadAllowed(versionNumber: number, deliveredAt: string | null | undefined, nowMs = Date.now()): boolean {
  if (!(versionNumber >= 1)) return true;
  return accessState(deliveredAt, nowMs).open;
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Appends a query pair with the right separator (document URLs may already carry a query). */
export function withQuery(url: string, pair: string): string {
  return `${url}${url.includes("?") ? "&" : "?"}${pair}`;
}

export function renderOrderPage(args: {
  orderNo: string;
  serviceName: string;
  statusLabel: string;
  createdAt: string;
  access: AccessState;
  documentUrl: string | null;
  pdfDownloadUrl?: string | null;
  docxDownloadUrl?: string | null;
  missingFormatsNote?: string | null;
  /** Automatic production gave up (payload.aiJobFailed, not delivered): show that, not "still being prepared". */
  productionStalled?: boolean;
  footer: string;
  /** "איך ולאן מגישים" (submissionGuideHtml), shown once the document is delivered. */
  guideHtml?: string;
}): string {
  const { access } = args;
  const date = (iso: string) => new Date(iso).toLocaleDateString("he-IL");
  const pdfHref = args.pdfDownloadUrl !== undefined ? args.pdfDownloadUrl : (args.documentUrl ? withQuery(args.documentUrl, "format=pdf") : null);
  // The crossroads report is a page and a PDF. There is no Word version, so no button for one.
  const noWord = args.documentUrl?.startsWith(DOC_PATHS.right_timing);
  const docxHref = noWord ? null : args.docxDownloadUrl !== undefined ? args.docxDownloadUrl : (args.documentUrl ? withQuery(args.documentUrl, "format=docx") : null);
  // TODO: תוכן ממתין לאישור עודד: נוסח הודעת עיכוב בהפקה (22.11.2026)
  const docBlock = !access.delivered && args.productionStalled
    ? `<p><strong>הכנת המסמך מתעכבת בגלל תקלה אצלנו.</strong> קיבלנו התראה ונטפל בהזמנה. אין צורך לשלם שוב או למלא את הפרטים מחדש.</p>
       <p class="muted">אפשר לפנות אלינו דרך <a href="/contact/">טופס יצירת קשר</a> עם מספר ההזמנה.</p>`
    : !access.delivered
    ? `<p class="muted">המסמך עדיין בהכנה. כשהוא מוכן נשלח לך מייל, והוא יופיע כאן.</p>`
    : !access.open
      ? `<p><strong>תקופת הגישה למסמכים הסתיימה</strong> (30 יום מהמסירה, ב-${esc(date(access.endsAt!))}).</p>
         <p>צריכים עותק? <a href="/contact/">כתבו לנו</a> עם מספר ההזמנה ונשלח אותו למייל.</p>`
      : (args.documentUrl || pdfHref || docxHref)
        ? `<p>${args.documentUrl ? `<a class="btn" href="${esc(args.documentUrl)}">פתיחת המסמך</a>` : ""}
             ${pdfHref ? `<a class="btn light" href="${esc(pdfHref)}"${args.pdfDownloadUrl ? ' download="cv-upgraded-he.pdf"' : ""}>הורדה כ-PDF</a>` : ""}
             ${docxHref ? `<a class="btn light" href="${esc(docxHref)}"${args.docxDownloadUrl ? ' download="cv-upgraded-he.docx"' : ""}>הורדה ב-Word</a>` : ""}</p>
           ${args.missingFormatsNote ? `<p class="muted" style="color:#991b1b">${esc(args.missingFormatsNote)}</p>` : ""}
           <p class="muted">הגישה פתוחה עוד ${access.daysLeft} ימים (עד ${esc(date(access.endsAt!))}). כדאי להוריד עותק ולשמור אצלכם.</p>`
        : `<p class="muted">${args.missingFormatsNote ? esc(args.missingFormatsNote) : "המסמך נשלח אליך במייל."}</p>`;
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>הזמנה ${esc(args.orderNo)} | על האספלט</title>
<style>
body{margin:0;background:#f3f4f6;font-family:Heebo,Arial,sans-serif;color:#1e293b;line-height:1.6}
main{max-width:640px;margin:0 auto;padding:16px}
.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:18px;margin:12px 0}
h1{font-size:1.3rem;margin:0 0 4px;color:#1a2a4a}
.badge{display:inline-block;background:#dbeafe;color:#1e3a8a;border-radius:999px;padding:3px 12px;font-weight:700;font-size:.85rem}
.muted{color:#64748b;font-size:.9rem}
.btn{display:inline-block;margin:4px 0 4px 8px;padding:12px 18px;border-radius:12px;background:#1a2a4a;color:#fff;text-decoration:none;font-weight:800}
.btn.light{background:#fff;color:#1a2a4a;border:2px solid #1a2a4a}
ul{padding-inline-start:18px}
footer{text-align:center;font-size:.75rem;color:#64748b;padding:16px}
</style></head><body><main>
<div class="card"><p class="muted" style="margin:0">על האספלט · האזור האישי</p>
<h1>הזמנה ${esc(args.orderNo)}</h1>
<p style="margin:4px 0">${esc(args.serviceName)} · הוזמן ב-${esc(date(args.createdAt))}</p>
<span class="badge">${esc(args.statusLabel)}</span></div>
<div class="card"><h2 style="margin-top:0;font-size:1.05rem">המסמך שלך</h2>${docBlock}</div>
${access.delivered && args.guideHtml ? args.guideHtml : ""}
${renderNextStepBannerHtml(args.documentUrl || args.serviceName, { markCompleted: true })}
<div class="card"><h2 style="margin-top:0;font-size:1.05rem">צריכים עוד משהו?</h2>
<ul>
<li><strong>תיקון:</strong> בתוך 72 שעות מהמסירה, דרך הקישור "בקשת תיקון" שבמייל. תיקון הוא שינוי של אותו מסמך לפי אותם פרטים. מסמך אחר או צד אחר הם הזמנה חדשה.</li>
<li><strong>לא מרוצים?</strong> <a href="/refund-policy/">מדיניות ההחזרים</a> · <a href="/refund-request/?order=${encodeURIComponent(args.orderNo)}">בקשת החזר</a></li>
<li><strong>שאלה:</strong> <a href="/contact/">יצירת קשר</a>. נענה תוך יום עסקים אחד.</li>
</ul></div>
<footer>${esc(args.footer)}</footer>
</main></body></html>`;
}

export function renderAccessEndedPage(orderNo: string | null): string {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>הגישה הסתיימה</title></head>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:60px auto;padding:0 16px;text-align:center;color:#1e293b">
<h1>תקופת הגישה למסמך הסתיימה</h1>
<p>המסמכים פתוחים להורדה 30 יום מהמסירה.</p>
<p>צריכים עותק? <a href="/contact/">כתבו לנו</a>${orderNo ? ` עם מספר ההזמנה ${esc(orderNo)}` : ""} ונשלח אותו למייל.</p></body></html>`;
}
