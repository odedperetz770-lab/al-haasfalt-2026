import assert from "node:assert/strict";
import type { LegalFact } from "./legal-facts.ts";
import {
  addDaysIso,
  computePointsRadar,
  computeTicketDeadlines,
  groundsForOffense,
  offensePoints,
  pointsThresholds,
} from "./driver-shield-points.ts";
import { verifiedFactText } from "./legal-facts.ts";

const fact = (id: string, verified: boolean, value?: unknown, text = "t"): LegalFact => ({ id, text, source: "s", verified, value });

const verified: LegalFact[] = [
  fact("traffic-points-table", true, { speed: 4, phone: 4, bus_lane: 2, sign: null }),
  fact("traffic-points-thresholds", true, { course: 12, suspension: 36 }),
  fact("traffic-cancel-request-days", true, 30),
  fact("traffic-trial-request-days", true, 90),
  fact("ground-sign", true, undefined, "sign text"),
  fact("ground-lpr-camera", false, undefined, "lpr text"),
];
const unverified = verified.map((f) => ({ ...f, verified: false }));

// Real facts today: thresholds and the 30/90 deadlines are verified (primary source, 30.10.2026);
// the per-offence points table is not, so the radar still renders nothing.
assert.deepEqual(pointsThresholds(), { course: 12, suspension: 36 });
assert.equal(offensePoints("speed"), null);
assert.equal(computePointsRadar("speed", 6), null);
assert.notEqual(computeTicketDeadlines("2026-10-01"), null);

// Unverified list injected.
assert.equal(pointsThresholds(unverified), null);
assert.equal(offensePoints("speed", unverified), null);
assert.equal(computePointsRadar("speed", 6, unverified), null);
assert.equal(computeTicketDeadlines("2026-10-01", unverified), null);

// Verified list.
assert.deepEqual(pointsThresholds(verified), { course: 12, suspension: 36 });
assert.equal(offensePoints("speed", verified), 4);
assert.equal(offensePoints("sign", verified), null, "null entry in the table = no number");
assert.equal(offensePoints("nope", verified), null);

// Bad thresholds are rejected.
assert.equal(pointsThresholds([fact("traffic-points-thresholds", true, { course: 36, suspension: 12 })]), null);
assert.equal(pointsThresholds([fact("traffic-points-thresholds", true, { course: 12 })]), null);

// Radar: chip wins, else the table value for the offence; nothing is summed.
const r1 = computePointsRadar("speed", 6, verified);
assert.ok(r1);
assert.equal(r1.points, 6, "chip is used as is");
assert.equal(r1.band, "below");
assert.equal(computePointsRadar("speed", "", verified)?.points, 4, "no chip: table value");
assert.equal(computePointsRadar("bus_lane", null, verified)?.points, 2);
assert.equal(computePointsRadar("speed", 12, verified)?.band, "course", "12 reached");
assert.equal(computePointsRadar("speed", 10, verified)?.band, "below", "10 is below 12");
assert.equal(computePointsRadar("speed", 35, verified)?.band, "course", "35 is below 36");
assert.equal(computePointsRadar("speed", 36, verified)?.band, "suspension", "36 reached");
assert.equal(computePointsRadar("speed", 100, verified)?.percent, 100, "bar is capped");
assert.equal(computePointsRadar("speed", 18, verified)?.percent, 50);
assert.equal(computePointsRadar("speed", "abc", verified)?.points, 4, "bad chip falls back to the table");
assert.equal(computePointsRadar("speed", -1, verified)?.points, 4);
assert.equal(computePointsRadar("sign", "", verified), null, "no chip and no table number");
assert.equal(computePointsRadar("sign", 4, verified)?.points, 4, "chip alone is enough");
assert.equal(computePointsRadar("speed", "6", verified)?.points, 6, "select values arrive as strings");

// Date maths.
assert.equal(addDaysIso("2026-10-01", 30), "2026-10-31");
assert.equal(addDaysIso("2026-10-01", 90), "2026-12-30");
assert.equal(addDaysIso("2026-12-15", 30), "2027-01-14", "year rollover");
assert.equal(addDaysIso("2028-02-01", 29), "2028-03-01", "leap year");
assert.equal(addDaysIso("2026-02-30", 5), null, "impossible date");
assert.equal(addDaysIso("1.10.2026", 5), null, "not ISO");
assert.equal(addDaysIso("2026-10-01", 1.5), null);

assert.deepEqual(computeTicketDeadlines("2026-10-01", verified), {
  cancelBy: "2026-10-31",
  trialBy: "2026-12-30",
  cancelDays: 30,
  trialDays: 90,
});
assert.equal(computeTicketDeadlines("garbage", verified), null);
assert.equal(computeTicketDeadlines("2026-10-01", [fact("traffic-cancel-request-days", true, 30)]), null, "needs both");

// Grounds: only verified texts, only for the matching offense.
const textOf = (id: string) => verifiedFactText(id, verified);
assert.deepEqual(groundsForOffense("sign", textOf), [{ id: "ground-sign", text: "sign text" }]);
assert.deepEqual(groundsForOffense("bus_lane", textOf), [], "lpr is unverified, others not in the list");
assert.deepEqual(groundsForOffense("speed", textOf), []);
assert.deepEqual(groundsForOffense("sign", (id) => verifiedFactText(id, unverified)), []);

console.log("driver-shield-points tests ok");
