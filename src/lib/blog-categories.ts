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
    id: "legal",
    label: "משפטי",
    icon: "⚖️",
    desc: "תביעות קטנות, חוזים, דיני עבודה וזכויות צרכן",
  },
  {
    id: "ceramics",
    label: "קרמיקה ופורצלן",
    icon: "🧱",
    desc: "איך בוחרים אריחים: גוף, גוון, גימור, החלקה, תקנים וכמויות",
  },
] as const;

/** Small claims and consumer wording (without "גבייה", which is also a sales topic). */
const SMALL_CLAIMS = /תביע(?:ה|ות)\s*קטנ(?:ה|ות)|כתב הגנה|מכתב התראה|צרכנ|ספאם|פיקדון שכירו|נט המשפט/;

export type BlogPillarId = (typeof BLOG_PILLARS)[number]["id"];

export function getPostPillar(post: {
  title?: string;
  category?: string;
  labels?: string[];
  body?: string;
}): "sales" | "legal" | "ceramics" {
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

export function getPillarBadge(pillar: "sales" | "legal" | "ceramics"): {
  label: string;
  colorClass: string;
} {
  switch (pillar) {
    case "ceramics":
      return {
        label: "קרמיקה ופורצלן",
        colorClass: "bg-amber-50 text-amber-800 border-amber-200",
      };
    case "legal":
      return {
        label: "משפטי",
        colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
      };
    case "sales":
    default:
      return {
        label: "שטח",
        colorClass: "bg-sky-50 text-sky-800 border-sky-200",
      };
  }
}

/** The card label for a post (same as the blog list): its pillar's badge label. 28.11.2026: cards that passed no
 *  category fell back to "מכירות שטח", so porcelain posts were labelled as sales posts on the hub and in related rows. */
export function postCardCategory(post: { data: { title: string; labels?: string[] } & Record<string, unknown>; body?: string }): string {
  return getPillarBadge(
    getPostPillar({ title: post.data.title, category: (post.data as { category?: string }).category, labels: post.data.labels, body: post.body }),
  ).label;
}

/** Breadcrumb/header badge of a post: the same area label as everywhere else. */
export function getPostBreadcrumbBadge(post: {
  title?: string;
  category?: string;
  labels?: string[];
  body?: string;
}): { label: string; colorClass: string } {
  return getPillarBadge(getPostPillar(post));
}
