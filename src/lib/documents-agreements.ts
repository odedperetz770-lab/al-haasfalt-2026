/**
 * Module A of "כל מסמך ומסמך": paid lease, memorandum (by niche) and NDA.
 *
 * The wording is the existing self-service formats in src/data/document-formats.ts
 * (residential-lease-agreement, memorandum-of-understanding + apartment / car,
 * b2b-sales-nda-agreement), called as is. This file only adds the fields the paid
 * version asks for and joins them into those formats' own values. The few clauses
 * the paid version adds (defects annex, NDA compensation, goods and car / apartment
 * memoranda) are fixed wording Oded approved on 2026-10-24 (AGREEMENT_CLAUSES here,
 * ASSET_MOU_CLAUSES in document-formats.ts). Every paid document is still read and
 * released by Oded before it is sent.
 *
 * Shared by the form pages (live preview), the worker (validation + delivery).
 * Never change field names: they are stored in service_requests.payload_json.
 */
import { PENDING_WORDING_LIVE } from "./documents-pending.ts";
import { verifiedFactValue } from "./legal-facts.ts";
import {
  ASSET_MOU_CLAUSES,
  SAMPLE_NOTE,
  formatById,
  formatDateHe,
  type FormatField,
  type RenderedDoc,
  type Values,
} from "../data/document-formats";

export type AgreementKind =
  | "lease"
  | "mou"
  | "nda"
  | "power-of-attorney"
  | "undertaking"
  | "independent-contractor"
  | "vaad-bayit-committee"
  | "vaad-bayit-bank"
  | "guarantee";
export type MouNiche = "car" | "goods" | "apartment" | "general";

/** service_requests.service_type and the price-catalog id for every "כל מסמך ומסמך" order. */
export const DOC_SERVICE_TYPE = "doc_document";

export interface AgreementField extends FormatField {
  required?: boolean;
  /** Wording waits for Oded: hidden from forms and dropped on the server while PENDING_WORDING_LIVE is false. */
  pendingApproval?: boolean;
  /** MOU only: shown for these niches. */
  niches?: MouNiche[];
}

export interface AgreementSpec {
  kind: AgreementKind;
  slug: string;
  /** The item name in the menu and hub (src/lib/documents-hub.ts). */
  label: string;
  /** The underlying format in document-formats.ts. */
  formatId: string;
  fields: AgreementField[];
}

/** A rendered agreement: the format's doc plus the annexes this service adds. */
export type AgreementDoc = RenderedDoc & { annex?: { title: string; items: string[] }; annexes?: Array<{ title: string; items: string[] }> };

export const MOU_NICHES: Array<{ value: MouNiche; label: string }> = [
  { value: "car", label: "רכב" },
  { value: "goods", label: "ציוד שטח / סחורה" },
  { value: "apartment", label: "נדל״ן / דירה" },
  { value: "general", label: "כללי" },
];

/** Fixed clauses added by this service (wording approved by Oded, 2026-10-24). */
export const AGREEMENT_CLAUSES = {
  leaseDefectsAnnex: "ליקויים ופגמים שנרשמו בנספח הליקויים במועד מסירת המושכר, ונחתמו על ידי שני הצדדים, יהוו את מצב המושכר במסירה. השוכר לא יישא באחריות לתיקונם ולא יחויב בגינם בתום תקופת השכירות, למעט נזק נוסף שנגרם להם במהלך תקופת השכירות. ליקוי שלא נרשם בנספח ויתגלה במהלך השכירות, יודיע עליו השוכר למשכיר בכתב בהקדם האפשרי.",
  ndaCompensation: (amount: string) =>
    `הפר המקבל את התחייבותו לשמירת סודיות, ישלם לחברה פיצוי מוסכם בסך ${amount} ₪, שהצדדים מעריכים כסביר ביחס לנזק שעלול להיגרם מההפרה. אין בפיצוי זה כדי לגרוע מזכותה של החברה לכל סעד אחר על פי דין, לרבות צו מניעה.`,
  goods: [
    "צד ב׳ (הקונה) מצהיר כי בדק את הציוד / הסחורה, או ניתנה לו הזדמנות סבירה לבדוק אותם, וכי הם נמכרים במצבם כפי שהוא (AS IS) במועד החתימה, למעט פגמים שפורטו בזיכרון דברים זה. צד א׳ (המוכר) מצהיר כי לא ידוע לו על פגם נסתר שלא גילה לקונה.",
    "המסירה תתבצע במועד ובמקום שנקבעו בזיכרון דברים זה, ובהיעדר קביעה במועד ובמקום שיתואמו בין הצדדים, ולא לפני תשלום מלוא התמורה. האחריות לאובדן או לנזק לציוד / לסחורה עוברת לקונה ממועד המסירה בפועל.",
    "במועד המסירה ימסור המוכר לקונה את כל המסמכים הנלווים שברשותו, ובהם חשבונית, תעודות אחריות של היצרן (ככל שקיימות ובתוקף), הוראות הפעלה ותעודות בדיקה. מעבר לאחריות היצרן, המוכר אינו נותן אחריות נוספת, אלא אם נקבע אחרת בזיכרון דברים זה.",
  ],
};

const lease = formatById("residential-lease-agreement")!;
const mou = formatById("memorandum-of-understanding")!;
const mouApartment = formatById("memorandum-apartment")!;
const mouCar = formatById("memorandum-car")!;
const nda = formatById("b2b-sales-nda-agreement")!;
const poa = formatById("power-of-attorney")!;
const undertakingFmt = formatById("undertaking-letter")!;
const contractorFmt = formatById("independent-contractor-agreement")!;
const vaadCommitteeFmt = formatById("vaad-bayit-committee-protocol")!;
const vaadBankFmt = formatById("vaad-bayit-bank-protocol")!;
const guaranteeFmt = formatById("guarantee-letter")!;

const field = (fields: FormatField[], name: string, extra: Partial<AgreementField> = {}): AgreementField => {
  const f = fields.find((x) => x.name === name);
  if (!f) throw new Error(`documents-agreements: no field ${name}`);
  return { ...f, ...extra };
};

const leaseFields: AgreementField[] = [
  field(lease.fields, "landlord", { required: true }),
  field(lease.fields, "tenant", { required: true }),
  {
    name: "leaseBalance",
    pendingApproval: true,
    label: "איזון החוזה",
    type: "select",
    options: [
      { value: "landlord", label: "מותאם למשכיר" },
      { value: "balanced", label: "מאוזן" },
      { value: "tenant", label: "מותאם לשוכר" },
    ],
  },
  field(lease.fields, "propertyAddress", { required: true }),
  field(lease.fields, "startDate"),
  field(lease.fields, "endDate"),
  field(lease.fields, "monthlyRent", { required: true }),
  field(lease.fields, "paymentDay"),
  field(lease.fields, "billsPayment"),
  field(lease.fields, "repairsRule"),
  // Security
  {
    name: "bondType",
    label: "סוג הביטחון",
    type: "select",
    options: [
      { value: "check", label: "צ׳ק ביטחון" },
      { value: "bank", label: "ערבות בנקאית" },
      { value: "cash", label: "פיקדון כספי" },
      { value: "note", label: "שטר חוב" },
    ],
  },
  { name: "bondAmount", label: "סכום הביטחון (ב-₪)", placeholder: "למשל: 15,000" },
  field(lease.fields, "securityDeposit", { label: "פרטים נוספים על הביטחונות (ערבים, מועד החזרה)" }),
  // Extension
  field(lease.fields, "optionPeriod"),
  { name: "optionNoticeDays", label: "הודעה על מימוש האופציה (ימים מראש)", type: "number", placeholder: "למשל: 60" },
  { name: "optionRent", label: "דמי השכירות בתקופת האופציה", placeholder: "למשל: 5,700 ₪ לחודש" },
  // Defects annex
  {
    name: "defectsList",
    label: "ליקויים ידועים במועד המסירה (נספח ליקויים)",
    type: "textarea",
    placeholder: "שורה לכל ליקוי, למשל: סדק בחלון בחדר השינה",
    hint: "כל שורה תופיע כפריט בנספח הליקויים שבסוף החוזה.",
  },
  // Handover annex
  { name: "handoverDate", pendingApproval: true, label: "מועד מסירת המושכר", type: "date" },
  { name: "meterWater", pendingApproval: true, label: "קריאת מונה מים" },
  { name: "meterElectricity", pendingApproval: true, label: "קריאת מונה חשמל" },
  { name: "meterGas", pendingApproval: true, label: "קריאת מונה גז" },
  { name: "handoverKeys", pendingApproval: true, label: "מפתחות שנמסרו", placeholder: "למשל: 2 מפתחות דלת, שלט חניה" },
  {
    name: "handoverItems",
    pendingApproval: true,
    label: "ציוד ומכשירים שנמסרו עם הדירה",
    type: "textarea",
    placeholder: "שורה לכל פריט, למשל: מקרר, מזגן בסלון",
    hint: "כל שורה תופיע כפריט בנספח המסירה.",
  },
  field(lease.fields, "date"),
];

const mouBase = (name: string, extra: Partial<AgreementField> = {}) => field(mou.fields, name, extra);
const mouFields: AgreementField[] = [
  mouBase("firstParty", { required: true }),
  mouBase("secondParty", { required: true }),
  { name: "niche", label: "סוג העסקה", type: "select", options: MOU_NICHES, required: true },
  {
    name: "mouBinding",
    pendingApproval: true,
    required: true,
    label: "תוקף זיכרון הדברים",
    type: "select",
    options: [
      { value: "binding", label: "מחייב" },
      { value: "stc", label: "בכפוף לחוזה (Subject to Contract)" },
    ],
  },
  // Car
  field(mouCar.fields, "plate", { niches: ["car"] }),
  field(mouCar.fields, "carModel", { niches: ["car"] }),
  field(mouCar.fields, "mileage", { niches: ["car"] }),
  // Field equipment / goods
  { name: "goodsDescription", label: "תיאור הציוד / הסחורה", type: "textarea", placeholder: "למשל: 40 משטחי אריחים 60×60, דגם ...", niches: ["goods"] },
  { name: "goodsQuantity", label: "כמות", placeholder: "למשל: 40 משטחים", niches: ["goods"] },
  { name: "goodsSerials", label: "מספרים סידוריים / מק״ט (אם יש)", niches: ["goods"] },
  { name: "deliveryPlace", label: "מקום המסירה", placeholder: "למשל: מחסן הקונה, אזור התעשייה ...", niches: ["goods"] },
  { name: "deliveryDate", label: "מועד המסירה", type: "date", niches: ["goods"] },
  // Real estate / apartment
  field(mouApartment.fields, "propertyAddress", { niches: ["apartment"] }),
  field(mouApartment.fields, "parcel", { niches: ["apartment"] }),
  field(mouApartment.fields, "rooms", { niches: ["apartment"] }),
  // General
  mouBase("subjectMatter"),
  mouBase("transactionAmount"),
  mouBase("depositAmount"),
  {
    name: "depositPayer",
    label: "מי משלם את המקדמה / דמי הרצינות?",
    type: "select",
    options: [
      { value: "first", label: "צד א׳ משלם לצד ב׳" },
      { value: "second", label: "צד ב׳ משלם לצד א׳" },
    ],
  },
  mouBase("conditionsPrecedent"),
  mouBase("contractDeadline"),
  mouBase("breachPenalty"),
  mouBase("date"),
];

const ndaFields: AgreementField[] = [
  field(nda.fields, "disclosingParty", { required: true }),
  field(nda.fields, "receivingParty", { required: true }),
  field(nda.fields, "purpose"),
  field(nda.fields, "confidentialData", { required: true, label: "הגדרת המידע הסודי (מה בדיוק מוגן)" }),
  field(nda.fields, "periodYears"),
  field(nda.fields, "nonSolicitMonths"),
  { name: "compensationAmount", label: "פיצוי מוסכם בגין הפרה (ב-₪)", placeholder: "למשל: 50,000" },
  field(nda.fields, "date"),
];

const poaFields: AgreementField[] = [
  field(poa.fields, "principalName", { required: true }),
  field(poa.fields, "principalId", { required: true }),
  field(poa.fields, "principalAddress", { required: true }),
  field(poa.fields, "agentName", { required: true }),
  field(poa.fields, "agentId", { required: true }),
  field(poa.fields, "poaScopeType", { required: true }),
  field(poa.fields, "poaMatter", { required: true }),
  field(poa.fields, "targetBody"),
  field(poa.fields, "validUntil"),
  field(poa.fields, "date"),
];

const undertakingFields: AgreementField[] = [
  field(undertakingFmt.fields, "obligorName", { required: true }),
  field(undertakingFmt.fields, "obligorId", { required: true }),
  field(undertakingFmt.fields, "beneficiaryName", { required: true }),
  field(undertakingFmt.fields, "undertakingType", { required: true }),
  field(undertakingFmt.fields, "amount"),
  field(undertakingFmt.fields, "details", { required: true }),
  field(undertakingFmt.fields, "dueDate", { required: true }),
  field(undertakingFmt.fields, "date"),
];

const contractorFields: AgreementField[] = [
  field(contractorFmt.fields, "clientName", { required: true }),
  field(contractorFmt.fields, "clientId", { required: true }),
  field(contractorFmt.fields, "contractorName", { required: true }),
  field(contractorFmt.fields, "contractorId", { required: true }),
  field(contractorFmt.fields, "servicesScope", { required: true }),
  field(contractorFmt.fields, "feeTerms", { required: true }),
  field(contractorFmt.fields, "startDate"),
  field(contractorFmt.fields, "noticeDays"),
  field(contractorFmt.fields, "date"),
];

const vaadCommitteeFields: AgreementField[] = [
  field(vaadCommitteeFmt.fields, "buildingAddress", { required: true }),
  field(vaadCommitteeFmt.fields, "meetingDate", { required: true }),
  field(vaadCommitteeFmt.fields, "totalApartments", { required: true }),
  field(vaadCommitteeFmt.fields, "attendeesCount", { required: true }),
  field(vaadCommitteeFmt.fields, "electedMembers", { required: true }),
  field(vaadCommitteeFmt.fields, "monthlyFee"),
  field(vaadCommitteeFmt.fields, "notes"),
  field(vaadCommitteeFmt.fields, "chairName", { required: true }),
];

const vaadBankFields: AgreementField[] = [
  field(vaadBankFmt.fields, "buildingAddress", { required: true }),
  field(vaadBankFmt.fields, "meetingDate", { required: true }),
  field(vaadBankFmt.fields, "bankName"),
  field(vaadBankFmt.fields, "signatories", { required: true }),
  field(vaadBankFmt.fields, "signatureRule", { required: true }),
  field(vaadBankFmt.fields, "attendeesCount", { required: true }),
  field(vaadBankFmt.fields, "chairName", { required: true }),
];

const guaranteeFields: AgreementField[] = [
  field(guaranteeFmt.fields, "guarantorName", { required: true }),
  field(guaranteeFmt.fields, "guarantorId", { required: true }),
  field(guaranteeFmt.fields, "guarantorAddress", { required: true }),
  field(guaranteeFmt.fields, "creditorName", { required: true }),
  field(guaranteeFmt.fields, "debtorName", { required: true }),
  field(guaranteeFmt.fields, "underlyingDoc", { required: true }),
  field(guaranteeFmt.fields, "maxAmount"),
  field(guaranteeFmt.fields, "validUntil"),
  field(guaranteeFmt.fields, "date"),
];

export const AGREEMENTS: Record<AgreementKind, AgreementSpec> = {
  lease: { kind: "lease", slug: "lease", label: "חוזה שכירות דירה", formatId: lease.id, fields: leaseFields },
  mou: { kind: "mou", slug: "mou", label: "זיכרון דברים מודולרי", formatId: mou.id, fields: mouFields },
  nda: { kind: "nda", slug: "nda", label: "הסכם סודיות NDA", formatId: nda.id, fields: ndaFields },
  "power-of-attorney": { kind: "power-of-attorney", slug: "power-of-attorney", label: "ייפוי כוח (כללי / לעניין מסוים)", formatId: poa.id, fields: poaFields },
  undertaking: { kind: "undertaking", slug: "undertaking", label: "כתב התחייבות", formatId: undertakingFmt.id, fields: undertakingFields },
  "independent-contractor": { kind: "independent-contractor", slug: "independent-contractor", label: "הסכם נותן שירות / קבלן עצמאי", formatId: contractorFmt.id, fields: contractorFields },
  "vaad-bayit-committee": { kind: "vaad-bayit-committee", slug: "vaad-bayit-committee", label: "פרוטוקול ועד בית — בחירת ועד", formatId: vaadCommitteeFmt.id, fields: vaadCommitteeFields },
  "vaad-bayit-bank": { kind: "vaad-bayit-bank", slug: "vaad-bayit-bank", label: "פרוטוקול ועד בית — פתיחת חשבון בנק", formatId: vaadBankFmt.id, fields: vaadBankFields },
  guarantee: { kind: "guarantee", slug: "guarantee", label: "כתב ערבות", formatId: guaranteeFmt.id, fields: guaranteeFields },
};

export const AGREEMENT_KINDS = Object.keys(AGREEMENTS) as AgreementKind[];

export function isAgreementKind(v: unknown): v is AgreementKind {
  return typeof v === "string" && v in AGREEMENTS;
}

export function agreementHref(kind: AgreementKind): string {
  return `/documents/agreements/${AGREEMENTS[kind].slug}/`;
}

/** The spec fields offered on the form and accepted by the server (pending-wording fields excluded until approved). */
export function formFields(kind: AgreementKind): AgreementField[] {
  return AGREEMENTS[kind].fields.filter((f) => PENDING_WORDING_LIVE || !f.pendingApproval);
}

/** The fields that apply: MOU fields follow the chosen niche. */
export function activeFields(kind: AgreementKind, values: Values): AgreementField[] {
  const niche = values.niche as MouNiche | undefined;
  return formFields(kind).filter((f) => !f.niches || (niche ? f.niches.includes(niche) : false));
}

const BOND_LABELS: Record<string, string> = { check: "צ׳ק ביטחון", bank: "ערבות בנקאית", cash: "פיקדון כספי", note: "שטר חוב" };
const lines = (s: string | undefined) => (s ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const t = (v: Values, k: string) => (v[k] ?? "").trim();

/** Pending clauses (Oded has not approved the wording yet): rendered as a marked box. */
/** Oded's approved wording (30.10.2026). */
const approved = (text: string) => text;
export const LEASE_BALANCE_CLAUSES: Record<"landlord" | "tenant", string[]> = {
  landlord: [
    approved("השוכר לא יעביר את המושכר או חלק ממנו לאחר, ולא ישכיר אותו בשכירות משנה, בלי הסכמת המשכיר מראש ובכתב."),
    approved("איחור בתשלום דמי השכירות, שלא תוקן לאחר התראה בכתב מהמשכיר, ייחשב הפרה יסודית של החוזה."),
    approved("בתום השכירות ימסור השוכר את המושכר נקי ופנוי, במצב שבו קיבל אותו, למעט בלאי סביר משימוש רגיל."),
  ],
  tenant: [
    approved("המשכיר יתקן על חשבונו כל ליקוי שאינו נובע משימוש לא סביר של השוכר, בתוך זמן סביר מהודעת השוכר, וליקוי דחוף בהקדם האפשרי."),
    approved("המשכיר ייכנס למושכר רק בתיאום מראש עם השוכר ובמועד סביר, למעט במקרה חירום."),
    approved("השוכר רשאי להציע שוכר חלופי מתאים, והמשכיר לא יסרב לו מטעם בלתי סביר. משנכנס השוכר החלופי, ישוחרר השוכר מהתחייבויותיו מאותו מועד."),
    approved("הביטחונות יוחזרו לשוכר בתום השכירות, לאחר שהציג אישורים על תשלום החשבונות שבאחריותו."),
  ],
};
const HANDOVER_CLAUSE = approved("קריאות המונים ורשימת הציוד שבנספח המסירה, שייחתם על ידי שני הצדדים במועד המסירה, ישמשו בסיס לחלוקת החשבונות ולבדיקת מצב המושכר בתום השכירות.");
const MOU_STC_TOP = approved("זיכרון דברים זה משקף הסכמות עקרוניות בלבד, בכפוף לחוזה (Subject to Contract). הוא אינו מחייב את הצדדים, ואף צד לא יהיה מחויב לעסקה עד שייחתם ביניהם חוזה מפורט.");
const MOU_STC_SUBJECT = approved("זיכרון דברים — בכפוף לחוזה (Subject to Contract)");
const MOU_STC_FOOTNOTE = approved("זיכרון דברים זה אינו מחייב עד לחתימה על חוזה מפורט. במקרה של עסקה במקרקעין או עסקה מורכבת, מומלץ להיוועץ בעורך דין.");

/** Requires explicit choice in MOU; stc drops binding lines; empty marks legal validity pending choice. */
function applyMouBinding(doc: AgreementDoc, v: Values): AgreementDoc {
  const bindingVal = t(v, "mouBinding");
  if (!bindingVal) {
    return {
      ...doc,
      subject: "זיכרון דברים — טרם נבחר תוקף משפטי",
      list: (doc.list ?? []).map((l) =>
        l.startsWith("תוקף משפטי:")
          ? "תוקף משפטי: [להשלים: בחרו למעלה האם זיכרון הדברים מחייב או בכפוף לחוזה סופי]"
          : l,
      ),
    };
  }
  if (bindingVal !== "stc") return doc;
  return {
    ...doc,
    subject: doc.subject && /מחייבות/.test(doc.subject) ? MOU_STC_SUBJECT : doc.subject,
    // The penalty for refusing to sign the final contract contradicts "not binding", so it goes too.
    list: [MOU_STC_TOP, ...(doc.list ?? []).filter((l) => !l.startsWith("תוקף משפטי:") && !l.startsWith("פיצוי מוסכם: צד שיסרב לחתום"))],
    footnote: doc.footnote && /מחייב/.test(doc.footnote) ? MOU_STC_FOOTNOTE : doc.footnote,
  };
}

/* ───────────── Fair-rental rules (legal-facts.json, verified 5.11.2026) ───────────── */

const num = (s: string) => {
  const n = Number(String(s ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Whole months between two yyyy-mm-dd dates (0 when either is missing). */
export function leaseMonths(start: string, end: string): number {
  const a = /^\d{4}-\d{2}-\d{2}$/.test(start) ? new Date(`${start}T00:00:00Z`) : null;
  const b = /^\d{4}-\d{2}-\d{2}$/.test(end) ? new Date(`${end}T00:00:00Z`) : null;
  if (!a || !b || b <= a) return 0;
  // The end date is the last day of the lease, so the term runs to the next day (1.1-31.12 = 12 months).
  b.setUTCDate(b.getUTCDate() + 1);
  const months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth()) - (b.getUTCDate() < a.getUTCDate() ? 1 : 0);
  return Math.max(months, 1);
}

/**
 * The legal cap on a security that costs the tenant money (cash, bank guarantee):
 * the lower of 3 months' rent and a third of the rent for the whole term (section 25י).
 * Null when the fact is unverified, the security type is not capped, or the inputs are missing.
 */
export function leaseBondCap(v: Values): { cap: number; amount: number } | null {
  const rule = verifiedFactValue<{ months: number; fractionOfTerm: number; cappedTypes: string[] }>("rental-deposit-ceiling");
  const scope = verifiedFactValue<{ maxMonthlyRent: number }>("rental-law-scope");
  if (!rule) return null;
  const rent = num(v.monthlyRent ?? "");
  const amount = num(v.bondAmount ?? "");
  if (!rent || !amount || !rule.cappedTypes.includes((v.bondType ?? "").trim())) return null;
  if (scope && rent > scope.maxMonthlyRent) return null;
  const months = leaseMonths((v.startDate ?? "").trim(), (v.endDate ?? "").trim());
  const byMonths = rent * rule.months;
  const cap = months ? Math.min(byMonths, Math.round(rent * months * rule.fractionOfTerm)) : byMonths;
  return { cap, amount };
}

function fairRentalClauses(v: Values): string[] {
  const out: string[] = [];
  const back = verifiedFactValue<number>("rental-deposit-return-days");
  if (back && (v.bondType || v.bondAmount || v.securityDeposit)) {
    out.push(`השבת הביטחונות: המשכיר ישיב לשוכר את הביטחונות, או את יתרתם לאחר מימוש כדין, בצירוף הפירות שנצברו עליהם, בתוך ${back} ימים מהמועד המאוחר מבין מועד החזרת המושכר למשכיר לבין מועד פירעון חובות השוכר לפי חוזה זה.`);
  }
  const repair = verifiedFactValue<{ regular: number; urgent: number }>("rental-repair-days");
  if (repair && (v.repairsRule ?? "fair") !== "custom") {
    out.push(`מועדי תיקון: ליקוי שבאחריות המשכיר יתוקן בתוך זמן סביר ולא יאוחר מ-${repair.regular} ימים מדרישת השוכר, וליקוי שתיקונו דחוף, שאינו מאפשר מגורים סבירים במושכר, יתוקן בתוך ${repair.urgent} ימים מדרישת השוכר.`);
  }
  const cap = leaseBondCap(v);
  if (cap && cap.amount > cap.cap) {
    out.push(`[לבדוק: סכום הביטחון (${cap.amount.toLocaleString("he-IL")} ₪) גבוה מהתקרה שהחוק מתיר לפיקדון כספי או לערבות בנקאית בשכירות דירה (${cap.cap.toLocaleString("he-IL")} ₪: הנמוך מבין 3 חודשי שכירות לבין שליש מדמי השכירות לכל התקופה). סעיף כזה עלול להיות בטל. מומלץ להקטין את הסכום או לבחור צ׳ק ביטחון או שטר חוב.]`);
  }
  return out;
}

/** The document, built only from what the customer typed. */
export function renderAgreement(kind: AgreementKind, values: Values): AgreementDoc {
  const v: Values = { ...values };
  if (kind === "lease") {
    const bond = [BOND_LABELS[t(v, "bondType")] ?? "", t(v, "bondAmount") ? `ע״ס ${t(v, "bondAmount")} ₪` : ""].filter(Boolean).join(" ");
    v.securityDeposit = [bond, t(v, "securityDeposit")].filter(Boolean).join(". ");
    if (t(v, "optionPeriod")) {
      v.optionPeriod = [
        t(v, "optionPeriod"),
        t(v, "optionNoticeDays") ? `הודעה על מימוש האופציה: ${t(v, "optionNoticeDays")} ימים מראש` : "",
        t(v, "optionRent") ? `דמי השכירות בתקופת האופציה: ${t(v, "optionRent")}` : "",
      ].filter(Boolean).join("; ");
    }
    const doc: AgreementDoc = lease.render(v);
    const list = [...(doc.list ?? [])];
    const out: AgreementDoc = { ...doc };
    const defects = lines(v.defectsList);
    if (defects.length) {
      list.push(AGREEMENT_CLAUSES.leaseDefectsAnnex);
      out.annex = { title: "נספח ליקויים — ליקויים ידועים במועד המסירה", items: defects };
    }
    list.push(...fairRentalClauses(v));
    const balance = t(v, "leaseBalance");
    if (balance === "landlord" || balance === "tenant") list.push(...LEASE_BALANCE_CLAUSES[balance]);
    const handover = [
      t(v, "handoverDate") ? `מועד המסירה: ${formatDateHe(t(v, "handoverDate"))}` : "",
      t(v, "meterWater") ? `מונה מים: ${t(v, "meterWater")}` : "",
      t(v, "meterElectricity") ? `מונה חשמל: ${t(v, "meterElectricity")}` : "",
      t(v, "meterGas") ? `מונה גז: ${t(v, "meterGas")}` : "",
      t(v, "handoverKeys") ? `מפתחות: ${t(v, "handoverKeys")}` : "",
      ...lines(v.handoverItems),
    ].filter(Boolean);
    if (handover.length) {
      list.push(HANDOVER_CLAUSE);
      out.annexes = [{ title: "נספח מסירה — קריאת מונים וציוד שנמסר", items: handover }];
    }
    if (list.length !== (doc.list ?? []).length) out.list = list;
    return out;
  }
  if (kind === "mou") {
    const niche = v.niche as MouNiche;
    if (niche === "car") return applyMouBinding({ ...mouCar.render(v), list: [...(mouCar.render(v).list ?? []), ...ASSET_MOU_CLAUSES.car(t(v, "mileage"))] }, v);
    if (niche === "apartment") return applyMouBinding({ ...mouApartment.render(v), list: [...(mouApartment.render(v).list ?? []), ...ASSET_MOU_CLAUSES.apartment] }, v);
    if (niche === "goods") {
      const subject = [
        t(v, "goodsDescription") || "[להשלים: תיאור הציוד / הסחורה]",
        t(v, "goodsQuantity") ? `כמות: ${t(v, "goodsQuantity")}` : "",
        t(v, "goodsSerials") ? `מספרים סידוריים / מק״ט: ${t(v, "goodsSerials")}` : "",
        t(v, "deliveryPlace") ? `מקום המסירה: ${t(v, "deliveryPlace")}` : "",
        t(v, "deliveryDate") ? `מועד המסירה: ${t(v, "deliveryDate").split("-").reverse().join(".")}` : "",
      ].filter(Boolean).join(", ");
      const doc = mou.render({ ...v, subjectMatter: subject });
      return applyMouBinding({ ...doc, title: "זיכרון דברים לעסקת ציוד / סחורה", list: [...(doc.list ?? []), ...AGREEMENT_CLAUSES.goods] }, v);
    }
    return applyMouBinding(mou.render(v), v);
  }
  if (kind === "nda") {
    const doc = nda.render(v);
    if (!t(v, "compensationAmount")) return doc;
    return { ...doc, list: [...(doc.list ?? []), AGREEMENT_CLAUSES.ndaCompensation(t(v, "compensationAmount"))] };
  }
  const customFmt = formatById(AGREEMENTS[kind].formatId);
  if (!customFmt) throw new Error(`documents-agreements: unknown format for ${kind}`);
  return customFmt.render(v);
}

/* ───────────── HTML ───────────── */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Placeholders and pending clauses stay visible and marked, never silently filled. */
const mark = (s: string) =>
  /^TODO:/.test(s)
    ? `<span class="ag-todo">${esc(s)}</span>`
    : esc(s).replace(/\[(?:להשלים|לבדוק)[^\]]*\]/g, (m) => `<span class="ag-ph">${m}</span>`).replace(/\n/g, "<br>");

export const AGREEMENT_DOC_CSS = `
.ag-doc{font-family:Heebo,Arial,sans-serif;color:#2E2118;line-height:1.8;direction:rtl;text-align:right}
.ag-doc h1{font-size:1.35rem;font-weight:900;text-align:center;margin:0 0 .4rem}
.ag-doc .ag-head{display:flex;justify-content:space-between;gap:1rem;font-size:.95rem;color:#54453A;border-bottom:2px solid #1F5FBF;padding-bottom:.6rem;margin-bottom:1rem}
.ag-doc .ag-subject{font-weight:900;text-align:center;margin:1rem 0}
.ag-doc ol{list-style:decimal;padding-right:1.5rem;margin:.4rem 0 1rem}
.ag-doc li{margin-bottom:.35rem}
.ag-doc .ag-sign{margin-top:1.5rem}
.ag-doc .ag-annex{margin-top:1.75rem;padding-top:1rem;border-top:1px solid #E8DFD2}
.ag-doc .ag-annex h2{font-size:1.05rem;font-weight:900;margin:0 0 .5rem}
.ag-doc .ag-foot{margin-top:1.5rem;font-size:.82rem;color:#6B5A4C;border-top:1px solid #E8DFD2;padding-top:.6rem}
.ag-doc .ag-ph{color:#8A2E22;background:#F7EFEA;border-radius:4px;padding:0 .2rem}
.ag-doc .ag-todo{display:inline-block;color:#1F5FBF;background:#F3EBDD;border:1px dashed #B9A48E;border-radius:6px;padding:.1rem .4rem;font-weight:700}
`;

/** The document body (no page shell): used by the live preview and the delivery page. */
export function agreementBodyHtml(doc: ReturnType<typeof renderAgreement>): string {
  return `<div class="ag-doc">
  <h1>${esc(doc.title)}</h1>
  <div class="ag-head"><span>${doc.from ? `${mark(doc.from)}` : ""}${doc.to ? `<br>${mark(doc.to)}` : ""}</span><span>${doc.date ? `תאריך: ${esc(doc.date)}` : ""}</span></div>
  ${doc.subject ? `<p class="ag-subject">${mark(doc.subject)}</p>` : ""}
  ${doc.paragraphs.map((p) => `<p>${mark(p)}</p>`).join("")}
  ${doc.list?.length ? `<ol>${doc.list.map((l) => `<li>${mark(l)}</li>`).join("")}</ol>` : ""}
  <div class="ag-sign">${doc.signature.map((s) => `<p>${mark(s)}</p>`).join("")}</div>
  ${doc.annex ? `<div class="ag-annex"><h2>${esc(doc.annex.title)}</h2><ol>${doc.annex.items.map((i) => `<li>${mark(i)}</li>`).join("")}</ol></div>` : ""}${(doc.annexes ?? []).map((a) => `<div class="ag-annex"><h2>${esc(a.title)}</h2><ol>${a.items.map((i) => `<li>${mark(i)}</li>`).join("")}</ol></div>`).join("")}
  ${doc.footnote ? `<p class="ag-foot">${esc(doc.footnote)}</p>` : ""}
  <p class="ag-foot">${esc(SAMPLE_NOTE)}</p>
</div>`;
}

/** Full HTML page for the secure delivery link (the worker adds the PDF / Word / language bar). */
export function agreementDocumentHtml(kind: AgreementKind, values: Values): string {
  return documentPageHtml(renderAgreement(kind, values));
}

/** The same page for any rendered document of the section (module B letters use it too). */
export function documentPageHtml(doc: ReturnType<typeof renderAgreement>, extra: { html?: string; css?: string } = {}): string {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(doc.title)}</title>
<style>body{margin:0;background:#F3EBDD}main{max-width:820px;margin:24px auto;background:#fff;border:1px solid #E8DFD2;border-radius:12px;padding:2.2rem 2rem}${AGREEMENT_DOC_CSS}${extra.css ?? ""}@media print{body{background:#fff}main{border:0;margin:0;padding:1.5cm}}</style></head>
<body><main>${agreementBodyHtml(doc)}${extra.html ?? ""}</main></body></html>`;
}

/* ───────────── Server-side input ───────────── */

const MAX_TEXT = 200;
const MAX_TEXTAREA = 2000;

/** Keeps only this document's known fields, trimmed and capped. Missing required fields are listed. */
export function sanitizeAgreementValues(kind: AgreementKind, raw: unknown): { values: Values; missing: string[] } {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const values: Values = {};
  for (const f of formFields(kind)) {
    const r = src[f.name];
    if (typeof r !== "string") continue;
    let s = r.replace(/\u0000/g, "").trim().slice(0, f.type === "textarea" ? MAX_TEXTAREA : MAX_TEXT);
    if (f.type === "select" && !f.options?.some((o) => o.value === s)) s = "";
    if (f.type === "date" && s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) s = "";
    if (s) values[f.name] = s;
  }
  const missing = activeFields(kind, values).filter((f) => f.required && !values[f.name]).map((f) => f.label);
  if (kind === "mou" && !values.niche) missing.push("סוג העסקה");
  return { values, missing: [...new Set(missing)] };
}
