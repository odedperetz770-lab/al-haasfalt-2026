/**
 * LEGAL TECH AI Division - Core Types
 * Central type definitions for the Legal-Tech architecture
 */

export type LegalTechArm =
  | "flagship"              // זרוע 1: שירותי דגל (מגיעים מוכנים, תביעות קטנות, מגן נהג, חוזים)
  | "execution_debtor"       // זרוע 2: הוצאה לפועל - חייבים (טופס 214, משכורת, רכב, איחוד)
  | "execution_creditor"     // זרוע 3: הוצאה לפועל - זוכים (פס"ד, שיקים חוזרים ושטרות)
  | "labor_law"             // זרוע 4: דיני עבודה (פיצויים, הלנת שכר, מכתב התראה)
  | "real_estate"           // זרוע 5: מקרקעין ושכירות (פינוי מושכר מהיר, השבת פיקדון)
  | "consumer_rights"       // זרוע 6: צרכנות ותקשורת (ספאם ס' 30א, מכר מרחוק)
  | "fines_center";         // זרוע 7: המרכז לגביית קנסות (פריסה, הפחתת פיגורים)

export type LegalTechCaseType =
  // זרוע 1
  | "small_claim"
  | "statement_of_defense"
  | "driver_shield"
  | "contract_check"
  | "goready"
  // זרוע 2
  | "cancel_bank_seizure"
  | "salary_seizure_relief"
  | "vehicle_license_restriction"
  | "payment_order_consolidation"
  // זרוע 3
  | "open_judgment_case"
  | "bounced_checks_notes"
  // זרוע 4
  | "severance_and_constructive_dismissal"
  | "wage_delay_and_overtime"
  | "employer_warning_letter"
  // זרוע 5
  | "fast_tenant_eviction"
  | "deposit_refund_demand"
  // זרוע 6
  | "spam_law_claims"
  | "distance_selling_cancellation"
  // זרוע 7
  | "fine_reduction_and_installments";

export type LegalTechCaseStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PAYMENT_PENDING"
  | "PAID"
  | "PROCESSING"
  | "REVIEW_REQUIRED"
  | "READY"
  | "DELIVERED"
  | "CLOSED"
  | "ARCHIVED";

export type ConfidenceTier = "high" | "medium" | "low";

export interface ConfidenceAssessment {
  score: number; // 0.0 - 1.0
  tier: ConfidenceTier;
  reasons: string[];
}

export interface LegalRiskEvaluation {
  requires_lawyer_review: boolean;
  riskScore: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  riskFactors: string[];
  statutoryWarnings: string[];
}

/**
 * Model interfaces mapping 1:1 with D1 lt_* tables
 */
export interface LtCase {
  id: string;
  case_type: LegalTechCaseType;
  service_slug?: string;
  user_id?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_id_number?: string;
  status: LegalTechCaseStatus;
  claim_amount?: number;
  court_name?: string;
  summary?: string;
  intake_data?: string; // JSON string
  metadata?: string;    // JSON string
  access_token?: string;
  access_token_expires_at?: string;
  disclaimer_accepted_at?: string;
  privacy_accepted_at?: string;
  terms_accepted_at?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface LtCaseAnswer {
  id: string;
  case_id: string;
  step_key: string;
  question_key: string;
  answer_value?: string;
  answer_type: "string" | "number" | "boolean" | "date" | "json";
  confidence?: number;
  is_verified: number; // 0 | 1
  created_at: string;
  updated_at: string;
}

export interface LtOcrArtifact {
  id: string;
  case_id: string;
  r2_key: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  file_sha256?: string;
  page_count: number;
  ocr_provider?: string;
  ocr_status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "SKIPPED";
  error_message?: string;
  raw_ocr_response?: string;
  created_at: string;
  updated_at: string;
}

export interface LtOcrExtraction {
  id: string;
  artifact_id: string;
  case_id: string;
  page_number?: number;
  extraction_type: string;
  entity_label?: string;
  extracted_text: string;
  normalized_value?: string;
  confidence?: number;
  bounding_box?: string;
  is_flagged: number; // 0 | 1
  flag_reason?: string;
  created_at: string;
}

export interface LtCasePayment {
  id: string;
  case_id: string;
  order_id?: string;
  payment_method: "paypal" | "credit_card" | "bypass" | "morning";
  amount: number;
  currency: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED" | "CANCELLED";
  payer_email?: string;
  payer_name?: string;
  transaction_id?: string;
  morning_invoice_id?: string;
  morning_doc_url?: string;
  raw_payment_response?: string;
  paid_at?: string;
  created_at: string;
  updated_at: string;
}

export interface LtDocument {
  id: string;
  case_id: string;
  document_type: string;
  title: string;
  r2_key?: string;
  file_format: "pdf" | "docx" | "html" | "json";
  file_size?: number;
  html_content?: string;
  version: number;
  is_final: number; // 0 | 1
  download_count: number;
  last_downloaded_at?: string;
  disclaimer_version: string;
  created_at: string;
  updated_at: string;
}

export interface LtAuditEvent {
  id: string;
  case_id?: string;
  actor_type: "user" | "admin" | "system" | "ai_engine" | "ocr_worker";
  actor_id?: string;
  ip_address?: string;
  user_agent?: string;
  event_type: string;
  event_payload?: string;
  created_at: string;
}

export interface LtRateLimit {
  id: string;
  identifier: string;
  action_type: string;
  request_count: number;
  window_start: string;
  window_end: string;
  blocked_until?: string;
  created_at: string;
  updated_at: string;
}

/**
 * GovID & Self-Representation Checklist Types
 */
export interface ChecklistStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  actionUrl?: string;
  actionLabel?: string;
  isRequired: boolean;
  requiredAttachments?: string[];
  practicalTips?: string[];
}

export interface GovIdPortalGuide {
  portalName: "נט המשפט" | "כלים שלובים (הוצל״פ)" | "המרכז לגביית קנסות" | "משרד העבודה";
  portalUrl: string;
  loginMethod: "GovID הזדהות לאומית" | "כרטיס חכם";
  filingFeeIls: number | "לפי אגרה" | 0;
  steps: ChecklistStep[];
}
