import type { PostPillar } from "./blog-categories.ts";

export type ActiveUpsaleBanner =
  | "database"
  | "driver_shield"
  | "goready"
  | "small_claims"
  | "statement_of_defense"
  | "lectures";

export const ALL_ACTIVE_UPSALE_BANNERS: readonly ActiveUpsaleBanner[] = [
  "database",
  "small_claims",
  "driver_shield",
  "goready",
  "statement_of_defense",
  "lectures",
];

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Picks two distinct active UpsaleBanner ids for a blog article:
 * - `inline`: placed inside the article body before the 2nd subheading.
 * - `bottom`: placed in the post footer section.
 * Never returns `"cv"` (currently paused in UpsaleBanner.astro) and guarantees `inline !== bottom`.
 */
export function pickBlogArticleBanners(opts: {
  title: string;
  labels: string[];
  pillar: PostPillar;
  slug: string;
}): { inline: ActiveUpsaleBanner; bottom: ActiveUpsaleBanner } {
  // Articles the blog lists only ever promote field services (Oded, 1.1.2027).
  if (opts.pillar !== "legal") {
    return hashSlug(opts.slug || opts.title) % 2 === 0
      ? { inline: "database", bottom: "lectures" }
      : { inline: "lectures", bottom: "database" };
  }

  const topic = `${opts.title} ${opts.labels.join(" ")}`;
  const h = hashSlug(opts.slug || opts.title);

  if (/דוח\s*(תנועה|חניה)|נהיגה|משטרה|מגן נהג|מפנ״א|רמזור|מהירות/.test(topic)) {
    return { inline: "driver_shield", bottom: "goready" };
  }
  if (/כתב הגנה|התגוננות|נתבע|תבעו אותי/.test(topic)) {
    return { inline: "statement_of_defense", bottom: "goready" };
  }
  if (/תביע(?:ה|ות)\s*קטנ|מכתב התראה|פיקדון|צרכנ|ספאם|טכנאי|טיסה|פיצוי/.test(topic)) {
    return { inline: "small_claims", bottom: "goready" };
  }
  if (/שימוע|הכנה לדיון|ראיות|הלנת שכר|פיטורים|חוזה עבודה/.test(topic)) {
    return { inline: "goready", bottom: "small_claims" };
  }

  const legalCycle: readonly ActiveUpsaleBanner[] = [
    "small_claims",
    "goready",
    "statement_of_defense",
    "driver_shield",
  ];
  const inline = legalCycle[h % legalCycle.length];
  const bottom = inline === "goready" ? "small_claims" : "goready";
  return { inline, bottom };
}
