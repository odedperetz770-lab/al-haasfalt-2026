import * as Astronomy from "astronomy-engine";
import { computeChartAngles, computeNatalPositions, houseOf, localIsraeliTimeToUtc } from "./astrology-engine.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// Historical Israeli DST from the tz database: summer 1985 = UTC+3, winter = UTC+2.
assert(localIsraeliTimeToUtc("1985-07-01", "12:00").toISOString() === "1985-07-01T09:00:00.000Z", "summer birth uses UTC+3");
assert(localIsraeliTimeToUtc("1985-01-01", "12:00").toISOString() === "1985-01-01T10:00:00.000Z", "winter birth uses UTC+2");

/** Horizontal coordinates of an ecliptic-longitude point, via astronomy-engine's own rotations. */
function horizonOf(lon: number, when: Date, observer: Astronomy.Observer) {
  const time = Astronomy.MakeTime(when);
  const ecl = Astronomy.VectorFromSphere(new Astronomy.Spherical(0, lon, 1), time);
  const eqd = Astronomy.RotateVector(Astronomy.Rotation_ECT_EQD(time), ecl);
  const sph = Astronomy.EquatorFromVector(eqd);
  return Astronomy.Horizon(time, observer, sph.ra, sph.dec, undefined);
}

const cases = [
  { when: "1985-07-01T09:00:00Z", lat: 32.0853, lon: 34.7818 }, // Tel Aviv
  { when: "1972-12-15T20:30:00Z", lat: 31.7683, lon: 35.2137 }, // Jerusalem
  { when: "2001-03-21T03:10:00Z", lat: 29.5577, lon: 34.9519 }, // Eilat
];
for (const c of cases) {
  const when = new Date(c.when);
  const observer = new Astronomy.Observer(c.lat, c.lon, 0);
  const a = computeChartAngles(when, c.lat, c.lon);
  const asc = horizonOf(a.ascendant.longitude, when, observer);
  assert(Math.abs(asc.altitude) < 0.3, `ascendant on the horizon (${c.when}): alt ${asc.altitude}`);
  assert(asc.azimuth > 0 && asc.azimuth < 180, `ascendant rises in the east (${c.when}): az ${asc.azimuth}`);
  const mc = horizonOf(a.midheaven.longitude, when, observer);
  assert(Math.abs(mc.azimuth - 180) < 1 && mc.altitude > 0, `MC due south, above horizon (${c.when}): az ${mc.azimuth}`);
  // Cusps go round the zodiac in order.
  let total = 0;
  for (let i = 0; i < 12; i++) total += (((a.houses[(i + 1) % 12].longitude - a.houses[i].longitude) % 360) + 360) % 360;
  assert(Math.abs(total - 360) < 0.5, `12 houses cover the circle once (${c.when})`);
  assert(houseOf(a.ascendant.longitude + 0.5, a.houses) === 1, "just past the ascendant is house 1");
  // Placidus by definition: cusp 11/12 have covered 1/3 and 2/3 of their diurnal
  // semi-arc since culmination; cusp 3/2 sit 1/3 and 2/3 of the nocturnal
  // semi-arc before the IC. Checked with astronomy-engine's own RA/Dec + GAST.
  const time = Astronomy.MakeTime(when);
  const lst = (Astronomy.SiderealTime(time) * 15 + c.lon + 360) % 360;
  const check = (houseIdx: number, frac: number, above: boolean) => {
    const lon = a.houses[houseIdx].longitude;
    const ecl = Astronomy.VectorFromSphere(new Astronomy.Spherical(0, lon, 1), time);
    const eq = Astronomy.EquatorFromVector(Astronomy.RotateVector(Astronomy.Rotation_ECT_EQD(time), ecl));
    let ha = lst - eq.ra * 15; // hour angle, + west
    ha = ((ha + 540) % 360) - 180;
    const ad = Math.asin(Math.tan(c.lat * Math.PI / 180) * Math.tan(eq.dec * Math.PI / 180)) * 180 / Math.PI;
    const expected = above ? -frac * (90 + ad) : -(180 - frac * (90 - ad));
    let diff = ha - expected;
    diff = ((diff + 540) % 360) - 180;
    assert(Math.abs(diff) < 0.2, `Placidus cusp ${houseIdx + 1} (${c.when}): off by ${diff.toFixed(3)}°`);
  };
  check(10, 1 / 3, true);
  check(11, 2 / 3, true);
  check(1, 2 / 3, false);
  check(2, 1 / 3, false);
}

const natal = computeNatalPositions(new Date("1985-07-01T09:00:00Z"), { lat: 32.0853, lon: 34.7818, birthTimeKnown: true });
assert(natal.planets?.length === 10 && natal.angles, "10 bodies and angles when birth time is known");
assert(natal.sunSign === "סרטן", `sun in Cancer on 1 July, got ${natal.sunSign}`);
assert(natal.planets!.every((p) => p.house && p.house >= 1 && p.house <= 12), "every planet has a house");
const noTime = computeNatalPositions(new Date("1985-07-01T09:00:00Z"), { lat: 32.0853, lon: 34.7818, birthTimeKnown: false });
assert(!noTime.angles && noTime.planets!.every((p) => p.house === undefined), "no houses without a birth time");
console.log("astrology-engine tests passed");
