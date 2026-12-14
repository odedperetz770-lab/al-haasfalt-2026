/**
 * Flight Compensation Service (Self-Help Tool)
 * Grounded strictly in the Israeli Aviation Services Law (Compensation and Assistance for Flight Cancellation or Change of Conditions), 5772-2012 ("Tibi Law").
 *
 * Operational boundaries: Pure self-help calculation (fixed statutory rates) and objective form filling
 * into a structured 14-day demand letter or small-claims complaint. No legal representation, no win-rate evaluation.
 */

import { FILE_FOOTER_NOTICE, LEGAL_SHIELD_FOOTER_NOTICE } from "../content/disclaimers";

/** Local HTML escape (tiny on purpose: keeps admin-shell / design tokens out of the client bundle). */
function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export type FlightDistanceBracket = "up_to_2000km" | "up_to_4500km" | "above_4500km";

export type FlightEventType = "cancellation" | "delay_8h" | "early_departure" | "denied_boarding";

export interface DistanceBracketMeta {
  bracket: FlightDistanceBracket;
  labelHe: string;
  statutoryIls: number;
  examplesHe: string;
}

/** Indexed yearly. 2026: 1,530 / 2,450 / 3,670 ₪ (were the 2012-era 1,390 / 2,220 / 3,340 until 5.11.2026). */
export const FLIGHT_DISTANCE_BRACKETS: Record<FlightDistanceBracket, DistanceBracketMeta> = {
  up_to_2000km: {
    bracket: "up_to_2000km",
    labelHe: "טיסה עד 2,000 ק״מ (עד 1,530 ₪ לנוסע, בהתאם לנסיבות)",
    statutoryIls: 1530,
    examplesHe: "לדוגמה: יוון, קפריסין, כרתים, רודוס, בוקרשט, איסטנבול, ורנה, אתונה",
  },
  up_to_4500km: {
    bracket: "up_to_4500km",
    labelHe: "טיסה בין 2,000 ל-4,500 ק״מ (עד 2,450 ₪ לנוסע, בהתאם לנסיבות)",
    statutoryIls: 2450,
    examplesHe: "לדוגמה: רומא, פריז, לונדון, ברלין, אמסטרדם, פראג, מדריד, מילאנו, וינה, טביליסי",
  },
  above_4500km: {
    bracket: "above_4500km",
    labelHe: "טיסה מעל 4,500 ק״מ (עד 3,670 ₪ לנוסע, בהתאם לנסיבות)",
    statutoryIls: 3670,
    examplesHe: "לדוגמה: ניו יורק, מיאמי, לוס אנג'לס, בנגקוק, טוקיו, טורונטו, הודו, דרום אפריקה",
  },
};

export const FLIGHT_EVENT_TYPES: Record<FlightEventType, { labelHe: string; lawSectionHe: string; descHe: string }> = {
  cancellation: {
    labelHe: "ביטול טיסה",
    lawSectionHe: "סעיף 6(א)(3) וסעיף 7 לחוק",
    descHe: "הטיסה בוטלה לחלוטין ללא הודעה של 14 יום מראש או ללא הצעת טיסה חלופית מתאימה.",
  },
  delay_8h: {
    labelHe: "עיכוב של 8 שעות ומעלה (שווה ערך לביטול)",
    lawSectionHe: "סעיף 7 לחוק שירותי תעופה",
    descHe: "הטיסה המריאה באיחור של 8 שעות ומעלה ביחס למועד המקורי הנקוב בכרטיס.",
  },
  early_departure: {
    labelHe: "הקדמת מועד הטיסה",
    lawSectionHe: "סעיף 5א וסעיף 6 לחוק",
    descHe: "חברת התעופה הקדימה את מועד הטיסה בלמעלה מ-5 שעות ללא הודעה של 14 ימים מראש.",
  },
  denied_boarding: {
    labelHe: "סירוב עלייה למטוס (רישום יתר / Overbooking)",
    lawSectionHe: "סעיף 5 לחוק שירותי תעופה",
    descHe: "חברת התעופה סירבה להעלות נוסע בעל כרטיס מאושר עקב רישום יתר או שיקולים מסחריים.",
  },
};

export interface FlightExpenses {
  foodIls?: number;
  hotelIls?: number;
  alternativeTicketIls?: number;
  otherExpensesIls?: number;
}

export interface FlightPassenger {
  fullName: string;
  idNumber: string;
  address: string;
  phone: string;
  email: string;
}

export interface FlightCompensationInput {
  airlineName: string;
  flightNumber: string;
  originAirport: string;
  destinationAirport: string;
  scheduledFlightDate: string;
  eventType: FlightEventType;
  actualDelayHours?: number;
  distanceBracket: FlightDistanceBracket;
  passengersCount: number;
  passenger: FlightPassenger;
  expenses?: FlightExpenses;
  documentType?: "demand_letter" | "small_claim";
  bookingReference?: string;
  freeAccount?: string;
}

import { formatDateIL, todayIL } from "./format-date-il";

export interface FlightCompensationCalculation {
  statutoryPerPassenger: number;
  passengersCount: number;
  totalStatutoryCompensation: number;
  foodExpenses: number;
  hotelExpenses: number;
  alternativeTicketExpenses: number;
  otherExpenses: number;
  totalExpenses: number;
  totalDemandAmount: number;
  distanceBracketMeta: DistanceBracketMeta;
  eventMeta: { labelHe: string; lawSectionHe: string; descHe: string };
}

export interface FlightValidationResult {
  ok: boolean;
  code?: "DELAY_UNDER_8H" | "DELAY_INVALID" | "MISSING_DELAY_HOURS" | "INVALID_PASSENGERS";
  field?: "actualDelayHours" | "passengersCount";
  errorHe?: string;
}

/**
 * Shared client & server validation for flight compensation consistency.
 * Prevents contradictory inputs (e.g., selecting "delay >= 8h" with actualDelayHours = 2).
 */
export function validateFlightCompensationInput(
  input: Partial<FlightCompensationInput>,
  opts?: { requireDelayHours?: boolean },
): FlightValidationResult {
  if (input.passengersCount !== undefined && input.passengersCount !== null && String(input.passengersCount).trim() !== "") {
    const pax = Number(input.passengersCount);
    if (!Number.isFinite(pax) || pax < 1 || pax > 20) {
      return {
        ok: false,
        code: "INVALID_PASSENGERS",
        field: "passengersCount",
        errorHe: "מספר הנוסעים חייב להיות בין 1 ל-20.",
      };
    }
  }

  const eventType = input.eventType ?? "cancellation";
  if (eventType === "delay_8h") {
    const rawDelay = input.actualDelayHours;
    const isEmpty = rawDelay === undefined || rawDelay === null || String(rawDelay).trim() === "";
    if (isEmpty) {
      if (opts?.requireDelayHours) {
        return {
          ok: false,
          code: "MISSING_DELAY_HOURS",
          field: "actualDelayHours",
          errorHe: "נבחרה עילה של עיכוב 8 שעות ומעלה — יש להזין את מספר שעות העיכוב בפועל (8 שעות ומעלה).",
        };
      }
      return { ok: true };
    }
    const hours = Number(rawDelay);
    if (!Number.isFinite(hours) || hours < 0 || hours > 120) {
      return {
        ok: false,
        code: "DELAY_INVALID",
        field: "actualDelayHours",
        errorHe: "ערך שעות העיכוב אינו תקין (יש להזין מספר בין 0 ל-120 שעות).",
      };
    }
    if (hours < 8) {
      return {
        ok: false,
        code: "DELAY_UNDER_8H",
        field: "actualDelayHours",
        errorHe: `סתירה בנתונים שהוזנו: נבחר אירוע של עיכוב 8 שעות ומעלה, אך הוזן עיכוב בפועל של ${hours} שעות. אנא תקנו את מספר שעות העיכוב בפועל (8 שעות ומעלה) או בחרו סוג אירוע אחר המתאים למקרה.`,
      };
    }
  }

  return { ok: true };
}

export function calculateFlightCompensation(input: Partial<FlightCompensationInput>): FlightCompensationCalculation {
  const bracketKey = input.distanceBracket && FLIGHT_DISTANCE_BRACKETS[input.distanceBracket]
    ? input.distanceBracket
    : "up_to_2000km";
  const bracketMeta = FLIGHT_DISTANCE_BRACKETS[bracketKey];
  const statutoryPerPassenger = bracketMeta.statutoryIls;
  const count = Math.max(1, Math.min(20, Math.floor(Number(input.passengersCount) || 1)));
  const totalStatutoryCompensation = statutoryPerPassenger * count;

  const foodExpenses = Math.max(0, Math.round(Number(input.expenses?.foodIls) || 0));
  const hotelExpenses = Math.max(0, Math.round(Number(input.expenses?.hotelIls) || 0));
  const alternativeTicketExpenses = Math.max(0, Math.round(Number(input.expenses?.alternativeTicketIls) || 0));
  const otherExpenses = Math.max(0, Math.round(Number(input.expenses?.otherExpensesIls) || 0));
  const totalExpenses = foodExpenses + hotelExpenses + alternativeTicketExpenses + otherExpenses;
  const totalDemandAmount = totalStatutoryCompensation + totalExpenses;

  const eventKey = input.eventType && FLIGHT_EVENT_TYPES[input.eventType] ? input.eventType : "cancellation";
  const eventMeta = FLIGHT_EVENT_TYPES[eventKey];

  return {
    statutoryPerPassenger,
    passengersCount: count,
    totalStatutoryCompensation,
    foodExpenses,
    hotelExpenses,
    alternativeTicketExpenses,
    otherExpenses,
    totalExpenses,
    totalDemandAmount,
    distanceBracketMeta: bracketMeta,
    eventMeta,
  };
}

export const FLIGHT_COMPENSATION_SYSTEM_PROMPT = `
את/ה עוזר טכנולוגי לחישוב פיצויים ועריכת מכתבי דרישה וכתבי תביעה מכוח חוק שירותי תעופה (פיצוי וסיוע בשל ביטול טיסה או שינוי בתנאיה), התשע"ב-2012 ("חוק טיבי").

STRICT AVIATION STATUTORY BOUNDARIES (SELF-HELP ONLY):
1. Calculate ONLY the fixed statutory compensation according to Israeli Aviation Services Law (1,530 / 2,450 / 3,670 ILS per passenger).
2. Do NOT evaluate legal odds, win probabilities, or case strength assessments (e.g., NEVER say "You have a 100% chance of winning against the airline").
3. Do NOT provide strategic legal advice, tactical litigation recommendations, or independent fault analysis.
4. Map user inputs strictly into a standardized Demand Letter / Small Claim draft with a 14-day payment ultimatum.
5. Emphasize that this is an automated self-help tool, not legal representation and not an attorney-client relationship.
`.trim();

/**
 * Builds the text and HTML for either a formal 14-day Demand Letter or a Small Claim draft.
 */
export function buildFlightDocument(
  input: FlightCompensationInput,
  options?: { isPreview?: boolean }
): {
  title: string;
  subject: string;
  text: string;
  htmlContent: string;
  calculation: FlightCompensationCalculation;
} {
  const validation = validateFlightCompensationInput(input, { requireDelayHours: true });
  if (!validation.ok) {
    throw new Error(validation.errorHe || "נתונים סותרים בבקשת פיצוי הטיסה.");
  }
  const calc = calculateFlightCompensation(input);
  const isPreview = Boolean(options?.isPreview);
  const docType = input.documentType === "small_claim" ? "small_claim" : "demand_letter";
  const dateStr = todayIL();

  const p = {
    fullName: input.passenger?.fullName?.trim() || "[להשלים: שם מלא]",
    idNumber: input.passenger?.idNumber?.trim() || "[להשלים: ת.ז.]",
    address: input.passenger?.address?.trim() || "[להשלים: כתובת]",
    phone: input.passenger?.phone?.trim() || "[להשלים: טלפון]",
    email: input.passenger?.email?.trim() || "[להשלים: דוא״ל]",
  };

  const airlineClean = input.airlineName?.trim();
  const airlineDisplay = airlineClean
    ? (airlineClean.startsWith("חברת") ? airlineClean : `חברת ${airlineClean}`)
    : "[להשלים: שם חברת התעופה]";
  const flightNum = input.flightNumber?.trim() || "[להשלים: מספר טיסה]";
  const originDisp = input.originAirport?.trim() || "[להשלים: מוצא]";
  const destDisp = input.destinationAirport?.trim() || "[להשלים: יעד]";
  const flightDateDisp = formatDateIL(input.scheduledFlightDate) || "[להשלים: תאריך טיסה]";
  const passengersPhrase = calc.passengersCount === 1 ? "נוסע אחד" : `${calc.passengersCount} נוסעים`;

  const bookingRefLine = input.bookingReference ? ` (מספר הזמנה / PNR: ${input.bookingReference})` : "";
  const flightDesc = `טיסה מספר ${flightNum} של ${airlineDisplay} מ${originDisp} ל${destDisp}, מועד מקורי מתוכנן: ${flightDateDisp}${bookingRefLine}`;

  if (docType === "demand_letter") {
    const title = "מכתב התראה ודרישת תשלום פיצוי לפי חוק שירותי תעופה";
    const subject = `התראה ודרישה לתשלום פיצוי סטטוטורי והחזר הוצאות מכוח חוק שירותי תעופה, התשע״ב-2012 — ${flightDesc}`;

    const textLines = [
      `תאריך: ${dateStr}`,
      `לכבוד: ${airlineDisplay}`,
      `מאת: ${p.fullName}, ת.ז: ${p.idNumber}, טלפון: ${p.phone}, דוא"ל: ${p.email}`,
      `כתובת למענה: ${p.address}`,
      "",
      `הנדון: ${subject}`,
      "",
      `1. במועד המצוין לעיל רכשתי/החזקתי כרטיס טיסה תקף עבור ${passengersPhrase} בטיסה שבנדון.`,
      `2. עילת הפנייה הינה: ${calc.eventMeta.labelHe} (${calc.eventMeta.lawSectionHe}). ${calc.eventMeta.descHe}`,
      input.actualDelayHours ? `3. משך העיכוב בפועל עמד על כ-${input.actualDelayHours} שעות.` : "",
      input.freeAccount ? `4. פירוט השתלשלות העניינים כפי שחוויתי בשטח:\n${input.freeAccount}` : "",
      "",
      "פירוט הדרישה הכספית (פיצוי סטטוטורי והחזר הוצאות):",
      `- פיצוי סטטוטורי ללא הוכחת נזק לפי התוספת הראשונה לחוק (${calc.distanceBracketMeta.labelHe}): ${calc.statutoryPerPassenger.toLocaleString("he-IL")} ₪ × ${calc.passengersCount} נוסעים = ${calc.totalStatutoryCompensation.toLocaleString("he-IL")} ₪.`,
      calc.foodExpenses > 0 ? `- החזר הוצאות מזון ומשקאות (שירותי סיוע לפי סעיף 6 לחוק): ${calc.foodExpenses.toLocaleString("he-IL")} ₪ (קבלות מצורפות).` : "",
      calc.hotelExpenses > 0 ? `- החזר הוצאות לינה ומלון: ${calc.hotelExpenses.toLocaleString("he-IL")} ₪ (קבלות מצורפות).` : "",
      calc.alternativeTicketExpenses > 0 ? `- החזר עלות כרטיס טיסה חלופי: ${calc.alternativeTicketExpenses.toLocaleString("he-IL")} ₪ (קבלות מצורפות).` : "",
      calc.otherExpenses > 0 ? `- הוצאות תחבורה ונלוות נוספות: ${calc.otherExpenses.toLocaleString("he-IL")} ₪.` : "",
      `סה״כ דרישה לתשלום מיידי: ${calc.totalDemandAmount.toLocaleString("he-IL")} ₪.`,
      "",
      "התראה בטרם נקיטת הליכים משפטיים:",
      "הריני להעמידכם על התראה של 14 ימים ממועד קבלת מכתב זה להעביר את מלוא סכום הפיצוי הנקוב לחשבוני. ככל שהתשלום לא יוסדר במועדו, אאלץ לפנות לבית המשפט המוסמך לתביעות קטנות, שם אתבע בנוסף לסכומים אלה פיצויים לדוגמה ללא הוכחת נזק בסך של עד 11,130 ₪ לכל נוסע מכוח סעיף 11 לחוק שירותי תעופה, בצירוף הוצאות משפט, אגרות והפרשי הצמדה וריבית כדין.",
      "",
      `בכבוד רב,\n${p.fullName}`,
    ].filter(Boolean);

    const fullText = textLines.join("\n");
    const htmlContent = wrapHtmlDocument(title, subject, fullText, isPreview);

    return { title, subject, text: fullText, htmlContent, calculation: calc };
  }

  // Small Claim Draft
  const title = "טיוטת כתב תביעה לתביעות קטנות — פיצוי תעופה";
  const subject = `כתב תביעה (תביעות קטנות) לפי חוק שירותי תעופה, התשע״ב-2012 ע״ס ${calc.totalDemandAmount.toLocaleString("he-IL")} ₪`;

  const textLines = [
    "בבית המשפט לתביעות קטנות ב-__________",
    "",
    "התובע/ת:",
    `${p.fullName}, ת.ז: ${p.idNumber}`,
    `כתובת: ${p.address}`,
    `טלפון: ${p.phone}, דוא״ל: ${p.email}`,
    "",
    "נגד",
    "",
    "הנתבעת:",
    `${airlineDisplay}`,
    `כתובת למסירה: נמל התעופה בן גוריון / משרדי החברה בישראל`,
    "",
    `מהות התביעה: כספית, נזיקית וסטטוטורית לפי חוק שירותי תעופה, התשע״ב-2012`,
    `סכום התביעה: ${calc.totalDemandAmount.toLocaleString("he-IL")} ₪`,
    "",
    "א. העובדות המהוות את עילת התביעה:",
    `1. התובע/ת רכש/ה כרטיסי טיסה כדין עבור ${passengersPhrase} בטיסה ${flightNum}, מ${originDisp} ל${destDisp}, לתאריך ${flightDateDisp}${bookingRefLine}.`,
    `2. האירוע נשוא התביעה הינו: ${calc.eventMeta.labelHe} (${calc.eventMeta.lawSectionHe}).`,
    input.actualDelayHours ? `3. הטיסה התעכבה בלמעלה מ-${input.actualDelayHours} שעות ביחס למועד המקורי הנקוב בכרטיס.` : "",
    input.freeAccount ? `4. פירוט העובדות כפי שארעו:\n${input.freeAccount}` : "",
    "5. הנתבעת לא סיפקה את שירותי הסיוע והפיצוי הסטטוטורי המגיעים לתובע/ת בדין ופניות מקדימות אליה לא נענו או שנדחו ללא עילה חוקית מוצדקת.",
    "",
    "ב. הטיעון המשפטי וראשי הנזק הנתבעים:",
    `6. בהתאם לסעיף 6(א)(3) ולתוספת הראשונה לחוק שירותי תעופה, התובע/ת זכאי/ת לפיצוי כספי קבוע ללא הוכחת נזק בגין מרחק הטיסה (${calc.distanceBracketMeta.labelHe}) בסך ${calc.statutoryPerPassenger.toLocaleString("he-IL")} ₪ לכרטיס, ובסה״כ: ${calc.totalStatutoryCompensation.toLocaleString("he-IL")} ₪.`,
    calc.totalExpenses > 0 ? `7. בנוסף, בהתאם לסעיף 6 לחוק, הנתבעת חייבת בהשבת הוצאות סיוע וקבלות ישירות בסך כולל של ${calc.totalExpenses.toLocaleString("he-IL")} ₪.` : "",
    `8. סך כל נזקי התובע/ת העומדים לבירור: ${calc.totalDemandAmount.toLocaleString("he-IL")} ₪.`,
    "9. כמו כן מתבקש בית המשפט הנכבד לפסוק לתובע/ת פיצויים לדוגמה מכוח סעיף 11 לחוק, בגין אי-מתן הפיצוי והסיוע במועד, בצירוף הוצאות משפט, אגרות והפרשי ריבית והצמדה.",
    "",
    "רשימת נספחים מצורפים:",
    "נספח א' — כרטיסי טיסה / כרטיסי עלייה למטוס / אישור הזמנה",
    "נספח ב' — הודעת ביטול / עיכוב / סירוב עלייה למטוס",
    calc.totalExpenses > 0 ? "נספח ג' — קבלות על הוצאות מזון, לינה או כרטיס חלופי" : "",
    "נספח ד' — פנייה מוקדמת ותכתובת מול חברת התעופה (אם קיימת)",
    "",
    `חתימת התובע/ת: __________________ (${p.fullName})`,
  ].filter(Boolean);

  const fullText = textLines.join("\n");
  const htmlContent = wrapHtmlDocument(title, subject, fullText, isPreview);

  return { title, subject, text: fullText, htmlContent, calculation: calc };
}

function wrapHtmlDocument(rawTitle: string, subject: string, bodyText: string, isPreview: boolean): string {
  // Every user-supplied string reaches this builder as plain text: escape before it becomes HTML.
  const title = escapeHtml(rawTitle);
  const paragraphs = bodyText
    .split("\n\n")
    .map((p) => `<p style="margin-bottom: 12px; line-height: 1.7; text-align: justify;">${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
    .join("");

  const watermarkBanner = isPreview
    ? `<div style="background:#fffbeb; border:2px dashed #d97706; color:#92400e; padding:12px; text-align:center; font-weight:bold; font-size:14px; margin-bottom:20px; border-radius:8px;">
        ⚠️ טיוטה אוטומטית להמחשה בלבד – אינו מהווה ייעוץ משפטי מחייב
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 20mm; @bottom-center { content: "${FILE_FOOTER_NOTICE.replace(/"/g, '\\"')}"; font-size: 8pt; color: #475569; } }
    body {
      font-family: 'David', 'Frank Ruehl', 'Times New Roman', Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #0f172a;
      direction: rtl;
      margin: 0;
      padding: 24px;
      background: #fff;
    }
    .sheet { max-width: 800px; margin: 0 auto; }
    .header { text-align: center; font-weight: bold; margin-bottom: 24px; border-bottom: 2px solid #0f172a; padding-bottom: 14px; }
    .footer-disclaimer { margin-top: 32px; padding: 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 8.5pt; color: #475569; line-height: 1.5; }
    @media print {
      body { padding: 0; }
      .sheet { max-width: none; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    ${watermarkBanner}
    <div class="header">
      <div style="font-size: 10pt; color: #64748b; margin-bottom: 4px;">על האספלט — כלי עזר טכנולוגי לשימוש עצמי (Self-Help)</div>
      <h1 style="font-size: 18pt; margin: 0 0 6px;">${title}</h1>
      <div style="font-size: 11pt; color: #334155;">חוק שירותי תעופה (פיצוי וסיוע בשל ביטול טיסה או שינוי בתנאיה), התשע״ב-2012</div>
    </div>

    <div class="content">
      ${paragraphs}
    </div>

    <div class="footer-disclaimer">
      <strong>הבהרה משפטית (Self-Help):</strong> ${LEGAL_SHIELD_FOOTER_NOTICE}
    </div>
  </div>
</body>
</html>`.trim();
}

export const FLIGHT_PREVIEW_CUT_LINE = "המשך המסמך ייפתח אחרי התשלום";

/**
 * Pre-payment preview: title, subject, the amount summary and only the first numbered
 * paragraph of the body. The rest of the document is cut here and never leaves the server.
 */
export function buildFlightPreview(input: FlightCompensationInput): {
  title: string;
  subject: string;
  text: string;
  htmlContent: string;
  calculation: FlightCompensationCalculation;
} {
  const full = buildFlightDocument(input, { isPreview: true });
  const calc = full.calculation;
  const first = full.text.split("\n").find((l) => /^1\./.test(l)) ?? "";
  const summary = `סה״כ דרישה לתשלום: ${calc.totalDemandAmount.toLocaleString("he-IL")} ₪ (פיצוי סטטוטורי: ${calc.totalStatutoryCompensation.toLocaleString("he-IL")} ₪, הוצאות: ${calc.totalExpenses.toLocaleString("he-IL")} ₪).`;
  const text = [full.subject, first, summary, FLIGHT_PREVIEW_CUT_LINE].filter(Boolean).join("\n\n");
  return {
    title: full.title,
    subject: full.subject,
    text,
    htmlContent: wrapHtmlDocument(full.title, full.subject, text, true),
    calculation: calc,
  };
}
