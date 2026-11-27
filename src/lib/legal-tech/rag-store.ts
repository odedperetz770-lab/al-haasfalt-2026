/**
 * LEGAL TECH AI Division - Open Legal RAG Store & Templates Infrastructure
 * Provides verified statutory provisions, judicial guidelines, and draft outlines.
 *
 * Grounding Rule: 100% open public repositories (Wikisource Open Law Book, Knesset, Courts Administration).
 * Zero external proprietary dependencies or paid legal database lock-ins.
 */

import type { LegalTechCaseType } from "./types";
import { smallClaimsCeilingShekels } from "../small-claims-ceiling";

export interface LegalTemplateRecord {
  id: string;
  caseType: LegalTechCaseType;
  title: string;
  courtForum: string;
  governingStatutes: string[];
  clausesOutline: string[];
  mandatoryAnnexes: string[];
  sourceOrigin: string;
}

export interface StatutoryRecord {
  id: string;
  lawTitle: string;
  sectionNumber: string;
  sectionHeading: string;
  sectionText: string;
  sourceUrl?: string;
  applicableCaseTypes: LegalTechCaseType[];
}

/**
 * Built-in open legal templates fallback catalog.
 * Guarantees high-fidelity drafting even in offline / local / zero-state D1 environments.
 */
export const BUILTIN_LEGAL_TEMPLATES: Record<string, LegalTemplateRecord> = {
  small_claim: {
    id: "tpl_small_claim",
    caseType: "small_claim",
    title: "כתב תביעה - בית משפט לתביעות קטנות",
    courtForum: "בית משפט לתביעות קטנות",
    governingStatutes: [
      "חוק בתי המשפט [נוסח משולב], תשמ״ד-1984 (סעיף 60)",
      "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976",
    ],
    clausesOutline: [
      "מבוא ופרטי הצדדים (תובע ונתבע)",
      "הרקע העובדתי ועילת התביעה הכרונולוגית",
      "פירוט הנזקים וחישוב ראשי הנזק המדויקים",
      `סעד כספי מבוקש (עד תקרת ${smallClaimsCeilingShekels()})`,
    ],
    mandatoryAnnexes: [
      "העתק התכתבויות / מסרונים / דוא״ל",
      "קבלות, חשבוניות או הצעות מחיר לתיקון הנזק",
      "העתק מכתב התראה מוקדם ואישור מסירה",
    ],
    sourceOrigin: "נהלי הנהלת בתי המשפט וטפסי תקנות תביעות קטנות",
  },
  statement_of_defense: {
    id: "tpl_statement_of_defense",
    caseType: "statement_of_defense",
    title: "כתב הגנה - בית משפט לתביעות קטנות",
    courtForum: "בית משפט לתביעות קטנות",
    governingStatutes: [
      "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976 (תקנה 4)",
    ],
    clausesOutline: [
      "טענות מקדמיות (סמכות עניינית/מקומית, שיהוי, העדר יריבות)",
      "מענה עובדתי והכחשה מפורטת של טענות התביעה",
      "הפרכת שיעור הנזק הנטען והעדר קשר סיבתי",
      "סיכום ובקשה לדחיית התביעה וחיוב בהוצאות",
    ],
    mandatoryAnnexes: [
      "העתק כתב התביעה שהומצא",
      "ראיות סותרות / תכתובות מזמן אמת",
      "אסמכתאות תשלום / ביצוע התחייבויות",
    ],
    sourceOrigin: "טופס הגנה רשמי נט המשפט",
  },
  cancel_bank_seizure: {
    id: "tpl_execution_debtor_214",
    caseType: "cancel_bank_seizure",
    title: "בקשה דחופה לביטול עיקול חשבון בנק (טופס 214)",
    courtForum: "רשות האכיפה והגבייה - לשכת ההוצאה לפועל",
    governingStatutes: [
      "חוק ההוצאה לפועל, תשכ״ז-1967 (סעיף 22, 66א)",
      "חוק יסוד: כבוד האדם וחירותו (שמירה על קיום מינימלי בכבוד)",
    ],
    clausesOutline: [
      "מהות הבקשה: שחרור חשבון עו״ש ומסגרת מחיה דחופה",
      "הנסיבות האישיות, הבריאותיות והמשפחתיות של החייב",
      "פגיעה בלתי מידתית בקיום מינימלי בסיסי",
      "הצעה לתשלום חודשי קבוע וסביר בתיק",
    ],
    mandatoryAnnexes: [
      "תדפיסי עו״ש 3 חודשים אחרונים",
      "תלושי שכר / אישורי קצבה / הכנסה",
      "אסמכתאות להוצאות מחיה, שכירות ותרופות",
    ],
    sourceOrigin: "טופס 214 רשות האכיפה והגבייה",
  },
  bounced_checks_notes: {
    id: "tpl_execution_bounced_checks",
    caseType: "bounced_checks_notes",
    title: "בקשה לביצוע שטרות / המחאות שחוללו",
    courtForum: "רשות האכיפה והגבייה - לשכת ההוצאה לפועל",
    governingStatutes: [
      "חוק ההוצאה לפועל, תשכ״ז-1967 (סעיף 81א)",
      "פקודת השטרות [נוסח חדש]",
    ],
    clausesOutline: [
      "פרטי השטר וההמחאה שחוללה (מספר שיק, סכום, תאריך)",
      "נסיבות מתן השטר ועסקת היסוד",
      "מועד הצגת השטר וחילולו (א.כ.מ / נ.ה.ב)",
      "סכום החוב המעודכן כולל הפרשי ריבית והצמדה כחוק",
    ],
    mandatoryAnnexes: [
      "צילום ברור (חזית וגב) של השיק/שטר המקורי",
      "אישור הבנק בדבר סיבת החילול",
      "העתק מכתב התראה שנשלח למושך",
    ],
    sourceOrigin: "טופס 202 פתיחת תיק שטרות הוצל״פ",
  },
  severance_and_constructive_dismissal: {
    id: "tpl_labor_severance",
    caseType: "severance_and_constructive_dismissal",
    title: "כתב תביעה - הרעת תנאים מוחשית ופיצויי פיטורים (סעיף 11)",
    courtForum: "בית הדין האזורי לעבודה",
    governingStatutes: [
      "חוק פיצויי פיטורים, תשכ״ג-1963 (סעיף 11(א))",
      "חוק הגנת השכר, תשי״ח-1958",
      "חוק הודעה לעובד, תשס״ב-2002",
    ],
    clausesOutline: [
      "תקופת העבודה, היקף המשרה ושכר העבודה הקובע",
      "פירוט הרעת התנאים המוחשית או הפגיעה בזכויות קוגנטיות",
      "התראה בכתב שניתנה למעסיק טרם סיום ההעסקה",
      "חישוב פיצויי פיטורים, דמי הודעה מוקדמת והפרשים כספיים",
    ],
    mandatoryAnnexes: [
      "12 תלושי שכר אחרונים וטופס 106",
      "העתק מכתב התראה בכתב למעסיק",
      "מכתב התפטרות בדין מפוטר ואישורי מסירה",
    ],
    sourceOrigin: "טופס פתיחת הליך עבודה - נט המשפט",
  },
  fast_tenant_eviction: {
    id: "tpl_fast_tenant_eviction",
    caseType: "fast_tenant_eviction",
    title: "כתב תביעה לפינוי מושכר בהליך מהיר (פרק י״ב)",
    courtForum: "בית משפט השלום",
    governingStatutes: [
      "תקנות סדר הדין האזרחי, תשע״ט-2018 (תקנות 78-82, פרק י״ב)",
      "חוק השכירות והשאילה, תשל״א-1971",
      "חוק החוזים (תרופות בשל הפרת חוזה), תשל״א-1970",
    ],
    clausesOutline: [
      "פרטי הנכס והסכם השכירות התקף",
      "פירוט ההפרות היסודיות של השוכר (אי תשלום / אי פינוי במועד)",
      "מכתב התראה ודרישת פינוי בכתב שלא נענו",
      "הסעד המבוקש: צו פינוי וסילוק יד מיידי",
    ],
    mandatoryAnnexes: [
      "העתק הסכם שכירות חתום",
      "נסח טאבו או אסמכתת זכויות בנכס",
      "העתק דרישת פינוי ואישורי מסירה כדין",
      "תצהיר תמיכה עובדתי כחוק",
    ],
    sourceOrigin: "פרק י״ב לתקנות סדר הדין האזרחי",
  },
  spam_law_claims: {
    id: "tpl_consumer_spam",
    caseType: "spam_law_claims",
    title: "כתב תביעה לדוגמה - חוק הספאם (סעיף 30א)",
    courtForum: "בית משפט לתביעות קטנות",
    governingStatutes: [
      "חוק התקשורת (בזק ושידורים), תשמ״ב-1982 (סעיף 30א)",
      "הלכת שרון גוטר בוזגלו (הרתעת מפרסמים)",
    ],
    clausesOutline: [
      "קבלת דברי הפרסומת ללא הסכמה מפורשת מראש",
      "הפרת חובת זיהוי המפרסם והיעדר דרכי הסרה פשוטות כחוק",
      "דרישות הסרה שנשלחו והתעלמות הנתבע",
      "סעד מבוקש: פיצויים ללא הוכחת נזק (עד 1,000 ₪ לכל הודעה)",
    ],
    mandatoryAnnexes: [
      "צילומי מסך מלאים של ההודעות כולל מועד מדויק ומספר שולח",
      "העתק בקשות ההסרה שנשלחו",
      "אסמכתה לבירור זהות המפרסם (ח.פ./ת.ז.)",
    ],
    sourceOrigin: "מאגר תביעות פתוח - רשות להגנת הצרכן",
  },
  fine_reduction_and_installments: {
    id: "tpl_fines_center_relief",
    caseType: "fine_reduction_and_installments",
    title: "בקשה לפריסת תשלומים והפחתת תוספות פיגורים",
    courtForum: "המרכז לגביית קנסות, אגרות והוצאות",
    governingStatutes: [
      "חוק המרכז לגביית קנסות, אגרות והוצאות, תשנ״ה-1995 (סעיף 5ב, סעיף 5ג)",
    ],
    clausesOutline: [
      "פירוט מספרי הדו״חות והקנסות הרשומים במרכז הגבייה",
      "נסיבות אי התשלום במועד וטעמים מוצדקים לעיכוב",
      "פירוט מצב כלכלי, משפחתי ובריאותי עדכני",
      "הסדר תשלומים חודשי מוצע ומבוקש",
    ],
    mandatoryAnnexes: [
      "אישור מצב חובות עדכני מהמרכז לגביית קנסות",
      "דפי חשבון 3 חודשים ואישורי שכר/קצבאות",
      "מסמכים רפואיים / רווחה תומכים במידת הצורך",
    ],
    sourceOrigin: "טופס פנייה רשמי מרכז לגביית קנסות gov.il",
  },
};

/**
 * Built-in open statutory catalog provisions fallback.
 */
export const BUILTIN_STATUTORY_PROVISIONS: StatutoryRecord[] = [
  {
    id: "stat_bar_20",
    lawTitle: "חוק לשכת עורכי הדין, תשכ״א-1961",
    sectionNumber: "20",
    sectionHeading: "ייחוד פעולות המקצוע",
    sectionText:
      "הפעולות המנויות להלן לא יעשה אותן דרך עיסוק, או בתמורה אף שלא דרך עיסוק, אלא עורך דין; (1) ייצוג אדם אחר וכל פעולה אחרת בשמו לפני בתי משפט... (2) עריכת מסמכים בעלי אופי משפטי בשביל אדם אחר...",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_לשכת_עורכי_הדין",
    applicableCaseTypes: [
      "small_claim",
      "statement_of_defense",
      "cancel_bank_seizure",
      "salary_seizure_relief",
      "vehicle_license_restriction",
      "payment_order_consolidation",
      "open_judgment_case",
      "bounced_checks_notes",
      "severance_and_constructive_dismissal",
      "wage_delay_and_overtime",
      "employer_warning_letter",
      "fast_tenant_eviction",
      "deposit_refund_demand",
      "spam_law_claims",
      "distance_selling_cancellation",
      "fine_reduction_and_installments",
    ],
  },
  {
    id: "stat_comm_30a",
    lawTitle: "חוק התקשורת (בזק ושידורים), תשמ״ב-1982",
    sectionNumber: "30א",
    sectionHeading: "שיגור דבר פרסומת באמצעות מתקן בזק (חוק הספאם)",
    sectionText:
      "לא ישגר מפרסם דבר פרסומת... בלא קבלת הסכמתו המפורשת מראש של הנמען... שוגר דבר פרסומת ביודעין בניגוד להוראות סעיף זה, רשאי בית המשפט לפסוק בשל הפרה זו פיצויים שאינם תלויים בנזק בסכום שלא יעלה על 1,000 שקלים חדשים בשל כל דבר פרסומת שקיבל הנמען.",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_התקשורת_(בזק_ושידורים)",
    applicableCaseTypes: ["spam_law_claims"],
  },
  {
    id: "stat_labor_severance_11",
    lawTitle: "חוק פיצויי פיטורים, תשכ״ג-1963",
    sectionNumber: "11(א)",
    sectionHeading: "התפטרות לרגל הרעת תנאים מוחשית",
    sectionText:
      "התפטר עובד לרגל הרעה מוחשית בתנאי העבודה, או מחמת נסיבות אחרות שביחסי עבודה לגבי אותו העובד שבהן אין לדרוש ממנו כי ימשיך בעבודתו, רואים את ההתפטרות לענין חוק זה כפיטורים.",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_פיצויי_פיטורים",
    applicableCaseTypes: ["severance_and_constructive_dismissal", "employer_warning_letter"],
  },
  {
    id: "stat_wage_protection_5",
    lawTitle: "חוק הגנת השכר, תשי״ח-1958",
    sectionNumber: "5",
    sectionHeading: "איסור שכר כולל",
    sectionText:
      "עובד שחוק שעות עבודה ומנוחה חל לגביו ונקבע לו שכר עבודה הכולל תשלום בעד שעות נוספות או גמול עבודה במנוחה שבועית... רואים את השכר שנקבע כשכר רגיל בלבד...",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_הגנת_השכר",
    applicableCaseTypes: ["wage_delay_and_overtime", "employer_warning_letter"],
  },
  {
    id: "stat_courts_60",
    lawTitle: "חוק בתי המשפט [נוסח משולב], תשמ״ד-1984",
    sectionNumber: "60",
    sectionHeading: "שיפוט בתביעות קטנות",
    sectionText:
      `בית משפט לתביעות קטנות ידון בתביעה אזרחית שהגיש יחיד — לתשלום סכום שאינו עולה על הסכום שנקבע בצו (נכון לשנת 2026: ${smallClaimsCeilingShekels()})...`,
    sourceUrl: "https://he.wikisource.org/wiki/חוק_בתי_המשפט",
    applicableCaseTypes: ["small_claim", "statement_of_defense"],
  },
  {
    id: "stat_civil_procedure_eviction",
    lawTitle: "תקנות סדר הדין האזרחי, תשע״ט-2018",
    sectionNumber: "78-82",
    sectionHeading: "פרק י״ב: תביעה לפינוי מושכר",
    sectionText:
      "תובע רשאי להגיש תביעה לפינוי מושכר שאין עמה סעד כספי במסלול מהיר... כתב הגנה יוגש בתוך שלושים ימים ממועד המצאת כתב התביעה.",
    sourceUrl: "https://he.wikisource.org/wiki/תקנות_סדר_הדין_האזרחי",
    applicableCaseTypes: ["fast_tenant_eviction"],
  },
  {
    id: "stat_execution_81a",
    lawTitle: "חוק ההוצאה לפועל, תשכ״ז-1967",
    sectionNumber: "81א",
    sectionHeading: "הוצאה לפועל של שטרות והמחאות",
    sectionText:
      "שטר חליפין, שטר חוב ושיק כמשמעותם בפקודת השטרות ניתנים לביצוע כמו פסק דין של בית משפט.",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_ההוצאה_לפועל",
    applicableCaseTypes: ["open_judgment_case", "bounced_checks_notes"],
  },
  {
    id: "stat_fines_center_5",
    lawTitle: "חוק המרכז לגביית קנסות, אגרות והוצאות, תשנ״ה-1995",
    sectionNumber: "5ב-5ג",
    sectionHeading: "פריסת תשלומים והפחתת תוספות פיגורים",
    sectionText:
      "מנהל המרכז רשאי לפרוס את תשלום החוב לתשלומים או לדחות את מועד פרעונו... וכן להפחית מתוספת הפיגורים אם שוכנע כי הפיגור נבע מסיבות שאינן תלויות בחייב.",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_המרכז_לגביית_קנסות",
    applicableCaseTypes: ["fine_reduction_and_installments"],
  },
];

/**
 * Retrieves a legal template for the specified case type from D1 or in-memory fallback.
 */
export async function getTemplateForCaseType(
  caseType: LegalTechCaseType,
  db?: any
): Promise<LegalTemplateRecord> {
  if (db) {
    try {
      const row = await db
        .prepare("SELECT * FROM lt_legal_templates WHERE case_type = ? AND is_active = 1 LIMIT 1")
        .bind(caseType)
        .first();

      if (row) {
        return {
          id: row.id,
          caseType: row.case_type,
          title: row.title,
          courtForum: row.court_forum,
          governingStatutes: JSON.parse(row.governing_statutes || "[]"),
          clausesOutline: JSON.parse(row.clauses_outline || "[]"),
          mandatoryAnnexes: JSON.parse(row.mandatory_annexes || "[]"),
          sourceOrigin: row.source_origin,
        };
      }
    } catch (e) {
      console.warn("[RAG-Store] D1 template lookup failed, using fallback:", e);
    }
  }

  return (
    BUILTIN_LEGAL_TEMPLATES[caseType] || {
      id: `tpl_default_${caseType}`,
      caseType,
      title: `מסמך משפטי - ${caseType}`,
      courtForum: "ערכאה מוסמכת",
      governingStatutes: ["הדין הישראלי החל"],
      clausesOutline: ["מבוא ופרטי הצדדים", "פירוט עובדתי", "הסעד המבוקש"],
      mandatoryAnnexes: ["ראיות ואסמכתאות תומכות"],
      sourceOrigin: "תבנית מערכת פתוחה",
    }
  );
}

/**
 * Retrieves applicable statutory citations for a given case type.
 */
export async function getStatutoryCitationsForCaseType(
  caseType: LegalTechCaseType,
  db?: any
): Promise<StatutoryRecord[]> {
  if (db) {
    try {
      const { results } = await db
        .prepare("SELECT * FROM lt_statutory_catalog")
        .all();

      if (results && results.length > 0) {
        const matched = results
          .filter((r: any) => {
            try {
              const types = JSON.parse(r.applicable_case_types || "[]");
              return types.includes(caseType) || types.includes("all");
            } catch {
              return false;
            }
          })
          .map((r: any) => ({
            id: r.id,
            lawTitle: r.law_title,
            sectionNumber: r.section_number,
            sectionHeading: r.section_heading || "",
            sectionText: r.section_text,
            sourceUrl: r.source_url,
            applicableCaseTypes: JSON.parse(r.applicable_case_types || "[]"),
          }));

        if (matched.length > 0) return matched;
      }
    } catch (e) {
      console.warn("[RAG-Store] D1 statutory lookup failed, using fallback:", e);
    }
  }

  return BUILTIN_STATUTORY_PROVISIONS.filter((p) =>
    p.applicableCaseTypes.includes(caseType)
  );
}

/**
 * Retrieves comprehensive grounding context (template outline + open statutory excerpts)
 * to inject into Claude/Gemini prompts.
 */
export async function retrieveGroundingContext(
  caseType: LegalTechCaseType,
  db?: any
): Promise<{
  template: LegalTemplateRecord;
  statutes: StatutoryRecord[];
  formattedPromptContext: string;
}> {
  const template = await getTemplateForCaseType(caseType, db);
  const statutes = await getStatutoryCitationsForCaseType(caseType, db);

  const statutesBlock = statutes
    .map(
      (s) =>
        `• ${s.lawTitle} (סעיף ${s.sectionNumber}${s.sectionHeading ? ` - ${s.sectionHeading}` : ""}): "${s.sectionText}"`
    )
    .join("\n");

  const outlineBlock = template.clausesOutline.map((c, i) => `${i + 1}. ${c}`).join("\n");
  const annexesBlock = template.mandatoryAnnexes.map((a) => `• ${a}`).join("\n");

  const formattedPromptContext = `
[מאגר משפטי פתוח ומחייב - הנחיות עריכה]:
ערכאה שיפוטית: ${template.courtForum}
מקור תבנית פתוח: ${template.sourceOrigin}

סעיפי חוק רלוונטיים ממאגר החקיקה הפתוח:
${statutesBlock}

מבנה סעיפים מחייב לכתב הטענות:
${outlineBlock}

נספחי חובה שיש לאזכר בכתב הטענות:
${annexesBlock}
`.trim();

  return {
    template,
    statutes,
    formattedPromptContext,
  };
}
