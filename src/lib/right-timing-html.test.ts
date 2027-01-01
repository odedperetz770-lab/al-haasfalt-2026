import assert from "node:assert/strict";
import { renderRankedWindowsSection, renderTransitAspectsSection } from "./right-timing-html.ts";
import type { RankedWindow, TransitAspect } from "./natal-aspects.ts";

const mk = (transit: string, kind: TransitAspect["kind"], natal = "venus"): TransitAspect => ({
  transit, transitHe: transit, natal, natalHe: natal, kind, he: "טרין", exactAt: "2026-12-10T10:00:00.000Z", orb: 0.5, transitLongitude: 10,
});

assert.equal(renderRankedWindowsSection(undefined), "");
assert.equal(renderTransitAspectsSection([]), "");

const win: RankedWindow = { start: "2026-12-01T00:00:00.000Z", end: "2026-12-03T00:00:00.000Z", score: 3.5, ruleScore: 2, aspectScore: 1.5, reasons: ["<b>סיבה</b>"], aspects: [] };
const w = renderRankedWindowsSection([win]);
assert.ok(w.includes("חלונות הזמן המומלצים") && w.includes("+3.5") && w.includes("&lt;b&gt;"));
assert.ok(!renderRankedWindowsSection([win, { ...win, score: -1 }]).includes("ציון -1"), "a negative window is not recommended");

const many = Array.from({ length: 14 }, (_, i) => mk(i % 2 ? "jupiter" : "saturn", i % 3 ? "trine" : "square"));
const a = renderTransitAspectsSection(many);
assert.ok(a.includes("היבטי המעבר המרכזיים"));
assert.ok((a.match(/<li class="rt-rank-item">/g) ?? []).length <= 10, "top 10 only");
assert.ok(!/#(f4a236|1a2a4a|0f172a)/i.test(w + a));
console.log("right-timing-html ok");
