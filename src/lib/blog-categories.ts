export const BLOG_PILLARS = [
  {
    id: "all",
    label: "כל המאמרים",
    icon: "📚",
    desc: "כל הידע, המאמרים והמדריכים של על האספלט",
  },
  {
    id: "sales",
    label: "מכירות שטח",
    icon: "🎯",
    desc: "תובנות, ניהול סוכנים, גיוס, טקטיקות ומכירות שטח B2B",
  },
  {
    id: "legal",
    label: "זכויות ודיני עבודה",
    icon: "⚖️",
    desc: "דיני עבודה, חוזים, עמלות, זכויות עובדים ותביעות",
  },
  {
    id: "ceramics",
    label: "אריחי פורצלן וקרמיקה",
    icon: "🧱",
    desc: "מדריכים טכניים, אריחי פורצלן, בלדוסר, שונות גוון וריצוף",
  },
] as const;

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

  // 2. Check Legal / Labor
  if (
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
        label: "אריחי פורצלן וקרמיקה",
        colorClass: "bg-amber-50 text-amber-800 border-amber-200",
      };
    case "legal":
      return {
        label: "זכויות ודיני עבודה",
        colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
      };
    case "sales":
    default:
      return {
        label: "מכירות שטח",
        colorClass: "bg-sky-50 text-sky-800 border-sky-200",
      };
  }
}

/** The card label for a post (same as the blog list): its pillar's badge label. 28.11.2026: cards that passed no
 *  category fell back to "מכירות שטח", so porcelain posts were labelled as sales posts on the hub and in related rows. */
export function postCardCategory(post: { data: { title: string; labels?: string[] } & Record<string, unknown>; body?: string }): string {
  const title = post.data.title || "";
  const cat = ((post.data as { category?: string }).category || "").trim();
  const labels = post.data.labels || [];
  const all = `${title} ${cat} ${labels.join(" ")}`.toLowerCase();
  if (
    /תביע(?:ה|ות)\s*קטנ(?:ה|ות)|כתב הגנה|מכתב התראה|צרכנ|ספאם|טיסה|טכנאי|פיקדון שכירו|דירת מגורים|נט המשפט|גבייה/.test(
      all,
    )
  ) {
    return "תביעות קטנות וצרכנות";
  }
  return getPillarBadge(
    getPostPillar({ title: post.data.title, category: (post.data as { category?: string }).category, labels: post.data.labels, body: post.body }),
  ).label;
}

/** Breadcrumb/header badge for a single blog post: distinguishes small-claims & consumer defense from labor law. */
export function getPostBreadcrumbBadge(post: {
  title?: string;
  category?: string;
  labels?: string[];
  body?: string;
}): {
  label: string;
  colorClass: string;
} {
  const title = post.title || "";
  const cat = (post.category || "").trim();
  const labels = post.labels || [];
  const all = `${title} ${cat} ${labels.join(" ")}`.toLowerCase();
  if (
    /תביע(?:ה|ות)\s*קטנ(?:ה|ות)|כתב הגנה|מכתב התראה|צרכנ|ספאם|טיסה|טכנאי|פיקדון שכירו|דירת מגורים|נט המשפט|גבייה/.test(
      all,
    )
  ) {
    return {
      label: "תביעות קטנות וצרכנות",
      colorClass: "bg-sky-50 text-sky-900 border-sky-200",
    };
  }
  return getPillarBadge(getPostPillar(post));
}
