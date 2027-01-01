import { guideFor, submissionGuideHtml } from "../data/submission-guides";
import { SLA_DELIVERY_LINE } from "./sla";
import { deliveryTime } from "./delivery-promise";

/**
 * Official "על האספלט" case-opening letters.
 * Copy for driver_shield, goready, cv_polish, and contact is binding from Oded.
 * Other paid services use the same envelope + a factual intake line (no invented SLA marketing).
 */

export type BrandedServiceKey =
  | "driver_shield"
  | "goready"
  | "cv_polish"
  | "cv_executive"
  | "contact"
  | "home_lead"
  | "candidate_screening"
  | "database_access"
  | "match_employer"
  | "match_candidate"
  | "before_sign"
  | "interview_prep"
  | "right_timing"
  | "small_claim_filing"
  | "statement_of_defense"
  | "demand_letter_response"
  | "employer_claim"
  | "worsened_terms"
  | "deposit_recovery"
  | "deal_cancellation"
  | "doc_document"
  | "generic";

export const SERVICE_DISPLAY_NAMES: Record<BrandedServiceKey, string> = {
  driver_shield: "מגן הנהג",
  goready: "GOREADY",
  cv_polish: "קורות חיים / CV Polish",
  cv_executive: "קורות חיים לבכירים",
  contact: "פנייה כללית",
  home_lead: "פנייה כללית",
  candidate_screening: "סינון מועמדים",
  database_access: "מאגר עסקים B2B",
  match_employer: "MATCH מעסיקים",
  match_candidate: "MATCH מועמדים",
  before_sign: "לפני שחותמים",
  interview_prep: "הכנה לראיון",
  right_timing: "בצומת החלטות",
  small_claim_filing: "הגשת תביעה קטנה",
  statement_of_defense: "כתב הגנה בתביעה קטנה",
  demand_letter_response: "מענה למכתב התראה",
  employer_claim: "תביעה נגד מעסיק",
  worsened_terms: "הרעת תנאים",
  deposit_recovery: "השבת פיקדון",
  deal_cancellation: "ביטול עסקה",
  doc_document: "כל מסמך ומסמך",
  generic: "שירות",
};

export function serviceKeyFromType(serviceType: string): BrandedServiceKey {
  if (serviceType === "cv_executive") return "cv_executive";
  if (serviceType in SERVICE_DISPLAY_NAMES) return serviceType as BrandedServiceKey;
  return "generic";
}

/** First 8 characters of the case id: enough to find the case, readable in a subject line. */
/** What the customer sees as the case number: the AS-XXXXXX order number when known. */
export function displayCaseNo(caseId: string, orderNo?: string | null): string {
  return orderNo || shortCaseId(caseId);
}

export function shortCaseId(caseId: string): string {
  return caseId.replace(/^[a-z_]+_/i, "").slice(0, 8).toUpperCase();
}

export function brandedCaseSubject(caseId: string, serviceName: string, orderNo?: string | null): string {
  return `על האספלט | ההזמנה שלך התקבלה — ${serviceName} (הזמנה ${displayCaseNo(caseId, orderNo)})`;
}

export interface BrandedCaseVars {
  clientName: string;
  caseId: string;
  serviceType: string;
  ticketNo?: string;
  subject?: string;
  phone?: string;
  paidNote?: string;
  /** Pre-rendered free 72h revision block (revision-window.ts). */
  revisionBlockHtml?: string;
  /** Customer-facing order number (AS-XXXXXX). */
  orderNo?: string | null;
  /** The customer's personal order page (status, downloads, correction, refund). */
  orderUrl?: string;
}

/** Small logo + wordmark header reused by the lighter-weight transactional emails (reminders, alerts) that don't use the full buildBrandedCaseEmail envelope. */
function emailLogoHeader(): string {
  return `<div style="margin-bottom:16px;">
    <img src="https://al-haasfalt.com/email/logo.png" width="28" height="28" alt="על האספלט" style="display:inline-block;vertical-align:middle;margin-left:8px;" />
    <span style="display:inline-block;vertical-align:middle;font-weight:800;color:#24282C;">על האספלט</span>
  </div>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function brandedCaseBodyParagraph(vars: BrandedCaseVars): string {
  const name = vars.clientName.trim() || "לקוח/ה";
  const key = serviceKeyFromType(vars.serviceType);
  const ticket = vars.ticketNo?.trim() || "—";
  const caseNo = displayCaseNo(vars.caseId, vars.orderNo);
  const subject = vars.subject?.trim() || "הפנייה";
  const phone = vars.phone?.trim() || "הנייד שמסרת";
  // The hour when one can be promised, otherwise the general line.
  const delivery = deliveryTime(vars.serviceType) ?? SLA_DELIVERY_LINE;

  if (key === "driver_shield") {
    return `שלום ${name}, הדוח שלך (דוח מס' ${ticket}) נקלט בהצלחה במערכת. ${SLA_DELIVERY_LINE}`;
  }
  if (key === "goready") {
    return `שלום ${name}, קבצי הראיות והעובדות שהזנת נקלטו בהזמנה ${caseNo}. ${SLA_DELIVERY_LINE}`;
  }
  if (key === "cv_polish" || key === "cv_executive") {
    return `שלום ${name}, תודה שבחרת ב'על האספלט'. קורות החיים שלך נקלטו בהצלחה בהזמנה ${caseNo}. ${delivery}`;
  }
  if (key === "right_timing") {
    return `שלום ${name}, תודה שבחרת ב'על האספלט'. ההזמנה שלך לדוח 'בצומת החלטות' התקבלה בהזמנה ${caseNo}, ואנחנו כבר מטפלים בה. ${delivery}`;
  }
  if (key === "contact" || key === "home_lead") {
    return `שלום ${name}, פנייתך בנושא ${subject} התקבלה במוקד 'על האספלט'. נציג מקצועי יחזור אליך טלפונית לנייד ${phone} בהקדם האפשרי.`;
  }
  if (key === "candidate_screening") {
    return `שלום ${name}, פניית סינון המועמדים נפתחה במערכת (הזמנה ${caseNo}). צוות על האספלט יפיק קישורי הקלטה לשליחה ידנית בוואטסאפ — אין שליחה אוטומטית למועמדים. דוח ההכרעה יופק לאחר צפייה אנושית בהקלטות.`;
  }
  if (key === "database_access") {
    return `שלום ${name}, הזמנת הגישה למאגר העסקים נקלטה בהזמנה ${caseNo}. לאחר אישור התשלום נפתחים טלפון, כתובת ווויז לאזור שנרכש ל־30 יום; עסקים שיתווספו בחלון הזה נכנסים לרשימה.`;
  }
  if (key === "match_employer") {
    return `שלום ${name}, המשרה נקלטה במאגר MATCH (הזמנה ${caseNo}). ההתאמות נעשות מול פרופילים במערכת; שמות לא נחשפים אוטומטית.`;
  }
  return `שלום ${name}, תודה שבחרת ב'על האספלט'. ההזמנה שלך לשירות ${SERVICE_DISPLAY_NAMES[key]} התקבלה בהזמנה ${caseNo}, ואנחנו כבר מטפלים בה. ${delivery}`;
}

/** "איך נטפל בבקשה שלך" - what happens on our side, in order, per service. */
export const HANDLING_BY_SERVICE: Partial<Record<BrandedServiceKey, string[]>> = {
  employer_claim: [
    "המערכת (אוטומציה ובינה מלאכותית) קוראת את המסמכים ששלחת ומסדרת אותם: ציר זמן, סכומים שמופיעים במסמכים, סתירות ומה חסר.",
    "רק מה שמסרת. פרט שחסר מסומן להשלמה, ולא מומצא.",
    "החומר המסודר נשלח אליך למייל, עם הסבר מפורט איך ולאן מגישים. את כתב התביעה כותבים ומגישים בעצמכם.",
  ],
  right_timing: [
    "מפת הלידה שלך מחושבת לפי התאריך, השעה ועיר הלידה שמסרת, יחד עם מצב השמיים בתקופה הנוכחית.",
    "הדוח נכתב בשפה פשוטה, ממוקד בצומת הדרכים שתיארת בלבד, ועובר בדיקות איכות אוטומטיות.",
    "הדוח המלא נשלח אליכם למייל עם קישור לגרסה להדפסה.",
  ],
  goready: [
    "המסמכים והעובדות שהעלית נקראים ומסודרים לציר זמן אחד.",
    "המערכת מסמנת סתירות בין מסמכים ומה חסר בחומרים, ולכל פריט מצוין מאיזה מוצג הוא נלקח.",
    "המסמך עובר בדיקות איכות אוטומטיות ונשלח אליכם למייל, עם הסבר מה עושים איתו.",
  ],
  small_claim_filing: [
    "מה שכתבת במילים שלך, הסכום והמסמכים מסודרים למבנה של כתב תביעה, עם ספר נספחים ממוספר.",
    "המערכת מתקנת שפה וסדר, ולא מוסיפה טענות או סעיפי חוק משלה. היא עוברת בדיקות איכות אוטומטיות.",
    "כתב התביעה נשלח אליכם למייל, עם הסבר מפורט איך ולאן מגישים.",
  ],
  statement_of_defense: [
    "כתב התביעה שקיבלת והתשובות שכתבת מסודרים טענה מול טענה.",
    "המערכת מתקנת שפה וסדר, ולא מוסיפה טענות משלה. היא עוברת בדיקות איכות אוטומטיות.",
    "הטיוטה והמועד האחרון להגשה נשלחים אליכם למייל.",
  ],
  driver_shield: [
    "פרטי הדוח והנסיבות שתיארת נבדקים מול סוג הדוח והגורם שהוציא אותו.",
    "מה שכתבת מסודר למכתב לפי המסלול הנכון (משטרה או רשות), ועובר בדיקות איכות אוטומטיות.",
    "המכתב נשלח אליכם למייל, עם הסבר מפורט איך ולאן מגישים.",
  ],
  cv_polish: [
    "קורות החיים שלך נקראים במלואם, יחד עם התפקיד שאליו את/ה מכוון/ת.",
    "הם נכתבים מחדש: מבנה ברור, הישגים במספרים וניסוח שמערכות סינון (ATS) קוראות היטב.",
    "הגרסה החדשה נבדקת ונשלחת אליכם למייל.",
  ],
  cv_executive: [
    "קורות החיים והניסיון הניהולי שלך נקראים במלואם.",
    "הם נכתבים מחדש ברמת בכירים: תוצאות עסקיות, היקפי אחריות וניסוח מדויק.",
    "הגרסה החדשה נבדקת ונשלחת אליכם למייל.",
  ],
  before_sign: [
    "החוזה שהעלית נקרא סעיף אחר סעיף.",
    "לכל נושא (שכר, עמלות, רכב, אי-תחרות ועוד) המערכת מציגה מה כתוב בחוזה מילה במילה, מול מה שכתבת שסוכם, ואיפה יש פער. בלי חוות דעת.",
    "ההשוואה נשלחת אליכם למייל, עם הסבר מה עושים איתה לפני החתימה.",
  ],
  worsened_terms: [
    "העובדות שכתבת והמסמכים שמסרת מסודרים לפי סדר הזמנים.",
    "המערכת מסדרת אותם למכתב דרישה ענייני, ולא מוסיפה טענות משלה.",
    "המכתב מוכן לשליחה נשלח אליכם למייל, עם הסבר איך ולאן לשלוח.",
  ],
  deposit_recovery: [
    "פרטי השכירות והפיקדון שמסרת מסודרים לפי סדר הזמנים.",
    "המערכת מסדרת אותם למכתב דרישה להשבת הפיקדון, ולא מוסיפה טענות משלה.",
    "המכתב נשלח אליכם למייל, עם הסבר מפורט איך שולחים ושומרים הוכחה.",
  ],
  deal_cancellation: [
    "פרטי העסקה שמסרת מסודרים להודעת ביטול.",
    "המערכת מסדרת את ההודעה ולא מוסיפה טענות משלה.",
    "המכתב מוכן לשליחה נשלח אליכם למייל, עם המועדים החשובים.",
  ],
  interview_prep: [
    "פרטי התפקיד והרקע שלך נקראים.",
    "מוכנים שאלות צפויות ותשובות מנוסחות לראיון.",
    "חומר ההכנה נשלח אליכם למייל.",
  ],
};

function handlingHtml(key: BrandedServiceKey): string {
  const steps = HANDLING_BY_SERVICE[key];
  if (!steps) return "";
  return `<div style="margin:18px 0;padding:14px 16px;border:1px solid #EFE3DC;border-radius:12px;background:#F7EFEA;">
        <p style="margin:0 0 8px;font-weight:800;color:#24282C;">איך נטפל בבקשה שלך</p>
        <ol style="margin:0;padding-right:20px;font-size:14px;line-height:1.7;">${steps.map((s) => `<li style="margin-bottom:6px;">${escapeHtml(s)}</li>`).join("")}</ol>
      </div>`;
}

/** "3 הצעדים הבאים שלך" - what the client does once the document arrives. */
export const NEXT_STEPS_BY_SERVICE: Partial<Record<BrandedServiceKey, [string, string, string]>> = {
  driver_shield: [
    "קוראים את מכתב הערעור שיגיע למייל ומוודאים שהפרטים (מספר דוח, תאריך, מיקום) תואמים לדוח.",
    "שולחים לגורם המטפל: דוח משטרה — טופס מקוון של מפנ״א ב-gov.il או בדואר רשום; דוח עירוני — לפורטל / מחלקת החניה של הרשות שעל הדוח. שומרים אישור הגשה.",
    "עוקבים אחרי המועדים: בקשת ביטול — תוך 30 יום; בקשה להישפט — תוך 90 יום מקבלת הדוח. לא משלמים את הקנס לפני שמתקבלת תשובה.",
  ],
  small_claim_filing: [
    "עוברים על טיוטת כתב התביעה שתגיע למייל ומשלימים / מתקנים פרטים בסבב התיקון הכלול.",
    "מגישים דרך אתר נט-המשפט (או במזכירות בית המשפט) ומשלמים את האגרה — הסכום מופיע בהנחיות שבמייל.",
    "שומרים את מספר התיק ומכינים את הראיות המקוריות (קבלות, צילומים, התכתבויות) לדיון.",
  ],
  statement_of_defense: [
    "עוברים על טיוטת כתב ההגנה שתגיע למייל ובודקים שכל טענה של התובע קיבלה מענה.",
    "מגישים את כתב ההגנה בתוך המועד שנקבע בהזמנה לדין — התאריך המדויק מופיע בתזכורת שבמסמך.",
    "מכינים את הראיות המקוריות והעדים לדיון, לפי הרשימה שבמסמך.",
  ],
  right_timing: [
    "קוראים את הדוח בשקט, ומתחילים מהשורה הראשונה — התשובה הקצרה לצומת שלך.",
    "עוברים על הצעדים המעשיים שבסוף הדוח ובוחרים מהם את הראשון לביצוע.",
    "פרט לא מדויק בתאריך / שעת לידה? מעדכנים בקישור התיקון בתוך 72 שעות והדוח יחושב מחדש.",
  ],
  goready: [
    "קוראים את דוח סדר הראיות שיגיע למייל — ציר זמן, פערים וראיות חסרות.",
    "משלימים את הראיות החסרות שסומנו בדוח (מסמכים, תלושים, התכתבויות).",
    "מעבירים את הדוח המסודר לעורך הדין / לנציג, או משתמשים בו כהכנה לדיון.",
  ],
};

function nextStepsHtml(key: BrandedServiceKey): string {
  const steps = NEXT_STEPS_BY_SERVICE[key];
  if (!steps) return "";
  return `<div style="margin:18px 0;padding:14px 16px;border:1px solid #e5e7eb;border-radius:12px;background:#f8fafc;">
        <p style="margin:0 0 8px;font-weight:800;color:#24282C;">3 הצעדים הבאים שלך</p>
        <ol style="margin:0;padding-right:20px;font-size:14px;line-height:1.7;">${steps.map((s) => `<li style="margin-bottom:6px;">☐ ${escapeHtml(s)}</li>`).join("")}</ol>
      </div>`;
}

export function buildBrandedCaseEmail(vars: BrandedCaseVars): { subject: string; html: string; text: string } {
  const key = serviceKeyFromType(vars.serviceType);
  const serviceName = SERVICE_DISPLAY_NAMES[key];
  const paragraph = brandedCaseBodyParagraph(vars);
  const subject = brandedCaseSubject(vars.caseId, serviceName, vars.orderNo);
  const paid = vars.paidNote
    ? `<p style="background:#ecfdf5;border-right:4px solid #059669;padding:12px 14px;border-radius:8px;font-size:14px;">${escapeHtml(vars.paidNote)}</p>`
    : "";

  const html = `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;background:#f8f9fa;padding:24px;color:#24282C;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:#24282C;color:#ffffff;padding:20px 24px;">
      <img src="https://al-haasfalt.com/email/logo.png" width="36" height="36" alt="על האספלט" style="display:inline-block;vertical-align:middle;margin-left:10px;" />
      <span style="display:inline-block;vertical-align:middle;font-size:12px;letter-spacing:0.08em;color:#ffffff;font-weight:700;">AL-HAASFALT.COM</span>
      <h1 style="margin:8px 0 0;font-size:22px;">על האספלט</h1>
      <p style="margin:6px 0 0;font-size:14px;opacity:0.9;">אישור קליטת פנייה והזמנה רשמית</p>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 12px;font-size:13px;color:#4a8db7;font-weight:700;">הזמנה ${escapeHtml(displayCaseNo(vars.caseId, vars.orderNo))} · ${escapeHtml(serviceName)}</p>
      <p style="font-size:16px;line-height:1.7;margin:0 0 16px;">${escapeHtml(paragraph)}</p>
      ${paid}
      ${vars.orderUrl ? `<p style="margin:18px 0;"><a href="${escapeHtml(vars.orderUrl)}" style="background:#1F5FBF;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:800;display:inline-block;">מעקב אחרי ההזמנה באזור האישי</a></p><p style="font-size:13px;color:#64748b;margin:0 0 12px;">שם תראו את הסטטוס, ותורידו את המסמך כשהוא מוכן (PDF או Word). את העדכונים אנחנו מרכזים שם ולא שולחים עוד מיילים, חוץ ממייל אחד כשהמסמך מוכן.</p>` : ""}
      ${handlingHtml(key)}
      ${nextStepsHtml(key)}
      ${vars.revisionBlockHtml ?? ""}
      <p style="font-size:14px;line-height:1.7;margin:16px 0 0;">שאלה או משהו שכדאי שנדע? אפשר פשוט להשיב למייל הזה, או לפנות דרך <a href="https://al-haasfalt.com/contact/" style="color:#1F5FBF;font-weight:700;">לטופס יצירת הקשר</a> — ונחזור אליכם.</p>
      <p style="margin: 24px 0 4px 0; font-weight: 700; color: #24282C;">בברכה,<br/>צוות על האספלט</p>
    </div>
    <div style="background:#24282C;color:#ffffff;padding:14px 24px;font-size:12px;">
      על האספלט · <a href="https://al-haasfalt.com/contact/" style="color:#ffffff;font-weight:700;">לטופס יצירת הקשר</a> · al-haasfalt.com
    </div>
  </div>
</div>`;

  const steps = NEXT_STEPS_BY_SERVICE[key];
  const text = steps ? `${paragraph}\n\n3 הצעדים הבאים שלך:\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : paragraph;
  return { subject, html, text };
}

export interface OpsPaymentAlert {
  clientName: string;
  companyName?: string;
  phone: string;
  email?: string;
  serviceName: string;
  amountLabel: string;
  transactionId: string;
  paymentChannel: string;
  fileLinks: string[];
  crmUrl: string;
  /** Signed one-tap approve link (quick-approve.ts), for document-release services. */
  quickApproveUrl?: string;
}

export function buildOpsPaymentAlertEmail(alert: OpsPaymentAlert): { subject: string; html: string } {
  const who = alert.companyName
    ? `${alert.clientName} / ${alert.companyName}`
    : alert.clientName;
  const files = alert.fileLinks.length
    ? `<ul>${alert.fileLinks.map((u) => `<li><a href="${escapeHtml(u)}">${escapeHtml(u)}</a></li>`).join("")}</ul>`
    : "<p>אין קבצים מצורפים לפנייה זו.</p>";
  const subject = `תשלום בפועל | ${alert.serviceName} | ${who} | ${alert.amountLabel}`;
  const html = `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;background:#0f172a;padding:20px;color:#f8fafc;">
  <div style="max-width:640px;margin:0 auto;background:#1e293b;border-radius:16px;padding:24px;border-top:6px solid #1F5FBF;">
    <h2 style="margin-top:0;color:#ffffff;">התראת תשלום / הזמנת שירות</h2>
    <p><strong>לקוח / חברה:</strong> ${escapeHtml(who)}</p>
    <p><strong>טלפון ישיר:</strong> ${escapeHtml(alert.phone)}</p>
    <p><strong>אימייל:</strong> ${escapeHtml(alert.email || "לא צוין")}</p>
    <p><strong>שירות:</strong> ${escapeHtml(alert.serviceName)}</p>
    <p><strong>סכום:</strong> ${escapeHtml(alert.amountLabel)}</p>
    <p><strong>ערוץ:</strong> ${escapeHtml(alert.paymentChannel)}</p>
    <p><strong>מזהה עסקה:</strong> ${escapeHtml(alert.transactionId)}</p>
    <h3>קבצים (קישור CRM / R2 דרך אזור הניהול)</h3>
    ${files}
    ${alert.quickApproveUrl ? `<p style="margin-top:20px;"><a href="${escapeHtml(alert.quickApproveUrl)}" style="background:#24282C;color:#ffffff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:800;">[ אשר ושגר ללקוח בקליק אחד ]</a></p>` : ""}
    <p style="margin-top:20px;"><a href="${escapeHtml(alert.crmUrl)}" style="background:#1F5FBF;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">עדכון סטטוס ב-CRM</a></p>
  </div>
</div>`;
  return { subject, html };
}

export function buildShellyInvoiceRequestEmail(args: {
  companyName: string;
  contactName: string;
  phone: string;
  accountingEmail: string;
  taxId: string;
  serviceName: string;
  amountIls: number;
  invoiceNo: string;
  dueDateHe: string;
  crmUrl: string;
}): { subject: string; html: string } {
  const subject = `הפקת חשבונית מס / דרישת תשלום | שוטף+30 | ${args.invoiceNo} | ${args.companyName}`;
  const html = `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;color:#24282C;">
  <h2>נדרשת הפקת חשבונית מס (שוטף + 30)</h2>
  <p>המערכת אינה מפיקה חשבונית מס אוטומטית מול רשות המסים — יש להפיק ידנית מול התוכנה של הנהלת החשבונות.</p>
  <ul>
    <li><strong>חברה:</strong> ${escapeHtml(args.companyName)}</li>
    <li><strong>איש קשר:</strong> ${escapeHtml(args.contactName)} · ${escapeHtml(args.phone)}</li>
    <li><strong>מייל הנהלת חשבונות:</strong> ${escapeHtml(args.accountingEmail)}</li>
    <li><strong>ח.פ:</strong> ${escapeHtml(args.taxId || "לא הוזן")}</li>
    <li><strong>שירות:</strong> ${escapeHtml(args.serviceName)}</li>
    <li><strong>סכום:</strong> ${args.amountIls} ₪ מחיר סופי</li>
    <li><strong>מספר פנימי:</strong> ${escapeHtml(args.invoiceNo)}</li>
    <li><strong>מועד פירעון:</strong> ${escapeHtml(args.dueDateHe)}</li>
  </ul>
  <p><a href="${escapeHtml(args.crmUrl)}">פתיחה ב-CRM</a></p>
</div>`;
  return { subject, html };
}

export type ReceivableReminderKind = "friendly_day20" | "due_day" | "lock_day35";

export function buildEmployerReceivableReminder(args: {
  kind: ReceivableReminderKind;
  companyName: string;
  invoiceNo: string;
  dueDateHe: string;
  amountIls: number;
  payUrl: string;
}): { subject: string; html: string } {
  if (args.kind === "friendly_day20") {
    return {
      subject: `תזכורת: חשבונית ${args.invoiceNo} נפרעת ב-${args.dueDateHe}`,
      html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;">
        ${emailLogoHeader()}
        <p>שלום, רק שיהיה אצלכם בתור לתשלומים: חשבונית ${escapeHtml(args.invoiceNo)} של «על האספלט», שוטף+30, נפרעת ב-${escapeHtml(args.dueDateHe)}.</p>
        <p>חברה: ${escapeHtml(args.companyName)} · סכום: ${args.amountIls} ₪ מחיר סופי</p>
        <p>כבר העברתם? תתעלמו מהמייל.</p>
      </div>`,
    };
  }
  if (args.kind === "due_day") {
    return {
      subject: `יום פירעון חשבונית מס' ${args.invoiceNo} | על האספלט`,
      html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;">
        ${emailLogoHeader()}
        <p>היום מועד הפירעון של חשבונית מס' ${escapeHtml(args.invoiceNo)} על סך ${args.amountIls} ₪ מחיר סופי.</p>
        <p><a href="${escapeHtml(args.payUrl)}" style="background:#1F5FBF;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">סליקה מהירה / פרטי תשלום</a></p>
      </div>`,
    };
  }
  return {
    subject: `הגישה הושהתה — חשבונית ${args.invoiceNo} לא שולמה | על האספלט`,
    html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;">
      ${emailLogoHeader()}
      <p>חשבונית ${escapeHtml(args.invoiceNo)} של ${escapeHtml(args.companyName)} עדיין פתוחה, 5 ימים אחרי מועד הפירעון (${escapeHtml(args.dueDateHe)}).</p>
      <p>סכום: ${args.amountIls} ₪ מחיר סופי. הגישה לשירות הושהתה עד להסדרת התשלום, והיא חוזרת מיד כשהתשלום נקלט.</p>
      <p><a href="${escapeHtml(args.payUrl)}" style="background:#1F5FBF;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">לתשלום ולפרטים</a></p>
    </div>`,
  };
}

/**
 * Sent a few days before a B2B database territory locks. Deliberately has no
 * "your access already ended" variant: the sweep only ever selects grants that
 * are still active, so this email always describes a future lock date.
 */
export function buildDatabaseExpiryReminder(args: {
  territoryLabel: string;
  daysLeft: number;
  expiresDateHe: string;
  renewUrl: string;
  isEmployer: boolean;
}): { subject: string; html: string } {
  const when = args.daysLeft <= 1 ? "מחר" : `בעוד ${args.daysLeft} ימים`;
  const renewLabel = "חידוש הגישה";
  return {
    subject: `הגישה למאגר ${args.territoryLabel} נסגרת ${when} | על האספלט`,
    html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;color:#24282C;">
      ${emailLogoHeader()}
      <p>הגישה שלך למאגר הלקוחות באזור <strong>${escapeHtml(args.territoryLabel)}</strong> נסגרת ${escapeHtml(when)}, בתאריך ${escapeHtml(args.expiresDateHe)}.</p>
      <p>עד אז הצפייה והחיוג מתוך האתר ממשיכים כרגיל. אחרי התאריך הזה הגישה ננעלת אוטומטית.</p>
      <p><a href="${escapeHtml(args.renewUrl)}" style="background:#1F5FBF;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">${escapeHtml(renewLabel)}</a></p>
    </div>`,
  };
}

/**
 * First of the two MATCH emails: tells one side a match exists and asks for a
 * yes. Carries no name, phone or email of the other side on purpose - contact
 * details are only released by buildMatchConnectionEmail, after both sides said
 * yes. The describing fields below are all non-identifying.
 */
export function buildMatchIntroEmail(args: {
  side: "agent" | "employer";
  roleTitle: string;
  regionLabel: string;
  scoreOutOfTen: number;
  experienceYears: number;
  confirmUrl: string;
}): { subject: string; html: string } {
  const isAgent = args.side === "agent";
  const headline = isAgent ? "נמצאה משרה שמתאימה לפרופיל שלך" : "נמצא מועמד שמתאים למשרה שלך";
  const detail = isAgent
    ? `<p>תפקיד: <strong>${escapeHtml(args.roleTitle)}</strong> · אזור ${escapeHtml(args.regionLabel)}</p>`
    : `<p>משרה: <strong>${escapeHtml(args.roleTitle)}</strong> · מועמד/ת מאזור ${escapeHtml(args.regionLabel)} עם ${args.experienceYears} שנות ניסיון</p>`;
  return {
    subject: `${headline} | על האספלט MATCH`,
    html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;color:#24282C;">
      ${emailLogoHeader()}
      <h2 style="margin:0 0 10px;">${escapeHtml(headline)}</h2>
      <p>ציון התאמה: <strong>${args.scoreOutOfTen}/10</strong></p>
      ${detail}
      <p>כדי להמשיך, אשר/י שזה מעניין אותך. פרטי הקשר של שני הצדדים נמסרים רק אחרי ששני הצדדים אישרו — עד אז לא הועבר שום פרט מזהה.</p>
      <p><a href="${escapeHtml(args.confirmUrl)}" style="background:#1F5FBF;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">מאשר/ת — זה מעניין אותי</a></p>
      <p style="font-size:12px;color:#667;">אם זה לא רלוונטי, אין צורך לעשות דבר. בלי אישור, לא נמסר מידע.</p>
    </div>`,
  };
}

/**
 * Second MATCH email, sent to both sides only once both consented. This is the
 * one that carries contact details, so it must never be called before both
 * agent_interest_at and employer_interest_at are set.
 */
export function buildMatchConnectionEmail(args: {
  side: "agent" | "employer";
  roleTitle: string;
  otherPartyName: string;
  otherPartyPhone: string | null;
  otherPartyEmail: string | null;
}): { subject: string; html: string } {
  const lines = [
    args.otherPartyPhone ? `טלפון: <a href="tel:${escapeHtml(args.otherPartyPhone)}">${escapeHtml(args.otherPartyPhone)}</a>` : "",
    args.otherPartyEmail ? `מייל: <a href="mailto:${escapeHtml(args.otherPartyEmail)}">${escapeHtml(args.otherPartyEmail)}</a>` : "",
  ].filter(Boolean).join(" · ");
  return {
    subject: `החיבור נוצר — ${args.roleTitle} | על האספלט MATCH`,
    html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;color:#24282C;">
      ${emailLogoHeader()}
      <h2 style="margin:0 0 10px;">שני הצדדים אישרו — הנה פרטי הקשר</h2>
      <p>תפקיד: <strong>${escapeHtml(args.roleTitle)}</strong></p>
      <p>${escapeHtml(args.side === "agent" ? "איש הקשר מצד המעסיק" : "המועמד/ת")}: <strong>${escapeHtml(args.otherPartyName)}</strong></p>
      ${lines ? `<p>${lines}</p>` : ""}
      <p>מכאן ההמשך ישיר ביניכם. בהצלחה.</p>
    </div>`,
  };
}

export function buildOverdueOpsAlert(args: {
  companyName: string;
  invoiceNo: string;
  amountIls: number;
  crmUrl: string;
}): { subject: string; html: string } {
  return {
    subject: `דחוף לגבייה | חוב פתוח ${args.invoiceNo} | ${args.companyName}`,
    html: `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;padding:20px;color:#24282C;">
      <h2>חוב פתוח — נדרשת שיחת גבייה ישירה</h2>
      <p>${escapeHtml(args.companyName)} · חשבונית ${escapeHtml(args.invoiceNo)} · ${args.amountIls} ₪ מחיר סופי</p>
      <p><a href="${escapeHtml(args.crmUrl)}">CRM</a></p>
    </div>`,
  };
}

/**
 * "Your product is ready" email: the content itself in the body (when given),
 * a link to the full printable version, what to do next, and how to reach us.
 */
export function buildBrandedDeliveryEmail(vars: {
  clientName: string;
  caseId: string;
  serviceType: string;
  viewUrl: string;
  /** Pre-rendered HTML of the product (escaped by the caller). */
  contentHtml?: string;
  /** Name of the PDF that goes with the mail. Without one the text does not say that a file is attached. */
  attachedFile?: string;
  revisionBlockHtml?: string;
  orderNo?: string | null;
}): { subject: string; html: string } {
  const key = serviceKeyFromType(vars.serviceType);
  const serviceName = SERVICE_DISPLAY_NAMES[key];
  const name = vars.clientName.trim() || "לקוח/ה";
  const subject = `על האספלט | ${serviceName} שלך מוכן — הזמנה ${displayCaseNo(vars.caseId, vars.orderNo)}`;
  const html = `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;background:#f8f9fa;padding:24px;color:#24282C;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:#24282C;color:#ffffff;padding:20px 24px;">
      <img src="https://al-haasfalt.com/email/logo.png" width="36" height="36" alt="על האספלט" style="display:inline-block;vertical-align:middle;margin-left:10px;" />
      <h1 style="display:inline-block;vertical-align:middle;margin:0;font-size:22px;">על האספלט</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">${escapeHtml(serviceName)} · הזמנה ${escapeHtml(displayCaseNo(vars.caseId, vars.orderNo))}</p>
    </div>
    <div style="padding:24px;">
      <p style="font-size:16px;line-height:1.7;margin:0 0 16px;">שלום ${escapeHtml(name)}, תודה על הסבלנות. ${escapeHtml(serviceName)} שלך מוכן${vars.attachedFile ? `. הדוח המלא מצורף למייל כקובץ PDF: <strong>${escapeHtml(vars.attachedFile)}</strong>` : ""}.</p>
      ${vars.contentHtml ? `<div style="border:1px solid #e5e7eb;border-radius:12px;padding:16px 18px;line-height:1.8;font-size:15px;">${vars.contentHtml}</div>` : ""}
      <p style="margin:20px 0;"><a href="${escapeHtml(vars.viewUrl)}" style="background:#1F5FBF;color:#ffffff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:800;">לצפייה בגרסה המלאה ולהדפסה</a></p>
      ${(() => { const g = guideFor(vars.serviceType); return g ? submissionGuideHtml(g) : nextStepsHtml(key); })()}
      ${vars.revisionBlockHtml ?? ""}
      <p style="font-size:14px;line-height:1.7;margin:16px 0 0;">שאלה על המסמך? אפשר פשוט להשיב למייל הזה, או לפנות דרך <a href="https://al-haasfalt.com/contact/" style="color:#1F5FBF;font-weight:700;">לטופס יצירת הקשר</a>.</p>
      <p style="margin:24px 0 4px 0;font-weight:700;">בברכה,<br/>צוות על האספלט</p>
      <p style="font-size:12px;color:#64748b;margin-top:16px;">המסמך הוא כלי עזר בשירות עצמי ואינו ייעוץ משפטי או מקצועי אישי.</p>
    </div>
    <div style="background:#24282C;color:#ffffff;padding:14px 24px;font-size:12px;">על האספלט · <a href="https://al-haasfalt.com/contact/" style="color:#ffffff;font-weight:700;">לטופס יצירת הקשר</a> · al-haasfalt.com</div>
  </div>
</div>`;
  return { subject, html };
}
