/**
 * LEGAL TECH AI Division - GovID Portal & Self-Representation Checklist Engine
 * Step-by-step actionable guides for citizens and businesses filing documents independently
 * through Israeli national identification (GovID) and official court/enforcement portals.
 */

import type { ChecklistStep, GovIdPortalGuide, LegalTechCaseType } from "./types";
import { SMALL_CLAIM_RULES } from "../small-claim-rules";

export const GOV_PORTALS = {
  net_hamishpat: {
    portalName: "נט המשפט" as const,
    portalUrl: "https://www.court.gov.il",
    loginMethod: "GovID הזדהות לאומית" as const,
    description: "המערכת המרכזית לניהול תיקים בבתי משפט השלום, המחוזי, בתי הדין לעבודה ותביעות קטנות.",
  },
  eca_debtor: {
    portalName: "כלים שלובים (הוצל״פ)" as const,
    portalUrl: "https://fap.eca.gov.il",
    loginMethod: "GovID הזדהות לאומית" as const,
    description: "אזור אישי לחייבים ברשות האכיפה והגבייה — ביטול עיקולים, הגשת בקשות והסדרי תשלומים.",
  },
  eca_creditor: {
    portalName: "כלים שלובים (הוצל״פ)" as const,
    portalUrl: "https://fap.eca.gov.il",
    loginMethod: "GovID הזדהות לאומית" as const,
    description: "אזור אישי לזוכים ברשות האכיפה והגבייה — פתיחת תיקי פסק דין, ביצוע שיקים ושטרות.",
  },
  fines_center: {
    portalName: "המרכז לגביית קנסות" as const,
    portalUrl: "https://www.gov.il/he/service/payment_fines_center",
    loginMethod: "GovID הזדהות לאומית" as const,
    description: "רשות האכיפה והגבייה — המרכז לגביית קנסות, אגרות והוצאות משפטיות.",
  },
  labor_ministry: {
    portalName: "משרד העבודה" as const,
    portalUrl: "https://www.gov.il/he/departments/ministry_of_labor",
    loginMethod: "GovID הזדהות לאומית" as const,
    description: "מינהל הסדרה ואכיפת חוקי עבודה — הגשת תלונות כנגד מעסיקים מפרים.",
  },
};

/**
 * Returns a customized GovID checklist guide tailored to the specific case type.
 */
export function getGovIdChecklistForCase(caseType: LegalTechCaseType): GovIdPortalGuide {
  switch (caseType) {
    // ------------------------------------------------------------------------
    // 1. תביעות קטנות / הגנה
    // ------------------------------------------------------------------------
    case "small_claim":
      return {
        portalName: GOV_PORTALS.net_hamishpat.portalName,
        portalUrl: GOV_PORTALS.net_hamishpat.portalUrl,
        loginMethod: GOV_PORTALS.net_hamishpat.loginMethod,
        filingFeeIls: SMALL_CLAIM_RULES.feeMinIls, // 1% מסכום התביעה, מינימום (עד התקרה)
        steps: [
          {
            id: "sc_step_1",
            stepNumber: 1,
            title: "כניסה והזדהות במערכת 'נט המשפט'",
            description: "היכנסו לאתר נט המשפט ובחרו באפשרות 'כניסה באמצעות מערכת ההזדהות הלאומית (GovID)' עם תעודת זהות וקוד SMS.",
            actionUrl: "https://www.court.gov.il",
            actionLabel: "מעבר לנט המשפט",
            isRequired: true,
            practicalTips: ["מומלץ להשתמש בדפדפן Chrome או Edge במחשב שולחני ולא בטלפון נייד."],
          },
          {
            id: "sc_step_2",
            stepNumber: 2,
            title: "בחירת תפריט 'פתיחת תיק' ← 'תביעות קטנות'",
            description: "בתפריט העליון בחרו 'פתיחת תיק', סוג עניין: 'תביעות קטנות (ת״ק)', ובחרו את בית משפט השלום בעל הסמכות המקומית (מקום מגורי/עסקי הנתבע או מקום יצירת ההתחייבות).",
            isRequired: true,
            practicalTips: ["סמכות מקומית שגויה עלולה להוביל לבקשת העברת מקום דיון מצד הנתבע."],
          },
          {
            id: "sc_step_3",
            stepNumber: 3,
            title: "הזנת פרטי הצדדים",
            description: "הזינו את פרטיכם כתובע (שם, ת.ז, כתובת, טלפון, מייל) ואת פרטי הנתבע (שם מדויק, מספר ח.פ אם מדובר בחברה בע״מ, או ת.ז אם אדם פרטי).",
            isRequired: true,
            practicalTips: ["אם הנתבע הוא חברה בע״מ, יש לוודא ח.פ מדויק מול רשם החברות (ברשות התאגידים)."],
          },
          {
            id: "sc_step_4",
            stepNumber: 4,
            title: "צירוף קובץ כתב התביעה והנספחים",
            description: "העלו את קובץ ה-PDF שהופק במערכת 'על האספלט' כקובץ הראשי ('כתב תביעה'). לאחר מכן העלו את הנספחים הממוספרים (נספח א', ב' וכו').",
            isRequired: true,
            requiredAttachments: ["כתב תביעה (PDF)", "נספח ראיות / תכתובות / חשבוניות"],
            practicalTips: ["נט המשפט מאפשר העלאת קבצי PDF בגודל של עד 10MB לקובץ בודד."],
          },
          {
            id: "sc_step_5",
            stepNumber: 5,
            title: "תשלום אגרת בית משפט וקבלת מספר תיק",
            description: `שלמו את אגרת בית המשפט (${SMALL_CLAIM_RULES.feePercent}% מגובה התביעה, מינימום ${SMALL_CLAIM_RULES.feeMinIls} ₪) בכרטיס אשראי. עם סיום התשלום יוצג מספר התיק החדש שלכם (למשל: ת״ק 12345-09-26).`,
            isRequired: true,
            actionLabel: "שמור מספר תיק ומסמך פתיחה",
          },
        ],
      };

    case "statement_of_defense":
      return {
        portalName: GOV_PORTALS.net_hamishpat.portalName,
        portalUrl: GOV_PORTALS.net_hamishpat.portalUrl,
        loginMethod: GOV_PORTALS.net_hamishpat.loginMethod,
        filingFeeIls: 0, // אין אגרה על הגשת כתב הגנה
        steps: [
          {
            id: "def_step_1",
            stepNumber: 1,
            title: "הזדהות בנט המשפט ואיתור התיק",
            description: "היכנסו עם GovID ובצעו חיפוש תיק לפי מספר התיק המופיע בכתב התביעה שנמסר לכם.",
            actionUrl: "https://www.court.gov.il",
            isRequired: true,
            practicalTips: ["שימו לב למועד ההמצאה — בתביעות קטנות יש להגיש כתב הגנה תוך 30 ימים מקבלתו."],
          },
          {
            id: "def_step_2",
            stepNumber: 2,
            title: "הגשת מסמך לתיק קיים",
            description: "בתוך מסך התיק, לחצו על 'הגשת מסמך', בחרו סוג מסמך 'כתב הגנה'.",
            isRequired: true,
          },
          {
            id: "def_step_3",
            stepNumber: 3,
            title: "העלאת קובץ ההגנה והראיות",
            description: "העלו את קובץ כתב ההגנה המנוסח וכל מסמך המוכיח את טענותיכם כנספח.",
            isRequired: true,
            requiredAttachments: ["כתב הגנה חתום (PDF)", "ראיות סותרות / תכתובות"],
          },
        ],
      };

    // ------------------------------------------------------------------------
    // 2. הוצאה לפועל - חייבים (ביטול עיקולים, טופס 214)
    // ------------------------------------------------------------------------
    case "cancel_bank_seizure":
    case "salary_seizure_relief":
    case "vehicle_license_restriction":
    case "payment_order_consolidation":
      return {
        portalName: GOV_PORTALS.eca_debtor.portalName,
        portalUrl: GOV_PORTALS.eca_debtor.portalUrl,
        loginMethod: GOV_PORTALS.eca_debtor.loginMethod,
        filingFeeIls: 0, // בקשות חייב במסגרת טופס 214 פטורות מאגרה
        steps: [
          {
            id: "eca_d_1",
            stepNumber: 1,
            title: "כניסה לאזור האישי ברשות האכיפה והגבייה (כלים שלובים)",
            description: "היכנסו לאתר fap.eca.gov.il באמצעות GovID (הזדהות לאומית).",
            actionUrl: "https://fap.eca.gov.il",
            actionLabel: "מעבר לפורטל כלים שלובים",
            isRequired: true,
          },
          {
            id: "eca_d_2",
            stepNumber: 2,
            title: "איתור התיק ובחירת 'הגשת בקשת חייב (טופס 214)'",
            description: "ברשימת התיקים שלכם, אתרו את התיק שבו הוטל העיקול ובחרו 'הגשת בקשה'. קוד הבקשה: 214 (ביטול הליכים / עיקול).",
            isRequired: true,
            practicalTips: ["אם העיקול מוטל במספר תיקים, ניתן לבקש ביטול בכל תיק בנפרד או במסגרת בקשה לאיחוד תיקים/צו תשלומים."],
          },
          {
            id: "eca_d_3",
            stepNumber: 3,
            title: "העלאת הבקשה והאסמכתאות",
            description: "העלו את קובץ הבקשה שהוכן ב'על האספלט' וצרפו תלושי שכר / דפי חשבון בנק המוכיחים פגיעה בלתי מידתית או חסימת מחיה.",
            isRequired: true,
            requiredAttachments: ["בקשה מנומקת (טופס 214)", "3 תלושי שכר אחרונים", "דפי חשבון בנק 3 חודשים אחרונים"],
          },
          {
            id: "eca_d_4",
            stepNumber: 4,
            title: "מעקב אחר החלטת רשם ההוצאה לפועל",
            description: "החלטת רשם ניתנת לרוב תוך 24 עד 72 שעות. המערכת תשלח לכם התראה עם מתן ההחלטה.",
            isRequired: false,
          },
        ],
      };

    // ------------------------------------------------------------------------
    // 3. הוצאה לפועל - זוכים (פתיחת תיק פסק דין, שטרות ושיקים)
    // ------------------------------------------------------------------------
    case "open_judgment_case":
    case "bounced_checks_notes":
      return {
        portalName: GOV_PORTALS.eca_creditor.portalName,
        portalUrl: GOV_PORTALS.eca_creditor.portalUrl,
        loginMethod: GOV_PORTALS.eca_creditor.loginMethod,
        filingFeeIls: "לפי אגרה", // 1% מסכום החוב המבוצע, מינימום קבוע בחוק
        steps: [
          {
            id: "eca_c_1",
            stepNumber: 1,
            title: "כניסה לאזור זוכים בפורטל כלים שלובים",
            description: "היכנסו עם GovID ובחרו ב'פתיחת תיק הוצאה לפועל'.",
            actionUrl: "https://fap.eca.gov.il",
            isRequired: true,
          },
          {
            id: "eca_c_2",
            stepNumber: 2,
            title: "בחירת סוג תיק (פסק דין כספי או ביצוע שטר/שיק)",
            description: "בחרו 'ביצוע פסק דין' (אם קיים פס״ד שחלף מועדו) או 'ביצוע שטר/המחאה' (אם מדובר בשיק שחזר).",
            isRequired: true,
          },
          {
            id: "eca_c_3",
            stepNumber: 3,
            title: "העלאת פסק הדין או צילום השיק החוזר",
            description: "העלו את פסק הדין המאושר + פסיקתא, או סריקת השיק משני צדדיו עם חותמת ההחזרה של הבנק.",
            isRequired: true,
            requiredAttachments: ["פסק דין מקורי / סריקת שיק צבעונית דו צדדית", "מכתב התראה שנשלח לחייב בדואר רשום"],
            practicalTips: ["חובה לשמור את השיק המקורי בידיכם למקרה שתידרש הצגתו בלשכה."],
          },
          {
            id: "eca_c_4",
            stepNumber: 4,
            title: "תשלום אגרת פתיחת תיק",
            description: "שלמו את אגרת הפתיחה המקוזזת ישירות ונוספת אוטומטית לחוב החייב.",
            isRequired: true,
          },
        ],
      };

    // ------------------------------------------------------------------------
    // 4. דיני עבודה (בית הדין לעבודה / משרד העבודה)
    // ------------------------------------------------------------------------
    case "severance_and_constructive_dismissal":
    case "wage_delay_and_overtime":
    case "employer_warning_letter":
      return {
        portalName: GOV_PORTALS.net_hamishpat.portalName,
        portalUrl: GOV_PORTALS.net_hamishpat.portalUrl,
        loginMethod: GOV_PORTALS.net_hamishpat.loginMethod,
        filingFeeIls: 0, // תביעות שכר והלנת שכר עד גובה מסוים פטורות מאגרה בבית הדין לעבודה
        steps: [
          {
            id: "lab_1",
            stepNumber: 1,
            title: "משלוח מכתב ההתראה למעסיק בדואר רשום/מייל",
            description: "טרם הגשת תביעה בבית הדין, שלחו את מכתב הדרישה המנומק שהופק במערכת למעסיק ותנו לו 7-14 ימים לתקן את ההפרה.",
            isRequired: true,
            requiredAttachments: ["מכתב התראה חתום", "תחשיב הלנה ושעות נוספות"],
          },
          {
            id: "lab_2",
            stepNumber: 2,
            title: "כניסה לנט המשפט ← פתיחת תיק בבית הדין האזורי לעבודה",
            description: "אם המעסיק לא שילם, היכנסו עם GovID לנט המשפט ובחרו בית דין אזורי לעבודה לפי מקום העבודה.",
            actionUrl: "https://www.court.gov.il",
            isRequired: true,
          },
          {
            id: "lab_3",
            stepNumber: 3,
            title: "העלאת כתב התביעה (סע״ש) וטבלאות התחשיב",
            description: "העלו את כתב התביעה, תלושי שכר וטבלת תחשיב הזכויות וההלנה.",
            isRequired: true,
            requiredAttachments: ["כתב תביעה לבית הדין לעבודה", "תלושי שכר", "דו״חות נוכחות"],
          },
        ],
      };

    // ------------------------------------------------------------------------
    // 5. מקרקעין ושכירות (פינוי מושכר מהיר פרק י״ב)
    // ------------------------------------------------------------------------
    case "fast_tenant_eviction":
    case "deposit_refund_demand":
      return {
        portalName: GOV_PORTALS.net_hamishpat.portalName,
        portalUrl: GOV_PORTALS.net_hamishpat.portalUrl,
        loginMethod: GOV_PORTALS.net_hamishpat.loginMethod,
        filingFeeIls: 673, // אגרה קבועה לתביעה לפינוי מושכר לפי פרק י"ב
        steps: [
          {
            id: "ev_1",
            stepNumber: 1,
            title: "המצאת מכתב התראה וסיום חוזה לשוכר",
            description: "ודאו כי נמסר לשוכר מכתב התראה על הפרה יסודית ודרישת פינוי, ושבידיכם אסמכתת מסירה.",
            isRequired: true,
            requiredAttachments: ["מכתב התראה", "אישור מסירה / מעקב דואר רשום"],
          },
          {
            id: "ev_2",
            stepNumber: 2,
            title: "פתיחת תיק 'פינוי מושכר' (תפ״מ) בנט המשפט",
            description: "היכנסו עם GovID, בחרו פתיחת תיק שלום, סוג הליך: 'תביעה לפינוי מושכר' לפי פרק י״ב לתקנות סדר הדין האזרחי.",
            actionUrl: "https://www.court.gov.il",
            isRequired: true,
            practicalTips: ["תביעה לפינוי מושכר אינה כוללת סעדים כספיים; הסעד הכספי נתבע בנפרד."],
          },
          {
            id: "ev_3",
            stepNumber: 3,
            title: "העלאת כתב התביעה, תצהיר מאומת ונספחים",
            description: "לתביעת פינוי מושכר יש לצרף תצהיר עובדתי מאומת בידי עו״ד או מזכירות בית המשפט.",
            isRequired: true,
            requiredAttachments: ["כתב תביעה לפינוי מושכר", "חוזה שכירות", "תצהיר אימות עובדות"],
          },
        ],
      };

    // ------------------------------------------------------------------------
    // 6. צרכנות ותקשורת (ספאם סעיף 30א, מכר מרחוק)
    // ------------------------------------------------------------------------
    case "spam_law_claims":
    case "distance_selling_cancellation":
      return {
        portalName: GOV_PORTALS.net_hamishpat.portalName,
        portalUrl: GOV_PORTALS.net_hamishpat.portalUrl,
        loginMethod: GOV_PORTALS.net_hamishpat.loginMethod,
        filingFeeIls: 50,
        steps: [
          {
            id: "sp_1",
            stepNumber: 1,
            title: "איסוף וצילום כל הודעות הספאם והמספרים השולחים",
            description: "ודאו שבידיכם צילומי מסך ברורים המציגים את מספר הטלפון או זיהוי השולח, תאריך ושעה, והעדר הוראת הסרה חוקית.",
            isRequired: true,
            requiredAttachments: ["צילומי מסך של כל ההודעות", "מכתב דרישה מוקדם (אופציונלי אך מומלץ)"],
          },
          {
            id: "sp_2",
            stepNumber: 2,
            title: "פתיחת תיק תביעות קטנות בנט המשפט",
            description: "תביעת ספאם מוגשת בבית משפט לתביעות קטנות. פיצוי סטטוטורי: עד 1,000 ₪ לכל הודעה ללא צורך בהוכחת נזק.",
            actionUrl: "https://www.court.gov.il",
            isRequired: true,
          },
        ],
      };

    // ------------------------------------------------------------------------
    // 7. המרכז לגביית קנסות (פריסה והפחתת פיגורים)
    // ------------------------------------------------------------------------
    case "fine_reduction_and_installments":
    default:
      return {
        portalName: GOV_PORTALS.fines_center.portalName,
        portalUrl: GOV_PORTALS.fines_center.portalUrl,
        loginMethod: GOV_PORTALS.fines_center.loginMethod,
        filingFeeIls: 0,
        steps: [
          {
            id: "fc_1",
            stepNumber: 1,
            title: "כניסה לפורטל המרכז לגביית קנסות עם GovID",
            description: "היכנסו לאתר המרכז לגביית קנסות ברשות האכיפה והגבייה.",
            actionUrl: "https://www.gov.il/he/service/payment_fines_center",
            actionLabel: "מעבר לפורטל הקנסות",
            isRequired: true,
          },
          {
            id: "fc_2",
            stepNumber: 2,
            title: "איתור מספרי הדוחות/התיקים",
            description: "צפו ברשימת כל הקנסות והתיקים הרשומים על תעודת הזהות שלכם.",
            isRequired: true,
          },
          {
            id: "fc_3",
            stepNumber: 3,
            title: "הגשת בקשה להפחתת תוספות פיגורים ופריסה לתשלומים",
            description: "בחרו ב'הגשת בקשה', העלו את מכתב הפנייה המנומק שנערך ב'על האספלט' וצרפו מסמכים המעידים על מצב כלכלי/בריאותי.",
            isRequired: true,
            requiredAttachments: ["בקשה מנומקת להפחתת פיגורים", "אסמכתאות על מצב כלכלי (דפי בנק / אישורי קצבה)"],
          },
        ],
      };
  }
}
