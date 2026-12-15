import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL_ACTIVE_UPSALE_BANNERS,
  pickBlogArticleBanners,
  pickBlogIndexBanner,
} from "./blog-banners.ts";

test("pickBlogArticleBanners matches legal and topic keywords cleanly with inline !== bottom", () => {
  const traffic = pickBlogArticleBanners({
    title: "איך לערער על דוח חניה עירוני",
    labels: ["דוחות", "נהיגה"],
    pillar: "legal",
    slug: "parking-ticket-guide",
  });
  assert.equal(traffic.inline, "driver_shield");
  assert.equal(traffic.bottom, "goready");

  const defense = pickBlogArticleBanners({
    title: "מדריך לכתיבת כתב הגנה בתביעה קטנה",
    labels: ["כתב הגנה"],
    pillar: "legal",
    slug: "defense-guide",
  });
  assert.equal(defense.inline, "statement_of_defense");
  assert.equal(defense.bottom, "goready");

  const claim = pickBlogArticleBanners({
    title: "מכתב התראה ופיצוי על איחור טיסה",
    labels: ["צרכנות"],
    pillar: "legal",
    slug: "flight-claim",
  });
  assert.equal(claim.inline, "small_claims");
  assert.equal(claim.bottom, "goready");

  const employment = pickBlogArticleBanners({
    title: "הלנת שכר וזימון לשימוע — מה חשוב לתעד",
    labels: ["דיני עבודה"],
    pillar: "legal",
    slug: "hearing-prep",
  });
  assert.equal(employment.inline, "goready");
  assert.equal(employment.bottom, "small_claims");
});

test("pickBlogArticleBanners never returns paused cv banner and rotates sales & legal pillars", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    for (const pillar of ["sales", "legal", "ceramics"] as const) {
      const pair = pickBlogArticleBanners({
        title: `מאמר כללי מספר ${i}`,
        labels: [],
        pillar,
        slug: `post-${pillar}-${i}`,
      });
      assert.notEqual(pair.inline, pair.bottom);
      assert.notEqual(pair.inline as string, "cv");
      assert.notEqual(pair.bottom as string, "cv");
      seen.add(pair.inline);
      seen.add(pair.bottom);
    }
  }
  assert.equal(seen.size, ALL_ACTIVE_UPSALE_BANNERS.length);
});

test("pickBlogIndexBanner cycles through all 6 active upsale banners", () => {
  const pages = [1, 2, 3, 4, 5, 6].map((p) => pickBlogIndexBanner(p));
  assert.equal(new Set(pages).size, 6);
  assert.equal(pickBlogIndexBanner(7), pages[0]);
});
