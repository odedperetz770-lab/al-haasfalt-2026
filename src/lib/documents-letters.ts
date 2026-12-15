/**
 * Module B of "כל מסמך ומסמך": demand letter, hearing summons, dismissal /
 * resignation letter, and notice of working conditions.
 *
 * Reused as is: the work-conditions-notice and resignation-letter formats
 * (src/data/document-formats.ts), the statutory notice-period table there, and the
 * fixed scaffolding sentences of the demand letters (src/lib/legal-demand.ts).
 * Everything else in a letter is the customer's own details. The fixed sentences
 * of the demand, hearing, dismissal and annex are Oded's approved wording
 * (2026-10-30), built below with the customer's own values in place of the braces.
 *
 * Also: the rule-based "Smart Risk Alert" (riskAlerts) shown before payment. It
 * never blocks: it lists what is missing and lets the customer go back or continue.
 *
 * Never change field names: they are stored in service_requests.payload_json.
 */
import { PENDING_WORDING_LIVE } from "./documents-pending.ts";
import {
  addDaysIso,
  addMonthIso,
  formatById,
  formatDateHe,
  fullMonthsBetween,
  noticePeriod,
  type FormatField,
  type RenderedDoc,
  type Values,
} from "../data/document-formats";
import { LEGAL_FACTS, verifiedFactValue, type LegalFact } from "./legal-facts.ts";

export type LetterKind = "demand" | "hearing" | "termination" | "conditions";
export type TerminationType = "dismissal" | "resignation";

export interface LetterField extends FormatField {
  required?: boolean;
  /** Wording waits for Oded: hidden from forms and dropped on the server while PENDING_WORDING_LIVE is false. */
  pendingApproval?: boolean;
  /** termination only: shown for these letter types. */
  types?: TerminationType[];
  /** checkbox fields that start ticked. */
  defaultOn?: boolean;
  /** number fields: quick-pick values shown as buttons. */
  quick?: string[];
}

export interface LetterSpec {
  kind: LetterKind;
  slug: string;
  /** The item name in the menu and hub (src/lib/documents-hub.ts). */
  label: string;
  /** Short line under the title: the reused format's own text where there is one. */
  short: string;
  fields: LetterField[];
}

export type LetterDoc = RenderedDoc & { annex?: { title: string; items: string[] } };

/** The demand letters' existing closing sentence (legal-demand.ts), reused verbatim. */
const demandClosing = (days: string) =>
  `ככל שלא אקבל מענה עניני בתוך ${days} ימים, אשקול את המשך הטיפול בעניין, לרבות פנייה לערכאות המתאימות. אין באמור משום ויתור על זכות כלשהי.`;

const workConditions = formatById("work-conditions-notice")!;
const resignation = formatById("resignation-letter")!;

const field = (fields: FormatField[], name: string, extra: Partial<LetterField> = {}): LetterField => {
  const f = fields.find((x) => x.name === name);
  if (!f) throw new Error(`documents-letters: no field ${name}`);
  return { ...f, ...extra };
};

const PAY_KIND = resignation.fields.find((f) => f.name === "payKind")!;

const demandFields: LetterField[] = [
  { name: "sender", label: "השם שלך / שם העסק (ות.ז. / ח.פ.)", required: true },
  { name: "senderAddress", label: "הכתובת שלך", placeholder: "רחוב, מספר, עיר" },
  { name: "debtor", label: "שם החייב (אדם או חברה, ות.ז. / ח.פ. אם ידוע)", required: true },
  { name: "debtorAddress", label: "כתובת החייב (לשליחת המכתב)" },
  { name: "debtAmount", label: "סכום החוב (ב-₪)", placeholder: "למשל: 12,400", required: true },
  { name: "debtGrounds", label: "עילת החוב: על מה החוב", type: "textarea", placeholder: "למשל: חשבונית 1043 מיום 3.8.2026 עבור אספקת 40 משטחי אריחים, שלא שולמה", required: true },
  { name: "debtSince", label: "ממתי החוב (מועד התשלום שהוחמץ)", type: "date" },
  { name: "debtDocs", label: "מסמכים שמוכיחים את החוב (חשבוניות, הסכם, הודעות)", type: "textarea", placeholder: "שורה לכל מסמך" },
  { name: "paymentDays", label: "בתוך כמה ימים לשלם", type: "number", placeholder: "14", quick: ["7", "14"] },
  { name: "paymentMethod", label: "איך לשלם (פרטי חשבון / העברה / צ׳ק)", type: "textarea" },
  { name: "date", label: "תאריך המכתב", type: "date" },
];

const hearingFields: LetterField[] = [
  { name: "employer", label: "שם המעסיק (וח.פ.)", required: true },
  { name: "employee", label: "שם העובד/ת (ות.ז.)", required: true },
  { name: "role", label: "תפקיד העובד/ת" },
  { name: "hearingDate", label: "תאריך השימוע", type: "date", required: true },
  { name: "hearingTime", label: "שעת השימוע", placeholder: "למשל: 10:00" },
  { name: "hearingPlace", label: "מקום השימוע", placeholder: "למשל: משרדי החברה, רחוב ..., חדר ישיבות", required: true },
  { name: "hearingBy", label: "מי יערוך את השימוע (שם ותפקיד)" },
  { name: "reasons", label: "הסיבות לשקילת הפיטורין", type: "textarea", placeholder: "שורה לכל סיבה, עם פרטים ותאריכים", required: true },
  { name: "documents", label: "מסמכים שהעובד/ת יכול/ה לעיין בהם לפני השימוע", type: "textarea", placeholder: "שורה לכל מסמך" },
  { name: "representative", label: "לציין את הזכות להביא מלווה / נציג לשימוע", type: "checkbox", defaultOn: true },
  { name: "date", label: "תאריך הזימון", type: "date" },
];

const terminationFields: LetterField[] = [
  {
    name: "letterType",
    label: "סוג המכתב",
    type: "select",
    required: true,
    options: [
      { value: "dismissal", label: "מכתב פיטורין (מהמעסיק)" },
      { value: "resignation", label: "מכתב התפטרות (מהעובד/ת)" },
    ],
  },
  // Resignation: the existing format's fields, as is.
  field(resignation.fields, "name", { types: ["resignation"], required: true }),
  // Dismissal
  { name: "employerName", label: "שם המעסיק (וח.פ.)", types: ["dismissal"], required: true },
  { name: "employeeName", label: "שם העובד/ת (ות.ז.)", types: ["dismissal"], required: true },
  field(resignation.fields, "employer", { types: ["resignation"], required: true }),
  field(resignation.fields, "role", { types: ["dismissal", "resignation"] }),
  field(resignation.fields, "start", { types: ["dismissal", "resignation"] }),
  { ...PAY_KIND, types: ["dismissal", "resignation"] },
  field(resignation.fields, "date", { types: ["dismissal", "resignation"], label: "תאריך מסירת המכתב" }),
  { name: "hearingDate", label: "תאריך השימוע שנערך", type: "date", types: ["dismissal"] },
  {
    name: "noticeMode",
    label: "ההודעה המוקדמת",
    type: "select",
    types: ["dismissal"],
    options: [
      { value: "work", label: "העובד/ת יעבוד/תעבוד בתקופת ההודעה" },
      { value: "pay", label: "תשלום חלף הודעה מוקדמת" },
    ],
  },
  field(resignation.fields, "lastDay", { types: ["dismissal", "resignation"] }),
  { name: "settleSalary", label: "גמר חשבון: שכר עד יום העבודה האחרון", type: "checkbox", types: ["dismissal"], defaultOn: true },
  { name: "settleVacation", label: "גמר חשבון: פדיון ימי חופשה", type: "checkbox", types: ["dismissal"], defaultOn: true },
  { name: "settleSeverance", label: "גמר חשבון: פיצויי פיטורים / שחרור הכספים בקופות", type: "checkbox", types: ["dismissal"], defaultOn: true },
  field(resignation.fields, "thanks", { types: ["resignation"] }),
  field(resignation.fields, "askSlip", { types: ["resignation"] }),
  field(resignation.fields, "askFunds", { types: ["resignation"] }),
  field(resignation.fields, "askConfirm", { types: ["resignation"] }),
  { name: "confirmAnnex", label: "לצרף נספח: אישור תקופת העסקה", type: "checkbox", types: ["dismissal", "resignation"] },
];

const fieldAgent = formatById("b2b-field-agent-agreement")!;
const conditionsFields: LetterField[] = [
  ...workConditions.fields.map((f) => (["employer", "employee", "start"].includes(f.name) ? { ...f, required: true } : { ...f })),
  // Paid letter only: sales-field terms, same labels as the field-agent format.
  field(fieldAgent.fields, "commissionTerms"),
  field(fieldAgent.fields, "vehicleClause"),
  { name: "fuelCard", pendingApproval: true, label: "דלקן / כרטיס דלק לרכב העבודה", type: "checkbox" },
];
const COMMISSION_LABEL = conditionsFields.find((f) => f.name === "commissionTerms")!.label;
const VEHICLE_LABEL = conditionsFields.find((f) => f.name === "vehicleClause")!.label;
const FUEL_CARD_CLAUSE = "לעובד/ת יינתן דלקן (כרטיס דלק) לרכב העבודה, לשימוש לצורכי העבודה לפי נוהלי המעסיק. השימוש בו לצרכים פרטיים, אם הותר, ייעשה לפי מה שנקבע בין הצדדים בכתב.";

export const LETTERS: Record<LetterKind, LetterSpec> = {
  demand: { kind: "demand", slug: "demand", label: "תבנית פנייה מוקדמת / דרישת תשלום עצמית", short: "תבנית פנייה ודרישת תשלום לחייב: על מה החוב, כמה, ועד מתי לשלם.", fields: demandFields },
  hearing: { kind: "hearing", slug: "hearing", label: "זימון לשימוע", short: "זימון לשימוע לפני החלטה על פיטורין: הסיבות, המועד והמקום, וזכויות העובד/ת בשימוע.", fields: hearingFields },
  termination: { kind: "termination", slug: "termination", label: "מכתב פיטורין/התפטרות", short: resignation.short, fields: terminationFields },
  conditions: { kind: "conditions", slug: "conditions", label: "הודעה על תנאי עבודה", short: workConditions.short, fields: conditionsFields },
};

export const LETTER_KINDS = Object.keys(LETTERS) as LetterKind[];

export function isLetterKind(v: unknown): v is LetterKind {
  return typeof v === "string" && v in LETTERS;
}

export function letterHref(kind: LetterKind): string {
  return `/documents/letters/${LETTERS[kind].slug}/`;
}

/** The spec fields offered on the form and accepted by the server (pending-wording fields excluded until approved). */
export function letterFormFields(kind: LetterKind): LetterField[] {
  return LETTERS[kind].fields.filter((f) => PENDING_WORDING_LIVE || !f.pendingApproval);
}

/** The fields that apply: the termination letter follows the chosen type. */
export function activeLetterFields(kind: LetterKind, values: Values): LetterField[] {
  const type = values.letterType as TerminationType | undefined;
  return letterFormFields(kind).filter((f) => !f.types || (type ? f.types.includes(type) : false));
}

const t = (v: Values, k: string) => (v[k] ?? "").trim();
const on = (v: Values, k: string) => v[k] === "1" || v[k] === "on" || v[k] === "true";
const ph = (hint: string) => `[להשלים: ${hint}]`;
const or = (v: Values, k: string, hint: string) => t(v, k) || ph(hint);
const lines = (s: string | undefined) => (s ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const today = () => new Date().toISOString().slice(0, 10);
const isoOk = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Statutory notice by the existing table (document-formats.ts), or null when start / pay kind are missing. */
export function statutoryNotice(v: Values): { days: number | "month"; rule: string; lastDay: string; months: number } | null {
  const issued = isoOk(t(v, "date")) ? t(v, "date") : today();
  if (!isoOk(t(v, "start")) || (v.payKind !== "salary" && v.payKind !== "wage")) return null;
  const months = fullMonthsBetween(t(v, "start"), issued);
  const p = noticePeriod(v.payKind, months);
  return { ...p, months, lastDay: p.days === "month" ? addMonthIso(issued) : addDaysIso(issued, p.days) };
}

function employmentAnnex(v: Values, employee: string, employer: string): LetterDoc["annex"] {
  return {
    title: "נספח — אישור תקופת העסקה",
    items: [
      `הרינו לאשר כי ${employee} הועסק/ה אצלנו בתפקיד ${or(v, "role", "התפקיד")} מיום ${formatDateHe(t(v, "start")) || ph("תאריך")} ועד יום ${formatDateHe(t(v, "lastDay")) || ph("יום העבודה האחרון")}.`,
      `העובד/ת: ${employee}`,
      `המעסיק: ${employer}`,
      `התפקיד: ${or(v, "role", "התפקיד")}`,
      `תחילת העבודה: ${formatDateHe(t(v, "start")) || ph("תאריך")}`,
      `סיום העבודה: ${formatDateHe(t(v, "lastDay")) || ph("יום העבודה האחרון")}`,
    ],
  };
}

/** The letter, built only from what the customer typed. */
export function renderLetter(kind: LetterKind, values: Values): LetterDoc {
  const v: Values = { ...values };
  const date = formatDateHe(t(v, "date")) || formatDateHe(today());

  if (kind === "conditions") {
    const doc = workConditions.render(v);
    const extra = [
      t(v, "commissionTerms") ? `${COMMISSION_LABEL}: ${t(v, "commissionTerms")}` : "",
      t(v, "vehicleClause") ? `${VEHICLE_LABEL}: ${t(v, "vehicleClause")}` : "",
      on(v, "fuelCard") ? FUEL_CARD_CLAUSE : "",
    ].filter(Boolean);
    return extra.length ? { ...doc, list: [...(doc.list ?? []), ...extra] } : doc;
  }

  if (kind === "demand") {
    const days = /^\d+$/.test(t(v, "paymentDays")) ? t(v, "paymentDays") : "14";
    const deadline = formatDateHe(addDaysIso(isoOk(t(v, "date")) ? t(v, "date") : today(), Number(days)));
    const docs = lines(v.debtDocs);
    return {
      title: "מכתב התראה ודרישת תשלום חוב",
      date,
      to: [or(v, "debtor", "שם החייב"), t(v, "debtorAddress")].filter(Boolean).join(", "),
      from: [or(v, "sender", "השם שלך"), t(v, "senderAddress")].filter(Boolean).join(", "),
      subject: "הנדון: התראה ודרישה לתשלום חוב",
      paragraphs: [
        `אני פונה אליכם בדרישה לתשלום חוב שלא שולם עד היום. אני דורש/ת את תשלום החוב בסך ${t(v, "debtAmount") || ph("סכום")} ₪ במלואו, בתוך ${days} ימים ממועד מכתב זה, ולא יאוחר מיום ${deadline}.`,
        `להלן תיאור העובדות כפי שהן:\n${or(v, "debtGrounds", "עילת החוב")}`,
      ],
      list: [
        `סכום החוב: ${t(v, "debtAmount") ? `${t(v, "debtAmount")} ₪` : ph("סכום החוב")}`,
        ...(t(v, "debtSince") ? [`החוב קיים מיום: ${formatDateHe(t(v, "debtSince"))}`] : []),
        `מועד אחרון לתשלום: ${deadline}`,
        ...(t(v, "paymentMethod") ? [`אופן התשלום: ${t(v, "paymentMethod")}`] : []),
        ...docs.map((d, i) => `מסמך ${i + 1}: ${d}`),
      ],
      signature: [demandClosing(days), "בכבוד רב,", or(v, "sender", "השם שלך"), "חתימה: ____________"],
    };
  }

  if (kind === "hearing") {
    const reasons = lines(v.reasons);
    const docs = lines(v.documents);
    return {
      title: "זימון לשימוע",
      date,
      to: or(v, "employee", "שם העובד/ת"),
      from: or(v, "employer", "שם המעסיק"),
      subject: "הנדון: זימון לשימוע",
      paragraphs: [`הנך מוזמן/ת לשימוע שייערך ביום ${formatDateHe(t(v, "hearingDate")) || ph("תאריך")} בשעה ${or(v, "hearingTime", "שעה")}, ב${or(v, "hearingPlace", "מקום")}, על ידי ${or(v, "hearingBy", "עורך/ת השימוע")}. בשימוע תישקל האפשרות לסיים את העסקתך מהסיבות המפורטות להלן, ותינתן לך הזדמנות מלאה להשמיע את טענותיך לפני שתתקבל החלטה.`],
      list: [
        ...(reasons.length ? reasons.map((r) => `סיבה לשקילת הפיטורין: ${r}`) : [`סיבה לשקילת הפיטורין: ${ph("הסיבות")}`]),
        ...docs.map((d) => `מסמך לעיון: ${d}`),
        ...(on(v, "representative") ? ["את/ה רשאי/ת להגיע לשימוע בליווי אדם מטעמך, לרבות עורך דין או נציג ועד העובדים."] : []),
        "המסמכים שעליהם מבוססות הטענות עומדים לעיונך לפני השימוע, ותוכל/י לקבל העתק מהם. את/ה רשאי/ת להשיב לטענות בעל פה בשימוע, וגם בכתב, לפני השימוע או במהלכו.",
      ],
      signature: ["בכבוד רב,", or(v, "employer", "שם המעסיק"), "חתימה: ____________", "אישור קבלה, חתימת העובד/ת: ____________"],
    };
  }

  // termination
  if (!v.letterType) {
    return {
      title: "בחרו סוג מכתב (פיטורין או התפטרות)",
      date,
      to: ph("שם הנמען"),
      from: ph("שם השולח"),
      subject: "בחרו למעלה האם מדובר במכתב פיטורין או במכתב התפטרות",
      paragraphs: ["לאחר שתבחרו בסעיף \"סוג המכתב\" למעלה, התצוגה המקדימה תיבנה בהתאם למסלול שבחרתם (פיטורין מצד מעסיק או התפטרות מצד עובד)."],
      signature: [],
    };
  }
  if (v.letterType === "resignation") {
    const doc = resignation.render(v);
    return on(v, "confirmAnnex") ? { ...doc, annex: employmentAnnex(v, or(v, "name", "השם שלך"), or(v, "employer", "שם המעסיק")) } : doc;
  }
  const notice = statutoryNotice(v);
  const lastDay = formatDateHe(t(v, "lastDay")) || (notice ? formatDateHe(notice.lastDay) : "") || ph("יום העבודה האחרון");
  const noticeText =
    v.noticeMode === "pay"
      ? `בתקופת ההודעה המוקדמת לא תידרש/י לעבוד, ותקבל/י תשלום חלף הודעה מוקדמת. יחסי העבודה יסתיימו ביום ${lastDay}.`
      : v.noticeMode === "work"
        ? `את/ה מתבקש/ת לעבוד בתקופת ההודעה המוקדמת, ויום העבודה האחרון שלך יהיה ${lastDay}.`
        : ph("עבודה בפועל או תשלום חלף הודעה מוקדמת");
  const settle = [
    on(v, "settleSalary") ? "שכר עד יום העבודה האחרון" : "",
    on(v, "settleVacation") ? "פדיון ימי חופשה" : "",
    on(v, "settleSeverance") ? "פיצויי פיטורים / שחרור הכספים בקופות" : "",
  ].filter(Boolean);
  const doc: LetterDoc = {
    title: "מכתב פיטורין",
    date,
    to: or(v, "employeeName", "שם העובד/ת"),
    from: or(v, "employerName", "שם המעסיק"),
    subject: "הנדון: הודעה על סיום העסקה",
    paragraphs: [`בהמשך לשימוע שנערך לך ביום ${formatDateHe(t(v, "hearingDate")) || ph("תאריך השימוע")}, ולאחר ששקלנו את טענותיך, הוחלט לסיים את העסקתך.`],
    list: [
      noticeText,
      ...(settle.length ? [`במועד סיום העבודה ישולמו לך כל הסכומים המגיעים לך בגמר החשבון, ובהם: ${settle.join(", ")}. תלוש השכר האחרון ומכתב לשחרור הכספים בקופות יימסרו לך עם גמר החשבון.`] : []),
    ],
    signature: ["בכבוד רב,", or(v, "employerName", "שם המעסיק"), "חתימה: ____________", "אישור קבלה, חתימת העובד/ת: ____________"],
    // The resignation format's own footnote wording, with the same calculation.
    footnote: notice
      ? `הודעה מוקדמת לפי החוק: ${notice.days === "month" ? "חודש ימים" : `${notice.days} ימים`} (${notice.months} חודשי עבודה מלאים; ${notice.rule}). חוק הודעה מוקדמת לפיטורים ולהתפטרות דורש שהודעה תינתן בכתב ותציין את יום מסירתה ואת יום כניסתה לתוקף (סעיף 2(ג)). הסכם עבודה, הסכם קיבוצי או צו הרחבה עשויים לקבוע תקופה ארוכה יותר.`
      : "חוק הודעה מוקדמת לפיטורים ולהתפטרות דורש שהודעה תינתן בכתב ותציין את יום מסירתה ואת יום כניסתה לתוקף (סעיף 2(ג)).",
  };
  return on(v, "confirmAnnex") ? { ...doc, annex: employmentAnnex(v, or(v, "employeeName", "שם העובד/ת"), or(v, "employerName", "שם המעסיק")) } : doc;
}

/* ───────────── Smart Risk Alert ───────────── */

export interface RiskAlert {
  /** The field to go back to, when there is one. */
  field?: string;
  message: string;
}

const missing = (v: Values, k: string) => !t(v, k);

/**
 * Rule-based check of what a letter usually needs and is missing. Only reports;
 * the customer decides (the page never blocks payment on it).
 */
export function riskAlerts(kind: LetterKind, v: Values, facts: readonly LegalFact[] = LEGAL_FACTS): RiskAlert[] {
  const out: RiskAlert[] = [];
  const add = (cond: boolean, field: string | undefined, message: string) => { if (cond) out.push({ field, message }); };
  if (kind === "demand") {
    add(missing(v, "debtAmount"), "debtAmount", "לא צוין סכום החוב.");
    add(missing(v, "paymentDays"), "paymentDays", "לא צוין מועד לתשלום. במכתב יופיעו 14 ימים.");
    add(missing(v, "debtGrounds"), "debtGrounds", "לא פורט על מה החוב (חשבונית, הסכם, שירות).");
    add(missing(v, "debtDocs"), "debtDocs", "לא צוינו מסמכים שמוכיחים את החוב.");
    add(missing(v, "debtorAddress"), "debtorAddress", "חסרה כתובת החייב, לשליחת המכתב.");
  } else if (kind === "hearing") {
    add(missing(v, "hearingDate"), "hearingDate", "לא נקבע תאריך לשימוע.");
    const letterDate = isoOk(t(v, "date")) ? t(v, "date") : today();
    add(isoOk(t(v, "hearingDate")) && t(v, "hearingDate") <= letterDate, "hearingDate", "תאריך השימוע לא מאוחר מתאריך הזימון: לעובד/ת לא יהיה זמן להתכונן.");
    // Only once Oded verifies the number of days (legal-facts.json, hearing-prep-days).
    const prep = verifiedFactValue<number>("hearing-prep-days", facts);
    if (typeof prep === "number" && isoOk(t(v, "hearingDate")) && t(v, "hearingDate") > letterDate) {
      const gap = Math.round((Date.parse(`${t(v, "hearingDate")}T12:00:00Z`) - Date.parse(`${letterDate}T12:00:00Z`)) / 86400000);
      add(gap < prep, "hearingDate", `בין הזימון לשימוע יש פחות מ-${prep} ימים: ייתכן שלעובד/ת לא יהיה זמן סביר להתכונן.`);
    }
    add(missing(v, "hearingTime"), "hearingTime", "לא צוינה שעת השימוע.");
    add(missing(v, "hearingPlace"), "hearingPlace", "לא צוין מקום השימוע.");
    add(missing(v, "reasons"), "reasons", "לא פורטו הסיבות לשקילת הפיטורין.");
    add(!on(v, "representative"), "representative", "הזכות להביא מלווה / נציג לשימוע לא תופיע בזימון.");
    add(missing(v, "documents"), "documents", "לא צוינו מסמכים שהעובד/ת יכול/ה לעיין בהם לפני השימוע.");
  } else if (kind === "termination") {
    add(missing(v, "letterType"), "letterType", "לא נבחר סוג המכתב (פיטורין או התפטרות).");
    const notice = statutoryNotice(v);
    add(!notice, missing(v, "start") ? "start" : "payKind", "חסרים תאריך תחילת העבודה או אופן תשלום השכר, ולכן אי אפשר לחשב את ההודעה המוקדמת לפי החוק.");
    if (notice && isoOk(t(v, "lastDay")) && v.noticeMode !== "pay") {
      add(t(v, "lastDay") < notice.lastDay, "lastDay", `יום העבודה האחרון שנבחר מוקדם מתום ההודעה המוקדמת לפי החוק (${formatDateHe(notice.lastDay)}).`);
    }
    if (v.letterType === "dismissal") {
      add(missing(v, "hearingDate"), "hearingDate", "לא צוין תאריך השימוע שנערך לפני ההחלטה על הפיטורין.");
      add(missing(v, "noticeMode"), "noticeMode", "לא נבחר אם העובד/ת יעבוד/תעבוד בתקופת ההודעה או יקבל/תקבל תשלום חלף הודעה.");
      add(!on(v, "settleSalary") && !on(v, "settleVacation") && !on(v, "settleSeverance"), "settleSalary", "לא נבחר אף רכיב של גמר החשבון.");
    }
  } else {
    for (const [k, label] of [
      ["start", "תאריך תחילת העבודה"],
      ["role", "עיקרי התפקיד"],
      ["manager", "הממונה הישיר"],
      ["pay", "סך התשלומים כשכר עבודה"],
      ["payDay", "מועד תשלום השכר"],
      ["hours", "יום / שבוע העבודה הרגיל"],
      ["restDay", "יום המנוחה השבועי"],
      ["social", "התשלומים לתנאים סוציאליים"],
    ] as const) add(missing(v, k), k, `חסר פרט שהחוק דורש בהודעה: ${label}.`);
    add(v.term === "fixed" && missing(v, "termEnd"), "termEnd", "נבחרה העסקה לתקופה קצובה בלי תאריך סיום.");
  }
  return out;
}

/* ───────────── Server-side input ───────────── */

const MAX_TEXT = 200;
const MAX_TEXTAREA = 2000;

/** Keeps only this letter's known fields, trimmed and capped. Missing required fields are listed. */
export function sanitizeLetterValues(kind: LetterKind, raw: unknown): { values: Values; missing: string[] } {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const values: Values = {};
  for (const f of letterFormFields(kind)) {
    const r = src[f.name];
    if (typeof r !== "string") continue;
    let s = r.replace(/\u0000/g, "").trim().slice(0, f.type === "textarea" ? MAX_TEXTAREA : MAX_TEXT);
    if (f.type === "checkbox") s = s === "1" || s === "on" || s === "true" ? "1" : "";
    if (f.type === "select" && !f.options?.some((o) => o.value === s)) s = "";
    if (f.type === "date" && s && !isoOk(s)) s = "";
    if (s) values[f.name] = s;
  }
  const missingLabels = activeLetterFields(kind, values).filter((f) => f.required && !values[f.name]).map((f) => f.label);
  if (kind === "termination" && !values.letterType) missingLabels.push("סוג המכתב");
  return { values, missing: [...new Set(missingLabels)] };
}
