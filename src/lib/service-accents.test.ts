import assert from "node:assert/strict";
import { SERVICE_ACCENTS, resolveServiceAccent, serviceAccentInlineStyle } from "./service-accents.ts";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastOnWhite(hex: string): number {
  const l = relativeLuminance(hex);
  return 1.05 / (l + 0.05);
}

const bannedRe = /#7c3aed|#8b5cf6|#a855f7|#9333ea|#6d28d9|#7e22ce|#c084fc|#ddd6fe|#e4d7f5|#d0bcf1|#653e9b|#41236d|#a479e2|#B5533C|#12294B|#F3F7FC/i;

// 1. Uniqueness & WCAG AA (>= 4.5:1) & zero banned hexes
const seenAccents = new Set<string>();
for (const entry of Object.values(SERVICE_ACCENTS)) {
  assert.ok(!seenAccents.has(entry.accent), `duplicate accent hex ${entry.accent} for ${entry.id}`);
  seenAccents.add(entry.accent);

  const ratio = contrastOnWhite(entry.accent);
  assert.ok(ratio >= 4.5, `accent ${entry.id} (${entry.accent}) contrast ${ratio.toFixed(2)}:1 < 4.5:1`);

  const blob = `${entry.accent}${entry.accentStrong}${entry.accentTint}${entry.accentBorder}`;
  assert.ok(!bannedRe.test(blob), `banned color in ${entry.id}`);

  const cssVars = serviceAccentInlineStyle(entry.id);
  assert.ok(cssVars.includes(`--service-accent:${entry.accent}`), `inline style includes --service-accent for ${entry.id}`);
}
assert.equal(Object.keys(SERVICE_ACCENTS).length, 16, "all 16 service categories defined");

// 2. Neutral/hub routes resolve to null
assert.equal(resolveServiceAccent("/"), null);
assert.equal(resolveServiceAccent("/services/"), null);
assert.equal(resolveServiceAccent("/ar/services/"), null);
assert.equal(resolveServiceAccent("/blog/"), null);
assert.equal(resolveServiceAccent("/blog/sample-post/"), null);
assert.equal(resolveServiceAccent("/about/"), null);

// 3. All 16 categories resolve accurately across Hebrew and Arabic routes
const cases: Array<[string, keyof typeof SERVICE_ACCENTS]> = [
  ["/services/small-claim-filing/", "small-claim"],
  ["/ar/services/small-claim-filing/", "small-claim"],
  ["/services/statement-of-defense/", "statement-of-defense"],
  ["/ar/services/statement-of-defense/", "statement-of-defense"],
  ["/services/demand-letter-response/", "demand-letter"],
  ["/services/demand-letters/", "demand-letter"],
  ["/services/flight-compensation/", "flight-compensation"],
  ["/services/consumer/aviation/", "flight-compensation"],
  ["/services/before-you-sign/", "before-you-sign"],
  ["/services/contract-construction/", "before-you-sign"],
  ["/services/driver-shield/", "driver-shield"],
  ["/ar/services/driver-shield/", "driver-shield"],
  ["/goready/", "goready"],
  ["/services/goready/", "goready"],
  ["/services/cv/", "cv"],
  ["/ar/cv/", "cv"],
  ["/services/executive-resume/", "cv"],
  ["/services/right-timing/", "right-timing"],
  ["/services/interview-prep/", "interview-prep"],
  ["/services/employer-claim/", "labor"],
  ["/services/labor/wage-demand/", "labor"],
  ["/services/consumer/spam/", "consumer"],
  ["/services/consumer/technician/", "consumer"],
  ["/documents/", "documents"],
  ["/templates/", "documents"],
  ["/database/", "database"],
  ["/services/match/", "database"],
  ["/services/lectures/", "lectures"],
  ["/tools/deadlines/", "tools"],
  ["/services/legal-tech/", "small-claim"],
];

for (const [path, expected] of cases) {
  const got = resolveServiceAccent(path);
  assert.equal(got?.id, expected, `expected ${path} -> ${expected}, got ${got?.id}`);
}

console.log(`service-accents tests ok (${cases.length} routes, ${seenAccents.size} distinct AA accents)`);
