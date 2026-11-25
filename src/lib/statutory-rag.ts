/**
 * Statutory Law Chunks & Open Legal RAG Engine
 * Programmatic ingestion, section-by-section chunking, and semantic grounding.
 *
 * Target Canonical Laws (100% Free & Open Public Sources):
 * 1. חוק החוזים (חלק כללי), תשל"ג-1973
 * 2. חוק החוזים (תרופות בשל הפרת חוזה), תשל"א-1970
 * 3. חוק הגנת השכר, תשי"ח-1958
 * 4. תקנות שיפוט בתביעות קטנות (סדרי דין), תשל"ז-1976
 */

export interface StatutoryChunk {
  id: string;
  law_name: string;
  section_number: string;
  topic: string;
  content: string;
  source_origin: string;
  score?: number;
}

export const CANONICAL_TARGET_LAWS = [
  "חוק החוזים (חלק כללי), תשל\"ג-1973",
  "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
  "חוק הגנת השכר, תשי\"ח-1958",
  "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
] as const;

/**
 * Built-in verified statutory chunks for the 4 canonical laws.
 * Ensures zero-latency grounding and local fallback reliability.
 */
export const BUILTIN_CANONICAL_CHUNKS: StatutoryChunk[] = [
  // --- 1. חוק החוזים (חלק כללי), תשל"ג-1973 ---
  {
    id: "contracts_gen_sec_1",
    law_name: "חוק החוזים (חלק כללי), תשל\"ג-1973",
    section_number: "1",
    topic: "כריתת חוזה",
    content: "חוזה נכרת בדרך של הצעה וקיבול לפי הוראות פרק זה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_gen_sec_12",
    law_name: "חוק החוזים (חלק כללי), תשל\"ג-1973",
    section_number: "12",
    topic: "תום לב במשא ומתן",
    content:
      "(א) במשא ומתן לקראת כריתתו של חוזה חייב אדם לנהוג בדרך מקובלת ובתום לב. (ב) צד שלא נהג בדרך מקובלת ובתום לב חייב לצד השני פיצויים בעד הנזק שנגרם לו עקב המשא ומתן או עקב כריתת החוזה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_gen_sec_14",
    law_name: "חוק החוזים (חלק כללי), תשל\"ג-1973",
    section_number: "14",
    topic: "טעות",
    content:
      "(א) מי שהתקשר בחוזה עקב טעות וניתן להניח שלולא הטעות לא היה מתקשר בחוזה והצד השני ידע או היה עליו לדעת על כך, רשאי לבטל את החוזה. (ב) מי שהתקשר בחוזה עקב טעות וניתן להניח שלולא הטעות לא היה מתקשר בחוזה והצד השני לא ידע ולא היה עליו לדעת על כך, רשאי בית המשפט, לפי בקשת הצד שטעה, לבטל את החוזה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_gen_sec_15",
    law_name: "חוק החוזים (חלק כללי), תשל\"ג-1973",
    section_number: "15",
    topic: "הטעיה",
    content:
      "מי שהתקשר בחוזה עקב טעות שהיא תוצאת הטעיה שהטעהו הצד השני או אחר מטעמו, רשאי לבטל את החוזה; לענין זה, 'הטעיה' - לרבות אי-גילוין של עובדות אשר לפי דין, לפי נוהג או לפי הנסיבות היה על הצד השני לגלותן.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_gen_sec_30",
    law_name: "חוק החוזים (חלק כללי), תשל\"ג-1973",
    section_number: "30",
    topic: "חוזה פסול",
    content: "חוזה שכריתתו, תכנו או מטרתו הם בלתי חוקיים, בלתי מוסריים או סותרים את תקנת הציבור - בטל.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_gen_sec_39",
    law_name: "חוק החוזים (חלק כללי), תשל\"ג-1973",
    section_number: "39",
    topic: "קיום בתום לב",
    content: "בקיום של חיוב הנובע מחוזה יש לנהוג בדרך מקובלת ובתום לב; והוא הדין לגבי השימוש בזכות הנובעת מחוזה.",
    source_origin: "ספר החוקים הפתוח",
  },

  // --- 2. חוק החוזים (תרופות בשל הפרת חוזה), תשל"א-1970 ---
  {
    id: "contracts_rem_sec_1",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "1",
    topic: "הגדרת הפרה",
    content: "'הפרה' - מעשה או מחדל שהם בניגוד לחוזה; 'נפגע' - מי שזכאי לקיום החוזה שהופר; 'אכיפה' - לרבות צו לסילוק חיוב כספי או צו עשה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_2",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "2",
    topic: "תרופות הנפגע",
    content: "הופר חוזה, זכאי הנפגע לתבוע את אכיפתו או לבטל את החוזה, וזכאי הוא לפיצויים, בנוסף על אחת התרופות האמורות או במקומן.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_6",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "6",
    topic: "הפרה יסודית",
    content:
      "לענין סימן זה, 'הפרה יסודית' - הפרה שניתן להניח לגביה שאדם סביר לא היה מתקשר באותו חוזה אילו ראה מראש את ההפרה ותוצאותיה, או הפרה שהוסכם עליה בחוזה שתיחשב ליסודית.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_7",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "7",
    topic: "הזכות לביטול",
    content:
      "(א) הנפגע זכאי לבטל את החוזה אם הפרת החוזה היתה יסודית. (ב) היתה הפרת החוזה לא-יסודית, זכאי הנפגע לבטל את החוזה לאחר שנתן תחילה למפר ארכה לקיומו והחוזה לא קוים תוך זמן סביר לאחר מתן הארכה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_9",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "9",
    topic: "השבה לאחר ביטול",
    content:
      "(א) משבוטל החוזה, חייב המפר להשיב לנפגע מה שקיבל על פי החוזה, או לשלם לו את שוויו של מה שקיבל אם ההשבה היא בלתי אפשרית או בלתי סבירה; והנפגע חייב להשיב למפר מה שקיבל על פי החוזה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_10",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "10",
    topic: "פיצויים בעד נזק",
    content:
      "הנפגע זכאי לפיצויים בעד הנזק שנגרם לו עקב ההפרה ותוצאותיה ושהמפר ראה אותו או שהיה עליו לראותו מראש, בעת כריתת החוזה, כתוצאה מסתברת של ההפרה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_14",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "14",
    topic: "הקטנת הנזק",
    content:
      "(א) אין המפר חייב בפיצויים בעד נזק שהנפגע יכול היה, באמצעים סבירים, למנוע או להקטין. (ב) הוציא הנפגע הוצאות סבירות למניעת הנזק או להקטנתו, חייב המפר לשפותו עליהן.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "contracts_rem_sec_15",
    law_name: "חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970",
    section_number: "15",
    topic: "פיצויים מוסכמים",
    content:
      "(א) הסכימו הצדדים מראש על שיעור פיצויים (להלן - פיצויים מוסכמים), יהיו הפיצויים כמוסכם, ללא הוכחת נזק; אולם רשאי בית המשפט להפחיתם אם מצא שהפיצויים נקבעו ללא כל יחס סביר לנזק שניתן היה לראותו מראש בעת כריתת החוזה כתוצאה מסתברת של ההפרה.",
    source_origin: "ספר החוקים הפתוח",
  },

  // --- 3. חוק הגנת השכר, תשי"ח-1958 ---
  {
    id: "wage_protect_sec_5",
    law_name: "חוק הגנת השכר, תשי\"ח-1958",
    section_number: "5",
    topic: "איסור שכר כולל",
    content:
      "עובד שחוק שעות עבודה ומנוחה, תשי\"א-1951, חל לגביו ונקבע לו שכר עבודה הכולל תשלום בעד שעות נוספות או גמול עבודה במנוחה שבועית או הכולל דמי חופשה, פדיון חופשה או דמי הבראה, רואים את השכר שנקבע כשכר רגיל בלבד, אלא אם נקבע אחרת בהסכם קיבוצי שאושר לענין זה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "wage_protect_sec_9",
    law_name: "חוק הגנת השכר, תשי\"ח-1958",
    section_number: "9",
    topic: "מועד לתשלום שכר חודשי",
    content: "שכר עבודה המשתלם על בסיס של חודש ישולם עם תום החודש שבעדו הוא משתלם; לא שולם עד היום התשיעי שלאחר המועד, רואים אותו כשכר מולן.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "wage_protect_sec_17",
    law_name: "חוק הגנת השכר, תשי\"ח-1958",
    section_number: "17",
    topic: "פיצויי הלנת שכר",
    content:
      "(א) לשכר מולן יתווסף סכום (להלן - פיצוי הלנת שכר) כפי שנקבע בחוק זה. (ב) בית הדין לעבודה רשאי להפחית פיצוי הלנת שכר או לבטלו, אם נוכח כי שכר העבודה לא שולם במועדו עקב טעות כנה, או בגלל נסיבה שלמעביד לא היתה שליטה עליה.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "wage_protect_sec_25",
    law_name: "חוק הגנת השכר, תשי\"ח-1958",
    section_number: "25",
    topic: "ניכויים אסורים משכר עבודה",
    content:
      "(א) לא ינוכו משכר עבודה אלא סכומים אלה: סכום שחובה לנכותו לפי חיקוק, תרומות שהעובד הסכים להן, דמי חבר, או חוב על פי התחייבות בכתב מהעובד למעביד, ובלבד שלא ינוכה על חשבון החוב יותר מרבע שכר העבודה.",
    source_origin: "ספר החוקים הפתוח",
  },

  // --- 4. תקנות שיפוט בתביעות קטנות (סדרי דין), תשל"ז-1976 ---
  {
    id: "small_claims_reg_2",
    law_name: "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
    section_number: "2",
    topic: "מקום השיפוט והסמכות המקומית",
    content:
      "(א) תביעה תוגש לבית המשפט שבאזור שיפוטו נמצא אחד מאלה: (1) מקום מגוריו או מקום עסקו של הנתבע; (2) מקום יצירת ההתחייבות; (3) המקום שנועד, או שהיה מכוון, לקיום ההתחייבות; (4) מקום המסירה של הנכס; (5) מקום המעשה או המחדל שבשלו תובעים. (ב) תביעה נגד ספק בעסקה אינטרנטית ניתן להגיש גם במקום מגורי התובע.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "small_claims_reg_3",
    law_name: "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
    section_number: "3",
    topic: "הגשת כתב תביעה",
    content:
      "(א) תביעה תיפתח בהגשת כתב תביעה לפי טופס 1 שבתוספת, חתום בידי התובע. (ב) בכתב התביעה יפרט התובע את הרקע העובדתי, שמות הצדדים ומעניהם, סכום התביעה, ויצרף את כל המסמכים המבססים את תביעתו.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "small_claims_reg_4",
    law_name: "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
    section_number: "4",
    topic: "הגשת כתב הגנה",
    content:
      "(א) נתבע שקיבל כתב תביעה יגיש כתב הגנה בתוך שלושים ימים מיום שהומצא לו כתב התביעה, ערוך לפי טופס 2 שבתוספת. (ב) לא הגיש הנתבע כתב הגנה במועד, רשאי בית המשפט ליתן פסק דין על יסוד כתב התביעה בלבד.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "small_claims_reg_9",
    law_name: "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
    section_number: "9",
    topic: "אי התייצבות בעלי דין לדיון",
    content:
      "(א) נמסרה הודעה על מועד המשפט כדין ולא התייצב התובע, רשאי בית המשפט לדחות או למחוק את התביעה; לא התייצב הנתבע, רשאי בית המשפט לתת פסק דין על יסוד כתב התביעה, ובלבד שהתובע הצהיר על אמיתות דבריו.",
    source_origin: "ספר החוקים הפתוח",
  },
  {
    id: "small_claims_reg_15",
    law_name: "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976",
    section_number: "15",
    topic: "הוצאות משפט",
    content:
      "בית המשפט רשאי לפסוק הוצאות משפט סבירות לבעל דין שזכה בתביעתו או בהגנתו, לרבות בגין אגרת בית המשפט, בזבוז זמן והוצאות נסיעה.",
    source_origin: "ספר החוקים הפתוח",
  },

  // --- 5. מקורות סטטיים מיוצבים (Static Fallbacks) ---
  {
    id: "env_inspectors_law_2008",
    law_name: "חוק הרשויות המקומיות (אכיפה סביבתית – סמכויות פקחים), התשס\"ח-2008",
    section_number: "1",
    topic: "סמכויות פיקוח סביבתי של פקחים עירוניים",
    content:
      "הסמכת פקחי רשויות מקומיות לאכוף חיקוקי סביבה וניקיון: זיהוי אדם, כניסה למקום שאינו למגורים, מסירת קנסות בעבירות סביבתיות (פסולת, רעש, שפכים). החוק אינו מסמיך פקחים בעבירות תעבורה כלליות או דוחות חניה עירוניים.",
    source_origin: "מקורות גיבוי סטטיים",
  },
  {
    id: "municipal_enforcement_2024",
    law_name: "חוק לייעול האכיפה והפיקוח העירוניים ברשויות המקומיות, התשפ\"ד-2024",
    section_number: "1",
    topic: "סמכויות שיטור עירוני משולב ואכיפת רכב קל",
    content:
      "הסדרת שיטור עירוני משולב למניעת אלימות ומטרדים. סמכויות תעבורה מוגבלות לאכיפת כלי רכב קלים, קורקינטים חשמליים, אופניים ורכיבה על מדרכות. פקח עירוני אינו מוסמך להטיל נקודות משרד התחבורה.",
    source_origin: "מקורות גיבוי סטטיים",
  },
  {
    id: "occupational_taxonomy_sales",
    law_name: "הסיווג האחיד של משלחי היד 2011 — הלמ\"ס",
    section_number: "3322",
    topic: "הגדרת תפקיד סוכן מכירות במסחר B2B",
    content:
      "סמל 3322: סוכני מכירות במסחר B2B וסיטונאות — יצירת קשר עם לקוחות עסקיים, ניהול מחירונים ותנאי אשראי, פתיחת נקודות מכירה, שימור לקוחות וניהול טריטוריה גיאוגרפית. סמל 1221: מנהלי מכירות ושיווק.",
    source_origin: "מקורות גיבוי סטטיים",
  },
  {
    id: "inheritance_law_procedures",
    law_name: "חוק הירושה, התשכ\"ה-1965 ונהלי הרשם לענייני ירושה",
    section_number: "1",
    topic: "צו ירושה, צו קיום צוואה והתנגדויות",
    content:
      "בקשה לצו ירושה או צו קיום צוואה מוגשת מקוונת לרשם לענייני ירושה. פרסום ברשומות ובעיתונות מאפשר הגשת התנגדות בתוך 14 ימים. התנגדויות מועברות להכרעת בית המשפט לענייני משפחה (לא בית הדין לעבודה).",
    source_origin: "מקורות גיבוי סטטיים",
  },
  {
    id: "municipal_bylaws_parking",
    law_name: "מאגר חוקי עזר עירוניים — משרד הפנים ופקודת העיריות",
    section_number: "1",
    topic: "דוחות חניה עירוניים, סדרי השגה וערעור",
    content:
      "חוקי עזר להעמדת רכב וחנייתו (כחול-לבן, פריקה וטעינה, אדום-לבן). סדרי השגה: בקשה לביטול לתובע העירוני בתוך 30 ימים מקבלת הדוח, או בקשה להישפט בבית המשפט לעניינים מקומיים בתוך 90 ימים. דוחות חניה עירוניים אינם בסמכות בית משפט לתעבורה.",
    source_origin: "מקורות גיבוי סטטיים",
  },
];

/**
 * Parser: Splits a full verbatim statute text strictly by section ("סעיף N. כותרת").
 */
export function parseLawIntoSections(lawName: string, rawText: string): StatutoryChunk[] {
  if (!rawText || typeof rawText !== "string") return [];

  // Match section headers like: "סעיף 14. טעות" or "סעיף 12: תום לב"
  const sectionRegex = /(?:^|\n\n|\n)סעיף\s+([0-9א-ת\(\)]+)[\.:\-–\s]+([^\n\r]+)/g;
  const chunks: StatutoryChunk[] = [];
  const matches: Array<{ index: number; secNum: string; topic: string; fullMatchLen: number }> = [];

  let match: RegExpExecArray | null;
  while ((match = sectionRegex.exec(rawText)) !== null) {
    matches.push({
      index: match.index,
      secNum: match[1].trim().replace(/[.:\-–]+$/, ""),
      topic: match[2].trim(),
      fullMatchLen: match[0].length,
    });
  }

  if (matches.length === 0) {
    // If no explicit "סעיף" markers found, treat entire text as section 1
    return [
      {
        id: `${lawName.replace(/[^a-zA-Z0-9א-ת]/g, "_")}_sec_1`,
        law_name: lawName,
        section_number: "1",
        topic: "כללי",
        content: rawText.trim().slice(0, 4000),
        source_origin: "open_legislation_db",
      },
    ];
  }

  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const startIndex = current.index + current.fullMatchLen;
    const endIndex = i + 1 < matches.length ? matches[i + 1].index : rawText.length;
    const body = rawText.slice(startIndex, endIndex).trim();

    const sanitizedId = `${lawName.replace(/[^a-zA-Z0-9א-ת]/g, "_")}_sec_${current.secNum.replace(/[^a-zA-Z0-9א-ת]/g, "_")}`;

    chunks.push({
      id: sanitizedId,
      law_name: lawName,
      section_number: current.secNum,
      topic: current.topic,
      content: body || `${current.topic} (לפי לשון הסעיף בחוק)`,
      source_origin: "open_legislation_db",
    });
  }

  return chunks;
}

let tableEnsured = false;

/**
 * Ensures the statutory_law_chunks table exists in D1.
 */
export async function ensureStatutoryChunksTable(db: any): Promise<void> {
  if (tableEnsured || !db) return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS statutory_law_chunks (
          id                  TEXT PRIMARY KEY,
          law_name            TEXT NOT NULL,
          section_number      TEXT NOT NULL,
          topic               TEXT NOT NULL,
          content             TEXT NOT NULL,
          source_origin       TEXT NOT NULL DEFAULT 'open_legislation_db',
          created_at          TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
        )`
      )
      .run();
    tableEnsured = true;
  } catch (e) {
    console.warn("[StatutoryRAG] ensure table failed:", e);
  }
}

const UPSERT_CHUNK_SQL = `INSERT INTO statutory_law_chunks (id, law_name, section_number, topic, content, source_origin, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
  ON CONFLICT(id) DO UPDATE SET
    law_name = excluded.law_name,
    section_number = excluded.section_number,
    topic = excluded.topic,
    content = excluded.content,
    source_origin = excluded.source_origin,
    updated_at = datetime('now')`;

/** Laws from israeli_law_texts chunked per call - keeps one run well inside the Worker CPU limit. */
export const LAW_TEXTS_PER_INGEST = 15;
const UPSERT_BATCH = 50;

export interface IngestResult {
  /** Chunks now held in statutory_law_chunks (from the DB). */
  totalIngested: number;
  /** Distinct laws now held in statutory_law_chunks (from the DB). */
  lawsCount: number;
  /** Chunks written by this call (builtins + parsed law texts). */
  upsertedThisRun: number;
  /** israeli_law_texts rows parsed into chunks by this call. */
  lawTextsChunkedThisRun: number;
  /** israeli_law_texts rows still waiting to be chunked (or re-chunked after a newer fetch). */
  lawTextsPending: number;
}

async function upsertChunks(db: any, chunks: StatutoryChunk[]): Promise<number> {
  let written = 0;
  const stmt = (c: StatutoryChunk) =>
    db.prepare(UPSERT_CHUNK_SQL).bind(c.id, c.law_name, c.section_number, c.topic, c.content, c.source_origin);
  if (typeof db.batch === "function") {
    for (let i = 0; i < chunks.length; i += UPSERT_BATCH) {
      const slice = chunks.slice(i, i + UPSERT_BATCH);
      try {
        await db.batch(slice.map(stmt));
        written += slice.length;
      } catch (e) {
        console.warn("[StatutoryRAG] chunk batch failed:", e);
      }
    }
    return written;
  }
  for (const c of chunks) {
    try {
      await stmt(c).run();
      written++;
    } catch (e) {
      console.warn(`[StatutoryRAG] Error inserting chunk ${c.id}:`, e);
    }
  }
  return written;
}

/**
 * Parses up to `limit` rows of israeli_law_texts into section chunks. Laws never
 * chunked come first, then laws whose text was re-fetched after their last
 * chunking, oldest fetch first. Idempotent: chunk ids are stable per law+section.
 */
async function ingestLawTexts(db: any, limit: number): Promise<{ upserted: number; laws: number; pending: number }> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS statutory_law_chunk_sources (
    law_id           INTEGER PRIMARY KEY,
    law_name         TEXT NOT NULL,
    text_fetched_at  TEXT NOT NULL,
    chunk_count      INTEGER NOT NULL DEFAULT 0,
    chunked_at       TEXT NOT NULL
  )`).run();
  const pendingWhere = `t.char_count > 0 AND (s.law_id IS NULL OR s.text_fetched_at < t.fetched_at)`;
  let rows: Array<{ law_id: number; title: string; text: string; fetched_at: string }>;
  try {
    const res = await db.prepare(`
      SELECT t.law_id, t.title, t.text, t.fetched_at FROM israeli_law_texts t
      LEFT JOIN statutory_law_chunk_sources s ON s.law_id = t.law_id
      WHERE ${pendingWhere}
      ORDER BY CASE WHEN s.law_id IS NULL THEN 0 ELSE 1 END, t.fetched_at ASC, t.law_id ASC
      LIMIT ?
    `).bind(limit).all();
    rows = res?.results ?? [];
  } catch (e) {
    // israeli_law_texts is created lazily by the law-source module; nothing to chunk yet.
    console.warn("[StatutoryRAG] israeli_law_texts not readable:", e);
    return { upserted: 0, laws: 0, pending: 0 };
  }

  let upserted = 0;
  let laws = 0;
  for (const row of rows) {
    const lawName = String(row.title || "").trim();
    if (!lawName) continue;
    const chunks = parseLawIntoSections(lawName, String(row.text || ""));
    const written = await upsertChunks(db, chunks);
    upserted += written;
    if (written < chunks.length) continue; // retried next run
    await db.prepare(`
      INSERT INTO statutory_law_chunk_sources (law_id, law_name, text_fetched_at, chunk_count, chunked_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(law_id) DO UPDATE SET law_name = excluded.law_name, text_fetched_at = excluded.text_fetched_at,
        chunk_count = excluded.chunk_count, chunked_at = excluded.chunked_at
    `).bind(row.law_id, lawName, row.fetched_at, chunks.length).run();
    laws++;
  }

  const left = await db.prepare(`
    SELECT COUNT(*) AS n FROM israeli_law_texts t
    LEFT JOIN statutory_law_chunk_sources s ON s.law_id = t.law_id
    WHERE ${pendingWhere}
  `).first().catch(() => null);
  return { upserted, laws, pending: Number(left?.n ?? 0) };
}

/**
 * Programmatic ETL Ingestion: loads the built-in canonical chunks, then parses
 * up to `opts.lawTextLimit` cached law texts (israeli_law_texts) into
 * statutory_law_chunks. Counts are read back from the DB.
 */
export async function ingestCanonicalLaws(db: any, opts: { lawTextLimit?: number } = {}): Promise<IngestResult> {
  if (!db) {
    return {
      totalIngested: BUILTIN_CANONICAL_CHUNKS.length,
      lawsCount: CANONICAL_TARGET_LAWS.length,
      upsertedThisRun: 0,
      lawTextsChunkedThisRun: 0,
      lawTextsPending: 0,
    };
  }

  await ensureStatutoryChunksTable(db);

  let upserted = await upsertChunks(db, BUILTIN_CANONICAL_CHUNKS);
  const fromTexts = await ingestLawTexts(db, Math.max(0, opts.lawTextLimit ?? LAW_TEXTS_PER_INGEST));
  upserted += fromTexts.upserted;

  const counts = await db
    .prepare(`SELECT COUNT(*) AS cnt, COUNT(DISTINCT law_name) AS laws FROM statutory_law_chunks`)
    .first()
    .catch(() => null);
  return {
    totalIngested: Number(counts?.cnt ?? 0),
    lawsCount: Number(counts?.laws ?? 0),
    upsertedThisRun: upserted,
    lawTextsChunkedThisRun: fromTexts.laws,
    lawTextsPending: fromTexts.pending,
  };
}

/**
 * Returns count of statutory chunks in D1.
 */
export async function countStatutoryChunks(db: any): Promise<{ chunksCount: number; lawsCount: number }> {
  if (!db) {
    return { chunksCount: BUILTIN_CANONICAL_CHUNKS.length, lawsCount: CANONICAL_TARGET_LAWS.length };
  }
  await ensureStatutoryChunksTable(db);
  try {
    const res = await db.prepare(`SELECT COUNT(*) as cnt, COUNT(DISTINCT law_name) as laws FROM statutory_law_chunks`).first();
    const chunks = Number(res?.cnt || 0);
    const laws = Number(res?.laws || 0);
    return {
      chunksCount: chunks > 0 ? chunks : BUILTIN_CANONICAL_CHUNKS.length,
      lawsCount: laws > 0 ? laws : CANONICAL_TARGET_LAWS.length,
    };
  } catch {
    return { chunksCount: BUILTIN_CANONICAL_CHUNKS.length, lawsCount: CANONICAL_TARGET_LAWS.length };
  }
}

/**
 * Queries the statutory index for the top N most relevant sections based on user story / query.
 * Combines exact section mentions, keyword relevance, and topic matching.
 */
export async function queryRelevantSections(
  db: any,
  queryText: string,
  options: { limit?: number; preferredLaw?: string } = {}
): Promise<StatutoryChunk[]> {
  const limit = options.limit ?? 3;
  let allChunks: StatutoryChunk[] = [];

  if (db) {
    await ensureStatutoryChunksTable(db);
    try {
      const { results } = await db.prepare(`SELECT * FROM statutory_law_chunks`).all();
      if (results && results.length > 0) {
        allChunks = results.map((r: any) => ({
          id: r.id,
          law_name: r.law_name,
          section_number: r.section_number,
          topic: r.topic,
          content: r.content,
          source_origin: r.source_origin,
        }));
      }
    } catch (e) {
      console.warn("[StatutoryRAG] DB query fallback to builtin chunks:", e);
    }
  }

  if (allChunks.length === 0) {
    allChunks = [...BUILTIN_CANONICAL_CHUNKS];
  }

  // Score chunks against queryText
  const normalizedQuery = (queryText || "").toLowerCase();
  const queryTokens = normalizedQuery.split(/[\s,.\-"'״׳()]+/).filter((t) => t.length > 1);

  const scored = allChunks.map((chunk) => {
    let score = 0;
    const chunkText = `${chunk.law_name} סעיף ${chunk.section_number} ${chunk.topic} ${chunk.content}`.toLowerCase();

    // Check specific high-priority statutory matchers
    if (normalizedQuery.includes("תביעות קטנות") && chunk.law_name.includes("תביעות קטנות")) score += 15;
    if (normalizedQuery.includes("הפרה") && chunk.law_name.includes("תרופות בשל הפרת")) score += 15;
    if (normalizedQuery.includes("שכר") || normalizedQuery.includes("עמלה") || normalizedQuery.includes("משכורת")) {
      if (chunk.law_name.includes("הגנת השכר")) score += 15;
    }
    if (normalizedQuery.includes("חוזה") || normalizedQuery.includes("הסכם")) {
      if (chunk.law_name.includes("חוק החוזים")) score += 10;
    }
    if (normalizedQuery.includes("ביטול") && (chunk.topic.includes("ביטול") || chunk.topic.includes("השבה"))) score += 12;
    if (normalizedQuery.includes("פיצוי") && chunk.topic.includes("פיצוי")) score += 12;
    if (normalizedQuery.includes("קיזוז") && chunk.topic.includes("ניכוי")) score += 12;
    if (normalizedQuery.includes("תום לב") && chunk.topic.includes("תום לב")) score += 14;

    // Token frequency score
    for (const token of queryTokens) {
      if (chunk.topic.toLowerCase().includes(token)) score += 6;
      if (chunk.section_number === token) score += 10;
      if (chunkText.includes(token)) score += 2;
    }

    // Preferred law bonus
    if (options.preferredLaw && chunk.law_name.includes(options.preferredLaw)) {
      score += 8;
    }

    return { ...chunk, score };
  });

  // Sort descending by score
  scored.sort((a, b) => (b.score || 0) - (a.score || 0));

  return scored.slice(0, limit);
}

/**
 * Formats retrieved statutory sections for injection into LLM System Prompt.
 */
export function formatSectionsForPrompt(sections: StatutoryChunk[]): string {
  if (!sections || sections.length === 0) return "";

  const lines = sections.map((sec, idx) => {
    return `${idx + 1}. [${sec.law_name}, סעיף ${sec.section_number} - ${sec.topic}]:
"""${sec.content}"""`;
  });

  return `
סעיפי חקיקה ישראלית רלוונטיים (מתוך מאגר החקיקה הפתוח - חובת ביסוס):
${lines.join("\n\n")}
`.trim();
}
