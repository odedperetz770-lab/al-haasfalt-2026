/**
 * "יש לי שאלה" — guided legal Q&A answered only from sources the site holds:
 * law texts (Open Law Book), court decisions (case_law) and the mirrored
 * explanatory sources of the related services. Pure helpers live here so they
 * can be unit-tested; retrieval against D1 is in legal-qa-context.ts.
 */

export interface QaReferral {
  label: string;
  href: string;
}

export interface QaTopic {
  id: string;
  label: string;
  icon: string;
  /** Law titles searched in the Open Law Book (must resolve to real pages). */
  laws: string[];
  /** case_law topics searched for this subject. */
  caseTopics: string[];
  /** Knowledge packs whose mirrored sources are searched. */
  packs: string[];
  /** Two short clarifying questions asked as buttons before the free-text question. */
  clarify: Array<{ q: string; options: string[] }>;
  referrals: QaReferral[];
  /** Criminal/military: general rights only, always with a referral to real representation. */
  sensitive?: boolean;
  /** Ids from legal-facts.json shown to the model first; only verified ones are used. */
  facts?: string[];
}

export const QA_TOPICS: QaTopic[] = [
  {
    id: "labor",
    label: "עבודה, שכר ופיטורים",
    icon: "💼",
    laws: ["חוק פיצויי פיטורים", "חוק הגנת השכר", "חוק הודעה מוקדמת לפיטורים ולהתפטרות", "חוק שעות עבודה ומנוחה", "חוק חופשה שנתית", "חוק שכר מינימום", "חוק הודעה לעובד ולמועמד לעבודה (תנאי עבודה והליכי מיון וקבלה לעבודה)"],
    caseTopics: ["labor"],
    packs: ["goready", "employer-claim", "before-you-sign"],
    clarify: [
      { q: "מה מצבך מול המעסיק?", options: ["עדיין עובד/ת", "פוטרתי", "התפטרתי", "לפני חתימה על חוזה"] },
      { q: "במה מדובר בעיקר?", options: ["שכר או עמלות שלא שולמו", "פיצויי פיטורים", "שעות נוספות", "תנאים שהורעו", "אחר"] },
    ],
    referrals: [
      { label: "מגיעים מוכנים — ניתוח המקרה והמסמכים שלך", href: "/goready/" },
      { label: "תביעה נגד המעסיק", href: "/services/employer-claim/" },
      { label: "בדיקת חוזה עבודה לפני חתימה", href: "/services/before-you-sign/" },
    ],
  },
  {
    id: "traffic",
    label: "דוחות תנועה, חניה ונקודות",
    icon: "🚗",
    laws: ["פקודת התעבורה", "חוק סדר הדין הפלילי", "פקודת העיריות", "חוק הפרות תעבורה מינהליות"],
    caseTopics: ["traffic", "municipal"],
    packs: ["driver-shield"],
    facts: ["admin-traffic-law-commencement", "winter-daylights-rule", "traffic-cancel-request-days", "traffic-trial-request-days"],
    clarify: [
      { q: "איזה דוח קיבלת?", options: ["דוח חניה מהעירייה", "דוח משטרה / מצלמה", "הזמנה לבית משפט", "לא בטוח/ה"] },
      { q: "כמה זמן עבר מקבלת הדוח?", options: ["פחות מחודש", "1–3 חודשים", "יותר מ-3 חודשים"] },
    ],
    referrals: [{ label: "מגן נהג — ערעור / בקשה להישפט על דוח", href: "/services/driver-shield/" }],
  },
  {
    id: "small_claims",
    label: "תביעות קטנות וצרכנות",
    icon: "⚖️",
    laws: ["חוק בתי המשפט", "תקנות שיפוט בתביעות קטנות (סדרי דין)", "חוק הגנת הצרכן", "חוק החוזים (חלק כללי)", "חוק החוזים (תרופות בשל הפרת חוזה)", "חוק המכר"],
    caseTopics: ["small_claims", "consumer", "contracts"],
    packs: ["small-claim-filing", "statement-of-defense"],
    facts: ["small-claims-ceiling-2026", "small-claims-fee-formula", "small-claims-defense-days"],
    clarify: [
      { q: "מה הצד שלך?", options: ["אני רוצה לתבוע", "תבעו אותי", "רוצה לבטל עסקה", "עוד לא החלטתי"] },
      { q: "מול מי?", options: ["חברה / עסק", "אדם פרטי", "בעל דירה / שוכר"] },
    ],
    referrals: [
      { label: "הגשת תביעה קטנה", href: "/services/small-claim-filing/" },
      { label: "כתב הגנה בתביעה קטנה", href: "/services/statement-of-defense/" },
      { label: "ביטול עסקה", href: "/services/deal-cancellation/" },
    ],
  },
  {
    id: "rental",
    label: "שכירות ודיור",
    icon: "🏠",
    laws: ["חוק השכירות והשאילה", "חוק הגנת הדייר", "חוק עשיית עושר ולא במשפט", "חוק המקרקעין"],
    caseTopics: ["rental", "contracts"],
    packs: ["small-claim-filing", "contract-generation"],
    clarify: [
      { q: "את/ה?", options: ["שוכר/ת", "משכיר/ה"] },
      { q: "במה מדובר?", options: ["החזר פיקדון / ערבות", "תיקונים וליקויים", "פינוי", "חוזה שכירות"] },
    ],
    referrals: [
      { label: "החזר פיקדון", href: "/services/deposit-recovery/" },
      { label: "הגשת תביעה קטנה", href: "/services/small-claim-filing/" },
    ],
  },
  {
    id: "inheritance",
    label: "ירושה וצוואות",
    icon: "📜",
    laws: ["חוק הירושה", "חוק הכשרות המשפטית והאפוטרופסות"],
    caseTopics: ["inheritance"],
    packs: ["goready"],
    clarify: [
      { q: "יש צוואה?", options: ["כן", "לא", "לא ידוע"] },
      { q: "מה השלב?", options: ["לפני פתיחת תיק", "יש מחלוקת בין יורשים", "רוצה לכתוב צוואה"] },
    ],
    referrals: [{ label: "מגיעים מוכנים — ניתוח מסמכים ועובדות המקרה", href: "/goready/" }],
  },
  {
    id: "debts",
    label: "חובות, הוצאה לפועל ועיקולים",
    icon: "🏛️",
    laws: ["חוק ההוצאה לפועל", "תקנות ההוצאה לפועל", "חוק חדלות פירעון ושיקום כלכלי", "חוק פסיקת ריבית והצמדה"],
    caseTopics: ["debts"],
    packs: ["small-claim-filing"],
    clarify: [
      { q: "מה קרה?", options: ["עיקול בחשבון בנק", "עיקול משכורת", "הגבלת רישיון / יציאה מהארץ", "חוב שחייבים לי"] },
      { q: "האם נפתח תיק הוצל״פ?", options: ["כן", "לא", "לא בטוח/ה"] },
    ],
    referrals: [{ label: "מסמכי הוצאה לפועל (ביטול עיקול, הקלות)", href: "/services/legal-tech/" }],
  },
  {
    id: "torts",
    label: "נזיקין ותאונות",
    icon: "🩹",
    laws: ["פקודת הנזיקין", "חוק ההתיישנות", "חוק איסור לשון הרע", "חוק הגנת הפרטיות"],
    caseTopics: ["torts", "defamation", "privacy_evidence"],
    packs: ["goready", "small-claim-filing"],
    clarify: [
      { q: "מה סוג הנזק?", options: ["נזק לרכוש", "נזק גוף", "פגיעה בשם הטוב", "פגיעה בפרטיות"] },
      { q: "מתי זה קרה?", options: ["השנה", "לפני 1–7 שנים", "לפני יותר מ-7 שנים"] },
    ],
    referrals: [
      { label: "מגיעים מוכנים — ניתוח המקרה", href: "/goready/" },
      { label: "הגשת תביעה קטנה", href: "/services/small-claim-filing/" },
    ],
  },
];

export function topicById(id: string): QaTopic | undefined {
  return QA_TOPICS.find((t) => t.id === id);
}

const STOP = new Set(
  "של את על עם לא כי אם גם או אבל כל זה זו זאת הוא היא הם הן אני אנחנו אתם יש אין היה היתה היו להיות רק עוד כבר מאוד לפי בין אחרי לפני כדי אשר שלא מה מי איך למה כמו ללא אצל האם מתי כמה לי לו לה שלי".split(" "),
);

/** Content words of a question, plus the word without a leading ו/ה/ב/ל/ש/מ/כ. */
export function questionTerms(text: string): string[] {
  const out = new Set<string>();
  for (const raw of (text || "").replace(/[^֐-׿a-zA-Z0-9\s]/g, " ").split(/\s+/)) {
    const w = raw.trim();
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
    out.add(w);
    if (w.length >= 5 && /^[והבלשמכ]/.test(w)) out.add(w.slice(1));
  }
  return [...out];
}

/**
 * The passages of a long text that best match the question: the text is cut
 * into sections (law) or paragraphs, scored by distinct matching terms, and the
 * top ones returned in their original order.
 */
export function bestPassages(text: string, terms: string[], opts: { maxChars?: number; count?: number } = {}): string[] {
  const maxChars = opts.maxChars ?? 900;
  const count = opts.count ?? 2;
  if (!text || !terms.length) return [];
  const bySection = text.split(/\n(?=סעיף \d)/);
  const chunks = (bySection.length > 3 ? bySection : text.split(/\n{2,}/)).map((c) => c.trim()).filter((c) => c.length > 40);
  const scored = chunks
    .map((c, i) => ({ c, i, score: terms.reduce((n, t) => n + (c.includes(t) ? (t.length >= 5 ? 2 : 1) : 0), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, count)
    .sort((a, b) => a.i - b.i);
  return scored.map((x) => (x.c.length > maxChars ? x.c.slice(0, maxChars) + "…" : x.c));
}

export interface QaSource {
  /** [n] used in the answer. */
  n: number;
  kind: "law" | "verdict" | "guide" | "fact";
  title: string;
  url?: string;
  text: string;
  /** ISO date the source text was last fetched (law, guide). Facts and verdicts carry none. */
  asOf?: string;
}

/** The oldest asOf among the sources (the conservative date for the whole answer), or null. */
export function oldestAsOf(sources: Array<Pick<QaSource, "asOf">>): string | null {
  let oldest: string | null = null;
  for (const s of sources) {
    if (!s.asOf || Number.isNaN(Date.parse(s.asOf))) continue;
    if (oldest === null || Date.parse(s.asOf) < Date.parse(oldest)) oldest = s.asOf;
  }
  return oldest;
}

export function formatQaSources(sources: QaSource[]): string {
  return sources
    .map((s) => `[${s.n}] ${s.kind === "law" ? "לשון החוק" : s.kind === "verdict" ? "פסק דין" : s.kind === "fact" ? "עובדה מאומתת באתר" : "מקור הסבר"}: ${s.title}${s.url ? ` (${s.url})` : ""}\n${s.text}`)
    .join("\n\n");
}

export const QA_DISCLAIMER_SUFFIX =
  "ℹ️ תשובה זו מספקת מידע משפטי כללי בלבד ואינה מהווה ייעוץ משפטי, חיווי דעת או תחליף להתייעצות עם עורך דין מורשה.";

export function qaSystemPrompt(topic: QaTopic): string {
  return [
    "את/ה עוזר מידע משפטי כללי של אתר 'על האספלט' (לא עורך דין ולא ייעוץ משפטי). עונים בעברית רהוטה, מדויקת, מקצועית ומעצימה, המיועדת לאדם שאינו משפטן ומבקש לדעת מה זכויותיו וכיצד לפעול.",
    "OPERATIONAL BOUNDARIES (GENERAL LEGAL INFO ONLY):",
    "1. Provide ONLY general, public statutory definitions and legal concepts (e.g., plain language summaries of statutes).",
    "2. DO NOT apply legal rules to the user's specific factual circumstances.",
    "3. DO NOT render legal opinions, diagnostic conclusions, or legal advice.",
    "4. If asked \"Should I sue?\", \"Is this legal in my specific case?\", or \"What are my chances?\", explicitly state that you provide general educational info only and recommend consulting a licensed attorney.",
    "STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):",
    "1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.",
    "2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say \"You have an 80% chance of winning\").",
    "3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.",
    "4. DO NOT conduct independent fault analysis not directly provided by user input.",
    "5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.",
    "כללים מחייבים:",
    "1. ביסוס על המקורות: יש להסתמך על המקורות הממוספרים שמופיעים בהודעה. כל טענה משפטית, סעיף חוק או ציטוט מסתיימים בהפניה למקור בסוגריים מרובעים, למשל [1] או [2]. מותר ורצוי לחבר בין המקורות, להסביר את משמעותם המעשית ולספק הקשר משפטי עשיר ומובן.",
    "2. דיוק ואמינות: אין להמציא סעיפי חוק או פסקי דין שאינם קיימים. אם פרט מסוים אינו חד-משמעי, מציינים ביושר את נקודת הספק ואת השאלות שיש לברר.",
    "3. פסיקה ופרשנות: פסק דין של ערכאה דיונית (שלום / עבודה / תביעות קטנות) מוצג כדוגמה יישומית ומגמה שיפוטית, ולא כהלכה מחייבת עליונה. מציינים את מספר התיק כפי שמופיע במקור.",
    "4. שפה מעשית והסרת עמימות: אין להסתפק בציטוט יבש בלבד — יש להסביר בלשון בני אדם מה המשמעות עבור השואל, מה נטל ההוכחה, ומה הסיכויים והסיכונים.",
    topic.sensitive
      ? "5. בנושא זה עונים רק על זכויות כלליות (למשל זכות השתיקה, זכות להיוועץ בעורך דין, זכות לייצוג). ממליצים בבירור לפנות לייצוג משפטי — הסנגוריה הציבורית / הסנגוריה הצבאית — ולא נותנים הנחיות איך לנהוג בחקירה מעבר לזכויות עצמן."
      : "5. בסוף התשובה כותבים מה הצעד המעשי הבא ואיזה ראיות או מסמכים יש להכין.",
    "6. עובדות מאומתות באתר: מקור מסוג 'עובדה מאומתת באתר' נבדק מול המקור הראשוני ועדיף על כל מידע אחר, לרבות תקרת התביעות הקטנות, סכומים ומועדים. אם מקור אחר סותר אותו, מסתמכים על העובדה המאומתת.",
    "מבנה התשובה (חובה להשתמש בפורמט Markdown קריא ומסודר עם כותרות מודגשות):",
    "### 📌 1. תמונת מצב ועיקרי הזכויות לפי החוק",
    "הסבר יסודי ומדויק של המצב המשפטי, הזכויות המוקנות בדין וסעיפי החוק הרלוונטיים תוך שילוב הפניות [מספר].",
    "### ⚖️ 2. איך בתי המשפט והפסיקה מתייחסים למקרים כאלה",
    "המגמות בפסיקה, מבחני שיקול הדעת של שופטים, ומה קובע בדרך כלל את התוצאה במחלוקות דומות.",
    "### ⚠️ 3. נקודות תורפה, סיכונים וממה להיזהר",
    "מלכודות נפוצות (כגון שיהוי, ויתור לא מודע, היעדר תיעוד, חובת הקטנת נזק) ומה הצד השני צפוי לטעון.",
    "### 📋 4. הצעד המעשי הבא — מה עושים עכשיו",
    "רשימה ממוקדת של פעולות מעשיות (איסוף ראיות ספציפיות, ניסוח מכתב פנייה/התראה, בחינת פנייה לתביעות קטנות או סיוע מקצועי).",
    `חובה: יש לסיים את התשובה תמיד בדיסקליימר הבא כשורה אחרונה נפרדת:\n${QA_DISCLAIMER_SUFFIX}`,
  ].join("\n");
}

export function qaUserPrompt(topic: QaTopic, question: string, clarifications: string[], sources: QaSource[]): string {
  return [
    `נושא: ${topic.label}`,
    clarifications.length ? `פרטים שהמשתמש בחר: ${clarifications.join(" · ")}` : "",
    `השאלה: ${question}`,
    "",
    "המקורות:",
    formatQaSources(sources) || "(לא נמצאו מקורות רלוונטיים)",
  ].filter(Boolean).join("\n");
}
