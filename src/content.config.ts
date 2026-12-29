import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { BLOG_TOPICS } from "./lib/blog-topics";

const blogPosts = defineCollection({
  // The frontmatter `slug` field mirrors Blogger's own URL slug (e.g.
  // "blog-post_35"), which Blogger reuses across many unrelated posts - it
  // is NOT unique. Astro's glob loader defaults to using a `slug` field in
  // frontmatter as the entry id when present, which silently collapses
  // same-slug posts into one another. Force the id to the (already
  // collision-disambiguated) filename instead, so every post stays distinct.
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content/blog-posts",
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    date: z.string().optional(),
    pubDate: z.union([z.string(), z.date()]).optional(),
    author: z.string().default("עודד פרץ"),
    slug: z.string().optional().default(""),
    permalink: z.string().url().optional(),
    category: z.string().optional(),
    labels: z.array(z.string()).optional().default([]),
    tags: z.array(z.string()).optional().default([]),
    images: z.array(z.string()).optional().default([]),
    image: z.string().optional(),
    heroImage: z.string().optional(),
    /** Hebrew alt text describing the actual cover photo (used instead of the title when set). */
    imageAlt: z.string().optional(),
    description: z.string().optional(),
    draft: z.boolean().optional().default(false),
    /** 17.12.2026: hides the lecture promo blocks (LectureBanner and the lectures upsell) on this article only. */
    hideLectureBanner: z.boolean().optional().default(false),
    /** Optional override for the automatic in-article contextual CTA box. */
    cta: z.enum(["cv", "lectures", "database", "business-website", "small-claim", "driver-shield", "employer-claim", "before-you-sign", "none"]).optional(),
    /** Manual "related articles": entry ids (file names without .md). Shown first, before computed matches. */
    related: z.array(z.string()).optional().default([]),
    /** Up to 3 topics from the closed list in src/lib/blog-topics.ts. */
    topics: z.array(z.enum(BLOG_TOPICS)).max(3).optional().default([]),
    /** Recurring yearly window (MM-DD to MM-DD, may wrap the year end). See effectivePostDate in src/lib/posts.ts. */
    seasonal: z.object({ from: z.string().regex(/^\d\d-\d\d$/), to: z.string().regex(/^\d\d-\d\d$/) }).optional(),
    /** Optional FAQ items for structured FAQPage JSON-LD and in-article Q&A section. */
    faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).optional().default([]),
  }).transform((data) => {
    const rawDate = data.date ?? (data.pubDate instanceof Date ? data.pubDate.toISOString().split("T")[0] : data.pubDate) ?? new Date().toISOString().split("T")[0];
    const labels = data.labels && data.labels.length > 0 ? data.labels : (data.tags ?? []);
    if (data.category && !labels.includes(data.category)) {
      labels.unshift(data.category);
    }
    const hero = data.heroImage || data.image;
    const images = data.images && data.images.length > 0 ? data.images : (hero ? [hero] : []);
    const permalink = data.permalink ?? `https://al-haasfalt.com/blog/${data.slug || "post"}`;
    return {
      ...data,
      date: String(rawDate),
      /** The original date, kept when getAllPosts replaces `date` by the seasonal one. */
      datePublished: String(rawDate),
      labels,
      images,
      permalink,
    };
  }),
});

const guides = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content/guides",
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    h1: z.string().optional(),
    description: z.string(),
    updatedDate: z.string().default("2026-12-22"),
    category: z.string().default("מדריכים מעשיים"),
    ctaHref: z.string(),
    ctaLabel: z.string(),
    ctaNote: z.string().optional().default("כלי עזר בשירות עצמי — ללא ייעוץ משפטי."),
    faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).optional().default([]),
  }),
});

export const collections = {
  "blog-posts": blogPosts,
  guides,
};
