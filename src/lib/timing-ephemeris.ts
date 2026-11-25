/**
 * Deterministic sky calculations for the timing report (no AI, no guessing).
 * Built on astronomy-engine (MIT): geocentric apparent ecliptic longitudes,
 * then simple root-finding for the moments astrologers use:
 *   - retrograde stations (planet appears to stop and turn) and shadow periods,
 *   - Moon phases (new / first quarter / full / last quarter),
 *   - Moon sign ingresses and "void of course" stretches.
 * Every function is pure: same input dates, same output.
 */
import * as Astronomy from "astronomy-engine";

export const SIGNS_HE = ["טלה", "שור", "תאומים", "סרטן", "אריה", "בתולה", "מאזניים", "עקרב", "קשת", "גדי", "דלי", "דגים"] as const;
export const ELEMENT_OF_SIGN = ["fire", "earth", "air", "water", "fire", "earth", "air", "water", "fire", "earth", "air", "water"] as const;
export type Element = (typeof ELEMENT_OF_SIGN)[number];
export const ELEMENT_HE: Record<Element, string> = { fire: "אש", earth: "אדמה", air: "אוויר", water: "מים" };

export type PlanetKey = "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";
export const PLANET_HE: Record<string, string> = {
  Sun: "שמש", Moon: "ירח", Mercury: "מרקורי (כוכב חמה)", Venus: "ונוס (נוגה)", Mars: "מאדים", Jupiter: "צדק", Saturn: "שבתאי", Uranus: "אורנוס", Neptune: "נפטון", Pluto: "פלוטו",
};

const HOUR = 3600_000;
const DAY = 24 * HOUR;

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const norm360 = (d: number) => ((d % 360) + 360) % 360;

const memo = new Map<string, number>();

/** Geocentric apparent ecliptic longitude (of date), degrees 0..360. Cached: scans revisit the same instants. */
export function longitude(body: string, at: Date): number {
  const key = `${body}@${at.getTime()}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const b = Astronomy.Body[body as keyof typeof Astronomy.Body];
  const v = b === Astronomy.Body.Moon ? norm360(Astronomy.EclipticGeoMoon(at).lon) : norm360(Astronomy.Ecliptic(Astronomy.GeoVector(b, at, true)).elon);
  if (memo.size > 200_000) memo.clear();
  memo.set(key, v);
  return v;
}

/** Apparent daily motion in degrees/day (negative = retrograde). */
export function speed(body: string, at: Date): number {
  const h = body === "Moon" ? 1 : 6;
  const a = longitude(body, new Date(at.getTime() - h * HOUR));
  const b = longitude(body, new Date(at.getTime() + h * HOUR));
  return (wrap180(b - a) / (2 * h)) * 24;
}

export function signOf(lon: number): { index: number; sign: (typeof SIGNS_HE)[number]; degree: number } {
  const index = Math.floor(norm360(lon) / 30);
  return { index, sign: SIGNS_HE[index], degree: norm360(lon) - index * 30 };
}

/** Bisection on a function that changes sign between a and b (ms timestamps), to 1 minute. */
function bisect(f: (t: number) => number, a: number, b: number): number {
  let fa = f(a);
  for (let i = 0; i < 40 && b - a > 60_000; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m;
  }
  return Math.round((a + b) / 2 / 60_000) * 60_000;
}

/** Times in [from, to] where f crosses zero going in either direction; scanned at `step`. Skips the ±180 wrap jump. */
function crossings(f: (t: number) => number, from: number, to: number, step: number): number[] {
  const out: number[] = [];
  let pt = from;
  let pv = f(pt);
  for (let t = Math.floor(from / step) * step + step; t <= to + step; t += step) {
    const tt = Math.min(t, to);
    const v = f(tt);
    if (pv !== 0 && Math.sign(v) !== Math.sign(pv) && Math.abs(v - pv) < 90) out.push(bisect(f, pt, tt));
    pt = tt; pv = v;
    if (tt === to) break;
  }
  return out;
}

export interface Station { body: PlanetKey; kind: "retrograde" | "direct"; at: Date; longitude: number }

/** Moments a planet appears to stand still: turning retrograde (SR) or direct again (SD). */
export function stations(body: PlanetKey, from: Date, to: Date): Station[] {
  const f = (t: number) => speed(body, new Date(t));
  return crossings(f, from.getTime(), to.getTime(), body === "Mercury" || body === "Venus" ? DAY / 2 : DAY).map((t) => {
    const after = speed(body, new Date(t + DAY));
    return { body, kind: after < 0 ? "retrograde" : "direct", at: new Date(t), longitude: longitude(body, new Date(t)) };
  });
}

export interface RetrogradePeriod {
  body: PlanetKey;
  /** Planet first reaches the degree where it will later turn direct. */
  preShadowStart: Date | null;
  stationRetrograde: Date;
  stationDirect: Date;
  /** Planet returns to the degree where it turned retrograde. */
  postShadowEnd: Date | null;
  fromDegree: string;
  toDegree: string;
}

/**
 * Retrograde periods that touch [from, to], with shadow dates. Searches a margin
 * around the range so a period already under way at `from` is complete.
 */
export function retrogradePeriods(body: PlanetKey, from: Date, to: Date): RetrogradePeriod[] {
  const margin = body === "Mercury" ? 60 * DAY : body === "Venus" ? 120 * DAY : 200 * DAY;
  const st = stations(body, new Date(from.getTime() - margin), new Date(to.getTime() + margin));
  const out: RetrogradePeriod[] = [];
  for (let i = 0; i < st.length; i++) {
    if (st[i].kind !== "retrograde") continue;
    const sd = st.slice(i + 1).find((s) => s.kind === "direct");
    if (!sd) continue;
    const reach = (deg: number) => (t: number) => wrap180(longitude(body, new Date(t)) - deg);
    const pre = crossings(reach(sd.longitude), st[i].at.getTime() - margin, st[i].at.getTime() - HOUR, DAY / 4).pop();
    const post = crossings(reach(st[i].longitude), sd.at.getTime() + HOUR, sd.at.getTime() + margin, DAY / 4)[0];
    const p: RetrogradePeriod = {
      body,
      preShadowStart: pre ? new Date(pre) : null,
      stationRetrograde: st[i].at,
      stationDirect: sd.at,
      postShadowEnd: post ? new Date(post) : null,
      fromDegree: degreeLabel(st[i].longitude),
      toDegree: degreeLabel(sd.longitude),
    };
    const start = (p.preShadowStart ?? p.stationRetrograde).getTime();
    const end = (p.postShadowEnd ?? p.stationDirect).getTime();
    if (end >= from.getTime() && start <= to.getTime()) out.push(p);
  }
  return out;
}

export function degreeLabel(lon: number): string {
  const s = signOf(lon);
  return `${Math.floor(s.degree)}° ${s.sign}`;
}

export interface MoonPhaseEvent { at: Date; quarter: 0 | 1 | 2 | 3; nameHe: string }
const QUARTER_HE = ["מולד (ירח חדש)", "רבע ראשון", "ירח מלא", "רבע אחרון"];

export function moonPhases(from: Date, to: Date): MoonPhaseEvent[] {
  const out: MoonPhaseEvent[] = [];
  let q = Astronomy.SearchMoonQuarter(from);
  while (q.time.date.getTime() <= to.getTime()) {
    out.push({ at: q.time.date, quarter: q.quarter as 0 | 1 | 2 | 3, nameHe: QUARTER_HE[q.quarter] });
    q = Astronomy.NextMoonQuarter(q);
  }
  return out;
}

/** 0 = new … 180 = full: the Moon's elongation from the Sun. Waxing when < 180. */
export function moonPhaseAngle(at: Date): number {
  return Astronomy.MoonPhase(at);
}

export interface MoonIngress { at: Date; signIndex: number; sign: (typeof SIGNS_HE)[number] }

export function moonIngresses(from: Date, to: Date): MoonIngress[] {
  const out: MoonIngress[] = [];
  for (let k = 0; k < 12; k++) {
    const f = (t: number) => wrap180(longitude("Moon", new Date(t)) - k * 30);
    for (const t of crossings(f, from.getTime(), to.getTime(), 2 * HOUR)) {
      if (speed("Moon", new Date(t)) > 0) out.push({ at: new Date(t), signIndex: k, sign: SIGNS_HE[k] });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export interface VoidOfCourse { start: Date; end: Date; lastAspect: { body: string; aspect: string } | null; nextSign: string }

const ASPECTS: Array<[number, string]> = [[0, "צמידות"], [60, "סקסטיל"], [90, "ריבוע"], [120, "טריין"], [180, "אופוזיציה"]];
/** Traditional bodies used for the void-of-course rule. */
const VOC_BODIES = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];

/**
 * "Moon void of course": from the Moon's last exact major aspect to a traditional
 * planet until it enters the next sign. Classic rule (William Lilly): little that
 * is started then comes to completion as planned.
 */
export function voidOfCourse(from: Date, to: Date): VoidOfCourse[] {
  const ingresses = moonIngresses(new Date(from.getTime() - 3 * DAY), new Date(to.getTime() + 3 * DAY));
  const out: VoidOfCourse[] = [];
  for (let i = 1; i < ingresses.length; i++) {
    const start = ingresses[i - 1].at.getTime();
    const end = ingresses[i].at.getTime();
    let last: { t: number; body: string; aspect: string } | null = null;
    for (const body of VOC_BODIES) {
      for (const [angle, name] of ASPECTS) {
        for (const sign of angle === 0 || angle === 180 ? [1] : [1, -1]) {
          const f = (t: number) => wrap180(longitude("Moon", new Date(t)) - longitude(body, new Date(t)) - sign * angle);
          for (const t of crossings(f, start, end, 2 * HOUR)) if (!last || t > last.t) last = { t, body, aspect: name };
        }
      }
    }
    const vocStart = last ? last.t : start;
    if (end <= from.getTime() || vocStart >= to.getTime()) continue;
    out.push({ start: new Date(vocStart), end: new Date(end), lastAspect: last ? { body: last.body, aspect: last.aspect } : null, nextSign: ingresses[i].sign });
  }
  return out;
}
