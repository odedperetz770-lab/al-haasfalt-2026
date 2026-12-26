/**
 * How a service request looks in the customer's personal area: a Hebrew
 * service name, a colored status badge and a 3-step progress position
 * (received -> in progress -> sent).
 */

export type StatusTone = "amber" | "blue" | "green" | "slate";

export interface RequestView {
  service: string;
  label: string;
  tone: StatusTone;
  /** 1 = received, 2 = in progress, 3 = sent. */
  step: 1 | 2 | 3;
}

const SERVICE_NAMES: Record<string, string> = {
  cv_polish: "קורות חיים לסוכני שטח",
  cv_executive: "קורות חיים לבכירים",
  cv_custom: "קורות חיים מותאמים למשרה",
  cv_custom_bilingual: "קורות חיים מותאמים למשרה (עברית + English)",
  contract_check: "בדיקת חוזה לפני חתימה",
  before_sign: "בדיקת חוזה לפני חתימה",
  contract_generation: "חוזה לסוכן",
  doc_document: "כל מסמך ומסמך",
  right_timing: "בצומת החלטות",
  goready: "מגיעים מוכנים — תמונת מצב לפני דיון",
  driver_shield: "מגן נהג",
  driver_shield_analysis: "מגן נהג",
  interview_prep: "הכנה לראיון שטח",
  candidate_screening: "סינון מועמדים",
  candidate_video_interview: "ראיון וידאו למועמד",
  match_candidate: "MATCH — פרופיל מועמד",
  match_employer: "MATCH — משרה",
  database_access_payment: "מאגר לקוחות B2B",
  small_claim: "תביעה קטנה",
  statement_of_defense: "כתב הגנה",
  demand_letter: "מכתב התראה",
  lecture_inquiry: "פנייה להרצאה",
  consulting_inquiry: "פנייה לייעוץ",
  circle_inquiry: "פנייה למעגל",
  evening_meet_booking: "מפגש ערב",
};

/** Internal rows that are not a customer's service request. */
const HIDDEN_TYPES = new Set(["customer_account", "crm_contact"]);

export function isCustomerVisible(serviceType: string, status: string): boolean {
  return !HIDDEN_TYPES.has(serviceType) && status !== "SHOTEF_30_DEMAND";
}

export function serviceName(serviceType: string): string {
  if (SERVICE_NAMES[serviceType]) return SERVICE_NAMES[serviceType];
  // Older rows store a Hebrew label like "שפצור קורות חיים (cv-polish)".
  const hebrew = serviceType.replace(/\s*\([^)]*\)\s*$/, "").trim();
  return hebrew || "שירות";
}

export function requestView(serviceType: string, status: string, deliveredAt?: string | null): RequestView {
  const service = serviceName(serviceType);
  const s = (status || "").toUpperCase();
  if (deliveredAt || s === "COMPLETED") return { service, label: "המסמך הופק ונשלח", tone: "green", step: 3 };
  if (s === "CLOSED") return { service, label: "סגור", tone: "slate", step: 3 };
  if (s === "AWAITING_PAYMENT") return { service, label: "ממתין לתשלום", tone: "amber", step: 1 };
  if (s === "WAITING_FOR_CLIENT") return { service, label: "ממתין לפרטים ממך", tone: "amber", step: 2 };
  if (["PAID", "IN_REVIEW", "IN_PROGRESS", "ANALYZED", "ACTIVE", "CONFIRMED"].includes(s)) {
    return { service, label: "בטיפול", tone: "blue", step: 2 };
  }
  return { service, label: "התקבל — ממתין לבדיקה", tone: "amber", step: 1 };
}
