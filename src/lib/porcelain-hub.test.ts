import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("porcelain hub page exists with title, post slugs and no-number WhatsApp share", () => {
  assert.ok(existsSync(new URL("../pages/blog/porcelain.astro", import.meta.url)));
  const src = read("src/pages/blog/porcelain.astro");
  assert.match(src, /קרמיקה ופורצלן/);
  assert.match(src, /getPostSlug/);
  assert.doesNotMatch(src, /data\.slug/);
  assert.match(src, /=== "ceramics"/);
  assert.match(src, /porcelain-hub\.jpg/);
  assert.match(src, /\/blog\/porcelain\//);
  assert.match(src, /prominent/);
  assert.doesNotMatch(src, /wa\.me\/\d|tel:|mailto:/);
  // ShareBar builds the number-less wa.me/?text= link for prominent shares.
  assert.match(read("src/components/ShareBar.astro"), /https:\/\/wa\.me\/\?text=/);
});

test("porcelain hub share card is a 1200x630 JPEG under 150KB", async () => {
  const file = new URL("../../public/og/img/porcelain-hub.jpg", import.meta.url);
  assert.ok(existsSync(file));
  const buf = readFileSync(file);
  assert.ok(buf.length <= 150 * 1024, `size ${buf.length}`);
  const meta = await sharp(buf).metadata();
  assert.equal(meta.format, "jpeg");
  assert.equal(meta.width, 1200);
  assert.equal(meta.height, 630);
});

test("hub is linked from the blog list and from ceramics posts", () => {
  assert.match(read("src/pages/blog/[...page].astro"), /href="\/blog\/porcelain\/"[^>]*>לעמוד קרמיקה ופורצלן ←/);
  const layout = read("src/layouts/BlogLayout.astro");
  assert.match(layout, /pillar === "ceramics"[\s\S]{0,200}\/blog\/porcelain\/[^<]*>לעמוד קרמיקה ופורצלן ←/);
});

test("hub is filtered out of the sitemap (noindex, follow per SEO upgrade)", async () => {
  const { sitemapFilterPath } = await import("./indexable-site.ts");
  assert.equal(sitemapFilterPath("https://al-haasfalt.com/blog/porcelain/"), false);
});
