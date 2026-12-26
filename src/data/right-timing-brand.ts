/**
 * Single source of truth for the Right Timing service brand (/services/right-timing/).
 * Changing the service name, kicker, or subtitle here updates the entire site in one edit.
 */
export const RIGHT_TIMING_BRAND = {
  /** Small line above the service name. */
  kicker: "לעסק ולקריירה",
  /** Public service name. */
  name: "בצומת החלטות",
  /** Subtitle / value proposition. */
  sub: "להחליף עבודה, לפתוח עסק, לחתום על עסקה? מתי לזוז, מתי לחכות, ומה הצעד הראשון.",
  /** Browser <title> (with brand suffix). */
  pageTitle: "בצומת החלטות: מתי לזוז ומתי לחכות | על האספלט",
  /** Canonical path (never changes). */
  path: "/services/right-timing/",
  /** Hero & wide-banner image (face-free crossroads at golden hour). */
  heroImage: "/images/services/crossroads-hero.jpg",
} as const;
