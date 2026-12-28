// Fixed points from the 19.12.2026 round (lecture bar/card, no moving CTA, one breadcrumb on service pages).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("lecture: no 'בקרוב' in any lecture source", () => {
  for (const p of [
    "src/content/lecture-page.ts",
    "src/content/lecture-copy.ts",
    "src/pages/services/lectures.astro",
    "src/components/LectureBanner.astro",
    "src/components/lecture/LectureHomeBand.astro",
    "src/components/lecture/LectureAnnounceBar.astro",
    "src/components/lecture/LectureEndCard.astro",
  ]) {
    const src = read(p).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|^\s*\*.*$/gm, "");
    assert.ok(!src.includes("בקרוב"), `${p} still says בקרוב`);
  }
});

test("lecture announcement bar: Oded's wording, link, remembered close, kept off the lecture page and form pages", () => {
  const bar = read("src/components/lecture/LectureAnnounceBar.astro");
  assert.ok(bar.includes('ההרצאה "על האספלט": מכירות שטח שבונות יחסים · להזמנה לצוות'));
  assert.ok(bar.includes('href="/services/lectures/"'));
  assert.ok(bar.includes("localStorage.setItem(KEY"), "close is remembered");
  assert.ok(!/משך|שעות|דקות/.test(bar), "no lecture duration");
  const base = read("src/layouts/BaseLayout.astro");
  assert.ok(base.includes("{showLectureBar && <LectureAnnounceBar />}"));
  assert.match(base, /const showLectureBar =[\s\S]*?!needsFormAssets/);
  // /services/lectures/ is a service page, so needsFormAssets already keeps the bar off it.
  assert.match(base, /const isServicePage =\s*\/\^\\\/\(ar\\\/\)\?\(services\|/);
});

test("blog: one lecture card at the end of field-sales posts, no lecture upsell slots", () => {
  const blog = read("src/layouts/BlogLayout.astro");
  assert.ok(!blog.includes("<LectureBanner"), "the compact LectureBanner is gone from posts");
  assert.equal((blog.match(/<LectureEndCard \/>/g) || []).length, 1);
  assert.ok(blog.includes('pillar === "sales" && <LectureEndCard />'));
  // The box inside the article is ContextualCtaBox since 28.12.2026; field-sales posts already end with the lecture card.
  assert.ok(blog.includes('hideLectureBanner={hideLectureBanner || pillar === "sales"}'));
  assert.ok(blog.includes('articleBanners.bottom !== "lectures"'));
  const card = read("src/components/lecture/LectureEndCard.astro");
  assert.ok(card.includes("להזמנת הרצאה"));
});

test("CTA boxes do not follow the scroll", () => {
  assert.ok(!/sticky/.test(read("src/components/StickyServiceBanner.astro").split("---").slice(2).join("---").replace(/<!--[\s\S]*?-->/g, "")));
  assert.ok(!read("src/pages/shetach/jobs/index.astro").includes("lg:sticky"));
});

test("service pages: one breadcrumb, no family band and no second trail line", () => {
  assert.ok(!existsSync(new URL("../components/ServiceFamilyBanner.astro", import.meta.url)));
  assert.ok(!read("src/layouts/BaseLayout.astro").includes("ServiceFamilyBanner"));
  assert.ok(!read("src/components/CvEntryHero.astro").includes("קריירה / קורות חיים"));
  assert.ok(!read("src/components/CvServicePage.astro").includes('data-i18n="kicker"'));
  assert.ok(!read("src/pages/appeal/[type].astro").includes("פורטל מגן נהג /"));
  for (const p of [
    "src/pages/services/demand-letter-response.astro",
    "src/pages/services/labor/index.astro",
    "src/pages/services/labor/wage-demand.astro",
    "src/pages/services/legal-tech/goready.astro",
    "src/pages/b2b.astro",
  ]) assert.ok(!read(p).includes("<!-- Breadcrumbs"), `${p} has its own trail again`);
  assert.ok(!/\.site-crumbs-strip,\s*\.svc-family-banner-wrap\s*\{\s*display:\s*none/.test(read("src/styles/global.css")), "crumbs shown on mobile too");
});
