// 07.12.2026: quick-services strip uses static horizontal touch-swipeable chips (no auto-scroll marquee).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = readFileSync(join(import.meta.dirname, "..", "components", "PilotServiceStrip.astro"), "utf8");

test("strip: static touch-swipeable chips, no auto-scroll marquee animation", () => {
  assert.ok(src.includes('data-mode="static-swipe"'), "static swipe mode enabled");
  assert.ok(src.includes("overflow-x: auto") && src.includes("scroll-snap-type: x proximity"), "horizontal swipe rail");
  assert.ok(!/@keyframes\s+pilot-strip-scroll/.test(src), "no auto-scroll marquee keyframes");
  assert.ok(!/scrollLeft\s*[+\-]?=/.test(src), "no JS auto-scrolling");
});

test("strip: respects prefers-reduced-motion", () => {
  assert.ok(src.includes("@media (prefers-reduced-motion: reduce)"), "reduced motion guard present");
});
