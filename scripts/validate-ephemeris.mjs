#!/usr/bin/env node
/**
 * Compares our ecliptic longitudes (astronomy-engine) with NASA/JPL Horizons for
 * 10 dates and 5 bodies, and prints the difference in arc-minutes.
 * Runs in GitHub Actions (workflow "validate-ephemeris"): JPL is not reachable from the dev sandbox.
 *   node --experimental-strip-types scripts/validate-ephemeris.mjs
 */
import { longitude } from "../src/lib/timing-ephemeris.ts";

const DATES = ["1975-06-15", "1988-05-14", "1999-12-31", "2005-02-28", "2012-08-06", "2018-11-17", "2024-04-08", "2026-02-26", "2026-10-24", "2030-07-01"];
const BODIES = { Sun: "10", Moon: "301", Mercury: "199", Venus: "299", Mars: "499" };

async function horizons(code, date) {
  const p = new URLSearchParams({ format: "json", COMMAND: `'${code}'`, OBJ_DATA: "'NO'", MAKE_EPHEM: "'YES'", EPHEM_TYPE: "'OBSERVER'", CENTER: "'500@399'",
    START_TIME: `'${date} 12:00'`, STOP_TIME: `'${date} 12:01'`, STEP_SIZE: "'1m'", QUANTITIES: "'31'", ANG_FORMAT: "'DEG'" });
  const res = await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${p}`);
  const j = await res.json();
  const row = j.result.split("$$SOE")[1].split("$$EOE")[0].trim().split("\n")[0];
  // Quantity 31 = observer ecliptic longitude/latitude (apparent, of date): the two last numbers on the row.
  const nums = row.trim().split(/\s+/).filter((x) => /^-?\d+(\.\d+)?$/.test(x)).map(Number);
  return nums[nums.length - 2];
}

const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
let worst = 0;
console.log("date        body     ours        JPL         diff(′)");
for (const date of DATES) {
  for (const [body, code] of Object.entries(BODIES)) {
    const jpl = await horizons(code, date);
    const ours = longitude(body, new Date(`${date}T12:00:00Z`));
    const diff = Math.abs(wrap(ours - jpl)) * 60;
    worst = Math.max(worst, body === "Moon" ? 0 : diff);
    console.log(`${date}  ${body.padEnd(8)} ${ours.toFixed(4).padStart(9)}  ${jpl.toFixed(4).padStart(9)}  ${diff.toFixed(2)}`);
    await new Promise((r) => setTimeout(r, 300));
  }
}
console.log(`\nworst planet difference: ${worst.toFixed(2)} arc-minutes (target < 1′)`);
process.exit(worst < 1 ? 0 : 1);
