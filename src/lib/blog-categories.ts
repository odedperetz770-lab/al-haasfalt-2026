export const BLOG_PILLARS = [
  {
    id: "all",
    label: "כל המאמרים",
    icon: "📚",
    desc: "כל הידע, המאמרים והמדריכים של על האספלט",
  },
  {
    id: "sales",
    label: "שטח",
    icon: "🎯",
    desc: "מכירות שטח, ניהול סוכנים, גיוס, קריירה וקורות חיים",
  },
  {
    id: "ceramics",
    label: "פורצלן",
    icon: "🧱",
    desc: "איך בוחרים אריחים: גוף, גוון, גימור, החלקה, תקנים וכמויות",
  },
  {
    id: "general",
    label: "כללי",
    icon: "💡",
    desc: "אתר לעסק, שיווק, שירות וניהול עסק קטן",
  },
] as const;

/** Small claims and consumer wording (without "גבייה", which is also a sales topic). */
const SMALL_CLAIMS = /תביע(?:ה|ות)\s*קטנ(?:ה|ות)|כתב הגנה|מכתב התראה|צרכנ|ספאם|פיקדון שכירו|נט המשפט/;

/**
 * Oded, 1.1.2027: articles about the document services are hidden from the blog. They are not listed or linked anywhere,
 * their addresses keep working and they stay in Google. Three areas remain: שטח, פורצלן, כללי.
 */
export const HIDDEN_ARTICLES: ReadonlySet<string> = new Set([
  "al-haasfalt-services-complete-guide",
  "admin-traffic-violations-law-guide",
  "demand-letter-before-small-claim-guide",
  "field-sales-employment-contract-clauses",
  "freelance-field-sales-agreement-checklist",
  "how-to-file-small-claim-israel-guide",
  "residential-lease-agreement-red-flags",
  "small-claim-garage-faulty-repair-israel-guide",
  "spam-lawsuit-compensation-guide",
  "statement-of-defense-small-claims-guide",
  "the-3000-shekel-trap",
  "when-to-handle-legal-matter-yourself-vs-lawyer",
  "winter-headlights-law",
]);

/** Not about selling in the field: a business's website, marketing, service elsewhere, running a business. */
const GENERAL_ARTICLES: ReadonlySet<string> = new Set([
  "2026-06-28-2024-12-blog-post_35",
  "2026-06-28-blog-post_97",
  "2026-06-29-blog-post_17",
  "2026-07-05-blog-post_27",
  "2026-07-06-blog-post_19",
  "family-company-pros-cons",
]);

/** Field articles whose title or labels sound like a contract or a claim. */
const FIELD_ARTICLES: ReadonlySet<string> = new Set(["field-sales-commission-structure-guide"]);

/** legal = hidden (see HIDDEN_ARTICLES). A new article with legal labels falls there by itself. */
export type PostPillar = "sales" | "legal" | "ceramics" | "general";

export type BlogPillarId = (typeof BLOG_PILLARS)[number]["id"];

export function getPostPillar(post: {
  /** getPostSlug(post): the fixed lists above go by it. */
  id: string;
  title?: string;
  category?: string;
  labels?: string[];
  body?: string;
}): PostPillar {
  if (HIDDEN_ARTICLES.has(post.id)) return "legal";
  if (GENERAL_ARTICLES.has(post.id)) return "general";
  if (FIELD_ARTICLES.has(post.id)) return "sales";
  const title = post.title || "";
  const cat = post.category || "";
  const labels = post.labels || [];
  const allText = `${title} ${cat} ${labels.join(" ")}`.toLowerCase();

  // 1. Check Ceramics / Porcelain
  if (
    cat.includes("פורצלן") ||
    cat.includes("קרמיקה") ||
    labels.some((l) =>
      l.includes("פורצלן") ||
      l.includes("קרמיקה") ||
      l.includes("בלדוסר") ||
      l.includes("טאו") ||
      l.includes("ריצוף") ||
      l.includes("סניטרי")
    ) ||
    /פורצלן|קרמיקה|בלדוסר|אריח|קליבר|אנטי[- ]סליפ|anti[- ]slip|v-shade|ספיגות|אבן טבעית|גוף לבן|שונות גוון/.test(allText)
  ) {
    return "ceramics";
  }

  // CV and career articles belong to שטח (Oded, 27.12.2026), also when a label mentions an employment contract.
  if (cat.includes("קורות חיים") || cat.includes("קריירה") || /קורות חיים|קו"ח/.test(title)) return "sales";

  if (/אתר תדמית|דומיין|אתר לעסק/.test(title)) return "general";

  // 2. Legal: small claims, contracts, labor law and consumer rights are one area.
  if (
    /תביע|חוזים|הגנה/.test(cat) ||
    SMALL_CLAIMS.test(allText) ||
    cat.includes("משפט") ||
    cat.includes("זכויות") ||
    cat.includes("דיני עבודה") ||
    labels.some((l) =>
      l.includes("משפט") ||
      l.includes("דיני עבודה") ||
      l.includes("תביעות") ||
      l.includes("חוזים") ||
      l.includes("פיטור") ||
      l.includes("זכויות")
    ) ||
    /משפטי|דיני עבודה|פיטורין|פיצויי פיטורים|תביעה|תביעות|בית דין|הרעת תנאים|זכויות עובד|הסכם עבודה|דיני חוזים/.test(allText)
  ) {
    return "legal";
  }

  // 3. Default: Sales
  return "sales";
}

export function getPillarBadge(pillar: PostPillar): {
  label: string;
  colorClass: string;
} {
  switch (pillar) {
    case "ceramics":
      return {
        label: "פורצלן",
        colorClass: "bg-[#F4ECE3] text-[#5A3A22] border-[#E0CDB8]",
      };
    case "general":
      return {
        label: "כללי",
        colorClass: "bg-[#F2F1EE] text-[#454B51] border-[#DEE0E2]",
      };
    case "legal":
      return {
        label: "מסמכים",
        colorClass: "bg-[#EEF0E6] text-[#3F4A28] border-[#C8D0B4]",
      };
    case "sales":
    default:
      return {
        label: "שטח",
        colorClass: "bg-[#EEF0E6] text-[#3F4A28] border-[#C8D0B4]",
      };
  }
}

/** The card label for a post (same as the blog list): its pillar's badge label. 28.11.2026: cards that passed no
 *  category fell back to "מכירות שטח", so porcelain posts were labelled as sales posts on the hub and in related rows. */
export function postCardCategory(post: { id: string; data: { title: string; labels?: string[] } & Record<string, unknown>; body?: string }): string {
  return getPillarBadge(
    getPostPillar({ id: post.id, title: post.data.title, category: (post.data as { category?: string }).category, labels: post.data.labels, body: post.body }),
  ).label;
}

/** Breadcrumb/header badge of a post: the same area label as everywhere else. */
export function getPostBreadcrumbBadge(post: {
  id: string;
  title?: string;
  category?: string;
  labels?: string[];
  body?: string;
}): { label: string; colorClass: string } {
  return getPillarBadge(getPostPillar(post));
}
