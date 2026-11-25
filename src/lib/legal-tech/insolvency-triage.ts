/**
 * Insolvency Triage Roadmap Engine
 * Deterministic rules based on the 150K ILS statutory threshold and Entity Type
 * pursuant to the Israeli Insolvency and Economic Rehabilitation Law, 2018 (תשע"ח-2018).
 */

import { generateText } from "../ai-generate";

export type InsolvencyEntityType = "individual" | "corporation";

export interface InsolvencyTriageInput {
  entity_type: InsolvencyEntityType;
  total_debt_ils: number;
  monthly_net_income_ils?: number;
  assets_estimated_ils?: number;
  has_bank_restrictions?: boolean;
  has_active_seizures?: boolean;
  is_operational_business?: boolean;
  primary_debt_type?: "suppliers" | "banks" | "tax_authorities" | "rent_commercial" | "personal_loans" | "other";
}

export interface RoadmapStep {
  step_number: number;
  title_he: string;
  description_he: string;
  responsible_body: string;
  estimated_timeline: string;
  action_required: string;
  required_documents: string[];
}

export interface InsolvencyTriageOutput {
  ok: boolean;
  entity_type: InsolvencyEntityType;
  total_debt_ils: number;
  threshold_rule_applied: string;
  designated_forum_he: string;
  track_title_he: string;
  track_code: "execution_short_track" | "official_receiver_magistrate" | "district_court_corporate";
  roadmap_steps: RoadmapStep[];
  statutory_warnings_he: string[];
  exempt_assets_he: string[];
  non_dischargeable_debts_he: string[];
  official_portal_link: string;
  official_portal_name: string;
  mandatory_disclaimer_he: string;
  recommended_immediate_action: string;
}

export const STATUTORY_DEBT_THRESHOLD_ILS = 150_000;

export const INSOLVENCY_MANDATORY_DISCLAIMER =
  "שאלון זה מהווה כלי עזר טכנולוגי למיפוי ראשוני של מסלול הדין המתאים בלבד, " +
  "ואינו מהווה ייעוץ משפטי או תחליף לייצוג על ידי עורך דין המתמחה בחדלות פירעון. " +
  "ההחלטה על פתיחת הליך חדלות פירעון נושאת השלכות כלכליות ואישיות כבדות משקל.";

/**
 * Hardcoded deterministic engine for Israeli Insolvency Law triage.
 */
export function evaluateInsolvencyTriage(
  input: InsolvencyTriageInput
): InsolvencyTriageOutput {
  const { entity_type, total_debt_ils } = input;
  const debt = Math.max(0, Number(total_debt_ils) || 0);

  // 1. Corporation / Company Track
  if (entity_type === "corporation") {
    return {
      ok: true,
      entity_type: "corporation",
      total_debt_ils: debt,
      threshold_rule_applied: "תאגיד / חברה בע\"מ: סמכות ייחודית לבית המשפט המחוזי ללא תלות בסכום החוב (חלק ג' לחוק).",
      designated_forum_he: "בית המשפט המחוזי (מחלקת חדלות פירעון תאגידים)",
      track_title_he: "הליכי חדלות פירעון, הקפאת הליכים והבראת חברות",
      track_code: "district_court_corporate",
      official_portal_link: "https://www.gov.il/he/service/corporate-insolvency-request",
      official_portal_name: "פורטל נט-המשפט / הממונה על הליכי חדלות פירעון תאגידים",
      recommended_immediate_action:
        "הקפאת כל פעולה הפוגעת בשווי נכסי החברה ופנייה מיידית לעו״ד לניסוח בקשה לצו פתיחת הליכים במחוזי.",
      mandatory_disclaimer_he: INSOLVENCY_MANDATORY_DISCLAIMER,
      statutory_warnings_he: [
        "אחריות דירקטורים ונושאי משרה (סעיף 288 לחוק): חלה חובה לנקוט אמצעים סבירים לצמצום היקף חדלות הפירעון.",
        "ערבויות אישיות אינן מתבטלות: פתיחת הליך לחברה אינה עוצרת תביעות אישיות כנגד בעלי מניות שחתמו כערבים.",
        "איסור העדפת נושים: פירעון חוב לספק או קרוב משפחה בסמוך לפתיחת ההליך עשוי להתבטל בידי הנאמן.",
      ],
      exempt_assets_he: ["אין פטורים אישיים בתאגיד - כלל נכסי החברה משמשים לפירעון קופת הנשייה."],
      non_dischargeable_debts_he: [
        "חובות שנוצרו במרמה או עבירה פלילית של מנהלי התאגיד",
        "חובות ניכויים (מס הכנסה / ביטוח לאומי) שלא הועברו כדין",
      ],
      roadmap_steps: [
        {
          step_number: 1,
          title_he: "הגשת בקשה לצו פתיחת הליכים לבית המשפט המחוזי",
          description_he: "הגשת בקשה מנומקת מלווה בדו״חות כספיים מבוקרים, פירוט נכסים ורשימת נושים מלאה.",
          responsible_body: "בית המשפט המחוזי והממונה",
          estimated_timeline: "1–14 ימים",
          action_required: "הגשת כתבי טענות וטפסים מקוונים בפורטל נט-המשפט",
          required_documents: ["דוחות כספיים מבוקרים", "רטרוספקטיבת מאזן בוחן", "רשימת עובדים וחובות שכר", "פירוט ערבויות אישיות"],
        },
        {
          step_number: 2,
          title_he: "הכרעה בין מסלול שיקום והבראה לבין פירוק החברה",
          description_he: "בית המשפט בוחן אם יש סיכוי סביר להבראת החברה (הקפאת הליכים) או שיש להורות על פירוק וחיסול.",
          responsible_body: "שופט בית המשפט המחוזי",
          estimated_timeline: "14–30 ימים",
          action_required: "הצגת תוכנית הפעלה עסקית או הסכמה לפירוק",
          required_documents: ["תוכנית עסקית ותזרים מזומנים חזוי", "עמדת הנושים המובטחים (בנקים)"],
        },
        {
          step_number: 3,
          title_he: "מינוי נאמן ותפיסת נכסי התאגיד",
          description_he: "הנאמן נכנס בנעלי הנהלת החברה, מנהל את הפעילות או מממש את הציוד, הלקוחות והנכסים.",
          responsible_body: "נאמן בית המשפט",
          estimated_timeline: "3–9 חודשים",
          action_required: "מסירת כל המפתחות, הקבצים והססמאות לנאמן",
          required_documents: ["פרוטוקול מסירת נכסים", "רשימת חובות לקוחות לגבייה"],
        },
        {
          step_number: 4,
          title_he: "בדיקת תביעות חוב וחלוקת דיבידנד לפי סדרי קדימויות",
          description_he: "חלוקת הכספים שנאספו לפי מדרג: שכר עובדים בדין קדימה, נושים מובטחים, ויתרת נושים רגילים.",
          responsible_body: "הנאמן ובית המשפט המחוזי",
          estimated_timeline: "9–18 חודשים",
          action_required: "אישור דוח חלוקה סופי וחיסול החברה ברשם החברות",
          required_documents: ["הכרעות בתביעות חוב", "דוח כספי סופי של הנאמן"],
        },
      ],
    };
  }

  // 2. Individual Track: <= 150,000 ILS (Execution Office / רשם ההוצל״פ)
  if (debt <= STATUTORY_DEBT_THRESHOLD_ILS) {
    return {
      ok: true,
      entity_type: "individual",
      total_debt_ils: debt,
      threshold_rule_applied: `יחיד עם סך חובות עד ${STATUTORY_DEBT_THRESHOLD_ILS.toLocaleString("he-IL")} ₪: סמכות בלעדית לרשם ההוצאה לפועל (מסלול מקוצר).`,
      designated_forum_he: "רשם ההוצאה לפועל (רשות האכיפה והגבייה)",
      track_title_he: "חדלות פירעון ליחיד בעל חובות נמוכים (מסלול מהיר בהוצל״פ)",
      track_code: "execution_short_track",
      official_portal_link: "https://www.gov.il/he/service/debt-settlement-low-amount",
      official_portal_name: "פורטל רשות האכיפה והגבייה (GovID)",
      recommended_immediate_action:
        "איסוף דפי חשבון 3 חודשים ומילוי טופס בקשה מקוון לרשם ההוצל״פ לעיכוב הליכים מיידי.",
      mandatory_disclaimer_he: INSOLVENCY_MANDATORY_DISCLAIMER,
      statutory_warnings_he: [
        "הגבלת כרטיסי אשראי וצ'קים: ממועד מתן הצו יחול איסור שימוש באשראי והמחאות.",
        "איסור יציאה מהארץ: צו עיכוב יציאה מוטל כברירת מחדל עד תום ההליך (ניתן לביטול בערבות לנסיעות עבודה מוכחות).",
        "חובת עמידה בתשלומים: אי-תשלום הצו החודשי יוביל לביטול ההליך והחזרת העיקולים באופן מיידי.",
      ],
      exempt_assets_he: [
        "כלי אוכל ובגדים בסיסיים של החייב ומשפחתו",
        "רכב המשמש לצורכי פרנסה חיוניים של סוכן שטח (עד לתקרה שנקבעה בתקנות)",
        "מיטת שינה וציוד לימודי לילדים",
      ],
      non_dischargeable_debts_he: [
        "חוב מזונות לפי פסק דין",
        "קנסות פליליים או מנהליים",
        "חובות שנוצרו במרמה או עבירה",
      ],
      roadmap_steps: [
        {
          step_number: 1,
          title_he: "מילוי שאלון מקוון והגשת בקשה לרשם ההוצל״פ",
          description_he: "הגשת טופס 501 בפורטל רשות האכיפה והגבייה בצירוף הצהרת כושר פירעון ומסמכי הכנסות.",
          responsible_body: "רשם ההוצאה לפועל",
          estimated_timeline: "1–7 ימים",
          action_required: "הגשה דיגיטלית בפורטל GovID",
          required_documents: ["3 תלושי שכר / אישור רו״ח", "3 חודשי תדפיסי עו״ש מכל הבנקים", "ריכוז יתרות חוב"],
        },
        {
          step_number: 2,
          title_he: "מתן צו פתיחת הליכים והקפאה אוטומטית של העיקולים",
          description_he: "רשם ההוצל״פ מוציא צו שמקפיא מיידית עיקולי משכורת, עיקולי חשבון בנק והגבלות רישיון נהיגה.",
          responsible_body: "רשם ההוצאה לפועל",
          estimated_timeline: "תוך 30 יום",
          action_required: "מסירת הצו למעסיק ולבנק לשחרור מיידי של המשכורת",
          required_documents: ["צו פתיחת הליכים חתום דיגיטלית"],
        },
        {
          step_number: 3,
          title_he: "קביעת תוכנית פירעון חודשית מקוצרת (3–4 שנים)",
          description_he: "רשם ההוצל״פ קובע צו תשלומים חודשי שפוי המתאים ליכולתו הכלכלית הריאלית של החייב.",
          responsible_body: "רשם ההוצל״פ והנושים",
          estimated_timeline: "עד 6 חודשים ממתן הצו",
          action_required: "תשלום חודשי קבוע בהוראת קבע / שוברים",
          required_documents: ["דוחות הכנסות והוצאות תקופתיים"],
        },
        {
          step_number: 4,
          title_he: "קבלת צו הפטר מלא ומחיקת יתרת החובות",
          description_he: "עם השלמת תוכנית התשלומים מקבל החייב הפטר חלוט ומחיקה של כל החובות בני הפטר.",
          responsible_body: "רשם ההוצאה לפועל",
          estimated_timeline: "עם סיום התוכנית (בדרך כלל 36 חודשים)",
          action_required: "קבלת תעודת הפטר וסגירת כל תיקי ההוצל״פ",
          required_documents: ["אישור עמידה מלאה בתוכנית הפירעון"],
        },
      ],
    };
  }

  // 3. Individual Track: > 150,000 ILS (Official Receiver / Magistrate Court)
  return {
    ok: true,
    entity_type: "individual",
    total_debt_ils: debt,
    threshold_rule_applied: `יחיד עם סך חובות מעל ${STATUTORY_DEBT_THRESHOLD_ILS.toLocaleString("he-IL")} ₪: סמכות הממונה על הליכי חדלות פירעון ובית משפט השלום (חלק ב' לחוק).`,
    designated_forum_he: "הממונה על הליכי חדלות פירעון (משרד המשפטים) ובית משפט השלום",
    track_title_he: "הליכי חדלות פירעון ושיקום כלכלי ליחיד בעל חובות גבוהים",
    track_code: "official_receiver_magistrate",
    official_portal_link: "https://www.gov.il/he/service/individual-insolvency-request",
    official_portal_name: "פורטל הממונה על הליכי חדלות פירעון (משרד המשפטים)",
    recommended_immediate_action:
      "פתיחת תיק מקוון באתר הממונה, הגשת דוח מצב כלכלי מפורט, ותשלום אגרת פתיחת תיק.",
    mandatory_disclaimer_he: INSOLVENCY_MANDATORY_DISCLAIMER,
    statutory_warnings_he: [
      "חובת שיתוף פעולה מלאה עם הנאמן שמונה בידי בית המשפט, כולל התייצבות לחקירות כושר פירעון.",
      "חובת דיווח דו-חודשי על הכנסות והוצאות מלווה בקבלות וחשבוניות על כל הוצאה מעל 200 ₪.",
      "חוסר תום לב או הברחת נכסים יגררו ביטול ההליך, חידוש העיקולים ואף חשיפה להליכים פליליים.",
    ],
    exempt_assets_he: [
      "מיטלטלין הכרחיים למגורים ולפרנסה בסיסית",
      "פנסיה וקופות גמל עד לתקרה מוגנת בחוק (למעט רכיבי פיצויים נזילים)",
      "זכויות דיור מוגן בהתאם להוראות סעיף 229 לחוק",
    ],
    non_dischargeable_debts_he: [
      "חוב מזונות",
      "קנסות פליליים או מנהליים למדינה",
      "חובות שנוצרו במרמה או בגניבה",
    ],
    roadmap_steps: [
      {
        step_number: 1,
        title_he: "הגשת בקשה דיגיטלית לממונה על הליכי חדלות פירעון",
        description_he: "מילוי דוח מקיף על חובות, נכסים, מקורות הכנסה והוצאות משק הבית באתר משרד המשפטים.",
        responsible_body: "הממונה על הליכי חדלות פירעון",
        estimated_timeline: "1–14 ימים",
        action_required: "הזנה מקוונת ותשלום פיקדון אגרה",
        required_documents: ["דוח מצב כלכלי מלא", "שומות מס / תלושי שכר לשנתיים", "דפי חשבון בנק לשנה אחרונה"],
      },
      {
        step_number: 2,
        title_he: "מתן צו פתיחת הליכים, מינוי נאמן ועיכוב הליכים",
        description_he: "הממונה מוציא צו פתיחת הליכים, ממנה נאמן לחקירת המקרה ומקפיא את כל הליכי הגבייה המשפטיים.",
        responsible_body: "הממונה והנאמן",
        estimated_timeline: "תוך 30 יום מיום הגשת הבקשה",
        action_required: "יצירת קשר עם הנאמן ותחילת תשלום הצו החודשי",
        required_documents: ["צו פתיחת הליכים רשמי"],
      },
      {
        step_number: 3,
        title_he: "תקופת ביניים וחקירת הנאמן (9 חודשים)",
        description_he: "בדיקת תביעות החוב של הנושים, חקירת כושר הפירעון של היחיד, וגיבוש המלצה לתוכנית שיקום כלכלי.",
        responsible_body: "הנאמן ובית משפט השלום",
        estimated_timeline: "9 חודשים",
        action_required: "הגשת דוחות דו-חודשיים והתייצבות לחקירה",
        required_documents: ["דוחות דו-חודשיים על הכנסות והוצאות עם קבלות"],
      },
      {
        step_number: 4,
        title_he: "דיון בבית משפט השלום ומתן צו לשיקום כלכלי",
        description_he: "שופט בית משפט השלום קובע תוכנית תשלומים קבועה של כ-36 חודשים שבסופה יינתן הפטר מלא.",
        responsible_body: "בית משפט השלום",
        estimated_timeline: "כ-12 חודשים מיום פתיחת ההליך",
        action_required: "התייצבות לדיון בבית המשפט",
        required_documents: ["דוח מסכם של הנאמן והמלצת הממונה"],
      },
      {
        step_number: 5,
        title_he: "הפטר חובות מלא וסגירת ההליך",
        description_he: "עם עמידה בתוכנית התשלומים שנקבעה בצו השיקום הכלכלי, מקבל היחיד הפטר חלוט מכל חובותיו בני הפטר.",
        responsible_body: "בית משפט השלום",
        estimated_timeline: "36 חודשים לאחר מתן הצו",
        action_required: "הגשת בקשה להפטר חלוט",
        required_documents: ["אישור הנאמן על סיום התשלומים כסדרם"],
      },
    ],
  };
}

/**
 * Worker API Handler: POST /api/legal-tech/insolvency-triage
 */
export async function handleInsolvencyTriageRequest(
  request: Request,
  _env?: any
): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as InsolvencyTriageInput;

    if (!body || !body.entity_type) {
      return Response.json(
        { ok: false, error: "Missing required parameter: entity_type ('individual' | 'corporation')" },
        { status: 400 }
      );
    }

    const output = evaluateInsolvencyTriage(body);

    // Use LLM solely to format the final empathetic Roadmap & Document Checklist
    if (_env && (_env.ANTHROPIC_API_KEY)) {
      try {
        const prompt = `אתה עוזר ניסוח במסגרת מחולל המסמכים של 'על האספלט'.
קבל תוצאת אבחון דטרמיניסטית של חדלות פירעון:
- מסלול: ${output.track_title_he}
- ערכאה: ${output.designated_forum_he}
- סך חובות: ${output.total_debt_ils} ₪

נסח פסקה אמפתית קצרה ומעודדת (עד 2-3 משפטים) עבור הפונה, המסבירה את מטרת ההליך (שיקום כלכלי ופתיחת דף חדש).
אל תשנה שום עובדה משפטית או ערכאה!`;

        const aiRes = await generateText(_env, "document_qa", { prompt });
        if (aiRes && aiRes.text) {
          output.recommended_immediate_action = `${aiRes.text.trim()}\n\nהמלצה לפעולה ראשונית: ${output.recommended_immediate_action}`;
        }
      } catch (e) {
        console.warn("[InsolvencyTriage] AI empathetic formatting fallback:", e);
      }
    }

    return Response.json({
      ...output,
      ok: true,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[InsolvencyTriage] evaluation error:", err);
    return Response.json(
      { ok: false, error: err?.message || "Failed to evaluate insolvency triage" },
      { status: 500 }
    );
  }
}
