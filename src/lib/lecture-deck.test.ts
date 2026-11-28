import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../pages/lecture-deck/index.astro", import.meta.url), "utf8");
const opening = readFileSync(new URL("../../docs/lecture/part-00-opening.md", import.meta.url), "utf8");
const part1 = readFileSync(new URL("../../docs/lecture/part-01-service-and-knowledge.md", import.meta.url), "utf8");
/** Slide markup without the speaker notes (what the audience sees). */
const onScreen = page.replace(/<aside class="notes">[\s\S]*?<\/aside>/g, "");

test("deck page exists, is noindex and does not use the site layout", () => {
  assert.ok(page.includes('<meta name="robots" content="noindex, nofollow">'));
  assert.doesNotMatch(page, /BaseLayout/);
  assert.doesNotMatch(page, /^---[\s\S]*?\bimport\b[\s\S]*?---/);
});

test("deck is self-contained: inline script/style, no external URLs, self-hosted Heebo", () => {
  assert.doesNotMatch(page, /https?:\/\//i);
  assert.doesNotMatch(page, /<script[^>]*\bsrc=/i);
  assert.doesNotMatch(page, /<link[^>]*rel="stylesheet"/i);
  assert.ok(page.includes("<style is:inline>") && page.includes("<script is:inline>"));
  assert.ok(page.includes("/fonts/heebo/heebo-hebrew.woff2"));
});

test("deck keeps the fixed rules: no contact details, no dark mode, no forbidden colours", () => {
  assert.doesNotMatch(page, /mailto:|tel:|wa\.me|@[a-z0-9-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(page, /prefers-color-scheme/);
  assert.doesNotMatch(page, /משפטי/);
  assert.match(page, /dir="rtl"/);
});

test("deck respects reduced motion", () => {
  assert.match(page, /@media \(prefers-reduced-motion:\s*reduce\)/);
  assert.match(page, /animation:none!important/);
});

test("deck keyboard, swipe, fullscreen, speaker view and black screen are wired", () => {
  for (const key of ["ArrowLeft", "ArrowRight", "Space", "PageDown", "Home", "End", "KeyF", "KeyS", "KeyB"]) {
    assert.ok(page.includes(key), `missing key ${key}`);
  }
  assert.ok(page.includes("BroadcastChannel"));
  assert.ok(page.includes("#speaker"));
  assert.ok(page.includes("window.open"));
  assert.ok(page.includes("history.replaceState"));
  assert.ok(page.includes("pointerup"));
});

test("every number on the slides also appears in the approved opening draft", () => {
  for (const n of ["10,000", "30,000", "3,000", "50", "חמישה"]) {
    assert.ok(onScreen.includes(n), `slide is missing ${n}`);
    assert.ok(opening.includes(n), `draft is missing ${n}`);
  }
});

test("slide minutes add up to the drafts (6 + 11) and part 2 is a placeholder", () => {
  const mins = (sec: string) =>
    [...page.matchAll(/data-min="([\d.]+)" data-sec="([a-z0-9]*)"/g)]
      .filter((m) => m[2] === sec)
      .reduce((a, m) => a + Number(m[1]), 0);
  assert.equal(mins("open"), 6);
  assert.equal(mins("p1"), 11);
  assert.ok(opening.includes("**6**") && part1.includes("**11**"));
  assert.ok(onScreen.includes("חלק 2: ההיכרות – איך נכנסים לעסק (בהכנה)"));
  assert.ok(onScreen.includes("על האספלט: מכירות שטח שעובדות") && onScreen.includes("עודד פרץ"));
});
