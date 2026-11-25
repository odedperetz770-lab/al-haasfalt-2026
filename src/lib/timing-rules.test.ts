import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { retrogradePeriods, moonPhases, voidOfCourse, longitude, signOf } from "./timing-ephemeris.ts";
import { buildTimingReport, DISCLAIMER, RULES } from "./timing-rules.ts";

const day = (s: string) => new Date(`${s}T00:00:00Z`).getTime();
const near = (d: Date, s: string, hours = 24) => Math.abs(d.getTime() - day(s)) < hours * 3600_000;

// 2026 Mercury retrogrades match published almanacs (station dates, ±1 day).
const merc = retrogradePeriods("Mercury", new Date("2026-01-01"), new Date("2026-12-31"));
assert.equal(merc.length, 3);
assert.ok(near(merc[0].stationRetrograde, "2026-02-26") && near(merc[0].stationDirect, "2026-03-20"));
assert.ok(near(merc[1].stationRetrograde, "2026-06-29") && near(merc[1].stationDirect, "2026-07-23"));
assert.ok(near(merc[2].stationRetrograde, "2026-10-24") && near(merc[2].stationDirect, "2026-11-13"));
for (const p of merc) assert.ok(p.preShadowStart! < p.stationRetrograde && p.postShadowEnd! > p.stationDirect, "shadow surrounds the retrograde");
const venus = retrogradePeriods("Venus", new Date("2026-09-01"), new Date("2026-12-31"));
assert.ok(near(venus[0].stationRetrograde, "2026-10-03") && near(venus[0].stationDirect, "2026-11-14"));

// Equinox: the Sun crosses 0° Aries on 2026-03-20 (14:46 UTC).
assert.equal(signOf(longitude("Sun", new Date("2026-03-20T12:00Z"))).sign, "דגים");
assert.equal(signOf(longitude("Sun", new Date("2026-03-20T18:00Z"))).sign, "טלה");

const phases = moonPhases(new Date("2026-10-01"), new Date("2026-10-31"));
assert.ok(phases.some((p) => p.quarter === 0 && near(p.at, "2026-10-10")), "new moon 10 Oct 2026");
const voc = voidOfCourse(new Date("2026-10-01"), new Date("2026-10-08"));
assert.ok(voc.length >= 2 && voc.every((v) => v.end > v.start));

// Report: same input, same output; windows avoid hard rules and excluded weekdays.
const req = { decision: "contract" as const, question: "מתי לחתום?", from: new Date("2026-10-02T00:00:00Z"), to: new Date("2026-11-30T00:00:00Z"), excludedWeekdays: [5, 6] };
const r1 = buildTimingReport(req), r2 = buildTimingReport(req);
assert.deepEqual(JSON.stringify(r1), JSON.stringify(r2), "deterministic");
assert.ok(r1.windows.length >= 1 && r1.windows.length <= 3);
for (const w of r1.windows) {
  for (const p of merc) assert.ok(!(w.start >= p.stationRetrograde && w.start <= p.stationDirect), "no window during Mercury retrograde for a contract");
  const wd = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short" }).format(w.start);
  assert.ok(wd !== "Fri" && wd !== "Sat", "excluded weekdays respected");
  assert.ok(w.reasons.every((x) => RULES[x.rule]), "every reason names a documented rule");
}
assert.equal(r1.disclaimer, DISCLAIMER);
assert.equal(r1.personal, false);

// Never used inside the legal services or Driver Shield.
const files: string[] = [];
const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk("src");
const forbidden = files.filter((f) => /legal|driver|small-claim|statement-of-defense|demand|employer-claim|deposit|appeal|lt-/i.test(f) && /\.(ts|astro)$/.test(f) && !f.endsWith(".test.ts"));
for (const f of forbidden) assert.ok(!/timing-rules|timing-ephemeris|timing-report-view|timing-sky/.test(readFileSync(f, "utf8")), `${f} must not use the timing module`);
console.log("timing-rules ok");
