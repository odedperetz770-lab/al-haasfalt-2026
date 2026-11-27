// Real Western tropical astrology engine for "הזמן המתאים" (Right Timing),
// replacing the previous Hebrew-gematria/Kabbalah engine (right-timing-engine.ts,
// now unused) per Oded's explicit direction 2026-09-04: the service should
// be real astrology, not numerology.
//
// Uses astronomy-engine (pure JS/TS, no native deps - Workers-compatible)
// for genuine planetary ecliptic-longitude calculations. Computes real
// natal positions (Sun/Moon/Mercury/Venus/Mars) from birth date+time+place,
// and a real current-transit comparison against the natal Sun sign to
// produce an honestly-derived favorable/unfavorable verdict.
//
// Precision (2026-09-29, Oded asked for the most accurate chart possible):
// - Birth time is converted to UTC with the IANA "Asia/Jerusalem" zone, which
//   carries Israel's historical DST rules - no fixed UTC+2 assumption.
// - Ascendant, MC and 12 Placidus house cusps come from local apparent
//   sidereal time (astronomy-engine GAST + birth-city longitude) and the true
//   obliquity; they are computed only when the birth time is known, since the
//   ascendant moves about one sign every two hours.
// - Sun through Pluto: geocentric apparent ecliptic longitude, to the degree.

import * as Astronomy from "astronomy-engine";
import { buildAspectVerdict, type TransitAspect, type WindowLike, type AspectVerdict } from "./natal-aspects";

export const ZODIAC_SIGNS_HE = [
  "טלה", "שור", "תאומים", "סרטן", "אריה", "בתולה",
  "מאזניים", "עקרב", "קשת", "גדי", "דלי", "דגים",
] as const;
export type ZodiacSign = (typeof ZODIAC_SIGNS_HE)[number];


export interface NatalPositions {
  sunSign: ZodiacSign;
  sunDegree: number;
  moonSign: ZodiacSign;
  moonDegree: number;
  mercurySign: ZodiacSign;
  venusSign: ZodiacSign;
  marsSign: ZodiacSign;
  jupiterSign?: ZodiacSign;
  saturnSign?: ZodiacSign;
  uranusSign?: ZodiacSign;
  neptuneSign?: ZodiacSign;
  plutoSign?: ZodiacSign;
  /** Every body with its sign, degree in sign and (when the time is known) its Placidus house. */
  planets?: PlanetPlacement[];
  /** Present only when the birth time is known. */
  angles?: ChartAngles;
}

export interface PlanetPlacement {
  key: string;
  nameHe: string;
  sign: ZodiacSign;
  degree: number;
  house?: number;
  /** Exact ecliptic longitude, 0..360. */
  longitude?: number;
}

export interface CuspPlacement {
  sign: ZodiacSign;
  degree: number;
  longitude: number;
}

export interface ChartAngles {
  ascendant: CuspPlacement;
  midheaven: CuspPlacement;
  /** Placidus cusps 1..12 (index 0 = house 1). */
  houses: CuspPlacement[];
  houseSystem: "Placidus";
}

export interface TimingVerdict {
  verdict: "favorable" | "neutral" | "challenging";
  verdictLabel: string;
  transitPlanet: "Jupiter" | "Saturn";
  transitSign: ZodiacSign;
  relationToNatalSun: string;
  explanationHebrew: string;
  nextWindowHint: string;
}

function eclipticLongitudeToSign(elon: number): { sign: ZodiacSign; degreeInSign: number } {
  const normalized = ((elon % 360) + 360) % 360;
  const index = Math.floor(normalized / 30);
  return { sign: ZODIAC_SIGNS_HE[index], degreeInSign: normalized - index * 30 };
}

function bodyLongitude(body: Astronomy.Body, date: Date): number {
  const vector = Astronomy.GeoVector(body, date, false);
  return Astronomy.Ecliptic(vector).elon;
}

/** Minutes east of UTC that Israel's clocks showed at the given instant (historical DST included). */
function israelOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - Math.floor(at.getTime() / 60000) * 60000) / 60000);
}

/**
 * Converts a Gregorian date + local HH:MM time in Israel into the real UTC
 * instant, using the tz database (so summer births get UTC+3 where it applied).
 */
export function localIsraeliTimeToUtc(gregorianDob: string, birthTime: string): Date {
  const [year, month, day] = gregorianDob.split("-").map(Number);
  const [hour, minute] = (birthTime || "12:00").split(":").map(Number);
  const wallAsUtc = Date.UTC(year, month - 1, day, hour ?? 12, minute ?? 0);
  // Two passes settle the offset across a DST switch.
  let guess = new Date(wallAsUtc - 120 * 60000);
  for (let i = 0; i < 2; i++) guess = new Date(wallAsUtc - israelOffsetMinutes(guess) * 60000);
  return guess;
}

/** Apparent geocentric Mercury: longitude decreasing vs yesterday ≈ retrograde. Not Horizons. */
export function mercuryAppearsRetrograde(now: Date = new Date()): boolean {
  const t0 = new Date(now.getTime() - 24 * 3600 * 1000);
  const a = bodyLongitude(Astronomy.Body.Mercury, now);
  const b = bodyLongitude(Astronomy.Body.Mercury, t0);
  let d = a - b;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d < -0.05;
}

export function currentTransitSnapshot(now: Date = new Date()): {
  jupiterSign: ZodiacSign;
  saturnSign: ZodiacSign;
  mercuryRetrograde: boolean;
} {
  return {
    jupiterSign: eclipticLongitudeToSign(bodyLongitude(Astronomy.Body.Jupiter, now)).sign,
    saturnSign: eclipticLongitudeToSign(bodyLongitude(Astronomy.Body.Saturn, now)).sign,
    mercuryRetrograde: mercuryAppearsRetrograde(now),
  };
}

const BODIES: Array<{ key: string; nameHe: string; body: Astronomy.Body }> = [
  { key: "sun", nameHe: "שמש", body: Astronomy.Body.Sun },
  { key: "moon", nameHe: "ירח", body: Astronomy.Body.Moon },
  { key: "mercury", nameHe: "מרקורי", body: Astronomy.Body.Mercury },
  { key: "venus", nameHe: "ונוס", body: Astronomy.Body.Venus },
  { key: "mars", nameHe: "מאדים", body: Astronomy.Body.Mars },
  { key: "jupiter", nameHe: "צדק", body: Astronomy.Body.Jupiter },
  { key: "saturn", nameHe: "שבתאי", body: Astronomy.Body.Saturn },
  { key: "uranus", nameHe: "אורנוס", body: Astronomy.Body.Uranus },
  { key: "neptune", nameHe: "נפטון", body: Astronomy.Body.Neptune },
  { key: "pluto", nameHe: "פלוטו", body: Astronomy.Body.Pluto },
];

const rad = Math.PI / 180;
const norm = (deg: number) => ((deg % 360) + 360) % 360;
const round1 = (n: number) => Math.round(n * 10) / 10;

function cusp(longitude: number): CuspPlacement {
  const { sign, degreeInSign } = eclipticLongitudeToSign(longitude);
  return { sign, degree: round1(degreeInSign), longitude: round1(norm(longitude)) };
}

/** Ecliptic longitude of the ecliptic point with right ascension ra (degrees). */
function eclipticFromRa(ra: number, eps: number): number {
  return norm(Math.atan2(Math.sin(ra * rad), Math.cos(ra * rad) * Math.cos(eps * rad)) / rad);
}

/**
 * Ascendant, MC and Placidus cusps. RAMC = local apparent sidereal time;
 * Placidus intermediate cusps by the classic semi-arc iteration.
 */
export function computeChartAngles(birthUtc: Date, latDeg: number, lonDeg: number): ChartAngles {
  const time = Astronomy.MakeTime(birthUtc);
  const eps = Astronomy.e_tilt(time).tobl;
  const ramc = norm(Astronomy.SiderealTime(time) * 15 + lonDeg);
  const phi = latDeg * rad;
  const e = eps * rad;
  const r = ramc * rad;

  const mc = eclipticFromRa(ramc, eps);
  const asc = norm(Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(e) + Math.tan(phi) * Math.sin(e))) / rad);

  const placidus = (fraction: number, aboveHorizon: boolean): number => {
    let lambda = norm(mc + (aboveHorizon ? 90 : 180) * fraction);
    for (let i = 0; i < 12; i++) {
      const dec = Math.asin(Math.sin(e) * Math.sin(lambda * rad));
      const x = Math.max(-1, Math.min(1, Math.tan(phi) * Math.tan(dec)));
      const ad = Math.asin(x) / rad; // ascensional difference
      const ra = aboveHorizon ? ramc + fraction * (90 + ad) : ramc + 180 - (1 - fraction) * (90 - ad);
      lambda = eclipticFromRa(norm(ra), eps);
    }
    return lambda;
  };

  const h11 = placidus(1 / 3, true);
  const h12 = placidus(2 / 3, true);
  const h2 = placidus(1 / 3, false);
  const h3 = placidus(2 / 3, false);
  const lons = [asc, h2, h3, norm(mc + 180), norm(h11 + 180), norm(h12 + 180), norm(asc + 180), norm(h2 + 180), norm(h3 + 180), mc, h11, h12];
  return { ascendant: cusp(asc), midheaven: cusp(mc), houses: lons.map(cusp), houseSystem: "Placidus" };
}

/** House (1..12) that an ecliptic longitude falls in, given the 12 cusps. */
export function houseOf(longitude: number, houses: CuspPlacement[]): number {
  const lon = norm(longitude);
  for (let i = 0; i < 12; i++) {
    const start = houses[i].longitude;
    const end = houses[(i + 1) % 12].longitude;
    const span = norm(end - start);
    if (norm(lon - start) < span) return i + 1;
  }
  return 1;
}

export function computeNatalPositions(birthUtc: Date, place?: { lat: number; lon: number; birthTimeKnown: boolean }): NatalPositions {
  const angles = place && place.birthTimeKnown ? computeChartAngles(birthUtc, place.lat, place.lon) : undefined;
  const planets: PlanetPlacement[] = BODIES.map(({ key, nameHe, body }) => {
    const lon = bodyLongitude(body, birthUtc);
    const { sign, degreeInSign } = eclipticLongitudeToSign(lon);
    return { key, nameHe, sign, degree: round1(degreeInSign), house: angles ? houseOf(lon, angles.houses) : undefined, longitude: norm(lon) };
  });
  const by = (k: string) => planets.find((p) => p.key === k)!;
  return {
    sunSign: by("sun").sign, sunDegree: by("sun").degree,
    moonSign: by("moon").sign, moonDegree: by("moon").degree,
    mercurySign: by("mercury").sign, venusSign: by("venus").sign, marsSign: by("mars").sign,
    jupiterSign: by("jupiter").sign, saturnSign: by("saturn").sign,
    uranusSign: by("uranus").sign, neptuneSign: by("neptune").sign, plutoSign: by("pluto").sign,
    planets,
    angles,
  };
}

/**
 * Real current-transit check: where is slow-moving Jupiter (fortune,
 * expansion) and Saturn (structure, delay) right now, relative to the
 * person's real natal Sun sign - a legitimate, commonly-used simplified
 * sign-based aspect read (conjunction/trine = favorable, square/opposition
 * = challenging, sextile/other = neutral) when full house/aspect degree
 * precision isn't being claimed.
 */
export function computeTimingVerdict(natalSunSign: ZodiacSign, aspectContext?: { aspects: TransitAspect[]; windows: WindowLike[]; mercuryRetrogradeNow?: boolean }): TimingVerdict | AspectVerdict {
  // With computed transit-to-natal aspects and electional windows the verdict is built from them (degree-based),
  // not from the Sun sign alone. The sign-only read below stays for callers that have no aspect data.
  if (aspectContext) {
    return buildAspectVerdict({ natalSunSign, aspects: aspectContext.aspects, windows: aspectContext.windows, mercuryRetrogradeNow: aspectContext.mercuryRetrogradeNow });
  }
  const now = new Date();
  const signIndex = (s: ZodiacSign) => ZODIAC_SIGNS_HE.indexOf(s);
  const natalIdx = signIndex(natalSunSign);

  const jupiterSign = eclipticLongitudeToSign(bodyLongitude(Astronomy.Body.Jupiter, now)).sign;
  const saturnSign = eclipticLongitudeToSign(bodyLongitude(Astronomy.Body.Saturn, now)).sign;

  // Prefer Jupiter's read when it's meaningfully positioned; Saturn as the
  // structural/cautionary counter-read otherwise.
  const jupIdx = signIndex(jupiterSign);
  const satIdx = signIndex(saturnSign);
  const angleDiff = (a: number, b: number) => Math.min(Math.abs(a - b), 12 - Math.abs(a - b));

  const jupDiff = angleDiff(natalIdx, jupIdx);
  const satDiff = angleDiff(natalIdx, satIdx);

  // Jupiter conjunction/trine (0 or 4 signs away) = favorable expansion window.
  const jupiterFavorable = jupDiff === 0 || jupDiff === 4;
  // Saturn opposition/square (6 or 3 signs away) = real friction/delay signal.
  const saturnChallenging = satDiff === 6 || satDiff === 3;

  let verdict: TimingVerdict["verdict"];
  let explanationHebrew: string;
  let transitPlanet: TimingVerdict["transitPlanet"];
  let transitSign: ZodiacSign;
  let relationToNatalSun: string;

  if (jupiterFavorable && !saturnChallenging) {
    verdict = "favorable";
    transitPlanet = "Jupiter";
    transitSign = jupiterSign;
    relationToNatalSun = jupDiff === 0 ? "צמידה (קונג'ונקציה)" : "משולש (טרין)";
    explanationHebrew = `צדק, כוכב ההתרחבות וההזדמנויות, נמצא כרגע במזל ${jupiterSign} - ביחס ${relationToNatalSun} למזל החמה הנטאלי שלך (${natalSunSign}). זהו חלון תומך במיוחד ליוזמות חדשות, משא ומתן ומהלכי קריירה נועזים.`;
  } else if (saturnChallenging) {
    verdict = "challenging";
    transitPlanet = "Saturn";
    transitSign = saturnSign;
    relationToNatalSun = satDiff === 6 ? "ניגוד (אופוזיציה)" : "ריבוע (סקוור)";
    explanationHebrew = `שבתאי, כוכב המשמעת והמבחנים, נמצא כרגע במזל ${saturnSign} - ביחס ${relationToNatalSun} למזל החמה הנטאלי שלך (${natalSunSign}). זהו חלון שמזמין זהירות, סבלנות ובדיקה כפולה לפני החלטות גדולות - לא בהכרח סירוב, אלא בקשה להאט.`;
  } else {
    verdict = "neutral";
    transitPlanet = "Jupiter";
    transitSign = jupiterSign;
    relationToNatalSun = "יחס ניטרלי";
    explanationHebrew = `אין כרגע מעבר כוכבי מובהק (לא צדק ולא שבתאי) ביחס מובהק למזל החמה הנטאלי שלך (${natalSunSign}) - זהו חלון זמן רגיל, לא מיוחד לטובה ולא לרעה. ההחלטה יכולה להתבסס על שיקולים מעשיים ללא לחץ אסטרולוגי לכאן או לכאן.`;
  }

  if (mercuryAppearsRetrograde(now)) {
    explanationHebrew += " כוכב חמה נראה כעת בנסיגה גיאוצנטרית (חישוב astronomy-engine מול אתמול) — זהירות בחתימות ובמו״מ, לא גזירת גורל.";
  }

  const verdictLabel = verdict === "favorable" ? "חלון עיתוי תומך" : verdict === "challenging" ? "מומלץ להמתין ולבדוק שוב" : "עיתוי ניטרלי";
  const nextWindowHint = verdict === "favorable"
    ? "נצלו את החלון הנוכחי - מעברים איטיים כמו של צדק ושבתאי נמשכים חודשים, אך כדאי לפעול בהקדם."
    : "מומלץ לבדוק שוב בעוד כ-4-6 שבועות, מאחר שמעברי כוכבים איטיים (צדק ושבתאי) נעים לאט ומשתנים בהדרגה.";

  return { verdict, verdictLabel, transitPlanet, transitSign, relationToNatalSun, explanationHebrew, nextWindowHint };
}
