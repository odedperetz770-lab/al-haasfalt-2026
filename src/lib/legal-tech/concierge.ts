import { smallClaimsCeilingShekels } from "../small-claims-ceiling.ts";
/**
 * Legal Tech Concierge & AI Routing Agent
 *
 * Natural language intent classifier that maps a user's freeform legal / financial inquiry
 * to the appropriate automated self-help tool or guided portal.
 *
 * CRITICAL GUARDRAIL:
 * Under Israeli Law (Section 20 of the Bar Association Law), this system STRICTLY
 * provides technological navigation and routing to drafting tools.
 * It NEVER gives legal advice or guarantees of outcome.
 */

export interface ConciergeRoutingResult {
  ok: boolean;
  category: "goready" | "small_claims" | "statement_of_defense" | "driver_shield" | "insolvency" | "contracts" | "wages_labor" | "consumer_spam" | "execution" | "general_inquiry";
  target_service_name: string;
  target_url: string;
  confidence: number; // 0.0 - 1.0
  summary_he: string;
  recommended_action: string;
  statutory_citations: string[];
  disclaimer: string;
  checklist_items: string[];
}

export const MANDATORY_CONCIERGE_DISCLAIMER =
  "מערכת זו אינה מספקת ייעוץ משפטי ואינה מהווה תחליף לייעוץ על ידי עורך דין מורשה. " +
  "הניתוב מבוסס על אפיון טכנולוגי ראשוני של נסיבות המקרה לצורך התאמת כלי עזר לניסוח עצמאי.";

export function routeUserInquiryDeterministic(text: string): ConciergeRoutingResult {
  const norm = (text || "").toLowerCase().trim();

  // 1. Insolvency / Bankruptcy / Heavy debts
  if (
    norm.includes("חדלות פירעון") ||
    norm.includes("פשיטת רגל") ||
    norm.includes("חובות כבדים") ||
    norm.includes("הפטר") ||
    norm.includes("שיקום כלכלי") ||
    norm.includes("הסדר חובות") ||
    norm.includes("עיקולים מרובים")
  ) {
    return {
      ok: true,
      category: "insolvency",
      target_service_name: "שאלון אבחון חובות וחדלות פירעון",
      target_url: "/services/legal-tech/#insolvency-triage",
      confidence: 0.95,
      summary_he: "זוהתה מצוקת חובות או אי-יכולת לפרוע התחייבויות הדורשת בחינת מסלול חדלות פירעון ושיקום כלכלי.",
      recommended_action: "מעבר לשאלון אבחון חובות מבוסס תקרת 150,000 ₪ לקביעת מסלול רשם ההוצל״פ לעומת הממונה בבימ״ש שלום.",
      statutory_citations: ["חוק חדלות פירעון ושיקום כלכלי, תשע\"ח-2018"],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: [
        "ריכוז יתרות חוב עדכניות מכל התיקים והנושים",
        "דפי חשבון בנק מ-3 החודשים האחרונים",
        "תלושי שכר / דוחות הכנסה של משק הבית",
      ],
    };
  }

  // 2. Traffic fines / Driver shield / Municipal tickets
  if (
    norm.includes("דוח תנועה") ||
    norm.includes("דו\"ח תנועה") ||
    norm.includes("דוח חניה") ||
    norm.includes("מגן נהג") ||
    norm.includes("נקודות תעבורה") ||
    norm.includes("משטרה") ||
    norm.includes("רכב חברה") ||
    norm.includes("ערעור על דוח") ||
    norm.includes("פסילת רישיון")
  ) {
    return {
      ok: true,
      category: "driver_shield",
      target_service_name: "מגן נהג וערעורים",
      target_url: "/services/driver-shield/",
      confidence: 0.92,
      summary_he: "זוהתה פנייה בנושא דו״ח תעבורה, נקודות רישיון או קנסות רכב שטח.",
      recommended_action: "בדיקת כשלים פרוצדורליים בדו״ח (כיול מכשירים, נראות תמרור, זמנים) והפקת מכתב בקשה להישפט או ביטול.",
      statutory_citations: ["תקנות התעבורה, תשכ\"א-1961", "סעיף 229 לחוק סדר הדין הפלילי [נוסח משולב]"],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: [
        "צילום ברור של הודעת תשלום הקנס (שני הצדדים)",
        "בדיקת מועד תשלום אחרון (90 יום מיום המסירה)",
        "ראיות תומכות (צילומי מקום, דשבורד, מסמכי רכב)",
      ],
    };
  }

  // 3. Statement of Defense / Anti-Shittat Matzliach
  if (
    norm.includes("נתבעתי") ||
    norm.includes("כתב הגנה") ||
    norm.includes("קיבלתי תביעה") ||
    norm.includes("הגשת הגנה") ||
    norm.includes("התביעה שקרית") ||
    norm.includes("הגנה בתביעות קטנות") ||
    norm.includes("תביעה קנטרנית")
  ) {
    return {
      ok: true,
      category: "statement_of_defense",
      target_service_name: "מחולל כתב הגנה ומענה להתראות",
      target_url: "/services/statement-of-defense/",
      confidence: 0.94,
      summary_he: "זוהה צורך בהגשת כתב הגנה כנגד תביעה שהומצאה לנתבע.",
      recommended_action: "הזנת כתב התביעה ועובדות הנגד לסידור טיוטת כתב הגנה עם הכחשות ובקשת דחייה תוך עמידה בלו״ז הסטטוטורי.",
      statutory_citations: ["תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976 - תקנה 4"],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: [
        "אימות מועד קבלת כתב התביעה (30 יום להגשת הגנה)",
        "הכנת אסמכתאות סותרות וקבצי התכתבויות",
        "רשימת עדים או נספחים לתמיכה בהגנה",
      ],
    };
  }

  // 3b. Unpaid wages / commissions (must precede GoReady so "עמלות לא שולמו" routes to wage demand)
  if (
    norm.includes("לא שולמו") ||
    norm.includes("לא שילם") ||
    norm.includes("הלנת שכר") ||
    norm.includes("דרישת שכר") ||
    (norm.includes("עמלות") && (norm.includes("לא ") || norm.includes("חוב") || norm.includes("שכר")))
  ) {
    return {
      ok: true,
      category: "wages_labor",
      target_service_name: "דרישת שכר ועמלות שלא שולמו",
      target_url: "/services/labor/wage-demand/",
      confidence: 0.94,
      summary_he: "זוהה צורך בדרישת שכר או עמלות שלא שולמו במלואם.",
      recommended_action: "מילוי מכתב דרישת שכר ועמלות מסודר למעסיק עם פירוט הסכומים והמועדים.",
      statutory_citations: ["חוק הגנת השכר, תשי\"ח-1958"],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: [
        "תלושי שכר ודוחות עמלות רלוונטיים",
        "פירוט הסכומים שלא שולמו והתקופות",
        "פניות קודמות אל המעסיק (אם היו)",
      ],
    };
  }

  // 4. Commercial dispute / GoReady / Sales actuals vs contract
  if (
    norm.includes("goready") ||
    norm.includes("הצלבת מסמכים") ||
    norm.includes("תיק ראיות") ||
    norm.includes("הפרש עמלות") ||
    norm.includes("פערי עמלות") ||
    norm.includes("עמלות") ||
    norm.includes("קיזוז") ||
    norm.includes("קיזזה") ||
    norm.includes("קיזזו") ||
    norm.includes("אקסל") ||
    norm.includes("excel") ||
    norm.includes("csv") ||
    norm.includes("הפצה") ||
    norm.includes("דיווחי ביצוע")
  ) {
    return {
      ok: true,
      category: "goready",
      target_service_name: "מגיעים מוכנים 2.0 — מנוע ודאות משפטית והצלבת מסמכים",
      target_url: "/goready/",
      confidence: 0.96,
      summary_he: "זוהה סכסוך מסחרי / חוזי הדורש הצלבה שורה-מול-סעיף בין הסכם התקשרות לדיווחי ביצוע בפועל.",
      recommended_action: "העלאת חוזה היסוד יחד עם גיליונות המכירות / חשבוניות לחילוץ פערים כספיים וגיבוש תיק ראיות ותחשיב מדויק.",
      statutory_citations: [
        "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
        "חוק החוזים (חלק כללי), תשל\"ג-1973 - סעיף 39",
      ],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: [
        "הסכם ההתקשרות החתום ונספחי עמלות",
        "דוחות מכירה בפועל (Excel/CSV) או חשבוניות",
        "התכתבויות דרישה שנענו בהתחמקות או קיזוז חד-צדדי",
      ],
    };
  }

  // 5. Small Claims & Demand Letters
  if (
    norm.includes("תביעות קטנות") ||
    norm.includes("תביעה קטנה") ||
    norm.includes("מכתב התראה") ||
    norm.includes("מכתב דרישה") ||
    norm.includes("להגיש תביעה") ||
    norm.includes("חייבים לי כסף") ||
    norm.includes("ספק לא סיפק") ||
    norm.includes("ביטול עסקה והשבה")
  ) {
    return {
      ok: true,
      category: "small_claims",
      target_service_name: "מחולל תביעות קטנות ומכתבי דרישה",
      target_url: "/services/small-claim-filing/",
      confidence: 0.93,
      summary_he: `זוהתה עילה כספית או חוזית המתאימה למיצוי הליכים במכתב התראה או הגשת תביעה בבית המשפט לתביעות קטנות (עד ${smallClaimsCeilingShekels()}).`,
      recommended_action: "הזנת העובדות, המועדים והסכומים להפקת מכתב דרישה מקדים וטיוטת כתב תביעה ערוך לפי סדרי הדין.",
      statutory_citations: [
        "חוק בתי המשפט [נוסח משולב], תשמ\"ד-1984 - סעיף 60",
        "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
      ],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: [
        "פרטי הנתבע המלאים (ח.פ / ת.ז, כתובת מדויקת)",
        "פירוט ראשי הנזק והחשבוניות התומכות",
        "מכתב התראה מקדים שנשלח לפני פנייה לערכאות",
      ],
    };
  }

  // 6. Contracts review & construction
  if (
    norm.includes("חוזה עבודה") ||
    norm.includes("לפני שחותמים") ||
    norm.includes("בדיקת חוזה") ||
    norm.includes("נספח רכב") ||
    norm.includes("הסכם העסקה")
  ) {
    return {
      ok: true,
      category: "contracts",
      target_service_name: "בדיקת והקמת חוזי עבודה (לפני שחותמים)",
      target_url: "/services/before-you-sign/",
      confidence: 0.91,
      summary_he: "זוהה צורך בבדיקה מקדימה של הסכם עבודה, איתור סעיפים מקפחים וניסוח נספחים מגינים.",
      recommended_action: "בדיקת טיוטת החוזה מול זכויות מגן קוגנטיות בישראל וקבלת דוח הערות ממוקד.",
      statutory_citations: ["חוק הודעה לעובד ולמועמד לעבודה, תשס\"ב-2002", "חוק החוזים (חלק כללי), תשל\"ג-1973"],
      disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
      checklist_items: ["טיוטת ההסכם בפורמט Word/PDF", "סיכומי ראיון / מיילים בנוגע לתנאי השכר המובטחים"],
    };
  }

  // Default fallback -> Legal Tech Hub with GoReady & Suite
  return {
    ok: true,
    category: "general_inquiry",
    target_service_name: "מחולל מסמכים דיגיטלי",
    target_url: "/services/legal-tech/",
    confidence: 0.8,
    summary_he: "פנייתכם נותבה לחטיבת האוטומציה המשפטית של על האספלט לבחירת כלי העזר המתאים.",
    recommended_action: "עיון בזרועות האוטומציה המשפטית (מגיעים מוכנים, תביעות קטנות, הגנה, מגן נהג, חדלות פירעון) ובחירת ההליך הרצוי.",
    statutory_citations: ["חוק לשכת עורכי הדין, תשכ\"א-1961 - סעיף 20 (שירות עצמי טכנולוגי)"],
    disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
    checklist_items: ["בחירת הזרוע המשפטית המתאימה למקרה", "הכנת מסמכי הבסיס להזנה בטופס"],
  };
}

/**
 * Worker API Handler: POST /api/legal-tech/concierge
 */
export async function handleConciergeRequest(request: Request, env?: any): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as any;
    const userMessage = typeof body?.message === "string" ? body.message : "";

    if (!userMessage.trim()) {
      return Response.json(
        { ok: false, error: "נא לספק תיאור של המקרה או השאלה." },
        { status: 400 }
      );
    }

    const routeResult = routeUserInquiryDeterministic(userMessage);

    return Response.json({
      ...routeResult,
      ok: true,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[Concierge] routing error:", err);
    return Response.json(
      { ok: false, error: err?.message || "Failed to process concierge request" },
      { status: 500 }
    );
  }
}
