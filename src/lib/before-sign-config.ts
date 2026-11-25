// Single source of truth for "לפני שחותמים" (Before You Sign) MVP
// configuration. Mirrors cv-polish-config.ts's role for that service.

export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB - contracts/offer letters run longer than a CV
export const MAX_FILES_PER_REQUEST = 6;
export const ACCEPTED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
];

/**
 * The accepted MIME type for an upload, or "" when it isn't a PDF/DOCX.
 * Phones (Android file pickers, WhatsApp/Drive shares) often hand over an
 * empty or generic type, so the file extension decides when the type is unknown.
 */
export function beforeSignFileType(fileName: string, declaredType: string): string {
  if (ACCEPTED_FILE_TYPES.includes(declaredType)) return declaredType;
  if (declaredType && declaredType !== "application/octet-stream") return "";
  const ext = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  if (ext === "pdf") return "application/pdf";
  if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return "";
}

// This report's own "not legal advice" disclaimer wording version -
// independent of LEGAL.termsVersion (src/consts.ts), which tracks the
// site's general Terms of Service. Bump this string whenever the
// disclaimer copy in before-sign-html.ts's report renderer changes.
export const DISCLAIMER_VERSION = "2026-08-20";

// Exact approved wording - do not paraphrase. Shown on the confirmation
// step of the intake form and as the report's final section.
export const DISCLAIMER_TEXT =
  "השירות נועד לסייע בהבנת הצעת העבודה ותנאי ההעסקה מנקודת מבט מעשית ומקצועית, " +
  "במיוחד בעולם מכירות השטח. השירות אינו ייעוץ משפטי ואינו מחליף בדיקה או ייעוץ של עורך דין.";

export type BeforeSignStatus =
  | "SUBMITTED"
  | "DOCUMENTS_RECEIVED"
  | "IN_REVIEW"
  | "NEEDS_INFO"
  | "REPORT_READY"
  | "DELIVERED"
  | "CLOSED";

export const STATUS_LABELS: Record<BeforeSignStatus, string> = {
  SUBMITTED: "התקבל",
  DOCUMENTS_RECEIVED: "מסמכים התקבלו",
  IN_REVIEW: "בבדיקה",
  NEEDS_INFO: "ממתין למידע נוסף",
  REPORT_READY: "דוח מוכן",
  DELIVERED: "נמסר ללקוח",
  CLOSED: "סגור",
};

export type DocumentType =
  | "EMPLOYMENT_CONTRACT"
  | "JOB_OFFER"
  | "COMMISSION_PLAN"
  | "BENEFITS_APPENDIX"
  | "VEHICLE_AGREEMENT"
  | "OTHER";

export const DOCUMENT_TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
  { value: "EMPLOYMENT_CONTRACT", label: "הסכם העסקה" },
  { value: "JOB_OFFER", label: "הצעת עבודה" },
  { value: "COMMISSION_PLAN", label: "תוכנית עמלות" },
  { value: "BENEFITS_APPENDIX", label: "נספח הטבות" },
  { value: "VEHICLE_AGREEMENT", label: "הסכם רכב" },
  { value: "OTHER", label: "אחר" },
];

export type ReviewSeverity = "INFO" | "CHECK" | "IMPORTANT" | "HIGH_ATTENTION";

// Deliberately non-legal vocabulary - see the migration's own comment.
// Never "illegal"/"invalid"/"לא חוקי" - this system has no authoritative
// legal basis to make that determination.
export const SEVERITY_LABELS: Record<ReviewSeverity, string> = {
  INFO: "למידע",
  CHECK: "כדאי לבדוק",
  IMPORTANT: "חשוב להבהיר",
  HIGH_ATTENTION: "דורש תשומת לב מיוחדת",
};

// Admin-side review taxonomy: 8 named groups covering the field-sales
// concerns this service exists for, per the product brief. Hebrew labels,
// English storage values. `group` drives both admin category grouping and
// the client report's section structure (see SECTION_GROUPS /
// reviewGroupSections in before-sign-html.ts) - it is a config-level
// presentation concern only, never stored on the review item itself
// (before_sign_review_items.category is the only persisted value).
export type ReviewCategoryGroup =
  | "compensation"
  | "collections"
  | "targets"
  | "territory"
  | "vehicle"
  | "expenses"
  | "work_conditions"
  | "employment_terms";

export const REVIEW_CATEGORY_GROUP_LABELS: Record<ReviewCategoryGroup, string> = {
  compensation: "שכר",
  collections: "גביה ועמלות",
  targets: "יעדים",
  territory: "טריטוריה ולקוחות",
  vehicle: "רכב",
  expenses: "הוצאות",
  work_conditions: "תנאי עבודה",
  employment_terms: "תנאי העסקה",
};

export const REVIEW_CATEGORIES: { value: string; label: string; group: ReviewCategoryGroup }[] = [
  // COMPENSATION
  { value: "base_salary", label: "שכר בסיס", group: "compensation" },
  { value: "commission_bonus", label: "עמלות ובונוסים", group: "compensation" },
  { value: "payment_triggers", label: "תנאי תשלום, ספים ותקרות", group: "compensation" },
  // COLLECTIONS
  { value: "collections", label: "עמלה מותנית בגביה", group: "collections" },
  { value: "chargebacks_returns", label: "ביטולים, החזרות וחובות אבודים", group: "collections" },
  { value: "commission_after_leaving", label: "עמלה לאחר סיום העסקה", group: "collections" },
  // TARGETS
  { value: "targets", label: "הגדרת יעדים", group: "targets" },
  { value: "target_changes", label: "שינוי/איפוס יעדים", group: "targets" },
  { value: "probation_targets", label: "יעדים בתקופת ניסיון", group: "targets" },
  // TERRITORY
  { value: "territory", label: "בעלות על טריטוריה", group: "territory" },
  { value: "house_accounts", label: "לקוחות בית / לקוחות משותפים", group: "territory" },
  { value: "role_territory_change", label: "שינוי תפקיד/טריטוריה", group: "territory" },
  // VEHICLE
  { value: "vehicle", label: "רכב חברה", group: "vehicle" },
  { value: "vehicle_costs", label: "דלק, קנסות, אגרות וחניה", group: "vehicle" },
  // EXPENSES
  { value: "expenses", label: "הוצאות שוטפות", group: "expenses" },
  { value: "expense_reimbursement", label: "החזרי הוצאות", group: "expenses" },
  // WORK CONDITIONS
  { value: "work_hours", label: "שעות עבודה ונסיעות", group: "work_conditions" },
  { value: "reporting_crm", label: "דיווח ומערכות CRM", group: "work_conditions" },
  { value: "stock_samples", label: "אחריות על מלאי/דוגמאות", group: "work_conditions" },
  // EMPLOYMENT TERMS
  { value: "probation", label: "תקופת ניסיון", group: "employment_terms" },
  { value: "notice_period", label: "הודעה מוקדמת", group: "employment_terms" },
  { value: "termination", label: "סיום העסקה", group: "employment_terms" },
  { value: "non_compete", label: "אי תחרות / הגבלות", group: "employment_terms" },
  { value: "confidentiality", label: "סודיות", group: "employment_terms" },
  { value: "ip_clauses", label: "קניין רוחני", group: "employment_terms" },
  { value: "benefits", label: "הטבות", group: "employment_terms" },
  { value: "pension_social", label: "פנסיה / תנאים סוציאליים", group: "employment_terms" },
  { value: "vacation_sick_leave", label: "חופשה ומחלה", group: "employment_terms" },
  { value: "personal_liability", label: "אחריות אישית", group: "employment_terms" },
  { value: "unwritten_terms", label: "תנאים שלא נכתבו", group: "employment_terms" },
  { value: "other", label: "אחר", group: "employment_terms" },
];

export function reviewCategoryLabel(value: string): string {
  return REVIEW_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function reviewCategoryGroup(value: string): ReviewCategoryGroup | null {
  return REVIEW_CATEGORIES.find((c) => c.value === value)?.group ?? null;
}

export const OFFER_STAGE_OPTIONS = [
  { value: "verbal_offer", label: "הצעה בעל פה" },
  { value: "written_offer", label: "הצעה בכתב, טרם נחתם הסכם" },
  { value: "contract_received", label: "התקבל הסכם העסקה" },
  { value: "negotiating", label: "במשא ומתן" },
];

export const EMPLOYMENT_TYPE_OPTIONS = [
  { value: "employee", label: "שכיר" },
  { value: "contractor", label: "עצמאי / קבלן" },
  { value: "not_sure", label: "לא בטוח" },
];

// Client report topic sections (report structure §5 of the product brief).
// The report groups the admin's 8 review-category groups into 6 reader-
// facing sections - "Commission Model" reads more naturally to a candidate
// than "Collections", and Vehicle/Expenses/Work-Conditions read better
// combined than as three thin sections. Order here is the order they render
// in on the client report.
export type ReportSectionKey = "compensation" | "commission_model" | "targets" | "territory" | "vehicle_expenses" | "employment_terms";

export const REPORT_SECTIONS: { key: ReportSectionKey; label: string; groups: ReviewCategoryGroup[] }[] = [
  { key: "compensation", label: "שכר", groups: ["compensation"] },
  { key: "commission_model", label: "מבנה העמלות", groups: ["collections"] },
  { key: "targets", label: "יעדים", groups: ["targets"] },
  { key: "territory", label: "טריטוריה ולקוחות", groups: ["territory"] },
  { key: "vehicle_expenses", label: "רכב והוצאות", groups: ["vehicle", "expenses"] },
  { key: "employment_terms", label: "תנאי העסקה", groups: ["work_conditions", "employment_terms"] },
];
