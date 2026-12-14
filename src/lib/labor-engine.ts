/**
 * Labor Law & Employee Rights Engine (/services/labor/)
 * 
 * Statutory Anchors:
 * 1. Advance Notice Law 2001 (חוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס"א-2001)
 * 2. Severance Pay Law 1963 (חוק פיצויי פיטורים, התשכ"ג-1963 - סעיפים 6, 7, 8, 11(א))
 * 3. Wage Protection Law 1958 (חוק הגנת השכר, התשי"ח-1958 - סעיפים 5, 17, 25)
 * 4. Notice to Employee Law 2002 (חוק הודעה לעובד ולמועמד לעבודה, התשס"ב-2002)
 * 5. Hearing rights under National Labor Court precedents
 * 
 * Strict Section 20 Chamber of Advocates Law compliance:
 * Deterministic factual form generator. Zero legal advice, zero outcome prediction.
 */

import { logConsentAudit } from "./auditLogger.ts";
import { formatDateIL, todayIL } from "./format-date-il.ts";

export interface AdvanceNoticeResult {
  days: number;
  isMonth: boolean;
  statutoryRule: string;
  calculatedLastDay: string;
}

/**
 * Calculates statutory advance notice days under sections 3, 4, 5 of Advance Notice Law 2001.
 */
export function calculateAdvanceNotice(
  payKind: "salary" | "wage",
  monthsOfTenure: number,
  deliveryDateIso: string
): AdvanceNoticeResult {
  const months = Math.max(0, Math.floor(monthsOfTenure));
  let days = 0;
  let isMonth = false;
  let statutoryRule = "";

  if (payKind === "salary") {
    // עובד במשכורת חודשית (סעיף 3)
    if (months < 6) {
      days = Math.max(1, months);
      statutoryRule = "סעיף 3(1) לחוק: יום אחד בשל כל חודש עבודה בששת החודשים הראשונים";
    } else if (months < 12) {
      days = Math.min(30, Math.round(6 + 2.5 * (months - 6)));
      statutoryRule = "סעיף 3(2) לחוק: 6 ימים ועוד יומיים וחצי בשל כל חודש מהחודש השביעי עד תום השנה הראשונה";
    } else {
      days = 30;
      isMonth = true;
      statutoryRule = "סעיף 3(3) לחוק: חודש ימים לאחר שנת העבודה הראשונה";
    }
  } else {
    // עובד בשכר שעתי/יומי (סעיף 4)
    if (months < 12) {
      days = Math.max(1, months);
      statutoryRule = "סעיף 4(1) לחוק: יום אחד בשל כל חודש עבודה בשנה הראשונה";
    } else if (months < 24) {
      days = 14 + Math.floor((months - 12) / 2);
      statutoryRule = "סעיף 4(2) לחוק: 14 ימים ועוד יום אחד בשל כל שני חודשי עבודה בשנה השנייה";
    } else if (months < 36) {
      days = 21 + Math.floor((months - 24) / 2);
      statutoryRule = "סעיף 4(3) לחוק: 21 ימים ועוד יום אחד בשל כל שני חודשי עבודה בשנה השלישית";
    } else {
      days = 30;
      isMonth = true;
      statutoryRule = "סעיף 4(4) לחוק: חודש ימים לאחר שנת העבודה השלישית";
    }
  }

  // Calculate target last working day based on delivery date
  let calculatedLastDay = deliveryDateIso;
  try {
    const d = new Date(deliveryDateIso.includes("T") ? deliveryDateIso : `${deliveryDateIso}T12:00:00Z`);
    if (!isNaN(d.getTime())) {
      if (isMonth) {
        d.setUTCMonth(d.getUTCMonth() + 1);
      } else {
        d.setUTCDate(d.getUTCDate() + days);
      }
      calculatedLastDay = d.toISOString().slice(0, 10);
    }
  } catch {
    // fallback if date parse fails
  }

  return {
    days,
    isMonth,
    statutoryRule,
    calculatedLastDay,
  };
}

/**
 * Validates wage delay and illegal deductions under Wage Protection Law 1958.
 * In Israel, wages must be paid no later than the 9th day following the wage period (Section 9/17).
 */
export function evaluateWageProtection(params: {
  paymentDayOfMonth: number; // day salary was actually received or promised
  hasUnlawfulDeductions?: boolean;
  deductionReason?: string;
  wageAmountDue?: number;
}): {
  isDelayed: boolean;
  delayDays: number;
  statutoryDelayCompensationApplicable: boolean;
  illegalDeductionFlag: boolean;
  summary: string;
} {
  const isDelayed = params.paymentDayOfMonth > 9;
  const delayDays = isDelayed ? params.paymentDayOfMonth - 9 : 0;
  const statutoryDelayCompensationApplicable = isDelayed;
  const illegalDeductionFlag = Boolean(params.hasUnlawfulDeductions);

  const notes: string[] = [];
  if (isDelayed) {
    notes.push(`השכר שולם/נדחה מעבר למועד הקובע בחוק (ה-9 לחודש) באיחור של ${delayDays} ימים, דבר המקים עילה לתביעת פיצויי הלנת שכר לפי סעיף 17 לחוק הגנת השכר.`);
  }
  if (illegalDeductionFlag) {
    notes.push(`בוצע ניכוי אסור לכאורה (${params.deductionReason || "ללא הסכמה מפורשת בדין"}), בניגוד לרשימה הסגורה בסעיף 25 לחוק הגנת השכר.`);
  }

  return {
    isDelayed,
    delayDays,
    statutoryDelayCompensationApplicable,
    illegalDeductionFlag,
    summary: notes.join(" "),
  };
}

/**
 * Standard Resignation Letter Builder
 */
export function buildStandardResignationLetter(data: {
  employeeName: string;
  employeeId?: string;
  employerName: string;
  roleTitle: string;
  deliveryDate: string;
  effectiveLastDay?: string;
  tenureMonths?: number;
  payKind?: "salary" | "wage";
  includeFinalSettlement?: boolean;
  includeReleaseDocuments?: boolean;
  personalNotes?: string;
}): {
  title: string;
  subject: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter: string;
} {
  const payKind = data.payKind || "salary";
  const tenure = data.tenureMonths ?? 12;
  const advance = calculateAdvanceNotice(payKind, tenure, data.deliveryDate);
  const lastDay = formatDateIL(data.effectiveLastDay || advance.calculatedLastDay);
  const deliveryDateStr = formatDateIL(data.deliveryDate);
  const empName = data.employeeName?.trim() || "[להשלים: שם העובד/ת]";
  const employerName = data.employerName?.trim() || "[להשלים: שם המעסיק]";
  const roleTitle = data.roleTitle?.trim() || "[להשלים: תפקיד]";

  const sections: Array<{ heading?: string; content: string[] }> = [
    {
      content: [
        `לכבוד: ${employerName}`,
        `מאת: ${empName}${data.employeeId ? ` (ת.ז. ${data.employeeId})` : ""}`,
        `תאריך מסירה: ${deliveryDateStr}`,
      ],
    },
    {
      heading: "הודעה על התפטרות מהעבודה ומתן הודעה מוקדמת כחוק",
      content: [
        `1. הריני להודיעכם על סיום עבודתי בחברה/בעסק בתפקיד ${roleTitle}.`,
        `2. הודעה זו נמסרת ביום ${deliveryDateStr}, בהתאם לחוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס"א-2001 (${advance.statutoryRule}).`,
        `3. יום עבודתי האחרון בפועל יהיה יום ${lastDay}. עד למועד זה אמשיך במילוי תפקידי כרגיל ובביצוע חפיפה מסודרת ככל שיידרש.`,
      ],
    },
  ];

  if (data.personalNotes?.trim()) {
    sections.push({
      content: [data.personalNotes.trim()],
    });
  }

  if (data.includeFinalSettlement ?? true) {
    sections.push({
      heading: "דרישה לגמר חשבון ופדיון זכויות צבורות",
      content: [
        `לקראת סיום יחסי העבודה ועם תשלום המשכורת האחרונה, אבקש לערוך גמר חשבון מלא ומדויק, הכולל את מלוא הרכיבים המגיעים לי על פי חוק:`,
        `• תשלום שכר עבודה מלא בגין תקופת העבודה וההודעה המוקדמת.`,
        `• פדיון יתרת ימי חופשה שנתית צבורים (חוק חופשה שנתית, התשי"א-1951).`,
        `• תשלום יתרת דמי הבראה יחסיים כדין.`,
      ],
    });
  }

  if (data.includeReleaseDocuments ?? true) {
    sections.push({
      heading: "מסירת מסמכי סיום העסקה ושחרור קופות גמל",
      content: [
        `אבקש להמציא לי בהתאם לחובות המעסיק בדין את המסמכים הבאים:`,
        `• טופס 161 חתום ומלא עבור רשות המסים.`,
        `• מכתבי שחרור בלתי חוזרים לקרן הפנסיה/ביטוח המנהלים וקרן ההשתלמות (לרבות שחרור רכיב הפיצויים שנצבר).`,
        `• אישור בכתב על תקופת תחילתם וסיומם של יחסי העבודה בהתאם לסעיף 8 לחוק הודעה מוקדמת לפיטורים ולהתפטרות.`,
      ],
    });
  }

  sections.push({
    content: [
      `בכבוד רב ובברכה,`,
      `${data.employeeName}`,
      `חתימה: ____________________`,
    ],
  });

  return {
    title: "מכתב התפטרות והודעה מוקדמת כחוק",
    subject: `הודעה על התפטרות – ${data.employeeName}`,
    sections,
    statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.",
  };
}

/**
 * Section 11(a) Two-Step Resignation for Cause Builder
 * Anchor: סעיף 11(א) לחוק פיצויי פיטורים, תשכ"ג-1963
 * Step 1: Warning/Cure Letter (התראה ותיקון הפרה בתוך 7–14 ימים)
 * Step 2: Final Resignation Notice citing failed cure (הודעת התפטרות בדין מפוטר)
 */
export function buildSection11aLetter(data: {
  step: "warning" | "final";
  employeeName: string;
  employeeId?: string;
  employerName: string;
  roleTitle: string;
  breachesList: string[]; // e.g. ["אי הפרשה לפנסיה כדין", "אי תשלום גמול שעות נוספות", "הפחתת שכר חד-צדדית"]
  cureDays?: number; // 7 to 14 days
  warningDate?: string;
  currentDate: string;
  evidenceSummary?: string;
}): {
  title: string;
  subject: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter: string;
} {
  const curePeriod = data.cureDays ?? 10;
  const empName = data.employeeName?.trim() || "[להשלים: שם העובד/ת]";
  const employerName = data.employerName?.trim() || "[להשלים: שם המעסיק]";
  const roleTitle = data.roleTitle?.trim() || "[להשלים: תפקיד]";
  const currentDateStr = formatDateIL(data.currentDate) || todayIL();
  const warningDateStr = formatDateIL(data.warningDate) || "[להשלים: תאריך מכתב ההתראה]";

  if (data.step === "warning") {
    const warnParagraphs: string[] = [
      `1. הריני פונה אליכם במכתב זה בהתאם לפסיקת בתי הדין לעבודה, המחייבת עובד להעמיד את מעסיקו על הפגמים והפרות הזכויות ולאפשר לו שהות סבירה לתקנם בטרם יממש את זכותו להתפטר בדין מפוטר.`,
      `2. בתקופת העסקתי חלו ההפרות המהותיות והרעת התנאים המוחשית הבאות בתנאי עבודתי:`,
      ...data.breachesList.map((b, i) => `   (${i + 1}) ${b}`),
    ];
    let clauseNum = 3;
    if (data.evidenceSummary?.trim()) {
      warnParagraphs.push(`${clauseNum++}. פירוט וראיות עובדתיות: ${data.evidenceSummary.trim()}`);
    }
    warnParagraphs.push(
      `${clauseNum++}. מצב דברים זה מהווה הרעת תנאים מוחשית ואי-קיום תנאי עבודה יסודיים שאין לדרוש מעובד להמשיך לעבוד בהם.`,
      `${clauseNum++}. אי לכך, ניתנת לכם בזה ארכה של ${curePeriod} ימים מקבלת מכתב זה לרפא את ההפרות המפורטות לעיל, לתקן את תנאי העבודה ולשלם את מלוא התשלומים המגיעים לי כדין.`,
      `${clauseNum++}. ככל שההפרות לא יתוקנו במלואן בתוך המועד הנקוב, לא תיוותר בידי ברירה אלא לסיים את העסקתי בהתפטרות בדין מפוטר לפי סעיף 11(א) לחוק פיצויי פיטורים, על כל המשתמע מכך לעניין זכאות מלאה לפיצויי פיטורים ודמי אבטלה.`,
    );
    return {
      title: "מכתב התראה לפני התפטרות בדין מפוטר (סעיף 11(א) לחוק פיצויי פיטורים)",
      subject: `דרישה לתיקון הרעת תנאים מוחשית והפרת זכויות עבודה – ${empName}`,
      sections: [
        {
          content: [
            `לכבוד: הנהלת ${employerName}`,
            `מאת: ${empName}${data.employeeId ? ` (ת.ז. ${data.employeeId})` : ""}`,
            `תפקיד: ${roleTitle}`,
            `תאריך: ${currentDateStr}`,
          ],
        },
        {
          heading: "התראה טרם התפטרות בדין מפוטר עקב הרעת תנאים מוחשית – סעיף 11(א) לחוק פיצויי פיטורים, תשכ\"ג-1963",
          content: warnParagraphs,
        },
        {
          content: [
            `בכבוד רב,`,
            `${empName}`,
            `חתימה: ____________________`,
          ],
        },
      ],
      statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.",
    };
  }

  // Step 2: Final Notice
  return {
    title: "הודעת התפטרות בדין מפוטר (סעיף 11(א) לחוק פיצויי פיטורים)",
    subject: `סיום עבודה בדין מפוטר עקב אי-תיקון הרעת תנאים – ${empName}`,
    sections: [
      {
        content: [
          `לכבוד: הנהלת ${employerName}`,
          `מאת: ${empName}${data.employeeId ? ` (ת.ז. ${data.employeeId})` : ""}`,
          `תפקיד: ${roleTitle}`,
          `תאריך: ${currentDateStr}`,
        ],
      },
      {
        heading: "הודעה על התפטרות בדין מפוטר לפי סעיף 11(א) לחוק פיצויי פיטורים, תשכ\"ג-1963",
        content: [
          `1. בהמשך למכתב ההתראה שנמסר לכם ביום ${warningDateStr}, שבו נדרשתם לתקן בתוך תקופה קצובה את הרעת התנאים המוחשית והפרת זכויות העבודה:`,
          ...data.breachesList.map((b, i) => `   (${i + 1}) ${b}`),
          `2. הואיל והמועד שהוקצב במכתב ההתראה חלף וההפרות טרם תוקנו, הריני להודיעכם על סיום עבודתי בחברה.`,
          `3. נסיבות אלו נכנסות באופן מובהק לגדרו של סעיף 11(א) לחוק פיצויי פיטורים, התשכ"ג-1963, הקובע כי התפטרות בנסיבות שבהן אין לדרוש מהעובד להמשיך בעבודתו מזכה את העובד במלוא פיצויי הפיטורים כאילו פוטר.`,
          `4. לאור האמור, נדרש מכם להעביר לידי ללא דיחוי:`,
          `   • טופס 161 המאשר עילת עזיבה המזכה בפיצויי פיטורים.`,
          `   • מכתבי שחרור מלאים ובלתי מותנים לכל הקופות וקרנות הפנסיה לרבות כספי הפיצויים.`,
          `   • גמר חשבון מלא ופדיון יתרת ימי חופשה והבראה.`,
          `   • אישור על תקופת עבודה עבור המוסד לביטוח לאומי לצורך מיצוי זכאות לדמי אבטלה.`,
        ],
      },
      {
        content: [
          `בכבוד רב,`,
          `${data.employeeName}`,
          `חתימה: ____________________`,
        ],
      },
    ],
    statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.",
  };
}

/**
 * Special Statutory Cause Resignation Builder
 * Statutory Anchors:
 * - Section 6: Medical condition of employee or family member (התפטרות לרגל מצב בריאות)
 * - Section 7: Childcare within 9 months post-childbirth (התפטרות לשם טיפול בילד)
 * - Section 8: Relocation to agricultural/development zone or due to marriage (התפטרות לרגל העתקת מקום מגורים)
 */
export function buildSpecialStatutoryResignation(data: {
  causeType: "medical" | "childcare" | "relocation";
  employeeName: string;
  employeeId?: string;
  employerName: string;
  roleTitle: string;
  deliveryDate: string;
  effectiveDate: string;
  // Specific details:
  medicalDetails?: {
    patientRelation: "employee" | "family";
    certificateDate: string;
    physicianName?: string;
  };
  childcareDetails?: {
    birthDate: string;
    childName?: string;
  };
  relocationDetails?: {
    newCity: string;
    relocationReason: "development_zone" | "marriage" | "spouse_job";
    relocationDate: string;
  };
}): {
  title: string;
  statutoryAnchor: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter: string;
} {
  let statutoryAnchor = "";
  let causeTitle = "";
  let causeParagraphs: string[] = [];

  if (data.causeType === "medical") {
    statutoryAnchor = "סעיף 6 לחוק פיצויי פיטורים, תשכ\"ג-1963 (התפטרות לרגל מצב בריאות)";
    causeTitle = "הודעה על התפטרות לרגל מצב בריאותי (סעיף 6 לחוק פיצויי פיטורים)";
    const relationStr = data.medicalDetails?.patientRelation === "family" ? "של בן משפחה מדרגה ראשונה" : "שלי";
    const certDate = formatDateIL(data.medicalDetails?.certificateDate) || "[להשלים: תאריך האישור]";
    causeParagraphs = [
      `1. הריני להודיע על התפטרותי מתפקידי כ${data.roleTitle || "[להשלים: תפקיד]"} לרגל מצב בריאותי לקוי ${relationStr}.`,
      `2. בהתאם לסעיף 6 לחוק פיצויי פיטורים, התשכ"ג-1963, התפטרות זו נעשית לאור ממצאים רפואיים המונעים המשך עבודה בתנאים הקיימים.`,
      `3. מצורף בזה אישור רפואי עדכני מיום ${certDate}${data.medicalDetails?.physicianName ? ` מאת ${data.medicalDetails.physicianName}` : ""}.`,
      `4. בהתאם להוראות החוק, התפטרות בנסיבות אלו מזכה במלוא פיצויי הפיטורים כדין מפוטר.`,
    ];
  } else if (data.causeType === "childcare") {
    statutoryAnchor = "סעיף 7 לחוק פיצויי פיטורים, תשכ\"ג-1963 (התפטרות לשם טיפול בילד)";
    causeTitle = "הודעה על התפטרות לשם טיפול בילד (סעיף 7 לחוק פיצויי פיטורים)";
    const bDate = formatDateIL(data.childcareDetails?.birthDate) || "[להשלים: תאריך לידה]";
    causeParagraphs = [
      `1. הריני להודיע על התפטרותי מתפקידי כ${data.roleTitle || "[להשלים: תפקיד]"} לשם טיפול בילדי/בתי${data.childcareDetails?.childName ? ` (${data.childcareDetails.childName})` : ""}.`,
      `2. לידת הילד/ה התרחשה ביום ${bDate}, ומועד מסירת הודעה זו חל בתוך תשעת החודשים מיום הלידה.`,
      `3. בהתאם לסעיף 7 לחוק פיצויי פיטורים, התשכ"ג-1963, התפטרות זו נחשבת כדין פיטורים לכל דבר ועניין, ומזכה במלוא פיצויי הפיטורים.`,
    ];
  } else {
    statutoryAnchor = "סעיף 8 לחוק פיצויי פיטורים, תשכ\"ג-1963 ותקנותיו (העתקת מקום מגורים)";
    causeTitle = "הודעה על התפטרות לרגל העתקת מקום מגורים (סעיף 8 לחוק פיצויי פיטורים)";
    const reasonText = data.relocationDetails?.relocationReason === "development_zone"
      ? "ליישוב באזור פיתוח / יישוב חקלאי המוכר בתקנות"
      : data.relocationDetails?.relocationReason === "marriage"
      ? "לרגל נישואין"
      : "בעקבות העתקת מקום עבודתו של בן/בת הזוג";
    const relocDate = formatDateIL(data.relocationDetails?.relocationDate) || "[להשלים: תאריך מעבר]";

    causeParagraphs = [
      `1. הריני להודיע על התפטרותי מתפקידי כ${data.roleTitle || "[להשלים: תפקיד]"} לרגל העתקת מקום מגורי ל${data.relocationDetails?.newCity || "[להשלים: יישוב חדש]"} (${reasonText}).`,
      `2. מעבר המגורים מתוכנן ליום ${relocDate}, ומרחק המגורים החדש אינו מאפשר המשך עבודה סדירה.`,
      `3. בהתאם לסעיף 8 לחוק פיצויי פיטורים ותקנות פיצויי פיטורים (חישוב הפיצויים והתפטרות שרואים אותה כפיטורים), התשכ"ד-1964, הנני זכאי/ת למלוא פיצויי הפיטורים כאילו פוטרתי.`,
    ];
  }

  return {
    title: causeTitle,
    statutoryAnchor,
    sections: [
      {
        content: [
          `לכבוד: ${data.employerName?.trim() || "[להשלים: שם המעסיק]"}`,
          `מאת: ${data.employeeName?.trim() || "[להשלים: שם העובד/ת]"}${data.employeeId ? ` (ת.ז. ${data.employeeId})` : ""}`,
          `תאריך מסירה: ${formatDateIL(data.deliveryDate) || todayIL()}`,
          `תאריך כניסה לתוקף (יום אחרון): ${formatDateIL(data.effectiveDate) || "[להשלים: תאריך סיום]"}`,
        ],
      },
      {
        heading: `עילת ההתפטרות מכוח ${statutoryAnchor}`,
        content: causeParagraphs,
      },
      {
        heading: "דרישה לשחרור כספים וגמר חשבון",
        content: [
          `אבקש להמציא לי עם סיום העבודה:`,
          `• טופס 161 המאשר זכאות לפיצויי פיטורים כחוק.`,
          `• מכתבי שחרור לקופות הגמל ולקרן הפנסיה/ביטוח המנהלים (כולל רכיב הפיצויים).`,
          `• גמר חשבון מלא עבור פדיון חופשה, הבראה ושכר עבודה.`,
        ],
      },
      {
        content: [
          `בכבוד רב,`,
          `${data.employeeName}`,
          `חתימה: ____________________`,
        ],
      },
    ],
    statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.",
  };
}

/**
 * Unpaid Wage & Delayed Pay Demand Builder
 * Statutory Anchors:
 * - Wage Protection Law 1958 (סעיפים 5, 9, 17, 25 לחוק הגנת השכר)
 */
export function buildWageDemandLetter(data: {
  employeeName: string;
  employeeId?: string;
  employerName: string;
  currentDate: string;
  unpaidMonths: string[]; // e.g. ["מרץ 2026", "אפריל 2026"]
  totalWageDue: number;
  illegalDeductionsAmount?: number;
  illegalDeductionsReason?: string;
  ultimatumDays?: number;
}): {
  title: string;
  subject: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter: string;
} {
  const days = data.ultimatumDays ?? 7;
  const empName = data.employeeName?.trim() || "[להשלים: שם העובד/ת]";
  const employerName = data.employerName?.trim() || "[להשלים: שם המעסיק]";
  const currentDateStr = formatDateIL(data.currentDate) || todayIL();
  const wageDue = Number(data.totalWageDue);
  const wageText = Number.isFinite(wageDue) && wageDue > 0 ? `${wageDue.toLocaleString("he-IL")} ₪` : "[להשלים: סכום שכר מולן]";
  const deductAmt = Number(data.illegalDeductionsAmount);
  const hasDeduct = Number.isFinite(deductAmt) && deductAmt > 0;
  const totalCombined = (Number.isFinite(wageDue) && wageDue > 0 ? wageDue : 0) + (hasDeduct ? deductAmt : 0);

  const sections: Array<{ heading?: string; content: string[] }> = [
    {
      content: [
        `לכבוד: הנהלת ${employerName}`,
        `מאת: ${empName}${data.employeeId ? ` (ת.ז. ${data.employeeId})` : ""}`,
        `תאריך: ${currentDateStr}`,
      ],
    },
    {
      heading: "התראה דחופה לפני נקיטת הליכים בגין הלנת שכר עבודה וניכויים אסורים",
      content: [
        `1. פנייתי זו מועברת אליכם בדרישה מיידית לתשלום שכר עבודה שהולן שלא כדין, בהתאם להוראות חוק הגנת השכר, תשי"ח-1958.`,
        `2. נכון למועד מכתב זה, טרם שולם לי מלוא שכר העבודה עבור התקופות הבאות: ${data.unpaidMonths.length ? data.unpaidMonths.join(", ") : "[להשלים: תקופת השכר]"}.`,
        `3. סך כל שכר העבודה המולן עומד על ${wageText}.`,
        ...(hasDeduct && totalCombined > 0 ? [`4. סך הכול לתשלום מיידי (שכר מולן + ניכויים להשבה): ${totalCombined.toLocaleString("he-IL")} ₪.`] : []),
      ],
    },
  ];

  if (hasDeduct) {
    sections.push({
      heading: "ניכויים אסורים מהשכר (סעיף 25 לחוק הגנת השכר)",
      content: [
        `בנוסף, נוכה משכרי סך של ${deductAmt.toLocaleString("he-IL")} ₪ בגין: ${data.illegalDeductionsReason || "ניכוי ללא הסכמה מפורשת או היתר כדין"}.`,
        `סעיף 25 לחוק הגנת השכר קובע רשימה סגורה וממצה של ניכויים מותרים. ניכוי שכר שאינו מנוי בחוק או בהסכם קיבוצי מהווה עבירה על החוק.`,
      ],
    });
  }

  sections.push({
    heading: "דרישה לתשלום והתראה על פיצויי הלנת שכר (סעיף 17)",
    content: [
      `1. בהתאם לסעיף 9 וסעיף 17 לחוק הגנת השכר, שכר עבודה שלא שולם עד היום התשיעי שלאחר המועד לתשלומו נחשב לשכר מולן, הנושא פיצויי הלנת שכר מוגברים.`,
      `2. הנכם נדרשים בזאת להעביר לחשבון הבנק שלי את מלוא הסכומים המפורטים לעיל בתוך ${days} ימים ממועד מסירת מכתב זה.`,
      `3. ככל שהסכום לא יסולק במלואו במועד האמור, אפעל למיצוי זכויותיי בבית הדין לעבודה, לרבות תביעה לתשלום פיצויי הלנת שכר מלאים והוצאות משפט.`,
    ],
  });

  sections.push({
    content: [
      `בכבוד רב,`,
      `${data.employeeName}`,
      `חתימה: ____________________`,
    ],
  });

  return {
    title: "מכתב התראה לפני תביעה בגין הלנת שכר",
    subject: `דרישה מיידית לתשלום שכר מולן וניכויים אסורים – ${empName}`,
    sections,
    statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.",
  };
}

/**
 * Employer Hearing Notice Builder
 * Statutory Anchor: חובת השימוע מתוקף פסיקת בתי הדין לעבודה
 */
export function buildHearingNoticeDocument(data: {
  employerName: string;
  employeeName: string;
  employeeId?: string;
  currentDate: string;
  hearingDateTime: string;
  hearingLocation: string;
  hearingOfficerName: string;
  claimsAndReasons: string[]; // itemized claims
  rightToRepresentation?: boolean;
  preparationDays?: number;
}): {
  title: string;
  subject: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter: string;
} {
  return {
    title: "זימון לשימוע לפני קבלת החלטה בדבר סיום העסקה",
    subject: `זימון לשימוע בעניין המשך העסקתך – ${data.employeeName}`,
    sections: [
      {
        content: [
          `תאריך: ${formatDateIL(data.currentDate) || todayIL()}`,
          `לכבוד: ${data.employeeName}${data.employeeId ? ` (ת.ז. ${data.employeeId})` : ""}`,
          `מאת: הנהלת ${data.employerName}`,
        ],
      },
      {
        heading: "הזמנה לישיבת שימוע",
        content: [
          `1. הרינו להודיעך כי החברה שוקלת את המשך העסקתך, וזאת לאור הטענות והנימוקים המפורטים להלן.`,
          `2. בטרם תתקבל כל החלטה סופית בעניינך, הנך מוזמן/ת לפגישת שימוע שבה תינתן לך הזדמנות מלאה והוגנת להשמיע את טענותיך ותשובותיך בפני הנהלת החברה.`,
        ],
      },
      {
        heading: "פירוט הטענות והעילות הנשקלות",
        content: [
          `להלן הנימוקים והעובדות העומדים בבסיס כוונת החברה:`,
          ...data.claimsAndReasons.map((c, i) => `(${i + 1}) ${c}`),
        ],
      },
      {
        heading: "מועד השימוע וזכויות העובד/ת",
        content: [
          `• מועד הישיבה: ${data.hearingDateTime}`,
          `• מיקום הישיבה: ${data.hearingLocation}`,
          `• מנהל/ת השימוע: ${data.hearingOfficerName}`,
          `• זכות ייצוג: הנך רשאי/ת להגיע לשימוע בליווי עורך דין, נציג ועד עובדים, או כל נציג אחר מטעמך.`,
          `• זכות לעיון במסמכים: עומדת לך הזכות לעיין בכל מסמך הנוגע לטענות המפורטות לעיל טרם השימוע.`,
          `• תגובה בכתב: ככל שתבחר/י בכך, באפשרותך להגיש את עמדתך ותשובותיך בכתב עד למועד השימוע.`,
        ],
      },
      {
        content: [
          `בכבוד רב,`,
          `${data.employerName}`,
          `אישור קבלת הזימון על ידי העובד/ת: ____________________  תאריך: ____________`,
        ],
      },
    ],
    statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.",
  };
}

/**
 * Terms of Employment Notification Builder
 * Statutory Anchor: חוק הודעה לעובד ולמועמד לעבודה (תנאי עבודה והליכי מיון וקבלה לעבודה), התשס"ב-2002
 */
export function buildTermsOfEmploymentDocument(data: {
  employerName: string;
  employerIdOrHp: string;
  employeeName: string;
  employeeId: string;
  startDate: string;
  jobTitle: string;
  jobDescription: string;
  directManager: string;
  salaryStructure: string; // e.g. "משכורת חודשית בסך 12,000 ש"ח ברוטו"
  paymentDueDate: string; // e.g. "היום ה-9 לכל חודש קלנדרי"
  workSchedule: string; // e.g. "ימים א'-ה', 09:00 - 18:00 (42 שעות שבועיות)"
  weeklyRestDay: string; // e.g. "שבת"
  socialBenefits: string; // e.g. "הפרשות לפנסיה ופיצויים כחוק מיום תחילת העבודה"
  collectiveAgreementNotice?: string;
}): {
  title: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter: string;
} {
  return {
    title: "הודעה לעובד על תנאי עבודה (לפי חוק הודעה לעובד, התשס\"ב-2002)",
    sections: [
      {
        content: [
          `שם המעסיק: ${data.employerName} (ח.פ/ע.מ: ${data.employerIdOrHp})`,
          `שם העובד/ת: ${data.employeeName} (ת.ז: ${data.employeeId})`,
          `תאריך תחילת העבודה: ${formatDateIL(data.startDate) || "[להשלים: תאריך תחילת עבודה]"}`,
        ],
      },
      {
        heading: "פרטי התפקיד והכפיפות",
        content: [
          `תואר התפקיד: ${data.jobTitle}`,
          `תיאור עיקרי התפקיד: ${data.jobDescription}`,
          `הממונה הישיר: ${data.directManager}`,
        ],
      },
      {
        heading: "שכר עבודה ומועדי תשלום",
        content: [
          `סך השכר ותשלומים: ${data.salaryStructure}`,
          `מועד תשלום השכר: ${data.paymentDueDate}`,
          `הפרשות סוציאליות: ${data.socialBenefits}`,
        ],
      },
      {
        heading: "שעות עבודה ומנוחה שבועית",
        content: [
          `מסגרת שעות העבודה: ${data.workSchedule}`,
          `יום המנוחה השבועי: ${data.weeklyRestDay}`,
          ...(data.collectiveAgreementNotice ? [`הסכם קיבוצי החל על המעסיק: ${data.collectiveAgreementNotice}`] : []),
        ],
      },
      {
        content: [
          `אין באמור בהודעה זו כדי לגרוע מכל זכות המוקנית לעובד מכוח כל דין, צו הרחבה, הסכם קיבוצי או חוזה עבודה.`,
          `חתימת המעסיק: ____________________`,
          `אישור קבלת ההודעה על ידי העובד/ת: ____________________  תאריך: ____________`,
        ],
      },
    ],
    statutoryFooter: "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי לפי סעיף 20 לחוק לשכת עורכי הדין. הודעה זו נמסרת בהתאם לחוק הודעה לעובד ולמועמד לעבודה, התשס\"ב-2002.",
  };
}

export const LABOR_MANDATORY_IMMUTABLE_FOOTER =
  "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי לפי סעיף 20 לחוק לשכת עורכי הדין.";

/**
 * Validates labor payload for strict factual adherence and TOS acceptance.
 */
export function validateLaborPayload(body: any): { valid: boolean; error?: string; field?: string } {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "גוף הבקשה אינו תקין." };
  }

  // 1. TOS Checkpoint
  const tosAccepted = body.tos_accepted === true || body.tosAccepted === true;
  if (!tosAccepted) {
    return {
      valid: false,
      error: "חובה לאשר את תנאי השימוש (TOS) והצהרת השימוש העצמי כתנאי להפקת המסמך.",
      field: "tos_accepted",
    };
  }

  // 2. Service type validation
  const validServices = [
    "labor_resignation_standard",
    "labor_resignation_section_11a",
    "labor_resignation_special",
    "labor_wage_demand",
    "labor_hearing_notice",
    "labor_terms_of_employment",
  ];
  const serviceId = body.serviceId || body.service_id;
  if (!serviceId || !validServices.includes(serviceId)) {
    return {
      valid: false,
      error: "מזהה שירות דיני עבודה אינו מוכר או חסר.",
      field: "serviceId",
    };
  }

  // 3. Factual dates & names validation
  const empName = (body.employeeName || body.employee_name || "").trim();
  const employerName = (body.employerName || body.employer_name || "").trim();

  if (!empName || empName.length < 2) {
    return { valid: false, error: "שם עובד/ת תקין הינו שדה חובה עובדתי.", field: "employeeName" };
  }
  if (!employerName || employerName.length < 2) {
    return { valid: false, error: "שם מעסיק תקין הינו שדה חובה עובדתי.", field: "employerName" };
  }

  // 4. Specific service guardrails
  if (serviceId === "labor_resignation_section_11a") {
    const breaches = Array.isArray(body.breachesList) ? body.breachesList : [];
    if (breaches.length === 0) {
      return {
        valid: false,
        error: "התפטרות בדין מפוטר מחייבת בחירה מוגדרת של עילות הפרה עובדתיות.",
        field: "breachesList",
      };
    }
  }

  if (serviceId === "labor_wage_demand") {
    const totalWage = Number(body.totalWageDue || body.total_wage_due || 0);
    if (isNaN(totalWage) || totalWage <= 0) {
      return {
        valid: false,
        error: "דרישת שכר מולן מחייבת ציון סכום חוב כספי מספרי עובדתי גדול מאפס.",
        field: "totalWageDue",
      };
    }
  }

  return { valid: true };
}

/**
 * Renders final printable/exportable HTML document with immutable footers on every page.
 */
export function renderLaborDocumentHtml(doc: {
  title: string;
  subject?: string;
  sections: Array<{ heading?: string; content: string[] }>;
  statutoryFooter?: string;
}): string {
  const footerText = doc.statutoryFooter && doc.statutoryFooter.includes("סעיף 20")
    ? doc.statutoryFooter
    : LABOR_MANDATORY_IMMUTABLE_FOOTER;

  return `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
  <meta charset="utf-8" />
  <title>${doc.title}</title>
  <style>
    @page {
      size: A4;
      margin: 20mm 15mm 25mm 15mm;
      @bottom-center {
        content: "${footerText}";
        font-size: 8pt;
        color: #64748b;
      }
    }
    body {
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      line-height: 1.6;
      color: #0f172a;
      background: #ffffff;
      padding: 0;
      margin: 0;
      direction: rtl;
    }
    .document-page {
      max-width: 180mm;
      margin: 0 auto;
      padding: 20px;
    }
    h1 {
      font-size: 20pt;
      font-weight: 900;
      text-align: center;
      margin-bottom: 8px;
      color: #0f172a;
      border-bottom: 2px solid #cbd5e1;
      padding-bottom: 12px;
    }
    .subject-box {
      font-weight: 800;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 10px 14px;
      border-radius: 8px;
      margin-bottom: 20px;
      font-size: 11pt;
    }
    .section-block {
      margin-bottom: 18px;
    }
    .section-heading {
      font-size: 12pt;
      font-weight: 800;
      border-right: 4px solid #b45309;
      padding-right: 8px;
      margin-bottom: 8px;
      color: #0f172a;
    }
    p {
      margin: 6px 0;
      font-size: 10.5pt;
      color: #1e293b;
    }
    .immutable-footer {
      margin-top: 40px;
      padding-top: 12px;
      border-top: 1px solid #cbd5e1;
      font-size: 8pt;
      color: #64748b;
      text-align: center;
      line-height: 1.4;
    }
    @media print {
      .immutable-footer {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
      }
    }
  </style>
</head>
<body>
  <div class="document-page">
    <h1>${doc.title}</h1>
    ${doc.subject ? `<div class="subject-box">הנדון: ${doc.subject}</div>` : ""}
    ${doc.sections
      .map(
        (sec) => `
      <div class="section-block">
        ${sec.heading ? `<div class="section-heading">${sec.heading}</div>` : ""}
        ${sec.content.map((p) => `<p>${p}</p>`).join("")}
      </div>`
      )
      .join("")}
    <div class="immutable-footer">
      ${footerText}
    </div>
  </div>
</body>
</html>`;
}

/**
 * Worker API Handler for POST /api/services/labor/generate-doc
 */
export async function handleLaborDocumentGenerateApi(
  request: Request,
  _env?: any
): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return Response.json(
      { ok: false, error: "Method not allowed" },
      { status: 405, headers: corsHeaders }
    );
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "בקשה לא תקינה (Invalid JSON)." },
      { status: 400, headers: corsHeaders }
    );
  }

  const validation = validateLaborPayload(body);
  if (!validation.valid) {
    const status = validation.field === "tos_accepted" ? 403 : 400;
    return Response.json(
      { ok: false, error: validation.error, field: validation.field },
      { status, headers: corsHeaders }
    );
  }

  const serviceId = body.serviceId || body.service_id;
  let doc: {
    title: string;
    subject?: string;
    sections: Array<{ heading?: string; content: string[] }>;
    statutoryFooter?: string;
  };

  switch (serviceId) {
    case "labor_resignation_standard":
      doc = buildStandardResignationLetter({
        employeeName: body.employeeName,
        employeeId: body.employeeId,
        employerName: body.employerName,
        roleTitle: body.roleTitle || "עובד/ת",
        deliveryDate: body.deliveryDate || new Date().toISOString().slice(0, 10),
        effectiveLastDay: body.effectiveLastDay,
        tenureMonths: Number(body.tenureMonths || 12),
        payKind: body.payKind || "salary",
        includeFinalSettlement: body.includeFinalSettlement ?? true,
        includeReleaseDocuments: body.includeReleaseDocuments ?? true,
        personalNotes: body.personalNotes,
      });
      break;

    case "labor_resignation_section_11a":
      doc = buildSection11aLetter({
        step: body.step || "warning",
        employeeName: body.employeeName,
        employeeId: body.employeeId,
        employerName: body.employerName,
        roleTitle: body.roleTitle || "עובד/ת",
        breachesList: body.breachesList || ["הרעת תנאים מוחשית"],
        cureDays: Number(body.cureDays || 10),
        currentDate: body.currentDate || new Date().toISOString().slice(0, 10),
        warningDate: body.warningDate,
        evidenceSummary: body.evidenceSummary,
      });
      break;

    case "labor_resignation_special":
      doc = buildSpecialStatutoryResignation({
        causeType: body.causeType || "medical",
        employeeName: body.employeeName,
        employeeId: body.employeeId,
        employerName: body.employerName,
        roleTitle: body.roleTitle || "עובד/ת",
        deliveryDate: body.deliveryDate || new Date().toISOString().slice(0, 10),
        effectiveDate: body.effectiveDate || new Date().toISOString().slice(0, 10),
        medicalDetails: body.medicalDetails,
        childcareDetails: body.childcareDetails,
        relocationDetails: body.relocationDetails,
      });
      break;

    case "labor_wage_demand":
      doc = buildWageDemandLetter({
        employeeName: body.employeeName,
        employeeId: body.employeeId,
        employerName: body.employerName,
        currentDate: body.currentDate || new Date().toISOString().slice(0, 10),
        unpaidMonths: Array.isArray(body.unpaidMonths) ? body.unpaidMonths : [body.unpaidMonths || "חודשי שכר"],
        totalWageDue: Number(body.totalWageDue || 0),
        illegalDeductionsAmount: body.illegalDeductionsAmount ? Number(body.illegalDeductionsAmount) : undefined,
        illegalDeductionsReason: body.illegalDeductionsReason,
        ultimatumDays: Number(body.ultimatumDays || 7),
      });
      break;

    case "labor_hearing_notice":
      doc = buildHearingNoticeDocument({
        employerName: body.employerName,
        hearingOfficerName: body.hearingOfficerName || "הנהלת החברה",
        employeeName: body.employeeName,
        employeeId: body.employeeId,
        currentDate: body.currentDate || new Date().toISOString().slice(0, 10),
        hearingDateTime: body.hearingDateTime || "במועד שייקבע",
        hearingLocation: body.hearingLocation || "משרדי החברה",
        claimsAndReasons: Array.isArray(body.claimsAndReasons) ? body.claimsAndReasons : ["צמצומים ושינוי ארגוני"],
      });
      break;

    case "labor_terms_of_employment":
      doc = buildTermsOfEmploymentDocument({
        employerName: body.employerName,
        employerIdOrHp: body.employerIdOrHp || "ח.פ/ע.מ",
        employeeName: body.employeeName,
        employeeId: body.employeeId || "ת.ז",
        startDate: body.startDate || new Date().toISOString().slice(0, 10),
        jobTitle: body.jobTitle || "תפקיד",
        jobDescription: body.jobDescription || "עיקרי התפקיד",
        directManager: body.directManager || "ממונה ישיר",
        salaryStructure: body.salaryStructure || "שכר עבודה כחוק",
        paymentDueDate: body.paymentDueDate || "ה-9 לחודש",
        workSchedule: body.workSchedule || "שבוע עבודה רגיל",
        weeklyRestDay: body.weeklyRestDay || "שבת",
        socialBenefits: body.socialBenefits || "הפרשות פנסיוניות כחוק",
        collectiveAgreementNotice: body.collectiveAgreementNotice,
      });
      break;

    default:
      return Response.json(
        { ok: false, error: "סוג שירות לא נתמך." },
        { status: 400, headers: corsHeaders }
      );
  }

  const html = renderLaborDocumentHtml(doc);
  const requestId = body.requestId || crypto.randomUUID();

  let auditRecord = null;
  try {
    auditRecord = await logConsentAudit(_env?.DB, {
      requestId,
      customerId: body.customerId,
      serviceId,
      tosAccepted: true,
      selfHelpAcknowledged: true,
      clientIp: request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "127.0.0.1",
      userAgent: request.headers.get("User-Agent") || "Antigravity/QA",
    });
  } catch (e) {
    console.warn("[handleLaborDocumentGenerateApi] audit log warning", e);
  }

  return Response.json(
    {
      ok: true,
      requestId,
      title: doc.title,
      htmlContent: html,
      docData: doc,
      statutoryFooter: doc.statutoryFooter || LABOR_MANDATORY_IMMUTABLE_FOOTER,
      auditRecord,
    },
    { status: 200, headers: corsHeaders }
  );
}

