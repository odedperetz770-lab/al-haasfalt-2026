import { generateText, type GenerateEnv } from "./ai-generate";
import { reconcileTicketType } from "./driver-shield-track";
/**
 * Driver Shield (מגן נהג) - Traffic Ticket OCR & Procedural Flaws Analysis Engine (Gemini 1.5 Flash)
 * Step 3 of Al-Haasfalt Master Blueprint.
 *
 * Implements:
 * 1. Multilingual OCR for Israeli traffic tickets (Israel Police vs. Municipalities).
 * 2. Ticket classification: police (Israel Police / מפנ"א) vs municipal (local city council).
 * 3. Extraction of ticket_number, issuing_authority, date_time, location, offense_type, penalty_amount, points, measuring_device, speeds, officer details.
 * 4. Procedural Flaw Detection (calibration records, eye contact continuity, lighting/visibility checks, speed buffer margin errors).
 * 5. Direct Gemini 1.5 Flash on Cloudflare Workers (no localhost 9Router).
 * 6. Zero Typos Rule enforcement.
 */

export interface DriverShieldTicketAnalysis {
  ticket_number: string;
  ticket_type: "police" | "municipal";
  /** False when the read failed or did not classify the ticket - ticket_type is then only a default. */
  ticket_type_confident?: boolean;
  issuing_authority: string;
  incident_date: string;
  incident_time: string;
  incident_location: string;
  offense_type: string;
  penalty_amount: number;
  points_assigned: number;
  measuring_device: string;
  measured_speed?: number;
  allowed_speed?: number;
  officer_name?: string;
  officer_id?: string;
  ticket_description: string;
  procedural_flaws: string[];
}

import { getKnowledgeBrief } from "./knowledge-bases/packs";

const GEMINI_FLASH_MODEL = "gemini-flash-latest"; // gemini-1.5-flash is retired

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
 * Applies Zero Typos Rule to string fields per project specification.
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

export async function processDriverShieldTicket(
  buffer: ArrayBuffer,
  mimeType: string,
  ai: GenerateEnv,
): Promise<DriverShieldTicketAnalysis> {
  const base64Data = arrayBufferToBase64(buffer);

  const systemPrompt = `
את/ה קורא/ת צילום של דוח תנועה או חניה ומחלץ/ת ממנו את הנתונים שכתובים עליו, ל-JSON בלבד. לא עורך דין ולא יועץ משפטי: לא מעריכים, לא מציעים טענות.

STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.

הנחיות סיווג ופענוח:
1. קבע את ticket_type:
   - "police": עבור דו"ח של משטרת ישראל (מפנ"א - גורם מרכזי).
   - "municipal": עבור דו"ח חניה/תנועה עירוני של עירייה/מועצה מקומית (למשל עיריית תל אביב, ירושלים, חיפה).
2. חלץ את הנתונים הבאים ב-JSON:

{
  "ticket_number": "מספר הדו"ח (string)",
  "ticket_type": "police | municipal",
  "issuing_authority": "הרשות המנפיקה (משטרת ישראל / עיריית תל אביב-יפו וכדומה)",
  "incident_date": "תאריך האירוע (YYYY-MM-DD)",
  "incident_time": "שעת האירוע (HH:MM)",
  "incident_location": "מיקום מדויק (רחוב, כביש, קילומטר, עיר)",
  "offense_type": "מהות העבירה הרשמית",
  "penalty_amount": 750 (סכום הקנס במספר בלבד),
  "points_assigned": 8 (מספר נקודות התעבורה במספר בלבד),
  "measuring_device": "מכשיר מדידה (ממל"ז / דבורה / א3 / ללא)",
  "measured_speed": 124 (מהירות שנמדדה - אופציונלי),
  "allowed_speed": 90 (מהירות מותרת - אופציונלי),
  "officer_name": "שם השוטר/הפקח",
  "officer_id": "מספר אישי/מספר פקח",
  "ticket_description": "תיאור הנסיבות כפי שנכתב בדו"ח",
  "procedural_flaws": [
    "רק שדה שחסר או לא קריא בדוח עצמו, למשל: אין מספר פקח, אין שעה, שם הרחוב לא קריא. בלי השערות ובלי טענות."
  ]
}

הקפד להשתמש במונחים מדויקים בעברית. מה שלא כתוב בדוח — השאר ריק.
`;

  let jsonText = "";

  // Claude or Gemini, whichever is configured (generateText routes it).
  try {
    const result = await generateText(ai, "ticket_ocr", {
      prompt: systemPrompt,
      json: true,
      maxTokens: 2000,
      attachments: [{ mimeType, data: base64Data, filename: "ticket" }],
    });
    jsonText = result.text;
  } catch (e) {
    console.warn("[driver-shield-ocr] ticket reading failed:", e);
  }

  let parsed: Partial<DriverShieldTicketAnalysis> = {};
  if (jsonText) {
    try {
      const cleanJson = jsonText.replace(/```json/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(cleanJson);
    } catch (_e) {
      console.warn("[driver-shield-ocr] Failed to parse JSON response:", jsonText);
    }
  }

  const readType = reconcileTicketType(parsed.ticket_type, parsed.issuing_authority);
  const ticketType = readType === "municipal" ? "municipal" : "police";

  return {
    ticket_number: applyZeroTyposRule(parsed.ticket_number || ""),
    ticket_type: ticketType,
    ticket_type_confident: readType !== undefined,
    issuing_authority: applyZeroTyposRule(parsed.issuing_authority || (ticketType === "police" ? "משטרת ישראל" : "עירייה")),
    // Never invented: what the ticket did not show stays marked for the customer to complete.
    incident_date: parsed.incident_date || "[תאריך העבירה — להשלים מהדוח]",
    incident_time: parsed.incident_time || "",
    incident_location: applyZeroTyposRule(parsed.incident_location || "[מיקום העבירה — להשלים מהדוח]"),
    offense_type: applyZeroTyposRule(parsed.offense_type || "[העבירה כפי שמופיעה בדוח — להשלים]"),
    penalty_amount: typeof parsed.penalty_amount === "number" ? parsed.penalty_amount : 0,
    points_assigned: typeof parsed.points_assigned === "number" ? parsed.points_assigned : 0,
    measuring_device: parsed.measuring_device || "ללא",
    measured_speed: parsed.measured_speed,
    allowed_speed: parsed.allowed_speed,
    officer_name: parsed.officer_name ? applyZeroTyposRule(parsed.officer_name) : undefined,
    officer_id: parsed.officer_id,
    ticket_description: applyZeroTyposRule(parsed.ticket_description || "דו\"ח תנועה שהועלה למערכת מגן נהג"),
    procedural_flaws: Array.isArray(parsed.procedural_flaws)
      ? parsed.procedural_flaws.map(applyZeroTyposRule).filter(Boolean)
      : [],
  };
}
