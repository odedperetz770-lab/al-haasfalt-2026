import assert from "node:assert/strict";
import { buildTimingReport, liveSky } from "./timing-rules.ts";
import { skyTableCovers, tableSky } from "./timing-sky-table.ts";

// The precomputed table gives exactly the same report as computing live.
for (const [decision, from, to, natal] of [
  ["contract", "2026-10-05", "2026-12-04", 100],
  ["launch", "2027-03-01", "2027-04-15", undefined],
  ["job", "2028-06-01", "2028-07-31", 250],
] as const) {
  const req = { decision, question: "q", from: new Date(`${from}T00:00:00Z`), to: new Date(`${to}T00:00:00Z`), natalSunLongitude: natal };
  assert.ok(skyTableCovers(req.from, req.to));
  const t0 = performance.now();
  const fromTable = buildTimingReport(req, tableSky);
  const ms = performance.now() - t0;
  assert.deepEqual(JSON.parse(JSON.stringify(fromTable)), JSON.parse(JSON.stringify(buildTimingReport(req, liveSky))), `${decision} ${from}: table = live`);
  assert.ok(ms < 200, `table report is cheap (${Math.round(ms)}ms)`);
}
assert.equal(skyTableCovers(new Date("2030-01-01"), new Date("2030-02-01")), false, "outside the table → computed live");
console.log("timing-sky-table ok");
