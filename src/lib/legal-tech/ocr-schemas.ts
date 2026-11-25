/**
 * LEGAL TECH AI Division - 14 Zod Document Normalization Schemas
 * Standardized data extraction contracts for court documents, evidence, and filings.
 */

import { z } from "zod";

// ============================================================================
// 1. תלוש שכר (Salary Slip)
// ============================================================================
export const SalarySlipSchema = z.object({
  employee_name: z.string().describe("שם העובד"),
  employee_id_number: z.string().describe("מספר תעודת זהות של העובד"),
  employer_name: z.string().describe("שם המעסיק"),
  employer_id: z.string().describe("ח.פ. או מספר תיק ניכויים של המעסיק"),
  pay_period: z.string().describe("חודש ושנת השכר בפורמט YYYY-MM"),
  base_salary: z.number().describe("שכר יסוד"),
  gross_salary: z.number().describe("שכר ברוטו לתשלום"),
  net_salary: z.number().describe("שכר נטו בפועל"),
  overtime_hours: z.number().optional().default(0).describe("שעות נוספות"),
  overtime_pay: z.number().optional().default(0).describe("תשלום עבור שעות נוספות"),
  travel_allowance: z.number().optional().default(0).describe("דמי נסיעות"),
  pension_employee_deduction: z.number().optional().default(0).describe("ניכוי פנסיה חלק עובד"),
  pension_employer_contribution: z.number().optional().default(0).describe("הפרשת פנסיה חלק מעסיק"),
  severance_accrual: z.number().optional().default(0).describe("הפרשת פיצויים לפי סעיף 14"),
  accumulated_vacation_days: z.number().optional().default(0).describe("יתרת ימי חופשה"),
  accumulated_sick_days: z.number().optional().default(0).describe("יתרת ימי מחלה"),
});
export type SalarySlip = z.infer<typeof SalarySlipSchema>;

// ============================================================================
// 2. דף חשבון בנק (Bank Statement)
// ============================================================================
export const BankStatementSchema = z.object({
  bank_name: z.string().describe("שם הבנק"),
  branch_number: z.string().describe("מספר סניף"),
  account_number: z.string().describe("מספר חשבון"),
  account_holder_name: z.string().describe("שם בעל החשבון"),
  statement_date_start: z.string().optional().describe("תאריך תחילת תקופת החשבון"),
  statement_date_end: z.string().describe("תאריך סיום תקופת החשבון"),
  closing_balance: z.number().describe("יתרה נוכחית / סגירה"),
  credit_limit: z.number().optional().default(0).describe("מסגרת אשראי מאושרת"),
  has_active_seizures: z.boolean().default(false).describe("האם קיימים עיקולים פעילים בחשבון"),
  seizure_details: z.array(z.object({
    seizing_authority: z.string().describe("הגורם המעקל (הוצל״פ, עירייה, מרכז גבייה)"),
    amount: z.number().describe("סכום העיקול"),
    file_number: z.string().optional().describe("מספר תיק מעקל"),
  })).optional().default([]),
});
export type BankStatement = z.infer<typeof BankStatementSchema>;

// ============================================================================
// 3. צו עיקול הוצל״פ / טופס 214 (Execution Seizure Order)
// ============================================================================
export const ExecutionSeizureOrderSchema = z.object({
  execution_case_number: z.string().describe("מספר תיק הוצאה לפועל"),
  execution_office: z.string().describe("לשכת ההוצאה לפועל (למשל תל אביב, חיפה)"),
  debtor_name: z.string().describe("שם החייב"),
  debtor_id_number: z.string().describe("מספר ת.ז./ח.פ. של החייב"),
  creditor_name: z.string().describe("שם הזוכה"),
  total_debt_amount: z.number().describe("סך החוב המעודכן בתיק"),
  seizure_date: z.string().describe("תאריך הוצאת הצו או רישום העיקול"),
  targeted_asset: z.enum(["bank_account", "salary", "vehicle", "real_estate", "third_party"]).describe("הנכס המעוקל"),
  third_party_name: z.string().optional().describe("שם המחזיק (בנק, מעסיק)"),
  form_code: z.string().optional().default("214").describe("קוד טופס (214 לביטול הליכים)"),
});
export type ExecutionSeizureOrder = z.infer<typeof ExecutionSeizureOrderSchema>;

// ============================================================================
// 4. שיק שחזר / שטר חוב (Bounced Check / Promissory Note)
// ============================================================================
export const BouncedCheckSchema = z.object({
  check_number: z.string().describe("מספר השיק"),
  bank_code: z.string().describe("קוד בנק"),
  branch_code: z.string().describe("קוד סניף"),
  account_number: z.string().describe("מספר חשבון"),
  drawer_name: z.string().describe("שם המושך (בעל החשבון החתום)"),
  drawer_id_number: z.string().optional().describe("מספר ת.ז./ח.פ. של המושך"),
  payee_name: z.string().describe("שם הנפרע (לפקודת מי נרשם)"),
  check_amount: z.number().describe("סכום השיק בשקלים"),
  due_date: z.string().describe("תאריך פירעון הנקוב בשיק"),
  bounce_date: z.string().describe("תאריך החזרת השיק על ידי הבנק"),
  bounce_reason: z.enum([
    "insufficient_funds",    // א.כ.מ (אין כיסוי מספיק)
    "payment_stopped",       // ניתנה הוראת ביטול (נ.ה.ב)
    "signature_irregular",   // חתימה אינה תואמת
    "account_closed",        // חשבון נסגר / מוגבל
    "other"
  ]).describe("סיבת החזרה לפי חותמת הבנק"),
  bank_return_stamp_verified: z.boolean().default(true).describe("האם קיימת חותמת החזרה מקורית"),
});
export type BouncedCheck = z.infer<typeof BouncedCheckSchema>;

// ============================================================================
// 5. פסק דין כספי / פסיקתא (Court Judgment)
// ============================================================================
export const CourtJudgmentSchema = z.object({
  court_name: z.string().describe("שם בית המשפט (למשל שלום ירושלים, אזורי לעבודה ת״א)"),
  case_number: z.string().describe("מספר התיק בבית המשפט (ת״א, סע״ש, ת״ק)"),
  judge_name: z.string().optional().describe("שם השופט/ת או הרשם/ת"),
  judgment_date: z.string().describe("תאריך מתן פסק הדין"),
  plaintiff_name: z.string().describe("שם התובע (הזוכה)"),
  plaintiff_id_number: z.string().describe("ת.ז./ח.פ. של התובע"),
  defendant_name: z.string().describe("שם הנתבע (החייב)"),
  defendant_id_number: z.string().describe("ת.ז./ח.פ. של הנתבע"),
  award_amount_ils: z.number().describe("סכום החיוב הכספי שנפסק"),
  expenses_and_fees_ils: z.number().optional().default(0).describe("הוצאות משפט ושכ״ט שנפסקו"),
  interest_type: z.enum(["statutory_interest", "execution_interest", "none"]).default("execution_interest"),
  is_final_judgment: z.boolean().default(true).describe("האם פסק הדין חלוט (חלף מועד הערעור)"),
});
export type CourtJudgment = z.infer<typeof CourtJudgmentSchema>;

// ============================================================================
// 6. הסכם עבודה (Employment Contract)
// ============================================================================
export const EmploymentContractSchema = z.object({
  employer_name: z.string().describe("שם המעסיק"),
  employer_id_number: z.string().describe("ח.פ. או ע.מ. של המעסיק"),
  employee_name: z.string().describe("שם העובד"),
  employee_id_number: z.string().describe("מספר ת.ז. של העובד"),
  start_date: z.string().describe("מועד תחילת העבודה"),
  job_title: z.string().describe("הגדרת התפקיד"),
  work_location: z.string().optional().describe("אזור גיאוגרפי או שטח פעילות"),
  base_salary: z.number().describe("שכר בסיס חודשי או שעתי"),
  commission_terms: z.string().optional().describe("מנגנון עמלות, בונוסים ויעדים"),
  vehicle_terms: z.string().optional().describe("תנאי רכב צמוד, דלק, שווי שימוש"),
  standard_hours_per_week: z.number().optional().default(42).describe("היקף משרה שבועי"),
  notice_period_days: z.number().optional().default(30).describe("תקופת הודעה מוקדמת מוסכמת"),
  non_compete_clause_present: z.boolean().default(false).describe("קיום תניית אי-תחרות או הגבלת עיסוק"),
});
export type EmploymentContract = z.infer<typeof EmploymentContractSchema>;

// ============================================================================
// 7. הסכם שכירות (Lease Agreement)
// ============================================================================
export const LeaseAgreementSchema = z.object({
  landlord_name: z.string().describe("שם המשכיר"),
  landlord_id_number: z.string().describe("ת.ז./ח.פ. של המשכיר"),
  tenant_name: z.string().describe("שם השוכר"),
  tenant_id_number: z.string().describe("ת.ז./ח.פ. של השוכר"),
  property_address: z.string().describe("כתובת המושכר המלאה"),
  monthly_rent_ils: z.number().describe("דמי שכירות חודשיים בשקלים"),
  lease_start_date: z.string().describe("מועד תחילת השכירות"),
  lease_end_date: z.string().describe("מועד סיום השכירות"),
  security_deposit_amount_ils: z.number().optional().default(0).describe("גובה הפיקדון או שטר הביטחון"),
  security_deposit_type: z.enum(["cash", "promissory_note", "bank_guarantee", "check"]).default("promissory_note"),
  option_period_months: z.number().optional().default(0).describe("תקופת אופציה בחודשים"),
});
export type LeaseAgreement = z.infer<typeof LeaseAgreementSchema>;

// ============================================================================
// 8. מכתב התראה / דרישה (Warning Notice)
// ============================================================================
export const WarningNoticeSchema = z.object({
  sender_name: z.string().describe("שם שולח הדרישה"),
  recipient_name: z.string().describe("שם הנמען"),
  recipient_id_number: z.string().optional().describe("ת.ז./ח.פ. של הנמען"),
  dispatch_date: z.string().describe("תאריך משלוח ההתראה"),
  notice_subject: z.string().describe("נושא המכתב / עילת ההתראה"),
  demand_amount_ils: z.number().optional().describe("סכום הדרישה לתשלום"),
  cure_period_days: z.number().default(7).describe("מספר הימים שניתנו לתיקון ההפרה"),
  delivery_method: z.enum(["registered_mail", "hand_delivery", "email", "whatsapp"]).describe("אופן ההמצאה"),
  tracking_number: z.string().optional().describe("מספר מעקב דואר רשום"),
});
export type WarningNotice = z.infer<typeof WarningNoticeSchema>;

// ============================================================================
// 9. דו״ח תנועה / הודעת קנס עירייה (Traffic Fine)
// ============================================================================
export const TrafficFineSchema = z.object({
  ticket_number: z.string().describe("מספר הדו״ח"),
  issuing_authority: z.string().describe("הגורם המנפיק (משטרת ישראל / עיריית ת״א וכו׳)"),
  incident_date: z.string().describe("תאריך ביצוע העבירה"),
  incident_time: z.string().describe("שעת ביצוע העבירה"),
  location: z.string().describe("מקום העבירה המדויק"),
  vehicle_plate_number: z.string().describe("מספר רישוי הרכב"),
  offense_code: z.string().describe("סמל הסעיף או קוד העבירה"),
  offense_description: z.string().describe("תיאור נסיבות העבירה בדו״ח"),
  fine_amount_ils: z.number().describe("סכום הקנס המקורי"),
  points: z.number().default(0).describe("מספר נקודות משרד התחבורה"),
  officer_name: z.string().optional().describe("שם השוטר או הפקח"),
  officer_id: z.string().optional().describe("מספר אישי של השוטר"),
});
export type TrafficFine = z.infer<typeof TrafficFineSchema>;

// ============================================================================
// 10. דרישת חוב המרכז לגביית קנסות (Fines Center Debt)
// ============================================================================
export const FinesCenterDebtSchema = z.object({
  fines_center_case_number: z.string().describe("מספר תיק במרכז לגביית קנסות"),
  debtor_id_number: z.string().describe("מספר זהות החייב"),
  debtor_name: z.string().describe("שם החייב"),
  original_fine_amount_ils: z.number().describe("סכום הקנס המקורי (הקרן)"),
  arrears_surcharge_ils: z.number().describe("סך תוספות הפיגורים שנצברו"),
  total_balance_due_ils: z.number().describe("יתרת החוב הכוללת לתשלום"),
  fine_origin: z.string().describe("מקור החוב (קנס תעבורה, קנס קורונה, בית משפט, משרד ממשלתי)"),
  issue_date: z.string().describe("תאריך הפקת הדרישה"),
});
export type FinesCenterDebt = z.infer<typeof FinesCenterDebtSchema>;

// ============================================================================
// 11. צילום הודעת ספאם - סעיף 30א (Spam Message)
// ============================================================================
export const SpamMessageSchema = z.object({
  sender_identifier: z.string().describe("מספר טלפון השולח או שם המותג המזהה"),
  recipient_phone_or_email: z.string().describe("פרטי יעד ההודעה"),
  message_timestamp: z.string().describe("מועד קבלת ההודעה המדויק"),
  message_content: z.string().describe("תוכן ההודעה המילולי המלא"),
  has_advertisement_word: z.boolean().describe("האם כוללת את המילה 'פרסומת' לפי החוק"),
  has_removal_mechanism: z.boolean().describe("האם כוללת דרך ברורה להסרה ללא עלות"),
  removal_instruction_text: z.string().optional().describe("נוסח הוראות ההסרה בהודעה"),
  message_category: z.enum(["loans", "real_estate", "sales_promo", "gambling", "crypto", "other"]),
  count_of_messages: z.number().default(1).describe("כמות ההודעות שהתקבלו מאותו מפרסם"),
});
export type SpamMessage = z.infer<typeof SpamMessageSchema>;

// ============================================================================
// 12. חשבונית וטופס גילוי מכר מרחוק (Distance Sales Invoice)
// ============================================================================
export const DistanceSalesInvoiceSchema = z.object({
  business_name: z.string().describe("שם בית העסק"),
  business_id_number: z.string().describe("ח.פ. או עוסק מורשה של העסק"),
  transaction_date: z.string().describe("מועד ביצוע העסקה"),
  delivery_date: z.string().optional().describe("מועד קבלת המוצר או השירות בפועל"),
  product_description: z.string().describe("פירוט המוצרים או השירותים שנרכשו"),
  total_paid_ils: z.number().describe("סך התשלום שנגבה"),
  cancellation_policy_provided: z.boolean().default(false).describe("האם נמסר טופס גילוי עם פרטי ביטול"),
  cancellation_request_date: z.string().optional().describe("מועד הודעת הביטול מצד הצרכן"),
  refund_demanded_ils: z.number().describe("סכום ההחזר הנדרש"),
});
export type DistanceSalesInvoice = z.infer<typeof DistanceSalesInvoiceSchema>;

// ============================================================================
// 13. תעודת זהות וספח (Identity Document)
// ============================================================================
export const IdentityDocumentSchema = z.object({
  id_number: z.string().describe("מספר תעודת זהות (9 ספרות כולל ביקורת)"),
  full_name: z.string().describe("שם מלא"),
  first_name: z.string().describe("שם פרטי"),
  last_name: z.string().describe("שם משפחה"),
  birth_date: z.string().describe("תאריך לידה"),
  issue_date: z.string().optional().describe("תאריך הנפקת התעודה"),
  citizenship: z.string().default("אזרחות ישראלית"),
  marital_status: z.string().optional().describe("מצב אישי"),
  address_street: z.string().optional().describe("כתובת רשומה - רחוב ומספר"),
  address_city: z.string().describe("כתובת רשומה - יישוב"),
  spouse_name: z.string().optional().describe("שם בן/בת הזוג מהספח"),
  children_count: z.number().optional().default(0).describe("מספר ילדים רשומים בספח"),
});
export type IdentityDocument = z.infer<typeof IdentityDocumentSchema>;

// ============================================================================
// 14. אישור מסירה / הודעת פינוי מושכר (Eviction Notice Proof)
// ============================================================================
export const EvictionNoticeProofSchema = z.object({
  delivery_date: z.string().describe("תאריך ביצוע ההמצאה"),
  delivery_recipient_name: z.string().describe("שם מקבל המסירה"),
  delivery_address: z.string().describe("כתובת בה בוצעה המסירה"),
  deliverer_name: z.string().describe("שם המוסר"),
  delivery_status: z.enum([
    "delivered_personally",   // נמסר לידי הנמען
    "refused_to_sign",       // סירב לקבל או לחתום
    "attached_to_door",      // הודבק על הדלת לאחר 3 ביקורים
    "registered_mail_signed" // חתימת אישור מסירה בדואר
  ]).describe("אופן המסירה"),
  confirmation_witness: z.string().optional().describe("פרטי עד לביצוע המסירה"),
});
export type EvictionNoticeProof = z.infer<typeof EvictionNoticeProofSchema>;

// ============================================================================
// ריכוז סכמות וממפה סוגי מסמכים (Schema Registry)
// ============================================================================
export const LegalArtifactSchemaMap = {
  salary_slip: SalarySlipSchema,
  bank_statement: BankStatementSchema,
  execution_seizure: ExecutionSeizureOrderSchema,
  bounced_check: BouncedCheckSchema,
  court_judgment: CourtJudgmentSchema,
  employment_contract: EmploymentContractSchema,
  lease_agreement: LeaseAgreementSchema,
  warning_notice: WarningNoticeSchema,
  traffic_fine: TrafficFineSchema,
  fines_center_debt: FinesCenterDebtSchema,
  spam_message: SpamMessageSchema,
  distance_sales: DistanceSalesInvoiceSchema,
  identity_document: IdentityDocumentSchema,
  eviction_notice_proof: EvictionNoticeProofSchema,
} as const;

export type LegalArtifactType = keyof typeof LegalArtifactSchemaMap;
