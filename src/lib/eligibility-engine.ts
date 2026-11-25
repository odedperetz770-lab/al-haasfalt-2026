/**
 * Eligibility & Smart Intent Engine (/lib/eligibility-engine.ts)
 * 
 * Statutory Anchors:
 * 1. Aviation Services Law (חוק שירותי תעופה, תשע"ב-2012 - פיצוי סטטוטורי לפי מרחק)
 * 2. Consumer Protection Law (חוק הגנת הצרכן, תשמ"א-1981, סעיף 18א - פיצוי על איחור טכנאי)
 * 3. Advance Notice Law (חוק הודעה מוקדמת לפיטורים ולהתפטרות, תשס"א-2001)
 * 4. Semantic Search Intent Resolver for legal self-help routing.
 */

export interface FlightEligibilityResult {
  eligible: boolean;
  amountIls: number;
  statutoryTier: string;
  explanation: string;
  targetUrl: string;
}

/**
 * Calculates statutory flight compensation under Aviation Services Law 2012 (חוק טיבי).
 * Distance tiers:
 * - Up to 2,000 km: 1,530 ₪
 * - 2,000 - 4,500 km: 2,450 ₪
 * - Over 4,500 km: 3,670 ₪
 * Amounts are indexed every year; 2026 values (bizportal.co.il, 2026). The single source of truth
 * is FLIGHT_DISTANCE_BRACKETS in flight-compensation.ts; update both in January.
 * Delay threshold: 8+ hours (or cancelled without statutory 14-day advance notice).
 */
export function calculateFlightCompensation(
  distanceKm: number,
  delayHours: number
): FlightEligibilityResult {
  if (delayHours < 8) {
    return {
      eligible: false,
      amountIls: 0,
      statutoryTier: "עיכוב הנמוך מ-8 שעות",
      explanation: "החוק מזכה בפיצוי כספי ללא הוכחת נזק רק בעיכוב של 8 שעות ומעלה, או בביטול טיסה. בעיכוב קצר יותר עומדת זכות לשירותי סיוע (מזון, שתייה ותקשורת) בלבד.",
      targetUrl: "/services/flight-compensation/",
    };
  }

  let amountIls = 1530;
  let statutoryTier = "מרחק טיסה עד 2,000 ק״מ (סעיף 1 לתוספת הראשונה)";

  if (distanceKm > 4500) {
    amountIls = 3670;
    statutoryTier = "מרחק טיסה מעל 4,500 ק״מ (סעיף 3 לתוספת הראשונה)";
  } else if (distanceKm > 2000) {
    amountIls = 2450;
    statutoryTier = "מרחק טיסה בין 2,000 ל-4,500 ק״מ (סעיף 2 לתוספת הראשונה)";
  }

  return {
    eligible: true,
    amountIls,
    statutoryTier,
    explanation: `זכאות לפיצוי כספי סטטוטורי ללא הוכחת נזק בסך ${amountIls.toLocaleString("he-IL")} ₪ לכל נוסע מכוח חוק שירותי תעופה.`,
    targetUrl: `/services/flight-compensation?amount=${amountIls}&distance=${distanceKm}&delay=${delayHours}`,
  };
}

export interface TechnicianEligibilityResult {
  eligible: boolean;
  amountIls: number;
  statutoryClause: string;
  explanation: string;
  targetUrl: string;
}

/**
 * Calculates statutory compensation for technician delay under Section 18a(c) of Consumer Protection Law.
 * - Delay of 2 to 3 hours over agreed window: 300 ₪ (or 600 ₪ for severe delay without notice)
 * - Delay of 3+ hours over agreed window: 600 ₪ standard or 1,000 ₪ without warning notice
 */
export function calculateTechnicianCompensation(delayHours: number): TechnicianEligibilityResult {
  if (delayHours < 2) {
    return {
      eligible: false,
      amountIls: 0,
      statutoryClause: "עיכוב הנמוך משעתיים",
      explanation: "החוק קובע פיצוי ללא הוכחת נזק רק כאשר הטכנאי איחר מעבר לשעתיים מתום טווח ההמתנה שנקבע.",
      targetUrl: "/services/consumer/technician",
    };
  }

  // Section 18א: more than 2 hours after the agreed window = 300 ₪, more than 3 hours = 600 ₪
  // (was 600 / 1,000 until 5.11.2026, which overstated the law).
  let amountIls = 300;
  let statutoryClause = "סעיף 18א לחוק הגנת הצרכן (איחור של יותר משעתיים)";

  if (delayHours > 3) {
    amountIls = 600;
    statutoryClause = "סעיף 18א לחוק הגנת הצרכן (איחור של יותר משלוש שעות)";
  }

  return {
    eligible: true,
    amountIls,
    statutoryClause,
    explanation: `זכאות לפיצוי לדוגמה ללא הוכחת נזק בסך ${amountIls.toLocaleString("he-IL")} ₪ בגין איחור טכנאי של ${delayHours} שעות.`,
    targetUrl: `/services/consumer/technician?amount=${amountIls}&delay=${delayHours}`,
  };
}

/**
 * Calculates statutory advance notice days under Notice Law 2001.
 */
export function calculateNoticePeriodDays(
  payKind: "salary" | "wage",
  tenureMonths: number
): { days: number; isMonth: boolean; rule: string; targetUrl: string } {
  const m = Math.max(0, Math.floor(tenureMonths));
  let days = 0;
  let isMonth = false;
  let rule = "";

  if (payKind === "salary") {
    if (m < 6) {
      days = Math.max(1, m);
      rule = "סעיף 3(1): יום לכל חודש עבודה ב-6 החודשים הראשונים";
    } else if (m < 12) {
      days = Math.min(30, Math.round(6 + 2.5 * (m - 6)));
      rule = "סעיף 3(2): 6 ימים + 2.5 ימים לכל חודש מהחודש השביעי עד תום השנה";
    } else {
      days = 30;
      isMonth = true;
      rule = "סעיף 3(3): חודש ימים לאחר שנת העבודה הראשונה";
    }
  } else {
    if (m < 12) {
      days = Math.max(1, m);
      rule = "סעיף 4(1): יום לכל חודש עבודה בשנה הראשונה";
    } else if (m < 24) {
      days = 14 + Math.floor((m - 12) / 2);
      rule = "סעיף 4(2): 14 ימים + יום לכל שני חודשי עבודה בשנה השנייה";
    } else if (m < 36) {
      days = 21 + Math.floor((m - 24) / 2);
      rule = "סעיף 4(3): 21 ימים + יום לכל שני חודשי עבודה בשנה השלישית";
    } else {
      days = 30;
      isMonth = true;
      rule = "סעיף 4(4): חודש ימים לאחר שנת העבודה השלישית";
    }
  }

  return {
    days,
    isMonth,
    rule,
    targetUrl: `/services/labor/resignation-standard?payKind=${payKind}&tenure=${m}&days=${days}`,
  };
}

export interface IntentMatch {
  route: string;
  label: string;
  category: string;
  confidence: number;
}

/**
 * Resolves free-text natural language intent into the exact legal tech tool.
 */
export function resolveSearchIntent(input: string): IntentMatch {
  const q = (input || "").trim().toLowerCase();

  // 1. Labor Law intents
  if (/פנסיה|הלנת שכר|שימוע|התפטרות|שעות נוספות|דמי הבראה|טופס 161|פיטור|מפוטר|הרעת תנאים/.test(q)) {
    if (/הרעה|הפרה|בדין מפוטר|סעיף 11/.test(q)) {
      return {
        route: "/services/labor/resignation-section-11a",
        label: "התפטרות בדין מפוטר עקב הרעת תנאים (סעיף 11(א))",
        category: "דיני עבודה",
        confidence: 0.95,
      };
    }
    if (/הלנה|שכר שלא שולם|אי תשלום שכר/.test(q)) {
      return {
        route: "/services/labor/wage-demand",
        label: "דרישת תשלום שכר מולן וניכויים אסורים",
        category: "דיני עבודה",
        confidence: 0.95,
      };
    }
    if (/שימוע/.test(q)) {
      return {
        route: "/documents/letters/hearing/",
        label: "זימון לשימוע לפני פיטורים",
        category: "דיני עבודה",
        confidence: 0.95,
      };
    }
    return {
      route: "/services/labor/",
      label: "פורטל דיני עבודה וסיום העסקה",
      category: "דיני עבודה",
      confidence: 0.9,
    };
  }

  // 2. Aviation / Flight intents
  if (/טיסה|מטוס|ביטול טיסה|איחור בטיסה|עיכוב בטיסה|חוק טיבי|טיסה בוטלה|חברת תעופה/.test(q)) {
    return {
      route: "/services/flight-compensation/",
      label: "מחשבון פיצוי טיסה שבוטלה או התעכבה (חוק שירותי תעופה)",
      category: "תעופה וצרכנות",
      confidence: 0.95,
    };
  }

  // 3. Technician delay
  if (/טכנאי|איחור טכנאי|המתנה לטכנאי|ספק אינטרנט לא הגיע/.test(q)) {
    return {
      route: "/services/consumer/technician",
      label: "פיצוי על איחור טכנאי (סעיף 18א לחוק הגנת הצרכן)",
      category: "צרכנות",
      confidence: 0.95,
    };
  }

  // 4. Spam messages / Commercial solicitation
  if (/ספאם|חוק הספאם|הודעת פרסומת|סמס פרסומי|הודעות ספאם|צינתוק/.test(q)) {
    return {
      route: "/services/consumer/spam",
      label: "מכתב דרישה לפי חוק הספאם (סעיף 30א לחוק התקשורת)",
      category: "צרכנות",
      confidence: 0.95,
    };
  }

  // 5. Rent deposit / Apartment guarantees
  if (/ערבות שכירות|פיקדון|ערבות בנקאית|שכירות|משכיר לא מחזיר|שוכר/.test(q)) {
    return {
      route: "/services/deposit-recovery/",
      label: "דרישה להחזרת פיקדון וערבות שכירות מדירה",
      category: "שכירות ונדל״ן",
      confidence: 0.95,
    };
  }

  // 6. Statement of Defense / Sued
  if (/תבעו אותי|קיבלתי תביעה|כתב הגנה|הגנה בתביעה|בית משפט השלום|הוצאה לפועל|דרישת תשלום/.test(q)) {
    if (/שלום|סדר דין מהיר|חברת ביטוח/.test(q)) {
      return {
        route: "/services/statement-of-defense?court=shalom&days=45",
        label: "כתב הגנה לבית משפט השלום (סדר דין מהיר - 45 יום)",
        category: "כתב הגנה",
        confidence: 0.95,
      };
    }
    return {
      route: "/services/statement-of-defense",
      label: "הפקת כתב הגנה (תביעות קטנות או שלום)",
      category: "כתב הגנה",
      confidence: 0.9,
    };
  }

  // 7. Small claims filing
  if (/לתבוע|תביעה קטנה|הגשת תביעה|רוצה לתבוע|חייבים לי כסף/.test(q)) {
    return {
      route: "/services/small-claim-filing/",
      label: "הגשת כתב תביעה לבית המשפט לתביעות קטנות",
      category: "תביעות קטנות",
      confidence: 0.9,
    };
  }

  // 8. Traffic & parking reports
  if (/דוח|דוח תנועה|דוח חניה|משטרה|קנס|מצלמת מהירות|ערעור על דוח/.test(q)) {
    return {
      route: "/services/driver-shield",
      label: "הגנה ובדיקת דוחות תנועה וחניה (Driver Shield)",
      category: "תעבורה",
      confidence: 0.9,
    };
  }

  // 9. Court hearing preparation
  if (/דיון|תאריך לדיון|הכנה לדיון|עדות|חקירה נגדית|שופט|goready/.test(q)) {
    return {
      route: "/services/goready",
      label: "הכנה וסימולציה ליום הדיון בבית המשפט (מגיעים מוכנים)",
      category: "הכנה לדיון",
      confidence: 0.9,
    };
  }

  // Default fallback
  return {
    route: "/services/",
    label: "קטלוג השירותים והכלים המשפטיים",
    category: "כללי",
    confidence: 0.5,
  };
}

/**
 * Diagnostic Smart Router Decision Engine
 */
export function resolveSmartRouterTarget(
  category: "traffic" | "labor" | "defense" | "consumer" | string,
  counterparty: "private" | "employer" | "corporate" | "authority" | string,
  status: "initial" | "lawsuit" | "hearing" | string
): { route: string; label: string; explanation: string } {
  // If user is already preparing for a hearing date:
  if (status === "hearing") {
    return {
      route: "/services/goready",
      label: "סימולטור הכנה לדיון בבית המשפט (מגיעים מוכנים)",
      explanation: "כאשר נקבע מועד לדיון, הכלי הבלעדי המתאים הוא סידור הראיות, תרחישי שאלות והכנה לטיעון בפני השופט.",
    };
  }

  // Category 1: Traffic / Parking report
  if (category === "traffic") {
    return {
      route: "/services/driver-shield",
      label: "בדיקה והגנה על דוחות תנועה (Driver Shield)",
      explanation: "בדיקת תקינות הדוח, עמידה בתקני מצלמות ומועדי התיישנות.",
    };
  }

  // Category 2: Labor law
  if (category === "labor") {
    if (status === "initial") {
      return {
        route: "/services/labor/resignation-section-11a",
        label: "התפטרות בדין מפוטר עקב הרעת תנאים (סעיף 11(א))",
        explanation: "פנייה ראשונית במתווה הדו-שלבי: מכתב התראה ומתן ארכה למעסיק לתיקון הפגמים לשמירה על מלוא הפיצויים.",
      };
    }
    if (status === "lawsuit") {
      return {
        route: "/services/statement-of-defense?court=labor&days=30",
        label: "כתב הגנה לבית הדין לעבודה",
        explanation: "מענה והגנה כנגד תביעת מעסיק בבית הדין לעבודה.",
      };
    }
    return {
      route: "/services/labor/",
      label: "פורטל דיני עבודה וסיום העסקה",
      explanation: "מחשבוני הודעה מוקדמת, מכתבי התפטרות, הלנת שכר והסכמי עבודה.",
    };
  }

  // Category 3: Defense / Sued
  if (category === "defense") {
    if (counterparty === "corporate" || counterparty === "insurer") {
      return {
        route: "/services/statement-of-defense?court=shalom&days=45",
        label: "כתב הגנה לבית משפט השלום (סדר דין מהיר - 45 יום)",
        explanation: "בתביעה של חברת ביטוח או תאגיד המוגשת לבית משפט השלום, מועד ההגשה הסטטוטורי הוא 45 ימים בסדר דין מהיר.",
      };
    }
    if (status === "initial") {
      return {
        route: "/services/demand-letter-response",
        label: "מענה למכתב התראה ודחיית דרישה",
        explanation: "דחיית הטענות והצגת העובדות במכתב תשובה רשמי טרם הגעה לערכאות.",
      };
    }
    return {
      route: "/services/statement-of-defense?court=small_claims&days=30",
      label: "כתב הגנה לבית המשפט לתביעות קטנות (30 יום)",
      explanation: "תביעה בין אנשים פרטיים בתביעות קטנות עם מועד הגשה סטטוטורי של 30 ימים.",
    };
  }

  // Category 4: Consumer & Rent
  if (category === "consumer") {
    if (status === "lawsuit") {
      return {
        route: "/services/small-claim-filing/",
        label: "הגשת כתב תביעה לבית המשפט לתביעות קטנות",
        explanation: "עריכת כתב תביעה עובדתי ומסודר לבית המשפט עד התקרה הסטטוטורית.",
      };
    }
    if (counterparty === "corporate") {
      return {
        route: "/services/flight-compensation",
        label: "מחשבון פיצוי טיסה וצרכנות (חוק טיבי)",
        explanation: "דרישת פיצוי סטטוטורי ללא הוכחת נזק מחברות תעופה ותאגידים.",
      };
    }
    return {
      route: "/services/deposit-recovery",
      label: "דרישה להחזרת פיקדון שכירות או כספים שלא הושבו",
      explanation: "הפקת מכתב דרישה רשמי עם אולטימטום מוגדר להשבת כספי ערבות או פיקדון.",
    };
  }

  return {
    route: "/services/",
    label: "קטלוג הכלים המשפטיים",
    explanation: "בחרו את הכלי המתאים מתוך קטלוג השירותים המלא.",
  };
}
