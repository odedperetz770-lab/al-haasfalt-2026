// 05.12.2026: 39 slides (section יב approved) and the presenter window (P) with approved short cards.
// 04.12.2026: the locked lecture deck is the cinematic offline build of docs/lecture/deck
// (copied by docs/lecture/deck/tools/publish-to-site.mjs). Served only behind the admin login.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const url = new URL("../../public/lecture-deck/index.html", import.meta.url);
const page = readFileSync(url, "utf8");

test("deck page exists, is noindex, RTL Hebrew, and has no Astro page competing for the route", () => {
  assert.ok(page.includes('<meta name="robots" content="noindex, nofollow">'));
  assert.match(page, /<html lang="he" dir="rtl"/);
  assert.ok(!existsSync(new URL("../pages/lecture-deck/index.astro", import.meta.url)));
});

test("deck is self-contained: no external scripts, stylesheets, images or fonts", () => {
  assert.doesNotMatch(page, /<script[^>]*\bsrc=/i);
  assert.doesNotMatch(page, /<link[^>]*rel="stylesheet"/i);
  assert.doesNotMatch(page, /(src|href)="https?:\/\//i);
  assert.doesNotMatch(page, /url\(\s*["']?https?:/i);
  assert.ok(page.includes("data:font/woff2;base64,"), "fonts are embedded");
});

test("deck keeps the fixed rules: no contact details, no dark mode, no 'משפטי'", () => {
  assert.doesNotMatch(page, /mailto:|tel:|wa\.me|@[a-z0-9-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(page, /prefers-color-scheme/);
  assert.doesNotMatch(page, /משפטי/);
});

test("deck has all 39 slides, no open proposals, and respects reduced motion", () => {
  assert.equal([...page.matchAll(/\n\s*act: "מערכה/g)].length, 39);
  assert.doesNotMatch(page, /\[הצעה/);
  assert.match(page, /@media \(prefers-reduced-motion: reduce\)/);
});
