// 12.12.2026: phones (< 768px) keep at most 32px between page sections. Source-level guard;
// the 390px measurement and screenshots are in docs/pr8-screenshots-2026-12-12/mobile-spacing-*.png.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const css = readFileSync(join(root, "src/styles/global.css"), "utf8");

test("mobile sections: 16px each side, so two neighbours meet at 32px", () => {
  assert.match(css, /section:not\(\.lec-hero\):not\(#hero-section\):not\(#home-road-signs\) \{\s*padding-top: 16px !important;\s*padding-bottom: 16px !important;/);
});

test("home road signs keep their own 32px and the next section adds none", () => {
  assert.match(css, /section#home-road-signs \{\s*padding-top: 32px !important;\s*padding-bottom: 32px !important;/);
  assert.match(css, /section#home-road-signs\s*\+\s*section:not\(\.lec-hero\):not\(#hero-section\):not\(#home-road-signs\) \{\s*padding-top: 0 !important;/);
});

test("no 136px reserve under main and no extra FAQ margin on phones", () => {
  assert.ok(!css.includes("padding-bottom: 136px !important;"));
  assert.match(css, /#main-content\s*>\s*section#sfaq \{\s*margin-bottom: 0 !important;/);
});
