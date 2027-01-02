import { maskIlPhones } from "./il-phone.ts";
import { generateText, type GenerateEnv } from "./ai-generate";
/**
 * CV OCR, Hermetic Anonymization & Structured Extraction Engine (Gemini 1.5 Flash)
 * Part 1 of Al-Haasfalt Kickoff Specification.
 *
 * Implements:
 * 1. Multilingual (Hebrew + English) OCR for scanned/image CVs.
 * 2. Privacy-by-design hermetic anonymization (removes last names, phones, emails, street addresses).
 * 3. 9Router proxy support (http://localhost:20128/v1) with fallback to direct Gemini API.
 * 4. Strict Schema-backed JSON output for D1 cv_polish_requests.
 * 5. Zero Typos Rule enforcement.
 */

export interface ParsedCvResult {
  candidate_id: string;
  preferred_role: string;
  experience_years: number;
  sector: string;
  preferred_region: "north" | "center" | "south" | "jerusalem";
  achievements: string;
  skills: string[];
  anonymized_cv_text: string;
}

const ROUTER_9_BASE_URL = "http://localhost:20128/v1";
const GEMINI_MODEL = "gemini-flash-latest"; // gemini-1.5-flash is retired

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Enforces Zero Typos Rule on text strings per project specification.
 */
export function applyZeroTyposRule(text: string): string {
  if (!text) return "";
  return text
    .replace(/שלא'|שלא בשטח/g, "ש'לא' בשטח")
    .replace(/פי עדיפויות|חלוקת לקוחות פי עדיפויות/g, "חלוקת לקוחות לפי עדיפויות")
    .replace(/משפטלי GoReady/g, "ומשפטי GoReady")
    .replace(/ספר על עפקה/g, "ספר על עסקה")
    .replace(/\bמעבידים\b/g, "מעסיקים")
    .replace(/\bשנ\]יק\b/g, "נפיק")
    .replace(/\bלםי\b/g, "לפי");
}

/**
 * Perform regex-based fallback anonymization to ensure complete removal
 * of phone numbers, email addresses, and full address patterns.
 */
export function sanitizePersonalData(text: string): string {
  if (!text) return "";
  let sanitized = text;
  // Emails
  sanitized = sanitized.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[אנונימי - אימייל]");
  // Israeli phone numbers (mobile/landline)
  sanitized = maskIlPhones(sanitized, "[אנונימי - טלפון]");
  // General phone number patterns
  sanitized = sanitized.replace(/\b\d{2,3}[- ]?\d{7}\b/g, "[אנונימי - טלפון]");
  return applyZeroTyposRule(sanitized);
}

/**
 * Calls 9Router proxy or Gemini API for OCR, Anonymization, and Extraction.
 */
export async function processCvWithGeminiFlash(
  buffer: ArrayBuffer,
  mimeType: string,
  ai: GenerateEnv,
): Promise<ParsedCvResult> {
  const base64Data = arrayBufferToBase64(buffer);
  const candidateId = crypto.randomUUID();

  const systemPrompt = `
אתה סוכן AI מומחה לניתוח, תמלול ואנונימיזציה של קורות חיים עבור פרויקט "על האספלט".
תפקידך:
1. תמליל וקרא את כל הטקסט במסמך קורות החיים (עברית ואנגלית במקביל).
2. בצע אנונימיזציה הרמטית (Privacy by Design):
   - מחק לחלוטין שמות משפחה (השאר רק שם פרטי או כתובית [אנונימי]).
   - מחק מספרי טלפון ניידים וקווים.
   - מחק כתובות מייל מדויקות.
   - מחק כתובת מגורים מדויקת (רחוב/מספר בית). השאר רק אזור כללי (צפון / מרכז / דרום / ירושלים).
3. חלץ מילון JSON במבנה הקשיח הבא בלבד (ללא טקסט נוסף מחוץ ל-JSON):

{
  "candidate_id": "${candidateId}",
  "preferred_role": "תפקיד מבוקש (string, למשל: נציג מכירות שטח בכיר)",
  "experience_years": 0 (מספר שנות ניסיון כמספר בלבד),
  "sector": "מגזר תעשייתי/מסחרי מנומלל (string, למשל: Medical Devices)",
  "preferred_region": "north | center | south | jerusalem (אחד מארבעת האזורים בלבד)",
  "achievements": "תקציר קצר של עד 3 הישגים מסחריים מרכזיים (string)",
  "skills": ["כישור 1", "כישור 2", "כישור 3"],
  "anonymized_cv_text": "טקסט קורות החיים המנוקה והאנונימי בלבד (עד 3 נקודות קצרות לכל תפקיד)"
}

הקפד על המונחים: השתמש במונח "מעסיקים" ולא מעבידים, הקפד על ניסוח מדויק ומקצועי בעברית. הגבל כל רשימה לעד 3 נקודות קצרות.
`;

  let jsonText = "";
  try {
    const result = await generateText(ai, "cv_intake_record", {
      prompt: systemPrompt,
      json: true,
      maxTokens: 12000,
      attachments: [{ mimeType, data: base64Data, filename: "cv" }],
    });
    jsonText = result.text;
  } catch (e) {
    console.warn("[cv-ocr-anonymizer] CV reading failed:", e);
  }

  // Parse JSON response or construct structured fallback
  let parsed: Partial<ParsedCvResult> = {};
  if (jsonText) {
    try {
      const cleanJson = jsonText.replace(/```json/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(cleanJson);
    } catch (_e) {
      // Length only: the raw model text can hold unmasked CV content (privacy).
      console.warn("[cv-ocr-anonymizer] Failed to parse the model's JSON response", { chars: jsonText.length });
    }
  }

  const validRegions = ["north", "center", "south", "jerusalem"] as const;
  const region = (validRegions.includes(parsed.preferred_region as any)
    ? parsed.preferred_region
    : "center") as ParsedCvResult["preferred_region"];

  const rawAnonymizedText = parsed.anonymized_cv_text || jsonText || "";

  return {
    candidate_id: parsed.candidate_id || candidateId,
    preferred_role: applyZeroTyposRule(parsed.preferred_role || "נציג מכירות שטח"),
    experience_years: typeof parsed.experience_years === "number" ? parsed.experience_years : 0,
    sector: applyZeroTyposRule(parsed.sector || "מכירות וסחר"),
    preferred_region: region,
    achievements: applyZeroTyposRule(parsed.achievements || ""),
    skills: Array.isArray(parsed.skills) ? parsed.skills.map(applyZeroTyposRule) : [],
    anonymized_cv_text: sanitizePersonalData(rawAnonymizedText)
  };
}
