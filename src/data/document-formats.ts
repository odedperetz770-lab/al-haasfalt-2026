/**
 * Free catalog of standard Hebrew formats (/templates/). Self-service: the user fills the
 * fields in the browser, sees the document, and copies / prints / downloads Word. No AI,
 * no server, nothing stored. Every legal statement below quotes or follows a law text that
 * was fetched from Hebrew Wikisource (free) on 2.10.2026 — no paid source (Nevo, Takdin).
 * A field left empty becomes a bracketed placeholder; nothing is guessed.
 *
 * Each format has a version. To improve a format, add version 2 next to version 1 — never
 * change ids or field names (they are stored in people's browsers).
 */

export interface FormatField {
  name: string;
  label: string;
  type?: "text" | "date" | "textarea" | "select" | "checkbox" | "number";
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  hint?: string;
}

export interface FormatSource {
  label: string;
  url: string;
  /** true only for free official texts that were actually read. */
  verified: boolean;
}

export interface RenderedDoc {
  title: string;
  date?: string;
  to?: string;
  from?: string;
  subject?: string;
  paragraphs: string[];
  list?: string[];
  signature: string[];
  footnote?: string;
}

export type Values = Record<string, string>;

export interface DocumentFormat {
  id: string;
  version: number;
  title: string;
  short: string;
  who: string;
  fields: FormatField[];
  sources: FormatSource[];
  render(v: Values): RenderedDoc;
}

const WS = "https://he.wikisource.org/wiki/";
export const SOURCES = {
  noticeLaw: { label: "חוק הודעה לעובד ולמועמד לעבודה (תנאי עבודה והליכי מיון וקבלה לעבודה), התשס״ב-2002 (ויקיטקסט)", url: `${WS}חוק_הודעה_לעובד_ולמועמד_לעבודה_(תנאי_עבודה_והליכי_מיון_וקבלה_לעבודה)`, verified: true },
  advanceNotice: { label: "חוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס״א-2001 (ויקיטקסט)", url: `${WS}חוק_הודעה_מוקדמת_לפיטורים_ולהתפטרות`, verified: true },
  wageProtection: { label: "חוק הגנת השכר, התשי״ח-1958 (ויקיטקסט)", url: `${WS}חוק_הגנת_השכר`, verified: true },
  contractsLaw: { label: "חוק החוזים (חלק כללי), התשל״ג-1973 (ויקיטקסט)", url: `${WS}חוק_החוזים_(חלק_כללי)`, verified: true },
  severancePayLaw: { label: "חוק פיצויי פיטורים, התשכ״ג-1963 (ויקיטקסט)", url: `${WS}חוק_פיצויי_פיטורים`, verified: true },
  commercialTortsLaw: { label: "חוק עוולות מסחריות, התשנ״ט-1999 (ויקיטקסט)", url: `${WS}חוק_עוולות_מסחריות`, verified: true },
  leaseLaw: { label: "חוק השכירות והשאילה, התשל״א-1971 (ויקיטקסט)", url: `${WS}חוק_השכירות_והשאילה`, verified: true },
} satisfies Record<string, FormatSource>;

export const SAMPLE_NOTE = "נוסח לדוגמה. כלי עזר לשירות עצמי, לא ייעוץ משפטי. במקרה של ספק כדאי להתייעץ עם עורך דין.";

const val = (v: Values, k: string, hint: string) => (v[k] && v[k].trim() ? v[k].trim() : `[להשלים: ${hint}]`);
const on = (v: Values, k: string) => v[k] === "1" || v[k] === "on" || v[k] === "true";

export function formatDateHe(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d}.${m}.${y}`;
}

/** Whole months between two ISO dates (start inclusive). */
export function fullMonthsBetween(startIso: string, endIso: string): number {
  const [y1, m1, d1] = startIso.split("-").map(Number);
  const [y2, m2, d2] = endIso.split("-").map(Number);
  let months = (y2 - y1) * 12 + (m2 - m1);
  if (d2 < d1) months -= 1;
  return Math.max(0, months);
}

/**
 * Advance notice by the law's own table (sections 3 and 4, applied to resignation by section 5),
 * counted in full months worked. Returns days, or "month" after the period where the law says
 * "חודש ימים". An agreement, extension order or collective agreement may give more.
 */
export function noticePeriod(kind: "salary" | "wage", months: number): { days: number | "month"; rule: string } {
  if (kind === "salary") {
    if (months < 6) return { days: months, rule: "סעיף 3(1): יום אחד בשל כל חודש עבודה, בששת החודשים הראשונים" };
    if (months < 12) return { days: 6 + 2.5 * (months - 6), rule: "סעיף 3(2): 6 ימים ועוד יומיים וחצי בשל כל חודש מהחודש השביעי ועד תום השנה הראשונה" };
    return { days: "month", rule: "סעיף 3(3): אחרי השנה הראשונה, חודש ימים" };
  }
  if (months < 12) return { days: months, rule: "סעיף 4(1): יום אחד בשל כל חודש עבודה, בשנה הראשונה" };
  if (months < 24) return { days: 14 + Math.floor((months - 12) / 2), rule: "סעיף 4(2): 14 ימים ועוד יום אחד בשל כל שני חודשי עבודה בשנה השנייה" };
  if (months < 36) return { days: 21 + Math.floor((months - 24) / 2), rule: "סעיף 4(3): 21 ימים ועוד יום אחד בשל כל שני חודשי עבודה בשנה השלישית" };
  return { days: "month", rule: "סעיף 4(4): אחרי השנה השלישית, חודש ימים" };
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.ceil(days));
  return d.toISOString().slice(0, 10);
}
export function addMonthIso(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}

const today = () => new Date().toISOString().slice(0, 10);

/* ───────────── 1. הודעה לעובד על תנאי עבודה ───────────── */
const workConditions: DocumentFormat = {
  id: "work-conditions-notice",
  version: 1,
  title: "הודעה לעובד על תנאי עבודה",
  short: "כל הפרטים שהחוק דורש למסור לעובד בכתב, בתוך 30 יום מתחילת העבודה.",
  who: "למעסיקים, ולעובדים שרוצים לבדוק מה מגיע להם לקבל",
  sources: [SOURCES.noticeLaw],
  fields: [
    { name: "employer", label: "שם המעסיק (וח.פ. / ת.ז.)" },
    { name: "employee", label: "שם העובד/ת (ות.ז.)" },
    { name: "start", label: "תאריך תחילת העבודה", type: "date" },
    { name: "term", label: "תקופת ההעסקה", type: "select", options: [{ value: "open", label: "לא לתקופה קצובה" }, { value: "fixed", label: "לתקופה קצובה" }] },
    { name: "termEnd", label: "אם לתקופה קצובה: עד מתי", type: "date" },
    { name: "role", label: "עיקרי התפקיד", type: "textarea", placeholder: "למשל: מכירות שטח לחנויות באזור המרכז, פתיחת לקוחות חדשים" },
    { name: "manager", label: "הממונה הישיר (שם או תפקיד)" },
    { name: "pay", label: "סך התשלומים כשכר עבודה", type: "textarea", placeholder: "למשל: שכר בסיס 9,000 ₪ לחודש + עמלה 5% מהמכירות + החזר נסיעות" },
    { name: "payDay", label: "מועד תשלום השכר", placeholder: "למשל: עד ה-9 בכל חודש" },
    { name: "hours", label: "יום / שבוע עבודה רגיל", placeholder: "למשל: א׳-ה׳, 8:00-17:00" },
    { name: "restDay", label: "יום המנוחה השבועי", placeholder: "למשל: שבת" },
    { name: "social", label: "תשלומים לתנאים סוציאליים והגופים המקבלים", type: "textarea", placeholder: "למשל: פנסיה 6.5% מעסיק + 6% עובד לקרן ___; פיצויים 6%; קרן השתלמות ___" },
    { name: "union", label: "הסכם קיבוצי (אם יש): שם ארגון העובדים והמען", hint: "לא חובה" },
    { name: "date", label: "תאריך ההודעה", type: "date" },
  ],
  render(v) {
    const term = v.term === "fixed" ? `לתקופה קצובה, עד ${formatDateHe(v.termEnd) || "[להשלים: תאריך סיום]"}` : v.term === "open" ? "לא לתקופה קצובה" : "[להשלים: לתקופה קצובה או לא]";
    return {
      title: "הודעה לעובד על תנאי עבודה",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: val(v, "employer", "שם המעסיק"),
      to: val(v, "employee", "שם העובד/ת"),
      subject: "הודעה על תנאי עבודה לפי חוק הודעה לעובד ולמועמד לעבודה",
      paragraphs: ["להלן פירוט תנאי העבודה שלך:"],
      list: [
        `זהות המעסיק: ${val(v, "employer", "שם המעסיק")}. זהות העובד/ת: ${val(v, "employee", "שם העובד/ת")}.`,
        `תאריך תחילת העבודה: ${formatDateHe(v.start) || "[להשלים: תאריך]"}. תקופת ההעסקה: ${term}.`,
        `עיקרי התפקיד: ${val(v, "role", "תיאור התפקיד")}.`,
        `הממונה הישיר: ${val(v, "manager", "שם או תפקיד")}.`,
        `סך התשלומים כשכר עבודה: ${val(v, "pay", "פירוט השכר")}. מועד תשלום השכר: ${val(v, "payDay", "מועד")}.`,
        `יום / שבוע העבודה הרגיל: ${val(v, "hours", "ימים ושעות")}.`,
        `יום המנוחה השבועי: ${val(v, "restDay", "יום")}.`,
        `תשלומים לתנאים סוציאליים, והגופים שאליהם הם מועברים: ${val(v, "social", "פירוט")}.`,
        ...(v.union?.trim() ? [`הסכם קיבוצי: ${v.union.trim()}.`] : []),
      ],
      signature: ["חתימת המעסיק: ____________", "אישור קבלה, חתימת העובד/ת: ____________"],
      footnote: "אין באמור בהודעה זו כדי לגרוע מכל זכות המוקנית לעובד מכוח כל דין, צו הרחבה, הסכם קיבוצי, חוזה עבודה או חוזה אחר הנוגע לתנאי עבודתו.",
    };
  },
};

/* ───────────── 2. מכתב התפטרות ───────────── */
const resignation: DocumentFormat = {
  id: "resignation-letter",
  version: 1,
  title: "מכתב התפטרות",
  short: "מכתב מסודר עם תאריך המסירה ותאריך הכניסה לתוקף, ומחשבון הודעה מוקדמת לפי החוק.",
  who: "לעובדים ולסוכני שטח שעוזבים",
  sources: [SOURCES.advanceNotice],
  fields: [
    { name: "name", label: "השם שלך" },
    { name: "employer", label: "שם המעסיק" },
    { name: "role", label: "התפקיד שלך" },
    { name: "start", label: "תאריך תחילת העבודה", type: "date", hint: "לחישוב ההודעה המוקדמת" },
    { name: "payKind", label: "איך משולם השכר", type: "select", options: [{ value: "salary", label: "משכורת חודשית" }, { value: "wage", label: "שכר לפי שעה / יום" }] },
    { name: "date", label: "תאריך מסירת המכתב", type: "date" },
    { name: "lastDay", label: "יום העבודה האחרון", type: "date", hint: "אפשר להשאיר ריק ולקבל הצעה לפי החוק" },
    { name: "thanks", label: "משפט אישי (לא חובה)", type: "textarea", placeholder: "למשל: תודה על התקופה ועל ההזדמנות ללמוד ולהתפתח." },
    { name: "askSlip", label: "לבקש תלוש שכר אחרון ופירוט גמר חשבון", type: "checkbox" },
    { name: "askFunds", label: "לבקש מכתב לשחרור הכספים בקופות (פנסיה / פיצויים)", type: "checkbox" },
    { name: "askConfirm", label: "לבקש אישור על תקופת העבודה", type: "checkbox" },
  ],
  render(v) {
    const issued = v.date || today();
    let effective = v.lastDay;
    let calc = "";
    if (v.start && v.payKind && /^\d{4}-\d{2}-\d{2}$/.test(v.start)) {
      const months = fullMonthsBetween(v.start, issued);
      const p = noticePeriod(v.payKind as "salary" | "wage", months);
      const suggested = p.days === "month" ? addMonthIso(issued) : addDaysIso(issued, p.days);
      if (!effective) effective = suggested;
      calc = `הודעה מוקדמת לפי החוק: ${p.days === "month" ? "חודש ימים" : `${p.days} ימים`} (${months} חודשי עבודה מלאים; ${p.rule}).`;
    }
    const requests = [
      on(v, "askSlip") ? "תלוש שכר אחרון ופירוט גמר החשבון" : "",
      on(v, "askFunds") ? "מכתב לשחרור הכספים שנצברו בקופות (פנסיה / פיצויים)" : "",
      on(v, "askConfirm") ? "אישור על תקופת העבודה שלי" : "",
    ].filter(Boolean);
    return {
      title: "מכתב התפטרות",
      date: formatDateHe(issued),
      to: val(v, "employer", "שם המעסיק"),
      from: val(v, "name", "השם שלך"),
      subject: "הודעה על התפטרות",
      paragraphs: [
        `הריני להודיעך על התפטרותי מתפקידי כ${val(v, "role", "התפקיד")}.`,
        `הודעה זו נמסרת ביום ${formatDateHe(issued)}, וההתפטרות תיכנס לתוקף ביום ${formatDateHe(effective) || "[להשלים: יום העבודה האחרון]"}, שיהיה יום העבודה האחרון שלי.`,
        ...(v.thanks?.trim() ? [v.thanks.trim()] : []),
        ...(requests.length ? ["אבקש לקבל:"] : []),
      ],
      list: requests.length ? requests : undefined,
      signature: ["בכבוד רב,", val(v, "name", "השם שלך"), "חתימה: ____________"],
      footnote: calc ? `${calc} חוק הודעה מוקדמת לפיטורים ולהתפטרות דורש שהודעה תינתן בכתב ותציין את יום מסירתה ואת יום כניסתה לתוקף (סעיף 2(ג)). הסכם עבודה, הסכם קיבוצי או צו הרחבה עשויים לקבוע תקופה ארוכה יותר.` : "חוק הודעה מוקדמת לפיטורים ולהתפטרות דורש שהודעה תינתן בכתב ותציין את יום מסירתה ואת יום כניסתה לתוקף (סעיף 2(ג)).",
    };
  },
};

/* ───────────── 3. בקשה לתלושי שכר ופירוט עמלות ───────────── */
const payDocsRequest: DocumentFormat = {
  id: "pay-documents-request",
  version: 1,
  title: "בקשה לתלושי שכר ופירוט עמלות",
  short: "מכתב מסודר למעסיק לקבלת תלושים, פירוט עמלות ודוחות שעות. הצעד הראשון לפני כל בירור.",
  who: "לעובדים ולסוכני שטח",
  sources: [SOURCES.wageProtection],
  fields: [
    { name: "name", label: "השם שלך (ות.ז.)" },
    { name: "employer", label: "שם המעסיק" },
    { name: "from", label: "מחודש", placeholder: "למשל: 01/2026" },
    { name: "to", label: "עד חודש", placeholder: "למשל: 09/2026" },
    { name: "slips", label: "תלושי שכר", type: "checkbox" },
    { name: "commissions", label: "פירוט חישוב העמלות (מכירות, אחוזים, ניכויים)", type: "checkbox" },
    { name: "hours", label: "דוחות נוכחות ושעות", type: "checkbox" },
    { name: "pension", label: "פירוט הפקדות לפנסיה ולקופות", type: "checkbox" },
    { name: "other", label: "עוד מסמכים (לא חובה)", type: "textarea" },
    { name: "days", label: "בתוך כמה ימים לבקש תשובה", type: "number", placeholder: "14" },
    { name: "email", label: "לאן לשלוח (מייל)" },
    { name: "date", label: "תאריך", type: "date" },
  ],
  render(v) {
    const range = `${val(v, "from", "מחודש")} עד ${val(v, "to", "חודש")}`;
    const items = [
      on(v, "slips") ? `תלושי שכר לחודשים ${range}` : "",
      on(v, "commissions") ? `פירוט חישוב העמלות לחודשים ${range}: המכירות שנספרו, האחוזים, וכל ניכוי או קיזוז` : "",
      on(v, "hours") ? `דוחות נוכחות ושעות עבודה לחודשים ${range}` : "",
      on(v, "pension") ? `פירוט ההפקדות לפנסיה ולקופות לחודשים ${range}` : "",
      v.other?.trim() ?? "",
    ].filter(Boolean);
    const days = /^\d+$/.test(v.days ?? "") ? v.days : "14";
    return {
      title: "בקשה למסמכי שכר",
      date: formatDateHe(v.date) || formatDateHe(today()),
      to: val(v, "employer", "שם המעסיק"),
      from: val(v, "name", "השם שלך"),
      subject: "בקשה לקבלת מסמכי שכר ופירוט עמלות",
      paragraphs: ["אבקש לקבל את המסמכים הבאים:"],
      list: items.length ? items : ["[להשלים: אילו מסמכים]"],
      signature: [
        `אבקש לשלוח את המסמכים בתוך ${days} ימים ל: ${val(v, "email", "כתובת מייל")}.`,
        "בתודה,",
        val(v, "name", "השם שלך"),
      ],
      footnote: on(v, "slips") ? "לפי סעיף 24 לחוק הגנת השכר, מעסיק חייב לנהל פנקס שכר ולמסור לכל עובד, בכתב, תלוש שכר." : undefined,
    };
  },
};

/* ───────────── 4. הסכם העסקת סוכן שטח ומנהל מכירות B2B ───────────── */
const b2bFieldAgentAgreement: DocumentFormat = {
  id: "b2b-field-agent-agreement",
  version: 1,
  title: "הסכם העסקת סוכן שטח ומנהל מכירות B2B",
  short: "הסכם עבודה מלא ומותאם אישית: שכר בסיס + מדרגות עמלה, רכב חברה, טריטוריה, יעדים וסעיף 14.",
  who: "למעסיקים ולסוכני שטח B2B",
  sources: [SOURCES.noticeLaw, SOURCES.contractsLaw, SOURCES.severancePayLaw],
  fields: [
    { name: "employer", label: "שם החברה המעסיקה וח.פ." },
    { name: "employee", label: "שם סוכן השטח ות.ז." },
    { name: "startDate", label: "תאריך תחילת העבודה", type: "date" },
    { name: "territory", label: "טריטוריה וגזרת פעילות", placeholder: "למשל: אזור המרכז והשפלה / קו צפון" },
    { name: "baseSalary", label: "שכר בסיס חודשי (ברוטו ב-₪)", placeholder: "למשל: 10,000" },
    { name: "commissionTerms", label: "מנגנון עמלות ויעדי מכירה", type: "textarea", placeholder: "למשל: 3% מכלל המכירות המשולמות בפועל עד 150,000 ₪, ו-5% מעבר לכך" },
    { name: "vehicleClause", label: "רכב עבודה והוצאות", type: "textarea", placeholder: "למשל: רכב חברה צמוד כולל דלקן ואחזקה מלאה לצורכי תפקיד ופעילות שטח" },
    { name: "section14", label: "החלת סעיף 14 לחוק פיצויי פיטורין", type: "select", options: [{ value: "yes", label: "כן — הפרשות המעסיק יבואו במקום פיצויי פיטורין מלאים" }, { value: "no", label: "לא" }] },
    { name: "confidentialityMonths", label: "אי-תחרות ואי-שידול לקוחות לאחר סיום (חודשים)", placeholder: "12" },
    { name: "date", label: "תאריך חתימת ההסכם", type: "date" },
  ],
  render(v) {
    const s14Text = v.section14 === "yes" 
      ? "על הסכם זה חל אישור שר העבודה לפי סעיף 14 לחוק פיצויי פיטורים; תשלומי המעסיק לקופת הגמל יבואו במקום חובת תשלום פיצויי פיטורים." 
      : "פיצויי פיטורים ישולמו בהתאם להוראות חוק פיצויי פיטורים, התשכ״ג-1963.";
    const confMonths = /^\d+$/.test(v.confidentialityMonths ?? "") ? v.confidentialityMonths : "12";
    
    return {
      title: "הסכם העסקה — סוכן שטח ומנהל מכירות B2B",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: val(v, "employer", "שם המעסיק"),
      to: val(v, "employee", "שם העובד/ת"),
      subject: "הסכם עבודה אישי להעסקת סוכן שטח ומנהל מכירות",
      paragraphs: [
        `שנערך ונחתם ביום ${formatDateHe(v.date) || formatDateHe(today())} בין ${val(v, "employer", "שם המעסיק")} (להלן: ״המעסיק״) לבין ${val(v, "employee", "שם סוכן השטח")} (להלן: ״סוכן השטח״).`,
        "הואיל והמעסיק מעוניין להעסיק את סוכן השטח בתפקיד מכירות ופיתוח לקוחות B2B, והואיל וסוכן השטח מצהיר כי הוא בעל הכישורים והניסיון הנדרשים לביצוע התפקיד, הוסכם והותנה בין הצדדים כדלקמן:",
      ],
      list: [
        `תקופת ההסכם ותפקיד: תחילת העבודה ביום ${formatDateHe(v.startDate) || "[להשלים: תאריך]"}. סוכן השטח יפעל בתפקיד מכירות B2B בגזרת פעילות: ${val(v, "territory", "טריטוריה")}.`,
        `חובות התפקיד: סוכן השטח יקדיש את מלוא מרצו, מיומנותו וזמנו לקידום מכירות המעסיק, פתיחת לקוחות עסקיים חדשים, שימור לקוחות קיימים וגבייה סדירה.`,
        `שכר בסיס: המעסיק ישלם לסוכן השטח שכר בסיס חודשי בסך ${val(v, "baseSalary", "שכר בסיס")} ₪ (ברוטו) לחודש עבודה מלא.`,
        `עמלות ויעדי מכירה: בנוסף לשכר הבסיס, יהיה זכאי סוכן השטח לעמלות כמפורט: ${val(v, "commissionTerms", "פירוט עמלות")}. העמלות ישולמו בגין עסקאות שנפרעו בפועל.`,
        `רכב והוצאות שטח: ${val(v, "vehicleClause", "תנאי רכב והוצאות")}. הרכב ישמש לביצוע התפקיד באדיבות ובזהירות כנדרש בדין.`,
        `תנאים סוציאליים ופנסיה: המעסיק יפריש עבור העובד תגמולים ופיצויים כחוק לקרן פנסיה/ביטוח מנהלים. ${s14Text}`,
        `סודיות ואי-שידול: סוכן השטח מתחייב לשמור בסודיות מוחלטת כל מידע מסחרי, מחירונים ורשימות לקוחות של המעסיק, ולהימנע משידול לקוחות או עובדי המעסיק למשך ${confMonths} חודשים ממועד סיום ההתקשרות.`,
        "סיום יחסי עבודה: כל צד רשאי לסיים את ההתקשרות במתן הודעה מוקדמת בכתב בהתאם להוראות חוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס״א-2001.",
      ],
      signature: [
        "ולראיה באו הצדדים על החתום:",
        `חתימת המעסיק (${val(v, "employer", "מעסיק")}): ____________`,
        `חתימת סוכן השטח (${val(v, "employee", "סוכן")}): ____________`,
      ],
      footnote: "הסכם זה מנוסח ככלי עזר והסדרה מובנית. כל שינוי בתנאי שכר או עמלות יעוגן בכתב ובחתימת שני הצדדים.",
    };
  },
};

/* ───────────── 5. הסכם סוכן עצמאי / פרילנסר B2B ───────────── */
const b2bFreelanceSalesAgreement: DocumentFormat = {
  id: "b2b-freelance-sales-agreement",
  version: 1,
  title: "הסכם התקשרות עם סוכן עצמאי / יועץ מסחרי (B2B)",
  short: "הסכם פרילנסר כנגד חשבונית מס: עמלות בלבד או ריטיינר, ללא יחסי עובד-מעביד עם גידור הדדי.",
  who: "לחברות ולסוכנים עצמאיים / יועצים",
  sources: [SOURCES.contractsLaw, SOURCES.commercialTortsLaw],
  fields: [
    { name: "company", label: "שם החברה המזמינה וח.פ." },
    { name: "contractor", label: "שם הסוכן העצמאי / עוסק מורשה ומספר עוסק" },
    { name: "servicesScope", label: "מהות השירותים והמוצרים", type: "textarea", placeholder: "למשל: איתור לקוחות עסקיים, תיאום פגישות וסגירת עסקאות מסחריות בענף המזון" },
    { name: "feeModel", label: "תמורה ומודל עמלות (לפני מע״מ)", type: "textarea", placeholder: "למשל: עמלת הצלחה בשיעור 6% מכל עסקה שנסגרה ושולמה בפועל, ללא ריטיינר" },
    { name: "paymentTerms", label: "תנאי תשלום ומועד חשבונית", placeholder: "למשל: שוטף+30 ממועד המצאת חשבונית מס כדין" },
    { name: "terminationNotice", label: "הודעה מוקדמת לסיום ההתקשרות (ימים)", placeholder: "30" },
    { name: "date", label: "תאריך ההסכם", type: "date" },
  ],
  render(v) {
    const noticeDays = /^\d+$/.test(v.terminationNotice ?? "") ? v.terminationNotice : "30";
    return {
      title: "הסכם מתן שירותים מסחריים (קבלן עצמאי B2B)",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: val(v, "company", "החברה המזמינה"),
      to: val(v, "contractor", "הקבלן / הסוכן העצמאי"),
      subject: "הסכם התקשרות למתן שירותי פיתוח עסקי ומכירות כקבלן עצמאי",
      paragraphs: [
        `שנערך ונחתם ביום ${formatDateHe(v.date) || formatDateHe(today())} בין ${val(v, "company", "החברה המזמינה")} (להלן: ״המזמינה״) לבין ${val(v, "contractor", "הסוכן העצמאי")} (להלן: ״הקבלן״).`,
        "הואיל והמזמינה מעוניינת לקבל שירותי מכירות ופיתוח עסקי עצמאיים, והקבלן מצהיר כי הוא פועל כעסק עצמאי ומעוניין להעניק שירותים אלו על בסיס קבלני, הוסכם בין הצדדים כדלקמן:",
      ],
      list: [
        `מהות השירותים: הקבלן יעניק למזמינה שירותי קידום מכירות B2B: ${val(v, "servicesScope", "פירוט השירותים")}.`,
        "מעמד הצדדים: מוסכם ומודגש בזאת כי היחסים בין הצדדים הינם יחסי מזמין-קבלן עצמאי בלבד. לא יתקיימו בין הצדדים יחסי עובד-מעביד לכל דבר ועניין.",
        "מיסוי ותשלומים: הקבלן נושא באחריות מלאה ובלעדית לדיווח ולתשלום כל המסים, מס הכנסה, מע״מ וביטוח לאומי בגין הכנסותיו.",
        `התמורה: המזמינה תשלם לקבלן תמורה כמפורט: ${val(v, "feeModel", "מודל התמורה והעמלות")}. התשלום יבוצע כנגד חשבונית מס כחוק.`,
        `תנאי תשלום: ${val(v, "paymentTerms", "תנאי תשלום")}, וזאת בכפוף לפירעון תשלום הלקוח הסופי בפועל.`,
        "עצמאות בביצוע: הקבלן חופשי לקבוע את סדר יומו, שעות עבודתו ואופן ביצוע הפעילות, ורשאי להעניק שירותים לצדדים שלישיים ובלבד שאינם מתחרים ישירות במזמינה.",
        `סיום ההסכם: כל צד רשאי להביא הסכם זה לידי סיום בכל עת, במתן הודעה מוקדמת בכתב של ${noticeDays} ימים מראש.`,
        "סודיות וקניין: הקבלן מתחייב לשמור בסודיות מלאה כל מידע מסחרי, נתוני לקוחות ומחירונים שנמסרו לו על ידי המזמינה.",
      ],
      signature: [
        "ולראיה באו הצדדים על החתום:",
        `חתימת המזמינה (${val(v, "company", "חברה")}): ____________`,
        `חתימת הקבלן העצמאי (${val(v, "contractor", "קבלן")}): ____________`,
      ],
      footnote: "חוזה קבלני זה נועד להסדיר התקשרות עסקית B2B אותנטית בין גופים עצמאיים כנגד חשבונית מס.",
    };
  },
};

/* ───────────── 6. הסכם סודיות ואי-תחרות מסחרי (NDA לשטח) ───────────── */
const b2bSalesNdaAgreement: DocumentFormat = {
  id: "b2b-sales-nda-agreement",
  version: 1,
  title: "הסכם סודיות והגנה על מאגר לקוחות מסחרי (NDA לשטח)",
  short: "הסכם סודיות ואי-שידול מידתי המגן על רשימות קניינים, מחירונים וספקים, לפי הדין הישראלי.",
  who: "למעסיקים, סוכני שטח ושותפים מסחריים",
  sources: [SOURCES.contractsLaw, SOURCES.commercialTortsLaw],
  fields: [
    { name: "disclosingParty", label: "שם הצד המוסר (החברה/המעסיק וח.פ.)" },
    { name: "receivingParty", label: "שם הצד המקבל (העובד/הסוכן/השותף ות.ז.)" },
    { name: "purpose", label: "מטרת ההתקשרות", placeholder: "למשל: העסקה כמנהל מכירות שטח / בחינת שיתוף פעולה מסחרי" },
    { name: "confidentialData", label: "פירוט המידע המוגן", type: "textarea", placeholder: "למשל: רשימות לקוחות B2B וקניינים, מחירוני עלות ורווחיות, תנאי סחר, הסכמי ספקים וטקטיקות מכירה" },
    { name: "periodYears", label: "תקופת חובת הסודיות (שנים)", placeholder: "3" },
    { name: "nonSolicitMonths", label: "תקופת אי-שידול לקוחות ועובדים (חודשים)", placeholder: "12" },
    { name: "date", label: "תאריך החתימה", type: "date" },
  ],
  render(v) {
    const years = /^\d+$/.test(v.periodYears ?? "") ? v.periodYears : "3";
    const nonSolMonths = /^\d+$/.test(v.nonSolicitMonths ?? "") ? v.nonSolicitMonths : "12";
    return {
      title: "התחייבות לסודיות, הגנת סודות מסחריים ואי-שידול",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: val(v, "receivingParty", "הצד המקבל"),
      to: val(v, "disclosingParty", "הצד המוסר"),
      subject: "כתב התחייבות לשמירת סודיות ואי-שידול מסחרי",
      paragraphs: [
        `הואיל ו${val(v, "disclosingParty", "הצד המוסר")} (להלן: ״החברה״) ו${val(v, "receivingParty", "הצד המקבל")} (להלן: ״המקבל״) מקיימים מגעים או קשרים עסקיים למטרת: ${val(v, "purpose", "מטרת ההתקשרות")};`,
        "והואיל ובמסגרת זו ייחשף המקבל למידע סודי, מאגרי לקוחות עסקיים, תנאי סחר וסודות מסחריים של החברה, מצהיר ומתחייב המקבל כדלקמן:",
      ],
      list: [
        `הגדרת מידע סודי: כוללת כל מידע מסחרי, טכנולוגי או עסקי, ובפרט: ${val(v, "confidentialData", "רשימת המידע המוגן")}, בין שנמסר בכתב, בעל פה או במדיה אלקטרונית.`,
        "חובת סודיות: המקבל מתחייב להחזיק את המידע הסודי בסודיות מוחלטת, לא לגלותו, לא להעבירו ולא לאפשר לאחרים גישה אליו, אלא לצורך מימוש המטרה המוסכמת בלבד.",
        "איסור שימוש עצמי: המקבל מתחייב שלא לעשות כל שימוש במידע הסודי לטובת עצמו או לטובת צד שלישי כלשהו המתחרה בחברה.",
        `אי-שידול לקוחות ועובדים: המקבל מתחייב כי למשך ${nonSolMonths} חודשים ממועד סיום ההתקשרות, לא יפנה ולא ישדל לקוחות, קניינים או ספקים של החברה שהיו עמה בקשר עסקי.`,
        `תקופת ההתחייבות: חובת הסודיות תחול ממועד החתימה ותעמוד בתוקפה למשך ${years} שנים ממועד סיום ההתקשרות בין הצדדים, ולגבי סודות מסחריים מוגנים — ללא הגבלת זמן.`,
        "החזרת חומרים: עם דרישת החברה או עם סיום ההתקשרות, יחזיר המקבל מיד לחברה את כל החומרים, המסמכים, הקבצים והמידע הסודי שברשותו.",
        "סעדים: המקבל מצהיר כי הפרת התחייבות זו תגרום לחברה נזק חמור ובלתי הפיך, והחברה תהא זכאית לכל סעד משפטי, לרבות צו מניעה ופיצויים לפי חוק עוולות מסחריות, התשנ״ט-1999.",
      ],
      signature: [
        "ולראיה בא הצד המקבל על החתום:",
        `שם המצהיר/המקבל: ${val(v, "receivingParty", "שם המקבל")}`,
        "תאריך: ____________",
        "חתימה: ____________",
      ],
      footnote: "התחייבות זו נוסחה בהתאם לחוק עוולות מסחריות, התשנ״ט-1999 ולכללי הפסיקה הישראלית בדבר הגנת סודות מסחריים ואי-תחרות מידתית.",
    };
  },
};

/* ───────────── 7. זיכרון דברים (מסמך הסכמות עקרוני) ───────────── */
const memorandumOfUnderstanding: DocumentFormat = {
  id: "memorandum-of-understanding",
  version: 1,
  title: "זיכרון דברים (Memorandum of Understanding / MOU)",
  short: "מסמך הסכמות עקרוני ומחייב לסגירת תנאי עסקה, רכישה, שיתוף פעולה או שכירות טרם חוזה סופי.",
  who: "לאנשי עסקים, סוחרים, קונים, מוכרים ושותפים מסחריים",
  sources: [SOURCES.contractsLaw],
  fields: [
    { name: "firstParty", label: "צד א׳ (שם מלא / חברה, ת.ז. / ח.פ. וכתובת)" },
    { name: "secondParty", label: "צד ב׳ (שם מלא / חברה, ת.ז. / ח.פ. וכתובת)" },
    { name: "subjectMatter", label: "מהות העסקה והנכס / השירות", type: "textarea", placeholder: "למשל: מכירת זכויות במלאי / רכישת ציוד / שיתוף פעולה לפיתוח טריטוריה" },
    { name: "transactionAmount", label: "סך התמורה המוסכמת ותנאי תשלום", placeholder: "למשל: 120,000 ₪, מתוכם 10% במעמד חתימה זו והיתרה במסירה" },
    { name: "depositAmount", label: "מקדמה / דמי רצינות (ב-₪)", placeholder: "למשל: 12,000" },
    { name: "conditionsPrecedent", label: "בדיקות מקדימות ותנאים מתלים (אם יש)", type: "textarea", placeholder: "למשל: בכפוף לבדיקת תקינות טכנית, אישור רו״ח וקבלת אישור מימון" },
    { name: "contractDeadline", label: "מועד אחרון לחתימה על הסכם מפורט", type: "date" },
    { name: "breachPenalty", label: "פיצוי מוסכם בגין נסיגה בלתי מוצדקת (ב-₪)", placeholder: "למשל: 12,000" },
    { name: "date", label: "תאריך החתימה", type: "date" },
  ],
  render(v) {
    const penalty = v.breachPenalty?.trim() ? `${v.breachPenalty.trim()} ₪` : "[להשלים: סכום פיצוי]";
    const deadline = formatDateHe(v.contractDeadline) || "[להשלים: תאריך יעד]";
    return {
      title: "זיכרון דברים (מסמך הסכמות עקרוני)",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: val(v, "firstParty", "צד א׳"),
      to: val(v, "secondParty", "צד ב׳"),
      subject: "זיכרון דברים והסכמות מקדמיות מחייבות",
      paragraphs: [
        `שנערך ונחתם ביום ${formatDateHe(v.date) || formatDateHe(today())} בין ${val(v, "firstParty", "צד א׳")} (להלן: ״צד א׳״) לבין ${val(v, "secondParty", "צד ב׳")} (להלן: ״צד ב׳״).`,
        "הואיל והצדדים ניהלו משא ומתן בקשר לעסקה המפורטת להלן, ומעוניינים להעלות על הכתב את עיקרי ההסכמות שהושגו ביניהם טרם חתימת הסכם מפורט, הוסכם והותנה בין הצדדים כדלקמן:",
      ],
      list: [
        `מהות העסקה: הצדדים מסכימים להתקשר בעסקה שעניינה: ${val(v, "subjectMatter", "פירוט העסקה והנכס")}.`,
        `התמורה ותנאי התשלום: התמורה הכוללת המוסכמת עבור העסקה הינה בסך ${val(v, "transactionAmount", "סכום ותנאי תשלום")}.`,
        `מקדמה ודמי רצינות: במעמד חתימת מסמך זה, ${v.depositPayer === "first" ? "משלם צד א׳ לצד ב׳" : v.depositPayer === "second" ? "משלם צד ב׳ לצד א׳" : "[להשלים: מי משלם למי (צד א׳ לצד ב׳ או להפך)]"} מקדמה ע״ס ${val(v, "depositAmount", "סכום מקדמה")} ₪, אשר תהווה חלק מהתמורה הכוללת.`,
        ...(v.conditionsPrecedent?.trim() ? [`תנאים מתלים ובדיקות: תוקף ההתקשרות הסופית כפוף לקיומם של התנאים הבאים: ${v.conditionsPrecedent.trim()}.`] : []),
        `מועד לחתימת הסכם סופי: הצדדים מתחייבים לפעול בשקידה ראויה ובתום לב לניסוח ולחתימת הסכם מפורט ומלא לא יאוחר מיום ${deadline}.`,
        "תוקף משפטי: מוסכם ומודגש כי זיכרון דברים זה מהווה הסכם מחייב ותקף לכל דבר ועניין ביחס לפרטים המהותיים שסוכמו בו, לפי סעיפים 2 ו-5 לחוק החוזים (חלק כללי), התשל״ג-1973.",
        `פיצוי מוסכם: צד שיסרב לחתום על ההסכם הסופי ללא עילה סבירה שבדין או שייסוג מההסכמות העקרוניות ישלם למשנהו פיצוי מוסכם ומוערך מראש בסך ${penalty}, ללא צורך בהוכחת נזק.`,
      ],
      signature: [
        "ולראיה באו הצדדים על החתום:",
        `חתימת צד א׳ (${val(v, "firstParty", "צד א׳")}): ____________`,
        `חתימת צד ב׳ (${val(v, "secondParty", "צד ב׳")}): ____________`,
      ],
      footnote: "זיכרון דברים זה מהווה מסמך מחייב המעגן גמירות דעת ומסוימות. במקרה של עסקה במקרקעין או עסק מורכב, מומלץ להיוועץ בעורך דין.",
    };
  },
};

/* ───────────── 7א–7ב. זיכרון דברים לדירה / לרכב (טיוטה, לא מפורסם) ─────────────
 * The shell (fields, preview, Word / print / copy) reuses the approved MOU wording above
 * as is. The clauses only an apartment or a car deal needs are ASSET_MOU_CLAUSES (wording
 * approved by Oded, 2026-10-24); the paid "כל הסכם והסכם" service adds them. These free
 * formats still stay in DRAFT_FORMATS: reachable by URL (noindex), not listed in /templates/
 * or the sitemap.
 */
export const ASSET_MOU_CLAUSES: { apartment: string[]; car: (mileage: string) => string[] } = {
  apartment: [
    "המוכר מצהיר כי הזכויות בדירה רשומות על שמו בלשכת רישום המקרקעין, ברשות מקרקעי ישראל או בחברה המשכנת, וכי למעט המפורט בזיכרון דברים זה הן נקיות מכל משכנתה, שעבוד, עיקול או זכות של צד שלישי. הקונה רשאי לבדוק את מצב הזכויות לפני החתימה על הסכם המכר. משכנתה קיימת תסולק על ידי המוכר מתוך כספי התמורה, כפי שייקבע בהסכם המכר.",
    "המוכר מסכים כי לאחר החתימה על הסכם המכר ותשלום התשלום הראשון תירשם לטובת הקונה הערת אזהרה על הדירה, ויחתום על כל מסמך הדרוש לשם כך.",
    "החזקה בדירה תימסר לקונה במועד שייקבע בהסכם המכר, ולא לפני תשלום מלוא התמורה, כשהיא פנויה מכל אדם וחפץ (למעט המפורט בהסכם) ובמצב שבו הייתה במועד חתימת זיכרון דברים זה, בכפוף לבלאי סביר.",
    "מס שבח, היטל השבחה וכל חוב לרשות המקומית, לוועד הבית ולחברות התשתית עד יום מסירת החזקה יחולו על המוכר. מס רכישה יחול על הקונה. כל צד יישא בשכר טרחת עורך הדין שלו, אלא אם הוסכם אחרת בהסכם המכר.",
  ],
  car: (mileage) => [
    "המוכר מצהיר כי הרכב בבעלותו המלאה ונקי מכל שעבוד, עיקול או זכות של צד שלישי. לפני העברת התמורה יבדקו הצדדים את מצב השעבודים והעיקולים ברשם המשכונות ובמשרד הרישוי. נמצא שעבוד או עיקול, יסיר אותו המוכר על חשבונו לפני ההעברה, ואם לא הוסר, רשאי הקונה לבטל את העסקה ולקבל בחזרה כל סכום ששילם.",
    `המוכר מצהיר כי מד המרחק מראה ${mileage || "[להשלים: קילומטראז׳]"} ק״מ במועד החתימה, וכי פירט לקונה את כל התאונות והנזקים הידועים לו. הקונה רשאי לבדוק את הרכב במכון בדיקה לפי בחירתו לפני העברת הבעלות. בכפוף לכך, הרכב נמכר במצבו כפי שהוא (AS IS).`,
    "העברת הבעלות תיעשה ביום תשלום מלוא התמורה. הרכב, המפתחות (לרבות מפתח רזרבי), רישיון הרכב ותעודת הביטוח יימסרו לקונה מיד לאחר רישום ההעברה.",
    "כל דוח, קנס, אגרה או חוב הקשורים לרכב עד יום העברת הבעלות יחולו על המוכר וישולמו על ידו, ומיום ההעברה ואילך יחולו על הקונה. דוח שיתקבל לאחר ההעברה בגין התקופה שלפניה, יפעל המוכר להסבתו על שמו.",
  ],
};

const assetMouBase = memorandumOfUnderstanding.fields.filter((f) => f.name !== "subjectMatter");

const apartmentMou: DocumentFormat = {
  id: "memorandum-apartment",
  version: 1,
  title: "זיכרון דברים לעסקת דירה",
  short: "זיכרון דברים בין מוכר לקונה של דירה: פרטי הצדדים, הנכס, התמורה והמועד לחוזה מפורט.",
  who: "לקונים ולמוכרים של דירה",
  sources: [SOURCES.contractsLaw],
  fields: [
    ...assetMouBase.slice(0, 2),
    { name: "propertyAddress", label: "כתובת הדירה (רחוב, מספר, דירה, קומה, עיר)" },
    { name: "parcel", label: "גוש / חלקה / תת-חלקה (אם ידוע)", placeholder: "למשל: גוש 6106, חלקה 12, תת-חלקה 7" },
    { name: "rooms", label: "מספר חדרים ותיאור קצר", placeholder: "למשל: 4 חדרים, חניה ומחסן" },
    ...assetMouBase.slice(2),
  ],
  render(v) {
    const parts = [
      `רכישת דירה בכתובת ${val(v, "propertyAddress", "כתובת הדירה")}`,
      v.parcel?.trim() ? `הידועה כ${v.parcel.trim()}` : "",
      v.rooms?.trim() ? `(${v.rooms.trim()})` : "",
    ].filter(Boolean);
    return { ...memorandumOfUnderstanding.render({ ...v, subjectMatter: parts.join(" ") }), title: "זיכרון דברים לעסקת דירה" };
  },
};

const carMou: DocumentFormat = {
  id: "memorandum-car",
  version: 1,
  title: "זיכרון דברים לעסקת רכב",
  short: "זיכרון דברים בין מוכר לקונה של רכב: פרטי הצדדים, הרכב, התמורה והמועד לחוזה מפורט.",
  who: "לקונים ולמוכרים של רכב",
  sources: [SOURCES.contractsLaw],
  fields: [
    ...assetMouBase.slice(0, 2),
    { name: "plate", label: "מספר רישוי" },
    { name: "carModel", label: "יצרן, דגם ושנת ייצור", placeholder: "למשל: טויוטה קורולה 2021" },
    { name: "mileage", label: "קילומטראז׳ ביום החתימה", placeholder: "למשל: 84,000" },
    ...assetMouBase.slice(2),
  ],
  render(v) {
    const parts = [
      `רכישת רכב ${val(v, "carModel", "יצרן, דגם ושנה")}`,
      `מספר רישוי ${val(v, "plate", "מספר רישוי")}`,
      v.mileage?.trim() ? `קילומטראז׳ ${v.mileage.trim()}` : "",
    ].filter(Boolean);
    return { ...memorandumOfUnderstanding.render({ ...v, subjectMatter: parts.join(", ") }), title: "זיכרון דברים לעסקת רכב" };
  },
};

/* ───────────── 8. חוזה שכירות בלתי מוגנת (Residential Lease) ───────────── */
const residentialLeaseAgreement: DocumentFormat = {
  id: "residential-lease-agreement",
  version: 1,
  title: "חוזה שכירות בלתי מוגנת (דירת מגורים / נכס)",
  short: "הסכם שכירות מקיף לפי חוק השכירות והשאילה: תקופה, דמי שכירות, ביטחונות, תשתיות ותיקון ליקויים.",
  who: "למשכירים ולשוכרים",
  sources: [SOURCES.leaseLaw, SOURCES.contractsLaw],
  fields: [
    { name: "landlord", label: "שם המשכיר/ה (ות.ז. / ח.פ. וטלפון)" },
    { name: "tenant", label: "שם השוכר/ת (ות.ז. וטלפון)" },
    { name: "propertyAddress", label: "כתובת הנכס המושכר ותיאורו", placeholder: "למשל: רחוב הרצל 24, דירה 6, קומה 2, ראשון לציון (3 חדרים)" },
    { name: "startDate", label: "תאריך תחילת תקופת השכירות", type: "date" },
    { name: "endDate", label: "תאריך סיום תקופת השכירות", type: "date" },
    { name: "monthlyRent", label: "דמי שכירות חודשיים (ב-₪)", placeholder: "למשל: 5,500" },
    { name: "paymentDay", label: "מועד התשלום בכל חודש", placeholder: "למשל: עד ה-1 בכל חודש קלנדרי בהעברה בנקאית" },
    { name: "securityDeposit", label: "ערבויות וביטחונות", type: "textarea", placeholder: "למשל: צ׳ק ביטחון ע״ס 15,000 ₪ לפקודת המשכיר + שטר חוב בחתימת שני ערבים טובים" },
    { name: "optionPeriod", label: "תקופת אופציה להארכה (אם יש)", placeholder: "למשל: 12 חודשים נוספים במתן הודעה בכתב 60 יום מראש" },
    { name: "billsPayment", label: "תשלומים שוטפים החלים על השוכר", type: "textarea", placeholder: "ארנונה, חשמל, מים, גז ותשלום ועד בית שוטף" },
    { name: "repairsRule", label: "חלוקת תיקונים ואחריות לתשתיות", type: "select", options: [
        { value: "fair", label: "לפי חוק השכירות ההוגנת — פגם מבני/בלאי סביר על המשכיר, שימוש רשלני על השוכר" },
        { value: "custom", label: "לפי חלוקה מותאמת אישית" },
      ],
    },
    { name: "date", label: "תאריך חתימת החוזה", type: "date" },
  ],
  render(v) {
    const rent = v.monthlyRent?.trim() ? `${v.monthlyRent.trim()} ₪` : "[להשלים: דמי שכירות]";
    const payDay = val(v, "paymentDay", "מועד התשלום");
    const optText = v.optionPeriod?.trim() ? `אופציה להארכה: ${v.optionPeriod.trim()}.` : "תקופת השכירות תסתיים במועד המצוין ללא אופציה אוטומטית להארכה.";
    const repText = v.repairsRule === "custom"
      ? "תיקונים ותחזוקה: קלקול במבנה ובתשתיות הנכס שאינו באשמת השוכר יתוקן על חשבון המשכיר. קלקולים שוטפים באחריות השוכר."
      : "תיקונים ותחזוקה (סעיף 25ח לחוק השכירות והשאילה): המשכיר יתקן על חשבונו כל קלקול או ליקוי הנובעים מבלאי סביר או פגם יסודי במבנה/בתשתיות. קלקול שנגרם משימוש בלתי סביר או רשלנות יתוקן על ידי השוכר.";

    return {
      title: "חוזה שכירות בלתי מוגנת",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: val(v, "landlord", "שם המשכיר/ה"),
      to: val(v, "tenant", "שם השוכר/ת"),
      subject: "חוזה שכירות בלתי מוגנת למגורים",
      paragraphs: [
        `שנערך ונחתם ביום ${formatDateHe(v.date) || formatDateHe(today())} בין ${val(v, "landlord", "שם המשכיר")} (להלן: ״המשכיר״) לבין ${val(v, "tenant", "שם השוכר")} (להלן: ״השוכר״).`,
        "הואיל והמשכיר הינו בעל הזכויות בנכס המפורט להלן, והואיל והשוכר מעוניין לשכור את המושכר למטרת מגורים בלבד בשכירות בלתי מוגנת, הוסכם והותנה בין הצדדים כדלקמן:",
      ],
      list: [
        `תיאור המושכר ומטרת השכירות: המושכר הינו: ${val(v, "propertyAddress", "כתובת הנכס המושכר")}. מטרת השכירות הינה למגורי השוכר ובני ביתו בלבד.`,
        "שכירות בלתי מוגנת: מוסכם במפורש כי חוק הגנת הדייר (נוסח משולב), תשל״ב-1972 אינו חל על מושכר זה, וכי השכירות הינה שכירות חופשית ובלתי מוגנת.",
        `תקופת השכירות: מיום ${formatDateHe(v.startDate) || "[להשלים: תאריך התחלה]"} ועד יום ${formatDateHe(v.endDate) || "[להשלים: תאריך סיום]"}. ${optText}`,
        `דמי השכירות ותשלום: השוכר ישלם למשכיר דמי שכירות חודשיים בסך ${rent}. מועד התשלום: ${payDay}.`,
        `תשלומים שוטפים: בנוסף לדמי השכירות, יישא השוכר בתשלום סדיר של: ${val(v, "billsPayment", "מיסים ותשלומים שוטפים")}.`,
        repText,
        `ביטחונות וערבויות: להבטחת מילוי כל התחייבויות השוכר, ימסור השוכר למשכיר במעמד החתימה: ${val(v, "securityDeposit", "פירוט הביטחונות")}.`,
        "איסור העברה ושינויים: השוכר אינו רשאי להעביר את זכויותיו במושכר, להשכיר בשכירות משנה או לבצע שינויים מבניים במושכר ללא הסכמת המשכיר בכתב ומראש.",
        "פינוי המושכר: עם תום תקופת השכירות יפנה השוכר את המושכר וימסרו למשכיר כשהוא פנוי מכל אדם וחפץ ובמצב תקין ונקי כפי שקיבלו, למעט בלאי סביר הנובע משימוש רגיל.",
      ],
      signature: [
        "ולראיה באו הצדדים על החתום:",
        `חתימת המשכיר/ה (${val(v, "landlord", "משכיר")}): ____________`,
        `חתימת השוכר/ת (${val(v, "tenant", "שוכר")}): ____________`,
      ],
      footnote: "חוזה זה מנוסח בהתאם לחוק השכירות והשאילה, התשל״א-1971 (לרבות תיקון מס׳ 1 - חוק שכירות הוגנת). מומלץ לבצע פרוטוקול מסירה בכתב בעת קבלת המפתח.",
    };
  },
};

/* ───────────── 9. בקשה לגמר חשבון ושחרור כספים ───────────── */
const finalSettlementRequest: DocumentFormat = {
  id: "final-settlement-request",
  version: 1,
  title: "גמר חשבון ושחרור כספים",
  short: "דרישה מסודרת לקבלת פירוט גמר חשבון סופי, פדיון ימי חופשה, הבראה ומכתבי שחרור פנסיה ופיצויים.",
  who: "לסוכני שטח ועובדים מסיימים",
  sources: [SOURCES.wageProtection, SOURCES.severancePayLaw],
  fields: [
    { name: "name", label: "השם שלך (ות.ז.)" },
    { name: "employer", label: "שם המעסיק" },
    { name: "endDate", label: "מועד סיום העבודה", type: "date" },
    { name: "finalSlip", label: "פירוט גמר חשבון ותלוש שכר אחרון", type: "checkbox" },
    { name: "vacationRedemption", label: "פדיון יתרת ימי חופשה ודמי הבראה", type: "checkbox" },
    { name: "releaseLetters", label: "טופס 161 ומכתבי שחרור לקרן הפנסיה/הפיצויים", type: "checkbox" },
    { name: "commissionsBalance", label: "התחשבנות מלאה על עמלות ובונוסים שטרם שולמו", type: "checkbox" },
    { name: "days", label: "בתוך כמה ימים לבקש תשובה", type: "number", placeholder: "14" },
    { name: "email", label: "לאן לשלוח (מייל)" },
    { name: "date", label: "תאריך", type: "date" },
  ],
  render(v) {
    const items = [
      on(v, "finalSlip") ? "פירוט תחשיב גמר החשבון ותלוש השכר האחרון" : "",
      on(v, "vacationRedemption") ? "תשלום פדיון יתרת ימי חופשה ודמי הבראה" : "",
      on(v, "releaseLetters") ? "טופס 161 ומכתבי שחרור לקופות הפנסיה והפיצויים" : "",
      on(v, "commissionsBalance") ? "פירוט ותשלום יתרת העמלות והבונוסים עד למועד הסיום" : "",
    ].filter(Boolean);
    const days = /^\d+$/.test(v.days ?? "") ? v.days : "14";
    return {
      title: "דרישה לגמר חשבון ושחרור כספים",
      date: formatDateHe(v.date) || formatDateHe(today()),
      to: val(v, "employer", "שם המעסיק"),
      from: val(v, "name", "השם שלך"),
      subject: "בקשה לקבלת גמר חשבון סופי ושחרור כספים",
      paragraphs: [
        `עם סיום העסקתי ביום ${formatDateHe(v.endDate) || "[להשלים: מועד סיום העבודה]"}, אבקש להסדיר ולמסור לי את המסמכים והרכיבים הבאים:`,
      ],
      list: items.length ? items : ["[להשלים: רכיבי גמר החשבון הנדרשים]"],
      signature: [
        `אבקש לקבל את הפירוט והמסמכים בתוך ${days} ימים לכתובת: ${val(v, "email", "כתובת מייל")}.`,
        "בברכה,",
        val(v, "name", "השם שלך"),
      ],
      footnote: "יש לשמור עותק מהמכתב ותיעוד של מועד המסירה.",
    };
  },
};

/* ───────────── B1. ייפוי כוח (כללי / לעניין מסוים) ───────────── */
const powerOfAttorneyFormat: DocumentFormat = {
  id: "power-of-attorney",
  version: 1,
  title: "ייפוי כוח (כללי / לעניין מסוים)",
  short: "מסמיכים אדם אחר לפעול בשמכם מול גוף, רשות או צד שלישי בעניין מוגדר או כללי.",
  who: "ליחידים ולבעלי עסקים שרוצים למנות נציג לטיפול בפעולה מוגדרת",
  fields: [
    { name: "principalName", label: "שם מלא של נותן ייפוי הכוח (המייפה)", placeholder: "למשל: יוסי כהן" },
    { name: "principalId", label: "מספר ת.ז. / ח.פ. של המייפה", placeholder: "9 ספרות" },
    { name: "principalAddress", label: "כתובת המייפה", placeholder: "רחוב, מספר, עיר" },
    { name: "agentName", label: "שם מלא של מיופה הכוח (הנציג)", placeholder: "למשל: דנה לוי" },
    { name: "agentId", label: "מספר ת.ז. של מיופה הכוח", placeholder: "9 ספרות" },
    { name: "poaScopeType", label: "סוג ייפוי הכוח", type: "select", options: [{ value: "specific", label: "לעניין מסוים (מומלץ)" }, { value: "general", label: "כללי (פעולות שוטפות שאינן דורשות נוטריון)" }] },
    { name: "poaMatter", label: "העניין / הפעולות שלגביהן ניתנת ההסמכה", type: "textarea", placeholder: "למשל: קבלת מידע וטפסים, הגשת בקשה, טיפול מול ספק או גוף מוגדר..." },
    { name: "targetBody", label: "מול מי פועל מיופה הכוח (אופציונלי)", placeholder: "למשל: עיריית תל אביב / חברת התקשורת / ספק" },
    { name: "validUntil", label: "תוקף ייפוי הכוח עד תאריך (אופציונלי)", type: "date" },
    { name: "date", label: "תאריך חתימה", type: "date" },
  ],
  sources: [SOURCES.contractsLaw],
  render(v) {
    const scopeLabel = v.poaScopeType === "general" ? "ייפוי כוח כללי לפעולות שוטפות" : "ייפוי כוח לעניין מסוים";
    const until = formatDateHe(v.validUntil) ? `ייפוי כוח זה יעמוד בתוקפו עד ליום ${formatDateHe(v.validUntil)}, אלא אם יבוטל קודם לכן בהודעה בכתב.` : "ייפוי כוח זה יעמוד בתוקפו עד להשלמת הפעולה שלשמה ניתן או עד לביטולו בהודעה בכתב מאת המייפה.";
    return {
      title: scopeLabel,
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: `המייפה: ${val(v, "principalName", "שם המייפה")} (ת.ז./ח.פ. ${val(v, "principalId", "מספר זיהוי")}), מכתובת ${val(v, "principalAddress", "כתובת המייפה")}`,
      to: `מיופה הכוח: ${val(v, "agentName", "שם מיופה הכוח")} (ת.ז. ${val(v, "agentId", "ת.ז. מיופה הכוח")})`,
      subject: v.targetBody ? `הסמכה לפעול בשמי מול ${v.targetBody}` : "הסמכה לפעול בשם המייפה",
      paragraphs: [
        `אני החתום/ה מטה, ${val(v, "principalName", "שם המייפה")}, ת.ז./ח.פ. ${val(v, "principalId", "מספר זיהוי")}, מכתובת ${val(v, "principalAddress", "כתובת")}, ממנה ומסמיך/ה בזאת את ${val(v, "agentName", "שם מיופה הכוח")}, ת.ז. ${val(v, "agentId", "ת.ז. מיופה הכוח")}, לשמש כמיופה כוחי ולפעול בשמי ובמקומי בעניין המפורט להלן:`,
      ],
      list: [
        `היקף ההסמכה: ${val(v, "poaMatter", "פירוט הפעולות שלגביהן ניתנת ההסמכה")}.`,
        ...(v.targetBody ? [`הגורם שכלפיו מופנה ייפוי הכוח: ${v.targetBody}.`] : []),
        "במסגרת ההסמכה הנ״ל רשאי מיופה הכוח למסור ולקבל מסמכים, לקבל מידע ולחתום על אישורי מסירה הנדרשים לביצוע הפעולה המוגדרת בלבד.",
        "מיופה הכוח אינו רשאי להעביר את הסמכות הלאה לאחר (ללא הרשאה מפורשת בכתב) ואינו רשאי לבצע פעולות החורגות מהעניין שהוגדר לעיל.",
        until,
      ],
      signature: [
        `ולראיה באתי על החתום היום, ${formatDateHe(v.date) || formatDateHe(today())}:`,
        `חתימת המייפה: ______________________   (${val(v, "principalName", "שם המייפה")})`,
      ],
      footnote: "חשוב: טיוטה זו מיועדת לייפוי כוח רגיל בלבד. עסקאות במקרקעין, ייצוג בפעולות הדורשות אימות נוטריוני וייפוי כוח מתמשך (לפי חוק הכשרות המשפטית והאפוטרופסות) מחייבים נוטריון או עורך דין מוסמך ואינם מכוסים בטופס זה.",
    };
  },
};

/* ───────────── B2. כתב התחייבות (לקוח / ספק / החזר חוב) ───────────── */
const undertakingFormat: DocumentFormat = {
  id: "undertaking-letter",
  version: 1,
  title: "כתב התחייבות (לקוח / ספק / החזר חוב)",
  short: "תיעוד ברור בכתב של התחייבות לתשלום, אספקה, החזר חוב או עמידה בלוחות זמנים.",
  who: "לעסקים, ספקים, לקוחות ופרטיים המעגנים התחייבות חד-צדדית בכתב",
  fields: [
    { name: "obligorName", label: "שם המתחייב (אדם או חברה)", placeholder: "למשל: א.ב. מסחר בע״מ / דני כהן" },
    { name: "obligorId", label: "ת.ז. / ח.פ. של המתחייב", placeholder: "9 ספרות" },
    { name: "beneficiaryName", label: "לכבוד (המוטב / הצד שלו ניתנת ההתחייבות)", placeholder: "למשל: חברת השיווק / רון לוי" },
    { name: "undertakingType", label: "סוג ההתחייבות", type: "select", options: [{ value: "debt", label: "החזר חוב / פריסת תשלום" }, { value: "client", label: "התחייבות לקוח (תשלום / שמירת ציוד)" }, { value: "supplier", label: "התחייבות ספק (אספקה / תיקון / מועד)" }] },
    { name: "amount", label: "סכום ההתחייבות בש״ח (אם רלוונטי)", placeholder: "למשל: 8,500" },
    { name: "details", label: "פירוט ההתחייבות ואופן הביצוע", type: "textarea", placeholder: "למשל: תשלום יתרת החוב ב-3 תשלומים שווים בהעברה בנקאית / אספקת הסחורה במלואה..." },
    { name: "dueDate", label: "מועד יעד לביצוע / פירעון סופי", type: "date" },
    { name: "date", label: "תאריך חתימה", type: "date" },
  ],
  sources: [SOURCES.contractsLaw],
  render(v) {
    const typeMap: Record<string, string> = {
      debt: "כתב התחייבות להחזר חוב",
      client: "כתב התחייבות לקוח",
      supplier: "כתב התחייבות ספק",
    };
    const docTitle = typeMap[v.undertakingType ?? ""] || "כתב התחייבות";
    return {
      title: docTitle,
      date: formatDateHe(v.date) || formatDateHe(today()),
      to: `לכבוד: ${val(v, "beneficiaryName", "שם המוטב")}`,
      from: `מאת: ${val(v, "obligorName", "שם המתחייב")} (ת.ז./ח.פ. ${val(v, "obligorId", "מספר זיהוי")})`,
      subject: docTitle,
      paragraphs: [
        `אני/אנו החתום/ים מטה, ${val(v, "obligorName", "שם המתחייב")} (ת.ז./ח.פ. ${val(v, "obligorId", "מספר זיהוי")}), מתחייב/ים בזאת באופן מפורש ובלתי חוזר כלפי ${val(v, "beneficiaryName", "שם המוטב")} כדלקמן:`,
      ],
      list: [
        `מהות ההתחייבות: ${val(v, "details", "פירוט ההתחייבות ואופן הביצוע")}.`,
        ...(v.amount ? [`סכום ההתחייבות: ${v.amount} ₪.`] : []),
        `מועד הביצוע / הפירעון הסופי: עד ליום ${formatDateHe(v.dueDate) || "[להשלים: תאריך יעד]"}.`,
        "המתחייב מצהיר כי קרא והבין את תוכן ההתחייבות וכי הוא חותם עליה מרצונו החופשי.",
        "אי-עמידה בהתחייבות במועד שנקבע תאפשר למוטב לפעול בכל דרך חוקית לאכיפתה, לאחר מסירת הודעה בכתב.",
      ],
      signature: [
        `ולראיה באתי על החתום ביום ${formatDateHe(v.date) || formatDateHe(today())}:`,
        `חתימת המתחייב: ______________________   (${val(v, "obligorName", "שם המתחייב")})`,
      ],
      footnote: "יש לשמור עותק חתום אצל שני הצדדים ולתעד אסמכתאות תשלום או מסירה.",
    };
  },
};

/* ───────────── B3. הסכם נותן שירות / קבלן עצמאי (מותאם לסוכנים עצמאיים) ───────────── */
const independentContractorFormat: DocumentFormat = {
  id: "independent-contractor-agreement",
  version: 1,
  title: "הסכם נותן שירות / קבלן עצמאי",
  short: "הסכם מסודר בין מזמין עבודה לנותן שירות עצמאי או סוכן שטח עצמאי — תכולה, תמורה, חשבוניות והיעדר יחסי עובד-מעסיק.",
  who: "לעסקים, קבלנים עצמאיים, פרילנסרים וסוכני שטח עצמאיים",
  fields: [
    { name: "clientName", label: "שם המזמין (חברה / עוסק)", placeholder: "למשל: אלפא הפצה בע״מ" },
    { name: "clientId", label: "ח.פ. / ע.מ. של המזמין", placeholder: "9 ספרות" },
    { name: "contractorName", label: "שם נותן השירות / הסוכן העצמאי", placeholder: "למשל: אבי לוי" },
    { name: "contractorId", label: "ע.מ. / ח.פ. של נותן השירות", placeholder: "9 ספרות" },
    { name: "servicesScope", label: "תיאור השירותים / הטריטוריה", type: "textarea", placeholder: "למשל: פתיחת נקודות מכירה באזור הצפון, טיפול בהזמנות שוטפות וגבייה..." },
    { name: "feeTerms", label: "תמורה ותנאי תשלום (ריטיינר / עמלה / שוטף+)", placeholder: "למשל: 6% עמלה ממחזור שנגבה בפועל + מע״מ, שוטף + 30 כנגד חשבונית מס" },
    { name: "startDate", label: "מועד תחילת ההתקשרות", type: "date" },
    { name: "noticeDays", label: "ימי הודעה מוקדמת לסיום ההסכם", placeholder: "למשל: 30" },
    { name: "date", label: "תאריך חתימה", type: "date" },
  ],
  sources: [SOURCES.contractsLaw, SOURCES.commercialTortsLaw],
  render(v) {
    const notice = /^\d+$/.test((v.noticeDays ?? "").trim()) ? v.noticeDays.trim() : "30";
    return {
      title: "הסכם למתן שירותים (קבלן / סוכן עצמאי)",
      date: formatDateHe(v.date) || formatDateHe(today()),
      from: `המזמין: ${val(v, "clientName", "שם המזמין")} (ח.פ./ע.מ. ${val(v, "clientId", "מספר מזהה")})`,
      to: `נותן השירות: ${val(v, "contractorName", "שם נותן השירות")} (ע.מ./ח.פ. ${val(v, "contractorId", "מספר מזהה")})`,
      subject: "הסכם למתן שירותים כקבלן עצמאי",
      paragraphs: [
        `שנערך ונחתם ביום ${formatDateHe(v.date) || formatDateHe(today())} בין ${val(v, "clientName", "שם המזמין")} (להלן: "המזמין") לבין ${val(v, "contractorName", "שם נותן השירות")} (להלן: "נותן השירות").`,
      ],
      list: [
        `מהות השירותים: נותן השירות יספק למזמין את השירותים הבאים: ${val(v, "servicesScope", "פירוט השירותים והטריטוריה")}.`,
        `מועד תחילה: ההתקשרות תחל ביום ${formatDateHe(v.startDate) || "[להשלים: תאריך תחילה]"} ותימשך עד לסיומה בהודעה מוקדמת בכתב של ${notice} ימים מצד כלשהו.`,
        `תמורה וחשבונית: בתמורה למתן השירותים ישלם המזמין לנותן השירות ${val(v, "feeTerms", "סכום / שיעור עמלה ותנאי תשלום")}, כנגד חשבונית מס כדין ואישור ניכוי מס במקור וניהול ספרים תקף.`,
        "מעמד עצמאי: מוסכם כי נותן השירות פועל כקבלן עצמאי, מנהל עסק עצמאי ונושא בעצמו בכל תשלומי המס, הביטוח הלאומי, הרכב וההוצאות העסקיות. אין בהסכם זה כדי ליצור יחסי עובד-מעסיק בין הצדדים (מבלי לגרוע מהדין החל על אופן ההעסקה בפועל).",
        "סודיות ורשימות לקוחות: נותן השירות ישמור בסודיות מחירונים, תנאי סחר ומידע עסקי של המזמין שהגיע אליו במהלך ההתקשרות, ולא יעשה בהם שימוש שלא לצורך ביצוע ההסכם.",
        "סיום ההתקשרות וגמר חשבון: עם סיום ההסכם יושלמו תשלומי התמורה והעמלות עבור עסקאות שנסגרו ונגבו עד למועד הסיום, ויוחזרו דוגמאות או ציוד השייכים למזמין.",
      ],
      signature: [
        `חתימת המזמין: ______________________   (${val(v, "clientName", "שם המזמין")})`,
        `חתימת נותן השירות: ______________________   (${val(v, "contractorName", "שם נותן השירות")})`,
      ],
      footnote: "שימו לב: סיווג יחסי עובד-מעסיק נקבע בדין לפי אופן ההעסקה בפועל ולא רק לפי הכותרת בהסכם. במקרה של ספק כדאי להתייעץ עם עורך דין לדיני עבודה.",
    };
  },
};

/* ───────────── B4. פרוטוקול ועד בית — גרסה א׳ (בחירת ועד בית / ועד משותף) ───────────── */
const vaadBayitCommitteeFormat: DocumentFormat = {
  id: "vaad-bayit-committee-protocol",
  version: 1,
  title: "פרוטוקול אסיפת דיירים — בחירת ועד בית",
  short: "תיעוד מסודר של אסיפת בעלי דירות לבחירת נציגות הבית המשותף (ועד בית), תקציב ודמי ועד.",
  who: "לוועדי בתים משותפים ולבעלי דירות המכנסים אסיפת דיירים",
  fields: [
    { name: "buildingAddress", label: "כתובת הבית המשותף", placeholder: "למשל: רחוב הרצל 18, חיפה" },
    { name: "meetingDate", label: "תאריך האסיפה", type: "date" },
    { name: "totalApartments", label: "מספר הדירות בבניין", placeholder: "למשל: 16" },
    { name: "attendeesCount", label: "מספר המשתתפים / מיופי הכוח באסיפה", placeholder: "למשל: 11" },
    { name: "electedMembers", label: "שמות חברי הוועד שנבחרו (שם, דירה ות.ז.)", type: "textarea", placeholder: "למשל:\n1. משה כהן — דירה 4, ת.ז. ...\n2. רונית לוי — דירה 9, ת.ז. ..." },
    { name: "monthlyFee", label: "דמי ועד חודשיים שאושרו (אופציונלי)", placeholder: "למשל: 250 ₪ לדירה" },
    { name: "notes", label: "החלטות נוספות באסיפה (אופציונלי)", type: "textarea", placeholder: "למשל: טיפול בתחזוקת מעלית, ניקיון חדר מדרגות..." },
    { name: "chairName", label: "שם יו״ר האסיפה / רושם הפרוטוקול", placeholder: "שם מלא" },
  ],
  sources: [SOURCES.contractsLaw],
  render(v) {
    return {
      title: "פרוטוקול אסיפת בעלי דירות — בחירת נציגות הבית המשותף (ועד בית)",
      date: formatDateHe(v.meetingDate) || formatDateHe(today()),
      subject: `בית משותף בכתובת: ${val(v, "buildingAddress", "כתובת הבניין")}`,
      paragraphs: [
        `ביום ${formatDateHe(v.meetingDate) || "[להשלים: תאריך האסיפה]"} התכנסה אסיפת בעלי הדירות בבית המשותף בכתובת ${val(v, "buildingAddress", "כתובת הבניין")}. מתוך ${val(v, "totalApartments", "מספר דירות")} דירות בבניין נכחו באסיפה ${val(v, "attendeesCount", "מספר משתתפים")} בעלי דירות (באופן אישי או באמצעות ייפוי כוח).`,
      ],
      list: [
        `בחירת נציגות הבית המשותף (ועד הבית): ברוב קולות המשתתפים הוחלט למנות את חברי הוועד הבאים לניהול ענייני הבית המשותף:\n${val(v, "electedMembers", "שמות חברי הוועד שנבחרו")}`,
        "סמכויות הנציגות: הנציגות שנבחרה מוסמכת לנהל את ענייני התחזוקה השוטפת של הרכוש המשותף, לגבות את דמי הוועד ולפעול מול ספקים ורשויות בשם הבית המשותף.",
        ...(v.monthlyFee ? [`דמי ועד חודשיים: אושר כי דמי הוועד החודשיים יעמדו על ${v.monthlyFee}.`] : []),
        ...(v.notes ? [`החלטות נוספות: ${v.notes}.`] : []),
      ],
      signature: [
        `נרשם ונחתם ביום ${formatDateHe(v.meetingDate) || formatDateHe(today())}:`,
        `יו״ר האסיפה / רושם הפרוטוקול: ______________________   (${val(v, "chairName", "שם יו״ר האסיפה")})`,
        "חתימות חברי הוועד הנבחרים: ______________________   ______________________",
      ],
      footnote: "יש לתלות עותק מהפרוטוקול בלוח המודעות של הבניין ולשמור את המקור בתיק ועד הבית יחד עם רשימת הנוכחים.",
    };
  },
};

/* ───────────── B5. פרוטוקול ועד בית — גרסה ב׳ (החלטה על פתיחת חשבון בנק לוועד) ───────────── */
const vaadBayitBankFormat: DocumentFormat = {
  id: "vaad-bayit-bank-protocol",
  version: 1,
  title: "פרוטוקול ועד בית — פתיחת חשבון בנק והרשאות חתימה",
  short: "פרוטוקול החלטת אסיפת דיירים לפתיחת חשבון בנק ייעודי לוועד הבית והגדרת מורשי החתימה.",
  who: "לוועדי בתים הנדרשים להציג לבנק פרוטוקול חתום לפתיחת חשבון או החלפת מורשי חתימה",
  fields: [
    { name: "buildingAddress", label: "כתובת הבית המשותף", placeholder: "למשל: רחוב סוקולוב 12, הרצליה" },
    { name: "meetingDate", label: "תאריך האסיפה", type: "date" },
    { name: "bankName", label: "שם הבנק והסניף (אם נקבע)", placeholder: "למשל: בנק לאומי / הפועלים, סניף מרכז" },
    { name: "signatories", label: "מורשי החתימה בחשבון (שם מלא, ת.ז. ומספר דירה)", type: "textarea", placeholder: "למשל:\n1. דוד אברהם, ת.ז. ..., דירה 3\n2. שרה מזרחי, ת.ז. ..., דירה 8" },
    { name: "signatureRule", label: "זכויות החתימה בחשבון", type: "select", options: [{ value: "joint", label: "חתימת שניים יחד (מומלץ לשקיפות)" }, { value: "single", label: "חתימת כל אחד ממורשי החתימה בנפרד" }] },
    { name: "attendeesCount", label: "מספר המשתתפים שאישרו את ההחלטה", placeholder: "למשל: 12 מתוך 16 דירות" },
    { name: "chairName", label: "שם יו״ר האסיפה", placeholder: "שם מלא" },
  ],
  sources: [SOURCES.contractsLaw],
  render(v) {
    const ruleText =
      v.signatureRule === "single"
        ? "כל אחד ממורשי החתימה המפורטים לעיל יהיה רשאי לחתום בנפרד בשם חשבון ועד הבית ולבצע פעולות שוטפות."
        : "כל משיכה, העברה בנקאית או התחייבות כספית בחשבון תחייב חתימה משותפת של שניים ממורשי החתימה המפורטים לעיל.";
    return {
      title: "פרוטוקול החלטת אסיפת דיירים — פתיחת חשבון בנק לוועד הבית ומינוי מורשי חתימה",
      date: formatDateHe(v.meetingDate) || formatDateHe(today()),
      subject: `נציגות הבית המשותף בכתובת: ${val(v, "buildingAddress", "כתובת הבניין")}`,
      paragraphs: [
        `ביום ${formatDateHe(v.meetingDate) || "[להשלים: תאריך האסיפה]"} התקיימה אסיפת בעלי הדירות של הבית המשותף בכתובת ${val(v, "buildingAddress", "כתובת הבניין")}, בהשתתפות ${val(v, "attendeesCount", "מספר משתתפים")}, והתקבלו ברוב קולות ההחלטות הבאות:`,
      ],
      list: [
        `פתיחת / ניהול חשבון בנק לוועד: הוחלט לפתוח ולנהל חשבון בנק ייעודי עבור נציגות הבית המשותף ${v.bankName ? `ב-${v.bankName}` : "בבנק שייבחר על ידי הוועד"}, אשר ישמש אך ורק להפקדת דמי הוועד ולתשלום הוצאות הבית המשותף.`,
        `מינוי מורשי חתימה: מונו כמורשי חתימה בחשבון הוועד:\n${val(v, "signatories", "שמות ומספרי ת.ז. של מורשי החתימה")}`,
        `הרכב זכויות החתימה: ${ruleText}`,
        "מורשי החתימה מוסמכים לחתום על טפסי פתיחת החשבון הנדרשים על ידי הבנק, לקבל מידע ודפי חשבון ולנהל את הפעילות הבנקאית השוטפת של הוועד.",
      ],
      signature: [
        `אישור הפרוטוקול (תאריך: ${formatDateHe(v.meetingDate) || formatDateHe(today())}):`,
        `יו״ר האסיפה: ______________________   (${val(v, "chairName", "שם יו״ר האסיפה")})`,
        "חתימות מורשי החתימה: ______________________   ______________________",
      ],
      footnote: "חשוב: כל בנק רשאי לדרוש טפסים פנימיים נוספים, צילומי תעודות זהות של מורשי החתימה או רשימת חתימות של בעלי הדירות. מומלץ לבדוק מראש מול הסניף.",
    };
  },
};

/* ───────────── B6. כתב ערבות (ערב לחוב / לחוזה) ───────────── */
const guaranteeFormat: DocumentFormat = {
  id: "guarantee-letter",
  version: 1,
  title: "כתב ערבות (ערב לחוב / לחוזה)",
  short: "כתב ערבות אישית להבטחת חוב או התחייבויות בחוזה — עם תקרת סכום ברורה והסבר על משמעות הערבות.",
  who: "למשכירים, ספקים, שוכרים וערבים המבקשים להגדיר ערבות מוגבלת וברורה בכתב",
  fields: [
    { name: "guarantorName", label: "שם מלא של הערב", placeholder: "למשל: אברהם ישראלי" },
    { name: "guarantorId", label: "ת.ז. של הערב", placeholder: "9 ספרות" },
    { name: "guarantorAddress", label: "כתובת הערב", placeholder: "רחוב, מספר, עיר" },
    { name: "creditorName", label: "שם הנושה / בעל החוזה (למשל המשכיר או הספק)", placeholder: "שם מלא או שם חברה" },
    { name: "debtorName", label: "שם החייב העיקרי (למשל השוכר או הלקוח)", placeholder: "שם מלא או שם חברה" },
    { name: "underlyingDoc", label: "על איזה חוזה או חוב חלה הערבות", placeholder: "למשל: חוזה שכירות לדירה ברחוב ... מיום ..." },
    { name: "maxAmount", label: "תקרת סכום הערבות בש״ח (מומלץ לקבוע תקרה)", placeholder: "למשל: 30,000" },
    { name: "validUntil", label: "מועד פקיעת הערבות (אופציונלי)", type: "date" },
    { name: "date", label: "תאריך חתימה", type: "date" },
  ],
  sources: [SOURCES.contractsLaw],
  render(v) {
    const cap = v.maxAmount ? `אחריות הערב לפי כתב ערבות זה מוגבלת לתקרה כוללת שלא תעלה על ${v.maxAmount} ₪.` : "מומלץ לציין תקרת סכום מרבית לערבות לפני החתימה.";
    const expiry = formatDateHe(v.validUntil) ? `ערבות זו תעמוד בתוקפה עד ליום ${formatDateHe(v.validUntil)}, ובלבד שלא נמסרה דרישה בכתב לפני מועד זה.` : "ערבות זו תעמוד בתוקפה עד לפירעון מלא של ההתחייבויות שלגביהן ניתנה.";
    return {
      title: "כתב ערבות אישית",
      date: formatDateHe(v.date) || formatDateHe(today()),
      to: `לכבוד (הנושה): ${val(v, "creditorName", "שם הנושה / המשכיר")}`,
      from: `הערב: ${val(v, "guarantorName", "שם הערב")} (ת.ז. ${val(v, "guarantorId", "ת.ז. הערב")}), מכתובת ${val(v, "guarantorAddress", "כתובת הערב")}`,
      subject: `ערבות להבטחת התחייבויות ${val(v, "debtorName", "שם החייב העיקרי")}`,
      paragraphs: [
        `אני החתום/ה מטה, ${val(v, "guarantorName", "שם הערב")}, ת.ז. ${val(v, "guarantorId", "ת.ז. הערב")}, ערב/ה בזאת כלפי ${val(v, "creditorName", "שם הנושה")} לקיום התחייבויותיו של ${val(v, "debtorName", "שם החייב העיקרי")} על פי ${val(v, "underlyingDoc", "תיאור החוזה או החוב")}.`,
      ],
      list: [
        cap,
        "פנייה לערב תיעשה בכתב רק לאחר שהחייב העיקרי לא פרע את חיובו במועד שנקבע, ובכפוף להוראות חוק הערבות, התשכ״ז-1967.",
        "הערב מצהיר כי עיין בעיקרי ההתחייבות שלגביה הוא חותם וכי ידוע לו שאם החייב לא ישלם — ייתכן שיידרש לשלם במקומו עד לתקרת הערבות.",
        expiry,
      ],
      signature: [
        `ולראיה באתי על החתום היום, ${formatDateHe(v.date) || formatDateHe(today())}:`,
        `חתימת הערב: ______________________   (${val(v, "guarantorName", "שם הערב")})`,
      ],
      footnote: "לתשומת לב הערב: חתימה על ערבות היא התחייבות כספית מחייבת לכל דבר. בחוק הערבות קיימות הגנות מיוחדות ל״ערב יחיד״ ו״ערב מוגן״ — במקרה של סכומים גבוהים או ספק מומלץ להתייעץ עם עורך דין.",
    };
  },
};

export const DOCUMENT_FORMATS: DocumentFormat[] = [
  workConditions,
  resignation,
  payDocsRequest,
  finalSettlementRequest,
  b2bFieldAgentAgreement,
  b2bFreelanceSalesAgreement,
  b2bSalesNdaAgreement,
  memorandumOfUnderstanding,
  residentialLeaseAgreement,
  powerOfAttorneyFormat,
  undertakingFormat,
  independentContractorFormat,
  vaadBayitCommitteeFormat,
  vaadBayitBankFormat,
  guaranteeFormat,
];

/** Generators that exist but wait for Oded's text: built as noindex pages, never listed. */
export const DRAFT_FORMATS: DocumentFormat[] = [apartmentMou, carMou];

export function isDraftFormat(id: string): boolean {
  return DRAFT_FORMATS.some((f) => f.id === id);
}

export function formatById(id: string): DocumentFormat | undefined {
  return DOCUMENT_FORMATS.find((f) => f.id === id) ?? DRAFT_FORMATS.find((f) => f.id === id);
}

/** Plain text of a rendered document (copy button, and the base for Word). */
export function docToText(d: RenderedDoc): string {
  return [
    d.date ? `תאריך: ${d.date}` : "",
    d.to ? `לכבוד: ${d.to}` : "",
    d.from ? `מאת: ${d.from}` : "",
    d.subject ? `\nהנדון: ${d.subject}\n` : "",
    ...d.paragraphs,
    ...(d.list ?? []).map((l, i) => `${i + 1}. ${l}`),
    "",
    ...d.signature,
    d.footnote ? `\n${d.footnote}` : "",
    `\n${SAMPLE_NOTE}`,
  ].filter((x) => x !== "").join("\n");
}
