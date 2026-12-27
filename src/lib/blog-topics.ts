/**
 * The closed list of article topics (approved by Oded, 2.10.2026). Each post
 * carries up to 3 of them in front matter `topics:`; a shared topic reinforces
 * a related-article match the text already supports (see related-ranking.ts).
 */
export const BLOG_TOPICS = [
  "גיוס וראיונות",
  "ניהול סוכנים",
  "טכניקות מכירה",
  "התנגדויות",
  "אמון ושירות ללקוח",
  "מעגלי סוכנים",
  "קריירה והתפתחות אישית",
  "שכר, עמלות ותגמול",
  "גבייה ואשראי",
  "משפטי וזכויות",
  "אסטרטגיה וייעוץ לחברות",
  "כלים וטכנולוגיה",
  "שחיקה ואיזון",
  "סיפורים מהשטח",
  "אריחי פורצלן וקרמיקה",
  "עיצוב ואדריכלות",
  "מדריכים טכניים",
] as const;

export type BlogTopic = (typeof BLOG_TOPICS)[number];

/**
 * Map free-form Blogger/article labels to one of the 17 static /blog/topic/<topic>/ hubs (7.4).
 * Returns null only when no topic matches.
 */
export function mapLabelToTopic(rawLabel: string): BlogTopic | null {
  const label = (rawLabel || "").trim();
  if (!label) return null;
  if ((BLOG_TOPICS as readonly string[]).includes(label)) return label as BlogTopic;

  const rules: Array<[RegExp, BlogTopic]> = [
    [/פורצלן|קרמיקה|אריח|ריצוף|חיפוי|סניטרי|רובה|פול.?בודי|אנטי.?סליפ/u, "אריחי פורצלן וקרמיקה"],
    [/עיצוב|אדריכל|פנים|שיש|טרוורטין/u, "עיצוב ואדריכלות"],
    [/תקן|טכני|מפרט|מדריך/u, "מדריכים טכניים"],
    [/גיוס|ראיון|השמה|מועמד|דרושים|קליטה|חפיפה/u, "גיוס וראיונות"],
    [/קורות חיים|קריירה|ATS|תפקיד|בכירים|התפתחות/u, "קריירה והתפתחות אישית"],
    [/שכר|עמלה|עמלות|תגמול|בונוס|רכב/u, "שכר, עמלות ותגמול"],
    [/גבייה|אשראי|צ׳ק|שיק|תשלום|חוב/u, "גבייה ואשראי"],
    [/משפט|תביעה|חוזה|הסכם|זכויות|דוח|תנועה|חניה|ספאם|צרכן|עבודה|מעסיק|פיטור|התראה|דיון/u, "משפטי וזכויות"],
    [/התנגד|מחיר|הנחה|מו״מ|משא ומתן/u, "התנגדויות"],
    [/אמון|שירות|הקשבה|נאמנות|יחסים|לקוח/u, "אמון ושירות ללקוח"],
    [/מעגל|קהילה|שיתוף פעולה/u, "מעגלי סוכנים"],
    [/שחיקה|איזון|לחץ|פריקה|עייפות/u, "שחיקה ואיזון"],
    [/AI|CRM|טכנולוג|כלי|אוטומצ|דיגיטל|ChatGPT|Claude|Gemini/u, "כלים וטכנולוגיה"],
    [/אסטרטג|ייעוץ|חברה|ארגון|הרצאה|עסק/u, "אסטרטגיה וייעוץ לחברות"],
    [/ניהול|מנהל|צוות|סוכני שטח|סוכן שטח|סוכנים|סוכן/u, "ניהול סוכנים"],
    [/סיפור|חוויה|אספלט|שטח|כביש|ביקור|נאגנו|יפן|הודו|גולן|עודד פרץ/u, "סיפורים מהשטח"],
    [/מכיר|טריטורי|סגירה|פתיחת|מסלול|עסקה|B2B/u, "טכניקות מכירה"],
  ];

  for (const [re, topic] of rules) {
    if (re.test(label)) return topic;
  }
  return null;
}
