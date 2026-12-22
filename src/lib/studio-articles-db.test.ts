import assert from "node:assert/strict";
import {
  sanitizeSlug,
  renderPublishedStudioArticleHtml,
  renderPublishedStudioCardsHtml,
  type StudioArticleRow,
} from "./studio-articles-db.ts";

// 1. Slug sanitization
assert.equal(sanitizeSlug("  Field Sales Tip! 2026  "), "field-sales-tip-2026");
assert.equal(sanitizeSlug("מאמר-בדיקה--1"), "מאמר-בדיקה-1");

// 2. Render published article HTML (canonical, title, olive CTA, image alt)
const row: StudioArticleRow = {
  id: "art-test-1",
  slug: "studio-test-article",
  title: "מאמר בדיקה מסטודיו המאמרים",
  excerpt: "תקציר קצר לבדיקה.",
  body: "## כותרת משנה\n\nפסקה ראשונה של מאמר הבדיקה.",
  image: "/images/blog/nano/field-visit-blog.webp",
  category: "מכירות שטח",
  seo_title: "מאמר בדיקה | על האספלט",
  seo_description: "תיאור SEO לבדיקה.",
  service_link: "/services/cv/",
  status: "published",
  author: "editor",
  created_at: "2026-12-22T18:00:00.000Z",
  updated_at: "2026-12-22T18:00:00.000Z",
  published_at: "2026-12-22T18:05:00.000Z",
};

const html = renderPublishedStudioArticleHtml(row);
assert(html.includes('<link rel="canonical" href="https://al-haasfalt.com/blog/studio-test-article/">'), "canonical link present");
assert(html.includes("<h1>מאמר בדיקה מסטודיו המאמרים</h1>"), "H1 present");
assert(html.includes("<h2>כותרת משנה</h2>"), "H2 converted from markdown");
assert(html.includes('href="/services/cv/"'), "internal service link present");

// 3. Render card HTML for /blog/ injection
const cardHtml = renderPublishedStudioCardsHtml([row]);
assert(cardHtml.includes('data-studio-article="studio-test-article"'), "studio card data attr");
assert(cardHtml.includes('href="/blog/studio-test-article/"'), "studio card link");
assert(cardHtml.includes('alt="מאמר בדיקה מסטודיו המאמרים"'), "unique alt matching title");

console.log("ok   src/lib/studio-articles-db.test.ts");
