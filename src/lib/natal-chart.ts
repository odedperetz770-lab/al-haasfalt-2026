/**
 * The natal chart of the "right timing" report: always computed when a birth date and a birth city are given.
 * Real astronomy (astronomy-engine), no AI: positions in sign and degree, Placidus houses only when the birth time
 * is known, degree-based natal aspects, the Hebrew birth date (with the sunset rule), and one text block of
 * computed data that is handed to the AI as the only source for astrology.
 *
 * Birth time unknown: no houses, no ASC / MC, and the Moon is approximate (sign only, no degree, no aspects).
 */
import * as Astronomy from "astronomy-engine";
import { computeNatalPositions, localIsraeliTimeToUtc, type ChartAngles } from "./astrology-engine";
import { toHebrewDate } from "./hebrew-calendar";
import {
  ASPECT_HE, dmy, findNatalAspects, scoreTransitAspect,
  type AspectPoint, type NatalAspect, type RankedWindow, type TransitAspect,
} from "./natal-aspects";
import { longitude, signOf, SIGNS_HE } from "./timing-ephemeris";

export const COMPUTED_BLOCK_TITLE = "נתונים מחושבים — המקור היחיד לאסטרולוגיה";

export interface ChartPoint {
  key: string;
  nameHe: string;
  sign: string;
  /** Degree in sign, one decimal. Null when approximate (Moon without a birth time). */
  degree: number | null;
  longitude: number | null;
  house: number | null;
  approximate?: boolean;
  /** Moon without a time: set when the Moon changes sign during the birth date. */
  signRange?: [string, string];
}

export interface NatalChart {
  birthDate: string;
  timeKnown: boolean;
  birthTime: string | null;
  cityName: string;
  birthUtc: string;
  points: ChartPoint[];
  ascendant: { sign: string; degree: number } | null;
  midheaven: { sign: string; degree: number } | null;
  /** Placidus cusps 1..12 (empty when the time is unknown). */
  houses: Array<{ house: number; sign: string; degree: number }>;
  aspects: NatalAspect[];
  hebrewDate: string;
  hebrewDateShiftedBySunset: boolean;
  sunsetLocal: string | null;
}

const DAY = 86400_000;

/** Local sunset (UTC instant) on the civil date at the given place, or null (polar day/night, not in Israel). */
export function sunsetUtc(dob: string, lat: number, lon: number): Date | null {
  const start = localIsraeliTimeToUtc(dob, "00:00");
  const found = Astronomy.SearchRiseSet(Astronomy.Body.Sun, new Astronomy.Observer(lat, lon, 0), -1, start, 1);
  return found ? found.date : null;
}

const hhmm = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);

/**
 * Hebrew date of birth. The Hebrew day starts at sunset, so a birth after local sunset
 * belongs to the next Hebrew date. Without a birth time the civil date is used and the report says so.
 */
export function hebrewBirthDate(args: { dob: string; birthTime?: string; lat: number; lon: number }): { formatted: string; shifted: boolean; sunsetLocal: string | null } {
  const timeKnown = Boolean(args.birthTime && /^\d{1,2}:\d{2}$/.test(args.birthTime));
  const birthUtc = localIsraeliTimeToUtc(args.dob, timeKnown ? args.birthTime! : "12:00");
  const sunset = sunsetUtc(args.dob, args.lat, args.lon);
  const shifted = timeKnown && sunset !== null && birthUtc.getTime() >= sunset.getTime();
  const d = toHebrewDate(shifted ? new Date(birthUtc.getTime() + DAY) : birthUtc);
  return { formatted: d.formatted, shifted, sunsetLocal: sunset ? hhmm(sunset) : null };
}

/** Sign of the Moon at local midnight at the start and end of the birth date: when it differs, the sign is uncertain without a time. */
function moonSignRange(dob: string): [string, string] | undefined {
  const a = signOf(longitude("Moon", localIsraeliTimeToUtc(dob, "00:00"))).sign;
  const b = signOf(longitude("Moon", new Date(localIsraeliTimeToUtc(dob, "00:00").getTime() + DAY - 60_000))).sign;
  return a === b ? undefined : [a, b];
}

export function computeNatalChart(args: {
  /** "YYYY-MM-DD" */
  dob: string;
  /** "HH:MM", or empty / undefined when unknown. */
  birthTime?: string;
  city: { name: string; lat: number; lon: number };
}): NatalChart {
  const timeKnown = Boolean(args.birthTime && /^\d{1,2}:\d{2}$/.test(args.birthTime));
  const birthUtc = localIsraeliTimeToUtc(args.dob, timeKnown ? args.birthTime! : "12:00");
  const natal = computeNatalPositions(birthUtc, { lat: args.city.lat, lon: args.city.lon, birthTimeKnown: timeKnown });
  const angles: ChartAngles | undefined = natal.angles;

  const points: ChartPoint[] = (natal.planets ?? []).map((p) => {
    if (p.key === "moon" && !timeKnown) {
      return { key: p.key, nameHe: p.nameHe, sign: p.sign, degree: null, longitude: null, house: null, approximate: true, signRange: moonSignRange(args.dob) };
    }
    return { key: p.key, nameHe: p.nameHe, sign: p.sign, degree: p.degree, longitude: p.longitude ?? null, house: p.house ?? null };
  });

  const aspectPoints: AspectPoint[] = points
    .filter((p) => p.longitude !== null)
    .map((p) => ({ key: p.key, nameHe: p.nameHe, longitude: p.longitude!, luminary: p.key === "sun" || p.key === "moon", outer: p.key === "uranus" || p.key === "neptune" || p.key === "pluto" }));
  if (angles) {
    aspectPoints.push({ key: "asc", nameHe: "אופק (ASC)", longitude: angles.ascendant.longitude, angle: true });
    aspectPoints.push({ key: "mc", nameHe: "אמצע שמיים (MC)", longitude: angles.midheaven.longitude, angle: true });
  }

  const hb = hebrewBirthDate({ dob: args.dob, birthTime: timeKnown ? args.birthTime : "", lat: args.city.lat, lon: args.city.lon });
  return {
    birthDate: args.dob,
    timeKnown,
    birthTime: timeKnown ? args.birthTime! : null,
    cityName: args.city.name,
    birthUtc: birthUtc.toISOString(),
    points,
    ascendant: angles ? { sign: angles.ascendant.sign, degree: angles.ascendant.degree } : null,
    midheaven: angles ? { sign: angles.midheaven.sign, degree: angles.midheaven.degree } : null,
    houses: angles ? angles.houses.map((h, i) => ({ house: i + 1, sign: h.sign, degree: h.degree })) : [],
    aspects: findNatalAspects(aspectPoints),
    hebrewDate: hb.formatted,
    hebrewDateShiftedBySunset: hb.shifted,
    sunsetLocal: hb.sunsetLocal,
  };
}

/** Natal points usable as transit targets: exact longitudes only (so never the Moon without a birth time). */
export function chartAspectPoints(chart: NatalChart): AspectPoint[] {
  const out: AspectPoint[] = chart.points
    .filter((p) => p.longitude !== null)
    .map((p) => ({ key: p.key, nameHe: p.nameHe, longitude: p.longitude!, luminary: p.key === "sun" || p.key === "moon", outer: p.key === "uranus" || p.key === "neptune" || p.key === "pluto" }));
  if (chart.ascendant) out.push({ key: "asc", nameHe: "אופק (ASC)", longitude: SIGNS_HE.indexOf(chart.ascendant.sign as never) * 30 + chart.ascendant.degree, angle: true });
  if (chart.midheaven) out.push({ key: "mc", nameHe: "אמצע שמיים (MC)", longitude: SIGNS_HE.indexOf(chart.midheaven.sign as never) * 30 + chart.midheaven.degree, angle: true });
  return out;
}

// ---------------------------------------------------------------------------
// Transit sky for the window
// ---------------------------------------------------------------------------

export interface TransitSkyLine {
  key: string;
  nameHe: string;
  startSign: string;
  startDegree: number;
  /** Every sign the body is in during the window, in order. */
  signs: string[];
}

const SKY_BODIES: Array<[string, string, string]> = [
  ["sun", "Sun", "שמש"], ["mercury", "Mercury", "מרקורי"], ["venus", "Venus", "ונוס"],
  ["mars", "Mars", "מאדים"], ["jupiter", "Jupiter", "צדק"], ["saturn", "Saturn", "שבתאי"],
];

export function transitSky(from: Date, to: Date): TransitSkyLine[] {
  return SKY_BODIES.map(([key, body, nameHe]) => {
    const signs: string[] = [];
    const first = signOf(longitude(body, from));
    for (let t = from.getTime(); t <= to.getTime() + DAY; t += DAY) {
      const s = signOf(longitude(body, new Date(t))).sign;
      if (!signs.includes(s)) signs.push(s);
    }
    return { key, nameHe, startSign: first.sign, startDegree: Math.round(first.degree * 10) / 10, signs };
  });
}

// ---------------------------------------------------------------------------
// The computed block (the only source for astrology in the AI prompt)
// ---------------------------------------------------------------------------

export interface AvoidLine { start: string; end: string; text: string }

export interface ComputedAstro {
  text: string;
  /** Per planet key: every sign it may legitimately be placed in according to the block (natal sign and transit signs). */
  planetSigns: Record<string, string[]>;
  /** House numbers that appear in the block (empty when the birth time is unknown). */
  houses: number[];
  timeKnown: boolean;
}

const deg = (n: number | null) => (n === null ? "" : `${n.toFixed(1)}°`);

export function buildComputedAstro(args: {
  chart: NatalChart;
  from: string;
  to: string;
  sky: TransitSkyLine[];
  transitAspects: TransitAspect[];
  windows: RankedWindow[];
  avoid?: AvoidLine[];
}): ComputedAstro {
  const { chart } = args;
  const L: string[] = [];
  const planetSigns: Record<string, Set<string>> = {};
  const add = (k: string, s: string) => { (planetSigns[k] ??= new Set()).add(s); };

  L.push(COMPUTED_BLOCK_TITLE);
  L.push("(חישוב אסטרונומי אמיתי. אין להוסיף מיקום, מזל, בית, היבט או תאריך שאינם מופיעים כאן.)");
  L.push(`עיר לידה: ${chart.cityName} · תאריך לידה: ${dmy(chart.birthUtc)} · שעת לידה: ${chart.timeKnown ? `${chart.birthTime} (ידועה)` : "לא ידועה"}`);
  L.push(`תאריך עברי: ${chart.hebrewDate}${chart.hebrewDateShiftedBySunset ? ` (נולד אחרי השקיעה ${chart.sunsetLocal ?? ""}, ולכן התאריך העברי הוא של היום הבא)` : chart.timeKnown ? "" : " (ללא שעת לידה לא ידוע אם נולד לפני או אחרי השקיעה)"}`);
  L.push("");
  L.push("מיקומי כוכבים במפת הלידה:");
  for (const p of chart.points) {
    add(p.key, p.sign);
    if (p.signRange) { add(p.key, p.signRange[0]); add(p.key, p.signRange[1]); }
    if (p.approximate) {
      L.push(`- ${p.nameHe}: מקורב, ${p.signRange ? `מזל לא ודאי (${p.signRange[0]} או ${p.signRange[1]})` : `מזל ${p.sign}`}, בלי מעלה ובלי היבטים (שעת לידה לא ידועה)`);
    } else {
      L.push(`- ${p.nameHe}: ${p.sign} ${deg(p.degree)}${p.house ? `, בית ${p.house}` : ""}`);
    }
  }
  const houseNums: number[] = [];
  if (chart.timeKnown && chart.ascendant && chart.midheaven) {
    L.push(`- אופק (ASC): ${chart.ascendant.sign} ${deg(chart.ascendant.degree)}`);
    L.push(`- אמצע שמיים (MC): ${chart.midheaven.sign} ${deg(chart.midheaven.degree)}`);
    L.push("");
    L.push("בתים (פלסידוס), תחילת כל בית:");
    for (const h of chart.houses) { L.push(`- בית ${h.house}: ${h.sign} ${deg(h.degree)}`); houseNums.push(h.house); }
  } else {
    L.push("");
    L.push("בתים, אופק ואמצע שמיים: לא חושבו (שעת לידה לא ידועה). אסור לציין בית, אופק או אמצע שמיים.");
  }
  L.push("");
  L.push("היבטים במפת הלידה (מעלות, מרחק מהמדויק):");
  if (chart.aspects.length) for (const a of chart.aspects) L.push(`- ${a.aHe} ${a.he} ${a.bHe} (מרחק ${a.orb.toFixed(1)}°)`);
  else L.push("- לא נמצאו היבטים מובהקים.");
  L.push("");
  L.push(`מעברים בטווח ${dmy(args.from)}–${dmy(args.to)} (מיקום המעבר בתחילת הטווח, והמזלות שהוא עובר בהם):`);
  for (const s of args.sky) {
    add(s.key, s.startSign);
    for (const sg of s.signs) add(s.key, sg);
    L.push(`- ${s.nameHe}: ${s.startSign} ${deg(s.startDegree)}${s.signs.length > 1 ? `, עובר ב${s.signs.join(", ")}` : ""}`);
  }
  L.push("");
  L.push("היבטי מעבר למפת הלידה, לפי תאריך שיא (מדויק):");
  if (args.transitAspects.length) {
    for (const a of args.transitAspects) {
      const sc = scoreTransitAspect(a);
      const tone = sc > 0 ? "תומך" : sc < 0 ? "מחייב זהירות" : "ניטרלי";
      const subj = a.transit === "new_moon" || a.transit === "full_moon" ? `${a.transitHe} ב${signOf(a.transitLongitude).sign}` : `${a.transitHe} במעבר`;
      const when = a.exactAt ? `שיא ב-${dmy(a.exactAt)}${a.retrograde ? ", בנסיגה" : ""}` : `פעיל בתחילת הטווח (מרחק ${a.orb}° מהמדויק)`;
      L.push(`- ${subj} ${a.he} ל${a.natalHe} הנטאלי: ${when} (${tone})`);
    }
  } else L.push("- לא נמצאו היבטי מעבר מובהקים בטווח.");
  L.push("");
  L.push("חלונות הזמן המומלצים (כללי עיתוי + היבטי המעבר, עד שלושה):");
  if (args.windows.length) {
    for (const w of args.windows) {
      L.push(`- ${dmy(w.start)} ${hhmm(new Date(w.start))}–${hhmm(new Date(w.end))} (ציון משולב ${w.score})`);
      for (const r of w.reasons.slice(0, 5)) L.push(`  · ${r}`);
    }
  } else L.push("- לא נמצא חלון שעומד בכללי העיתוי בטווח שנבחר.");
  if (args.avoid?.length) {
    L.push("");
    L.push("תקופות שעדיף להימנע מהן:");
    for (const a of args.avoid) L.push(`- ${dmy(a.start)}–${dmy(a.end)}: ${a.text}`);
  }
  return {
    text: L.join("\n"),
    planetSigns: Object.fromEntries(Object.entries(planetSigns).map(([k, v]) => [k, [...v]])),
    houses: houseNums,
    timeKnown: chart.timeKnown,
  };
}

/**
 * A summary built only from the computed data (no AI prose): used when the AI text cannot be verified.
 */
export function buildDeterministicAstroSummary(args: { chart: NatalChart; transitAspects: TransitAspect[]; windows: RankedWindow[] }): string {
  const { chart } = args;
  const get = (k: string) => chart.points.find((p) => p.key === k);
  const sun = get("sun"), moon = get("moon");
  const parts: string[] = [];
  parts.push(`לפי החישוב האסטרונומי, בעת הלידה (${dmy(chart.birthUtc)}, ${chart.cityName}) השמש הייתה ב${sun?.sign} ${deg(sun?.degree ?? null)}.`);
  if (moon) {
    parts.push(moon.approximate
      ? `הירח מקורב: ${moon.signRange ? `ב${moon.signRange[0]} או ב${moon.signRange[1]}` : `ב${moon.sign}`} (שעת הלידה לא ידועה, ולכן ללא מעלה).`
      : `הירח היה ב${moon.sign} ${deg(moon.degree)}.`);
  }
  if (chart.ascendant) parts.push(`האופק ב${chart.ascendant.sign} ${deg(chart.ascendant.degree)}.`);
  else parts.push("שעת הלידה לא ידועה, ולכן לא חושבו אופק ובתים.");
  const nat = chart.aspects.slice(0, 3).map((a) => `${a.aHe} ${a.he} ${a.bHe} (מרחק ${a.orb.toFixed(1)}°)`);
  if (nat.length) parts.push(`ההיבטים הצמודים ביותר במפה: ${nat.join("; ")}.`);
  const tr = args.transitAspects.filter((a) => scoreTransitAspect(a) !== 0).sort((a, b) => Math.abs(scoreTransitAspect(b)) - Math.abs(scoreTransitAspect(a))).slice(0, 3);
  if (tr.length) parts.push(`מעברים בולטים בטווח: ${tr.map((a) => `${a.transitHe} ${a.he} ל${a.natalHe} הנטאלי (${a.exactAt ? dmy(a.exactAt) : "פעיל בתחילת הטווח"})`).join("; ")}.`);
  const best = args.windows[0];
  if (best) parts.push(`החלון בעל הציון הגבוה ביותר: ${dmy(best.start)} ${hhmm(new Date(best.start))}–${hhmm(new Date(best.end))}.`);
  else parts.push("לא נמצא חלון שעומד בכללי העיתוי בטווח שנבחר.");
  parts.push("אסטרולוגיה היא מסורת פרשנית ולא שיטה מוכחת לחיזוי. הנתונים כאן מחושבים, והפרשנות נתונה לשיקול דעתך.");
  return parts.join(" ");
}

export { ASPECT_HE };
