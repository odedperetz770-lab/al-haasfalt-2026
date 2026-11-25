import assert from "node:assert/strict";
import { DEADLINE_RULES, computeDeadline, hebrewDate } from "./deadline-calc.ts";

// Receipt day counts as day 1 (strict): received 1.10 → 30 days end 30.10.
assert.deepEqual(computeDeadline("2026-10-01", 30, "2026-10-01"), { last: "2026-10-30", fileBy: "2026-10-30", fellOnShabbat: false, daysLeft: 29 });
// 90 days from 1.10.2026 → 29.12.2026.
assert.equal(computeDeadline("2026-10-01", 90, "2026-10-01")!.last, "2026-12-29");
// Last day on a Saturday (31.10.2026) → file by Friday 30.10.
const sat = computeDeadline("2026-10-02", 30, "2026-10-20")!;
assert.equal(sat.last, "2026-10-31");
assert.equal(sat.fellOnShabbat, true);
assert.equal(sat.fileBy, "2026-10-30");
assert.equal(sat.daysLeft, 10);
// Passed deadline → negative.
assert.ok(computeDeadline("2026-01-01", 14, "2026-10-01")!.daysLeft < 0);
assert.equal(computeDeadline("bad", 30, "2026-10-01"), null);
assert.equal(hebrewDate("2026-10-30"), "יום שישי, 30.10.2026");

// Only verified deadlines, each with a source section and a link.
const ids = new Set<string>();
for (const r of DEADLINE_RULES) {
  assert.ok(!ids.has(r.id), "unique id " + r.id); ids.add(r.id);
  assert.ok([14, 30, 90].includes(r.days), `${r.id}: unexpected number of days`);
  assert.ok(/סעיף|תקנה|חוק/.test(r.source) && r.sourceHref.startsWith("https://he.wikisource.org/"), `${r.id}: source`);
}
assert.equal(DEADLINE_RULES.find((r) => r.id === "ticket-cancel")!.days, 30);
assert.equal(DEADLINE_RULES.find((r) => r.id === "ticket-trial")!.days, 90);
assert.equal(DEADLINE_RULES.find((r) => r.id === "small-claim-defense")!.days, 30);
console.log("deadline calc ok");
