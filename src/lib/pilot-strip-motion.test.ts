// 27.11.2026: the quick-services strip on Android. Motion is a CSS transform animation (no scrollLeft, no JS stepping),
// hover-pause only for real mouse devices (a sticky :hover after a tap froze it on Android), a touch pauses and resumes
// a few seconds after release, only an explicit stop persists (sessionStorage, this tab), reduced motion keeps a slow drift.
// The device proof (Pixel 7 / Galaxy S emulation) is in docs/audit-2026-11-26/android-strip/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = readFileSync(join(import.meta.dirname, "..", "components", "PilotServiceStrip.astro"), "utf8");

test("strip: moves with a CSS transform animation, never scrollLeft", () => {
  assert.match(src, /@keyframes pilot-strip-scroll[\s\S]{0,200}transform: translate3d\(-50%, 0, 0\)/, "seamless loop over the duplicated content");
  assert.ok(!/scrollLeft\s*[+\-]?=/.test(src), "no JS scrolling");
});

test("strip: hover/focus pause only for a real mouse; touch pauses while touching", () => {
  assert.match(src, /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.pilot-marquee-viewport:hover \.pilot-marquee-track/);
  assert.ok(src.includes(".pilot-marquee-viewport.is-touching .pilot-marquee-track"));
});

test("strip: release resumes after a few seconds; scroll and tab switch release at once", () => {
  assert.ok(src.includes("const RESUME_AFTER_MS = 2500;"));
  assert.ok(src.includes("document.addEventListener(ev, releaseSoon, { passive: true })"));
  assert.ok(src.includes('window.addEventListener("scroll", () => { if (viewport?.classList.contains("is-touching")) endTouch(); }'));
  assert.ok(src.includes('document.addEventListener("visibilitychange", endTouch);'));
  assert.ok(src.includes("touchTimer = setTimeout(endTouch, 6000);"), "safety timeout");
});

test("strip: no frozen state in localStorage; only an explicit stop is kept, per tab", () => {
  assert.ok(!src.includes("localStorage"), "never localStorage");
  assert.ok(src.includes("sessionStorage.setItem(STOP_KEY"));
});

test("strip (28.11): no mask-image / paint containment on the moving box; watchdog restarts a stuck animation", () => {
  const style = src.slice(src.indexOf("<style>"), src.indexOf("</style>"));
  assert.ok(!/mask-image/.test(style), "no mask on the moving strip");
  assert.ok(!/contain:\s*layout paint/.test(style), "no paint containment");
  assert.ok(style.includes(".pilot-marquee-viewport::before") && style.includes(".pilot-marquee-viewport::after"), "edge fades as overlays");
  assert.ok(src.includes("function restart()") && src.includes("track.animate(") && src.includes("}, 2000);"), "watchdog with WAAPI fallback");
  assert.ok(src.includes("stripdebug=1"), "real-device diagnostic");
});

test("strip (28.11): the watchdog never treats a hover/focus pause as stuck", () => {
  assert.ok(src.includes("const cssPaused = () =>") && src.includes("!cssPaused() &&"), "hover/focus pause is a wanted pause");
  assert.ok(src.includes('getComputedStyle(track).animationPlayState !== "paused"'), "CSS-paused is not stuck");
  assert.ok(src.includes("restarts = 0;"), "restart count resets once it moves again");
});
