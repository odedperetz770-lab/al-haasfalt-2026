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
