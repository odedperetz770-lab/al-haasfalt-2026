/**
 * Fictional inputs for the document previews (/doc-preview/*). Every name,
 * ID, address, amount and company is invented; each preview is produced by
 * the same generator the paid order uses, so the customer sees the real
 * structure of what they will receive.
 */
import { processSmallClaimOrDefense } from "../lib/legal-tech/small-claim-dual-engine";
import { buildLegalDemandLetter, renderLegalDemandLetterHtml, LEGAL_DEMAND_SERVICES, type LegalDemandKind } from "../lib/legal-demand";
import { draftDriverAppealLetter } from "../lib/driver-shield-letter";
import { buildDriverShieldLetterHtml } from "../lib/driver-shield-report";
import { resolveAppealChannels } from "../lib/driver-shield-authorities";
import { generateContractHtml } from "../lib/contract-generation-template";
import type { ContractGenerationRow } from "../lib/contract-generation-db";

const NOW = new Date("2026-10-01T09:00:00Z");

const PLAINTIFF = { name: "דנה לוי (דוגמה)", id_number: "000000018", address: "רחוב הדוגמה 1, חיפה", phone: "050-1234567", email: "dana.sample@example.com" };
const DEFENDANT = { name: "חברת הדוגמה בע״מ", id_number: "510000000", address: "שדרות הדוגמה 10, תל אביב" };

function smallClaim(role: "plaintiff" | "defendant"): string {
  const out = processSmallClaimOrDefense({
    role,
    court_city: "חיפה",
    plaintiff: role === "plaintiff" ? PLAINTIFF : { ...DEFENDANT, name: "חברת הדוגמה בע״מ" },
    defendant: role === "plaintiff" ? DEFENDANT : PLAINTIFF,
    claim_amount_ils: 4800,
    claim_topics: ["אי-אספקת שירות ששולם"],
    factual_chronology: [
      { date: "2026-06-02", event: "הוזמן ושולם מראש שירות התקנה בסך 4,800 ₪.", doc_ref: "נספח 1" },
      { date: "2026-06-20", event: "מועד ההתקנה שסוכם חלף, והשירות לא סופק.", doc_ref: "נספח 2" },
      { date: "2026-07-05", event: "נשלחה דרישה בכתב להשבת הכסף, ללא מענה.", doc_ref: "נספח 3" },
    ],
    allegations_denial:
      role === "defendant"
        ? [
            { clause_num: 3, plaintiff_allegation: "השירות לא סופק במועד.", denial_reason: "השירות סופק במועד שתואם מחדש בהסכמת התובעת, כמפורט בהתכתבות." },
            { clause_num: 5, plaintiff_allegation: "לא ניתן מענה לפנייה.", denial_reason: "ניתן מענה טלפוני וכתוב בתוך שלושה ימי עבודה." },
          ]
        : undefined,
    defense_narrative: role === "defendant" ? "השירות סופק במלואו לאחר תיאום מועד חדש לבקשת התובעת, ואין כל חוב." : undefined,
    requested_remedies: role === "plaintiff" ? ["השבת 4,800 ₪", "הוצאות משפט"] : ["דחיית התביעה", "חיוב התובעת בהוצאות"],
    annexes: [{ title: "קבלה על התשלום" }, { title: "התכתבות עם הנתבעת" }, { title: "מכתב הדרישה" }],
  });
  return out.document_html;
}

function legalDemand(kind: LegalDemandKind): string {
  const service = LEGAL_DEMAND_SERVICES[kind];
  const accounts: Record<LegalDemandKind, string> = {
    worsened_terms: "החל מחודש יולי 2026 הופחתה העמלה החודשית שלי מ-4% ל-2.5% ללא הסכמתי וללא הודעה מוקדמת, בניגוד להסכם ההעסקה.",
    deposit_recovery: "בסיום העבודה החזרתי את רכב החברה במצב תקין, אך הפיקדון בסך 3,000 ₪ שהופקד בתחילת העבודה לא הוחזר עד היום.",
    deal_cancellation: "הזמנתי באתר ריהוט משרדי בסך 2,400 ₪ וביקשתי לבטל את העסקה בתוך 14 יום, לפני האספקה, אך הכסף לא הוחזר.",
  } as Record<LegalDemandKind, string>;
  const letter = buildLegalDemandLetter(
    kind,
    { senderName: "דנה לוי (דוגמה)", senderCity: "חיפה", addresseeName: "חברת הדוגמה בע״מ", addresseeAddress: "שדרות הדוגמה 10, תל אביב", amountIls: kind === "deal_cancellation" ? 2400 : 3000, eventDate: "יולי 2026", clientAccount: accounts[kind], responseDays: 14 },
    [
      { number: 1, originalFilename: "agreement.pdf", mimeType: "application/pdf", noteHe: "ההסכם" },
      { number: 2, originalFilename: "messages.png", mimeType: "image/png", noteHe: "התכתבות" },
    ],
    NOW,
  );
  return renderLegalDemandLetterHtml({ service, letter, caseNumber: "AH-DEMO-0001" });
}

function driverShield(): string {
  const letter = draftDriverAppealLetter({
    name: "דנה לוי (דוגמה)",
    analysis: {
      ticket_number: "00-0000000-0",
      ticket_type: "police",
      issuing_authority: "משטרת ישראל — אגף התנועה",
      incident_date: "2026-09-14",
      incident_time: "08:40",
      incident_location: "כביש 2, סמוך למחלף הדוגמה",
      offense_type: "נסיעה במהירות העולה על המותר",
      penalty_amount: 250,
      points_assigned: 0,
      measuring_device: "מצלמת מהירות",
      measured_speed: 98,
      allowed_speed: 90,
      ticket_description: "נמדדה מהירות של 98 קמ״ש באזור שבו המהירות המותרת 90 קמ״ש.",
      procedural_flaws: ["לא צוין מועד הכיול האחרון של המצלמה"],
    },
    incidentContext: "נסיעה בין לקוחות במסגרת עבודת שטח.",
  });
  return buildDriverShieldLetterHtml({ name: "דנה לוי (דוגמה)", letter, channels: resolveAppealChannels({ ticketType: "police" }), ticketType: "police" });
}

function contract(): string {
  const row: ContractGenerationRow = {
    id: "demo", service_request_id: "demo", customer_id: null, requested_by: "employer",
    contact_name: "דנה לוי (דוגמה)", contact_email: "dana.sample@example.com", contact_phone: "050-1234567",
    employer_name: "חברת הדוגמה בע״מ", employee_name: "אלון כרמלי (דוגמה)", role_title: "סוכן מכירות שטח B2B",
    start_date: "2026-11-01", employment_type: "משרה מלאה", work_hours: "08:00–17:00", work_days: "א׳–ה׳",
    base_salary: "9,500 ₪ ברוטו לחודש", commission_summary: "3% מהמכירות החודשיות מעל יעד של 150,000 ₪",
    vehicle_terms: "רכב חברה לשימוש עבודה ופרטי, עם שווי שימוש לפי דין", benefits_summary: "קרן השתלמות, טלפון נייד",
    vacation_days: 14, notice_period_days: 30, probation_months: 3, non_compete: null, confidentiality: 1,
    additional_terms: null, status: "DRAFT_READY", generated_contract_html: null, admin_notes: null,
    created_at: NOW.toISOString(), updated_at: NOW.toISOString(),
  };
  return generateContractHtml(row);
}

export const DOC_SAMPLES: Record<string, { label: string; render: () => string }> = {
  "small-claim-filing": { label: "כתב תביעה קטנה", render: () => smallClaim("plaintiff") },
  "statement-of-defense": { label: "כתב הגנה בתביעה קטנה", render: () => smallClaim("defendant") },
  "worsened-terms": { label: "מכתב דרישה — הרעת תנאים", render: () => legalDemand("worsened_terms" as LegalDemandKind) },
  "deposit-recovery": { label: "מכתב דרישה — השבת פיקדון", render: () => legalDemand("deposit_recovery" as LegalDemandKind) },
  "deal-cancellation": { label: "הודעת ביטול עסקה", render: () => legalDemand("deal_cancellation" as LegalDemandKind) },
  "driver-shield": { label: "מכתב בקשה לביטול דוח", render: driverShield },
  "contract-construction": { label: "חוזה עבודה לסוכן שטח", render: contract },
};
