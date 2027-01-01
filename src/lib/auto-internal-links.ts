import { isQuietPath } from "../config/site-areas.ts";
import { HIDDEN_ARTICLES } from "./blog-categories.ts";
import { dropMatch } from "./match-visibility.ts";
/**
 * First-occurrence auto-linker for blog Markdown.
 * One href per article; skip text already inside links/headings/code.
 */

export type AnchorRule = { phrase: string; href: string; title: string };

type MdNode = {
  type: string;
  url?: string;
  title?: string | null;
  value?: string;
  children?: MdNode[];
};

const SKIP = new Set([
  "link",
  "linkReference",
  "image",
  "imageReference",
  "definition",
  "code",
  "inlineCode",
  "html",
  "heading",
]);

/** Longer phrases first so “דרוש סוכן שטח” wins over “סוכן שטח”. */
export const ANCHOR_MATRIX: AnchorRule[] = [
  { phrase: "חיפוש עבודה דיסקרטי", href: "/services/match/", title: "מערכת MATCH לחיבור סוכנים ומעסיקים" },
  { phrase: "משרות מכירות שטח", href: "/services/match/", title: "מערכת MATCH לחיבור סוכנים ומעסיקים" },
  { phrase: "החלפת עבודה דיסקרטית", href: "/services/match-candidate/", title: "פרופיל דיסקרטי לסוכני שטח" },
  { phrase: "סוכן מחפש עבודה", href: "/services/match-candidate/", title: "פרופיל דיסקרטי לסוכני שטח" },
  { phrase: "השמת אנשי מכירות", href: "/services/match-employer/", title: "גיוס סוכני שטח B2B למעסיקים" },
  { phrase: "גיוס סוכן שטח", href: "/services/match-employer/", title: "גיוס סוכני שטח B2B למעסיקים" },
  { phrase: "דרוש סוכן שטח", href: "/services/match-employer/", title: "גיוס סוכני שטח B2B למעסיקים" },
  { phrase: "פרופיל סוכן", href: "/services/match-candidate/", title: "פרופיל דיסקרטי לסוכני שטח" },
  { phrase: "סוכני שטח", href: "/services/match/", title: "מערכת MATCH לחיבור סוכנים ומעסיקים" },
  { phrase: "סוכן שטח", href: "/services/match/", title: "מערכת MATCH לחיבור סוכנים ומעסיקים" },

  { phrase: "לפני שחותמים", href: "/services/before-you-sign/", title: "בדיקת חוזה עבודה לסוכני שטח" },
  { phrase: "תנאי העסקה בשטח", href: "/services/before-you-sign/", title: "בדיקת חוזה עבודה לסוכני שטח" },
  { phrase: "הסכם העסקה", href: "/services/before-you-sign/", title: "בדיקת חוזה עבודה לסוכני שטח" },
  { phrase: "חוזה עבודה", href: "/services/before-you-sign/", title: "בדיקת חוזה עבודה לסוכני שטח" },
  { phrase: "חוזה שכירות", href: "/documents/agreements/lease/", title: "הכנת חוזה שכירות למגורים" },
  { phrase: "בדיקת קורות חיים", href: "/tools/ats-check/", title: "בדיקת ATS חינמית לקורות חיים" },
  { phrase: "תביעה קטנה", href: "/services/small-claim-filing/", title: "הכנת כתב תביעה קטנה" },
  { phrase: "כתב הגנה", href: "/services/statement-of-defense/", title: "הכנת כתב הגנה בתביעה קטנה" },
  { phrase: "מכתב התראה", href: "/documents/letters/demand/", title: "ניסוח מכתב התראה לפני תביעה" },
  { phrase: "ניסוח חוזה שטח", href: "/services/contract-construction/", title: "בניית והקמת חוזה עבודה לשטח" },
  { phrase: "הסכם לסוכן שטח", href: "/services/contract-construction/", title: "בניית והקמת חוזה עבודה לשטח" },
  { phrase: "בניית חוזה", href: "/services/contract-construction/", title: "בניית והקמת חוזה עבודה לשטח" },

  { phrase: "עמלות שלא שולמו", href: "/services/employer-claim/", title: "בדיקת זכויות והכנת טיוטת תביעה מול מעסיק" },
  { phrase: "זכויות סוכן שטח", href: "/services/employer-claim/", title: "בדיקת זכויות והכנת טיוטת תביעה מול מעסיק" },
  { phrase: "פגיעה בעמלות", href: "/services/employer-claim/", title: "בדיקת זכויות והכנת טיוטת תביעה מול מעסיק" },
  { phrase: "תביעת מעסיק", href: "/services/employer-claim/", title: "בדיקת זכויות והכנת טיוטת תביעה מול מעסיק" },
  { phrase: "הלנת שכר", href: "/services/employer-claim/", title: "בדיקת זכויות והכנת טיוטת תביעה מול מעסיק" },

  { phrase: "הוצאות רכב שטח", href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" },
  { phrase: "שווי שימוש רכב", href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" },
  { phrase: "חישוב עמלות", href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" },
  { phrase: "שכר ועמלות", href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" },
  { phrase: "בסיס ועמלות", href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" },
  { phrase: "מחשבון שכר", href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" },

  { phrase: "נקודות תעבורה", href: "/services/driver-shield/", title: "מגן נהג וערעורים - פענוח והקלה בדוחות תעבורה" },
  { phrase: "מצלמת מהירות", href: "/services/driver-shield/", title: "מגן נהג וערעורים - פענוח והקלה בדוחות תעבורה" },
  { phrase: "דוח מהירות", href: "/services/driver-shield/", title: "מגן נהג וערעורים - פענוח והקלה בדוחות תעבורה" },
  { phrase: "דוח תנועה", href: "/services/driver-shield/", title: "מגן נהג וערעורים - פענוח והקלה בדוחות תעבורה" },
  { phrase: "מגן נהג", href: "/services/driver-shield/", title: "מגן נהג וערעורים - פענוח והקלה בדוחות תעבורה" },

  { phrase: "הוכחת עמלות", href: "/goready/", title: "מגיעים מוכנים - מערך הראיות המוגן של עודד פרץ" },
  { phrase: "תיעוד מעסיק", href: "/goready/", title: "מגיעים מוכנים - מערך הראיות המוגן של עודד פרץ" },
  { phrase: "תיק ראיות", href: "/goready/", title: "מגיעים מוכנים - מערך הראיות המוגן של עודד פרץ" },

  { phrase: "קורות חיים לסוכן מכירות", href: "/services/cv/", title: "שדרוג ודיוק קורות חיים לסוכני שטח" },
  { phrase: "שדרוג קורות חיים", href: "/services/cv/", title: "שדרוג ודיוק קורות חיים לסוכני שטח" },
  { phrase: "שדרוג וכתיבת קורות חיים", href: "/services/cv/", title: "שדרוג ודיוק קורות חיים לסוכני שטח" },
  { phrase: 'קו"ח שטח', href: "/services/cv/", title: "שדרוג ודיוק קורות חיים לסוכני שטח" },
  { phrase: "קו״ח שטח", href: "/services/cv/", title: "שדרוג ודיוק קורות חיים לסוכני שטח" },

  { phrase: "ראיון עבודה סוכן מכירות", href: "/services/interview-prep/", title: "הכנה מקצועית לראיונות עבודה בשטח" },
  { phrase: "שאלות בראיון שטח", href: "/services/interview-prep/", title: "הכנה מקצועית לראיונות עבודה בשטח" },
  { phrase: "הכנה לראיון", href: "/services/interview-prep/", title: "הכנה מקצועית לראיונות עבודה בשטח" },

  { phrase: "טריטוריית מכירות", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "נקודות מכירה", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "רשימת לקוחות", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "מאגר עסקים", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "קו חלוקה", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },

  { phrase: "כלים סניטריים", href: "/database/ceramics_sanitary/", title: "מאגר מגרשי קרמיקה וכלים סניטריים" },
  { phrase: "אינסטלציה", href: "/database/ceramics_sanitary/", title: "מאגר מגרשי קרמיקה וכלים סניטריים" },
  { phrase: "קרמיקה", href: "/database/ceramics_sanitary/", title: "מאגר מגרשי קרמיקה וכלים סניטריים" },

  { phrase: "חלקי חילוף", href: "/database/spare_parts_automotive/", title: "מאגר חלפי רכב ומוסכים ארצי" },
  { phrase: "חלפים לרכב", href: "/database/spare_parts_automotive/", title: "מאגר חלפי רכב ומוסכים ארצי" },
  { phrase: "מוסכים", href: "/database/spare_parts_automotive/", title: "מאגר חלפי רכב ומוסכים ארצי" },

  { phrase: "אספקה טכנית", href: "/database/work_tools/", title: "מאגר כלי עבודה ואספקה טכנית" },
  { phrase: "טמבוריות", href: "/database/work_tools/", title: "מאגר כלי עבודה ואספקה טכנית" },

  { phrase: "חומרי בניין", href: "/database/iron_metals/", title: "מאגר ברזל, מתכות וחומרי בניין" },
  { phrase: "ברזל ומתכות", href: "/database/iron_metals/", title: "מאגר ברזל, מתכות וחומרי בניין" },

  { phrase: "שתלים דנטליים", href: "/database/dental_implants/", title: "מאגר שתלים דנטליים וציוד למרפאות" },
  { phrase: "רופאי שיניים", href: "/database/dentists/", title: "מאגר מרפאות שיניים" },
  { phrase: "מרפאות שיניים", href: "/database/dentists/", title: "מאגר מרפאות שיניים" },

  { phrase: "ציוד תעשייתי", href: "/database/industrial_machines/", title: "מאגר מכונות תעשייתיות" },
  { phrase: "מכונות תעשייה", href: "/database/industrial_machines/", title: "מאגר מכונות תעשייתיות" },

  { phrase: "שמנים תעשייתיים", href: "/database/fuels_oils/", title: "מאגר דלקים ושמנים" },
  { phrase: "דלקים ושמנים", href: "/database/fuels_oils/", title: "מאגר דלקים ושמנים" },

  { phrase: "צומת דרכים", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "מתי להחליף עבודה", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "החלטת קריירה", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "שינוי קריירה", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "לעזוב תפקיד", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "בצומת החלטות", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "תזמון נכון", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "עיתוי נכון", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "מעבר תפקיד", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },
  { phrase: "קבלת החלטות", href: "/services/right-timing/", title: "בצומת החלטות — מפה אישית ותזמון החלטות" },

  { phrase: "MATCH", href: "/services/match/", title: "מערכת MATCH לחיבור סוכנים ומעסיקים" },

  // Cluster money pages — diversified lecture anchors (8.H: never generic "מכירות שטח", never "למנהלים").
  { phrase: "הרצאה על מכירות שטח", href: "/services/lectures/", title: "הרצאה על מכירות שטח — על האספלט" },
  { phrase: "הרצאה לסוכני שטח", href: "/services/lectures/", title: "הרצאה על מכירות שטח — על האספלט" },
  { phrase: "הרצאה לצוותי מכירות", href: "/services/lectures/", title: "הרצאה לצוותי מכירות שטח" },
  { phrase: "הרצאה לצוותי שטח", href: "/services/lectures/", title: "הרצאה לצוותי מכירות שטח" },
  { phrase: "הרצאה פרונטלית", href: "/services/lectures/", title: "הרצאה פרונטלית על מכירות שטח" },
  { phrase: "צוותי מכירות", href: "/services/lectures/", title: "הרצאה לצוותי מכירות שטח" },
  { phrase: "צוות המכירות", href: "/services/lectures/", title: "הרצאה לצוותי מכירות שטח" },
  { phrase: "ניהול טריטוריה", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "לקוחות חדשים", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "קורות חיים", href: "/services/cv/", title: "שדרוג ודיוק קורות חיים לסוכני שטח" },
  { phrase: "דיני עבודה", href: "/legal/", title: "מסמכים ושירותים מיוחדים באמצעות AI" },
  { phrase: "זכויות עובדים", href: "/legal/", title: "מסמכים ושירותים מיוחדים באמצעות AI" },
  { phrase: "קרמיקה", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },
  { phrase: "פורצלן", href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" },

  // Post-to-post anchors (8.G: expanded editorial cross-links between blog articles).
  { phrase: "המחיר הנסתר של 5% עמלה", href: "/blog/2026-08-05-5/", title: "המחיר הנסתר של 5% עמלה" },
  { phrase: "שאלות ראיון קלאסיות", href: "/blog/2026-08-05-blog-post_05/", title: "למה שאלות ראיון קלאסיות לא עובדות על אנשי מכירות שטח" },
  { phrase: "לפני שאתם שולחים קורות חיים", href: "/blog/2026-07-01-blog-post_52/", title: "לפני שאתם שולחים קורות חיים" },
  { phrase: "חברה משפחתית", href: "/blog/family-company-pros-cons/", title: "האם כדאי לעבור לחברה משפחתית" },
  { phrase: "לא כריש, לא לוחץ", href: "/blog/2026-08-07-blog-post_07/", title: "לא כריש, לא לוחץ: מקצועיות אמיתית לאורך כל תהליך המכירה" },
  { phrase: "אני אחזור אליך", href: "/blog/2026-08-07-blog-post_592/", title: "אני אחזור אליך - ההבטחה הכי חשובה שסוכן שטח נותן" },
  { phrase: "מערכת CRM", href: "/blog/2026-07-30-crm/", title: "הידע הארגוני שאף מערכת CRM לא יכולה לשמור" },
  { phrase: "מערכות CRM", href: "/blog/2026-07-30-crm/", title: "הידע הארגוני שאף מערכת CRM לא יכולה לשמור" },
  { phrase: "עמלה, גבייה", href: "/blog/2026-07-30-blog-post_30/", title: "עמלה, גבייה וסיכון אשראי" },
  { phrase: "תנאים סוציאליים", href: "/blog/2026-06-30-blog-post_20/", title: "מודעות דרושים לסוכני מכירות שטח" },
  { phrase: "תכנון מסלול יומי", href: "/blog/field-sales-daily-route-planning/", title: "תכנון מסלול יומי לסוכני שטח" },
  { phrase: "בניית אמון עם לקוחות", href: "/blog/2026-06-28-2024-12-blog-post_35/", title: "המטרה של עסק: ליצור לקוחות נאמנים" },
  { phrase: "התנגדויות מחיר", href: "/blog/price-objection-field-sales-guide/", title: "איך להתמודד עם התנגדויות מחיר בשטח" },
  { phrase: "חפיפה מקצועית", href: "/blog/2024-11-21-blog-post_94/", title: "יתרונות של חפיפה מקצועית לסוכני מכירות שטח" },
  { phrase: "דלתות פתוחות", href: "/blog/2024-11-13-blog-post_28/", title: "לשמור על דלתות פתוחות בעסקאות עתידיות" },
  { phrase: "ידע טכני", href: "/blog/2024-11-28-blog-post_87/", title: "היתרון של ידע טכני במכירות שטח: סיפור מנאגנו, יפן" },
  { phrase: "הקשבה אמיתית", href: "/blog/2026-06-26-blog-post_49/", title: "אמנות ההקשבה בעולם מכירות השטח" },
  { phrase: "שחיקה בשטח", href: "/blog/2026-06-26-blog-post_18/", title: "הפריקה החשובה: למה סוכן שטח חייב מקום לשתף" },
  { phrase: "סוכני מכירות עצמאיים", href: "/blog/freelance-field-sales-agreement-checklist/", title: "צ'קליסט הסכם סוכן מכירות עצמאי" },
  { phrase: "מבנה עמלות", href: "/blog/field-sales-commission-structure-guide/", title: "מדריך מבנה עמלות לסוכני שטח" },
  { phrase: "תקן 2279", href: "/blog/ceramics-porcelain-anti-slip-standard-2279-guide/", title: "מדריך ריצוף גרניט פורצלן ותקן 2279" },
  { phrase: "גוף לבן", href: "/blog/2026-06-28-ceramics-blog-post_22/", title: "אריחי פורצלן: הסוד של גוף לבן" },
  { phrase: "פול בודי", href: "/blog/full-body-vs-20mm-porcelain/", title: "פורצלן פול-בודי מול אריחי 20 מ\"מ" },
  { phrase: "אורות בחורף", href: "/blog/winter-headlights-law/", title: "חוק הדלקת אורות בחורף בישראל" },
  { phrase: "מלכודת ה-3,000", href: "/blog/the-3000-shekel-trap/", title: "מלכודת ה-3,000 שקל" },
].sort((a, b) => b.phrase.length - a.phrase.length);

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return /[\u0590-\u05FFa-zA-Z0-9]/.test(ch);
}

/** "/services/match" and "/services/match/" are the same page. */
const samePage = (href: string) => href.replace(/\/+$/, "") || "/";

function firstHit(text: string, usedHrefs: Set<string>, allow?: (href: string) => boolean): (AnchorRule & { index: number }) | null {
  let best: (AnchorRule & { index: number }) | null = null;
  for (const rule of ANCHOR_MATRIX) {
    if (usedHrefs.has(samePage(rule.href))) continue;
    if (allow && !allow(rule.href)) continue;
    let from = 0;
    while (from < text.length) {
      const index = text.indexOf(rule.phrase, from);
      if (index === -1) break;
      const before = text[index - 1];
      const after = text[index + rule.phrase.length];
      if (isWordChar(before) || isWordChar(after)) {
        from = index + 1;
        continue;
      }
      if (!best || index < best.index || (index === best.index && rule.phrase.length > best.phrase.length)) {
        best = { ...rule, index };
      }
      break;
    }
  }
  return best;
}

export function injectInternalLinks(
  tree: MdNode,
  opts: { skipHrefs?: Iterable<string>; maxLinks?: number; allowHref?: (href: string) => boolean } = {},
): number {
  const used = new Set([...(opts.skipHrefs ?? [])].map(samePage));
  const maxLinks = opts.maxLinks ?? 10;
  let added = 0;

  const splitText = (value: string): MdNode[] => {
    const parts: MdNode[] = [];
    let remaining = value;
    while (remaining) {
      if (added >= maxLinks) {
        parts.push({ type: "text", value: remaining });
        break;
      }
      const hit = firstHit(remaining, used, opts.allowHref);
      if (!hit) {
        parts.push({ type: "text", value: remaining });
        break;
      }
      if (hit.index > 0) parts.push({ type: "text", value: remaining.slice(0, hit.index) });
      parts.push({
        type: "link",
        url: hit.href,
        title: hit.title,
        children: [{ type: "text", value: hit.phrase }],
      });
      used.add(samePage(hit.href));
      added += 1;
      remaining = remaining.slice(hit.index + hit.phrase.length);
    }
    return parts;
  };

  const walk = (node: MdNode) => {
    if (!node.children || SKIP.has(node.type)) return;
    const next: MdNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && typeof child.value === "string") {
        next.push(...splitText(child.value));
      } else {
        walk(child);
        next.push(child);
      }
    }
    node.children = next;
  };

  walk(tree);
  return added;
}

/**
 * Intent map (Oded, SEO list 18.12.2026): one money page per topic, and an article links to the
 * money page of its own cluster only. Links between articles (/blog/...) stay.
 */
export type BlogCluster = "cv" | "database" | "legal" | "sales";
export const CLUSTER_MONEY_PAGE: Record<BlogCluster, string> = {
  cv: "/services/cv/",
  database: "/database/",
  legal: "/legal/",
  sales: "/services/lectures/",
};
export function clusterOf(meta: { title?: string; category?: string; labels?: string[] }): BlogCluster {
  const title = meta.title ?? "";
  const tags = `${meta.category ?? ""} ${(meta.labels ?? []).join(" ")}`;
  if (/קורות חיים|קו["״]ח|\bATS\b/.test(title)) return "cv";
  if (/פורצלן|קרמיקה|בלדוסר|ריצוף|סניטרי/.test(`${title} ${tags}`) || /מאגר|נקודות מכירה|טריטורי/.test(title)) return "database";
  if (/משפט|דיני עבודה|זכויות|תביע|פיטור|חוזה|הסכם/.test(tags) || /דיני עבודה|פיטורין|תביעה|תביעות|זכויות עובד|הרעת תנאים|כתב הגנה/.test(title)) return "legal";
  return "sales";
}
export const CLUSTER_ALLOWED_PAGES: Record<BlogCluster, string[]> = {
  cv: ["/services/cv", "/tools/ats-check", "/services/interview-prep", "/services/right-timing"],
  database: ["/database"],
  legal: [
    "/legal",
    "/services/small-claim-filing",
    "/services/statement-of-defense",
    "/services/driver-shield",
    "/services/before-you-sign",
    "/services/employer-claim",
    "/documents/letters/demand",
    "/documents/agreements/lease",
    "/goready",
  ],
  sales: [
    "/services/lectures",
    "/database",
    "/services/right-timing",
    "/services/cv",
    "/services/driver-shield",
    "/services/field-agent-calculator",
    "/services/before-you-sign",
    "/services/interview-prep",
  ],
};

export function allowForCluster(cluster: BlogCluster): (href: string) => boolean {
  const allowed = new Set(CLUSTER_ALLOWED_PAGES[cluster].map(samePage));
  return (href) => {
    const clean = samePage(href);
    if (clean.startsWith("/blog/")) return true;
    if (allowed.has(clean)) return true;
    if ((cluster === "database" || cluster === "sales") && clean.startsWith("/database/")) return true;
    return false;
  };
}

/** A page that is reached only from the quiet footer link, or a hidden article. */
export function isHiddenTarget(href: string): boolean {
  const path = href.replace(/^https?:\/\/(www\.)?al-haasfalt\.com/, "");
  if (!path.startsWith("/")) return false;
  const post = path.match(/^\/blog\/([^/?#]+)/);
  return post ? HIDDEN_ARTICLES.has(post[1]) : isQuietPath(path);
}

/** Replaces matching links by their own text. */
export function unwrapLinks(node: MdNode, drop: (href: string) => boolean): void {
  if (!node.children) return;
  node.children = node.children.flatMap((c) => (c.type === "link" && drop(c.url ?? "") ? c.children ?? [] : [c]));
  for (const c of node.children) unwrapLinks(c, drop);
}

export function remarkAutoInternalLinks() {
  return (tree: MdNode, file?: { history?: string[]; path?: string; data?: { astro?: { frontmatter?: Record<string, unknown> } } }) => {
    const src = (file?.history?.[0] ?? file?.path ?? "").replace(/\\/g, "/");
    const match = src.match(/blog-posts\/([^/]+)\.md$/);
    const skip = match ? [`/blog/${match[1]}`, `/blog/${match[1]}/`] : [];
    const fm = file?.data?.astro?.frontmatter ?? {};
    const cluster = clusterOf({
      title: typeof fm.title === "string" ? fm.title : "",
      category: typeof fm.category === "string" ? fm.category : "",
      labels: Array.isArray(fm.labels) ? (fm.labels as string[]) : [],
    });
    // An article the blog lists never links to a document service or to a hidden article: the words stay, the link goes.
    const listed = Boolean(match) && !HIDDEN_ARTICLES.has(match![1]);
    if (listed) unwrapLinks(tree, isHiddenTarget);
    const inCluster = match ? allowForCluster(cluster) : undefined;
    injectInternalLinks(tree, {
      skipHrefs: skip,
      maxLinks: 10,
      allowHref: listed ? (href) => inCluster!(href) && !isHiddenTarget(href) : inCluster,
    });
  };
}

// MATCH hidden until relaunch (src/lib/match-visibility.ts).
dropMatch(ANCHOR_MATRIX, (r) => [r.href, r.title]);
