/**
 * Degree-based aspects for the "right timing" report: natal-to-natal aspects and
 * transit-to-natal aspects with the exact date of each peak. Pure functions on top
 * of timing-ephemeris (astronomy-engine): same input, same output, no AI, no guessing.
 *
 * Major aspects only: conjunction 0, sextile 60, square 90, trine 120, opposition 180.
 * Orbs: 8 degrees when the Sun or Moon is involved, 6 for every other pair.
 *
 * The scores are a tradition-based rule of thumb (documented next to each table), not a forecast.
 */
import { longitude, moonPhases, signOf } from "./timing-ephemeris";
import type { TimingVerdict } from "./astrology-engine";

export type AspectKind = "conjunction" | "sextile" | "square" | "trine" | "opposition";

export const ASPECT_DEFS: ReadonlyArray<{ kind: AspectKind; angle: number; he: string }> = [
  { kind: "conjunction", angle: 0, he: "צמידות" },
  { kind: "sextile", angle: 60, he: "סקסטיל" },
  { kind: "square", angle: 90, he: "ריבוע" },
  { kind: "trine", angle: 120, he: "טריין" },
  { kind: "opposition", angle: 180, he: "אופוזיציה" },
];
export const ASPECT_HE: Record<AspectKind, string> = Object.fromEntries(ASPECT_DEFS.map((a) => [a.kind, a.he])) as Record<AspectKind, string>;

export const ORB_LUMINARY = 8;
export const ORB_OTHER = 6;
/** Slow transits already within this many degrees of exact when the window opens are reported as "active". */
export const ACTIVE_AT_START_ORB = 3;
/** Orb used for new and full moons that fall near a natal point. */
export const LUNATION_ORB = 4;

export interface AspectPoint {
  key: string;
  nameHe: string;
  longitude: number;
  /** Sun or Moon: wider orb. */
  luminary?: boolean;
  /** Uranus, Neptune, Pluto: natal aspects between two of them are generational, so they are left out. */
  outer?: boolean;
  /** ASC / MC. */
  angle?: boolean;
}

export interface NatalAspect {
  a: string;
  aHe: string;
  b: string;
  bHe: string;
  kind: AspectKind;
  he: string;
  /** Distance from exact, degrees. */
  orb: number;
}

const norm = (d: number) => ((d % 360) + 360) % 360;
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Smallest angle between two longitudes, 0..180. */
export function angularSeparation(a: number, b: number): number {
  return Math.abs(wrap180(a - b));
}

/** The major aspect (if any) that the two longitudes make, within the given orb. */
export function aspectBetween(lonA: number, lonB: number, maxOrb: number): { kind: AspectKind; he: string; orb: number } | null {
  const sep = angularSeparation(lonA, lonB);
  let best: { kind: AspectKind; he: string; orb: number } | null = null;
  for (const def of ASPECT_DEFS) {
    const orb = Math.abs(sep - def.angle);
    if (orb <= maxOrb && (!best || orb < best.orb)) best = { kind: def.kind, he: def.he, orb: round1(orb) };
  }
  return best;
}

export function orbFor(a: Pick<AspectPoint, "luminary">, b: Pick<AspectPoint, "luminary">): number {
  return a.luminary || b.luminary ? ORB_LUMINARY : ORB_OTHER;
}

/** All natal aspects between the given points, tightest first. */
export function findNatalAspects(points: AspectPoint[]): NatalAspect[] {
  const out: NatalAspect[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i], b = points[j];
      if (a.angle && b.angle) continue; // ASC-MC is a house-system artefact, not an aspect
      if (a.outer && b.outer) continue; // generational
      const asp = aspectBetween(a.longitude, b.longitude, orbFor(a, b));
      if (asp) out.push({ a: a.key, aHe: a.nameHe, b: b.key, bHe: b.nameHe, kind: asp.kind, he: asp.he, orb: asp.orb });
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// ---------------------------------------------------------------------------
// Transits to natal
// ---------------------------------------------------------------------------

export const TRANSIT_BODIES: ReadonlyArray<{ key: string; body: string; nameHe: string; stepHours: number }> = [
  { key: "sun", body: "Sun", nameHe: "שמש", stepHours: 6 },
  { key: "mercury", body: "Mercury", nameHe: "מרקורי", stepHours: 6 },
  { key: "venus", body: "Venus", nameHe: "ונוס", stepHours: 6 },
  { key: "mars", body: "Mars", nameHe: "מאדים", stepHours: 12 },
  { key: "jupiter", body: "Jupiter", nameHe: "צדק", stepHours: 24 },
  { key: "saturn", body: "Saturn", nameHe: "שבתאי", stepHours: 24 },
];
const SLOW = new Set(["jupiter", "saturn"]);

export interface TransitAspect {
  /** Transiting body key, or "new_moon" / "full_moon". */
  transit: string;
  transitHe: string;
  natal: string;
  natalHe: string;
  kind: AspectKind;
  he: string;
  /** ISO instant of the exact aspect, or null when the aspect is already active when the window opens. */
  exactAt: string | null;
  /** Distance from exact at the start of the window (active ones) or at the lunation (new/full moon). */
  orb: number | null;
  /** Transiting planet moving backwards at the exact moment. */
  retrograde?: boolean;
  /** Longitude of the transiting body at the peak (or at the window start for the active ones). */
  transitLongitude: number;
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** Root of f between a and b (ms) by bisection, to one minute. */
function bisect(f: (t: number) => number, a: number, b: number): number {
  let fa = f(a);
  for (let i = 0; i < 40 && b - a > 60_000; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m;
  }
  return Math.round((a + b) / 2 / 60_000) * 60_000;
}

/**
 * Transit-to-natal aspects whose exact moment falls in [from, to], plus slow transits
 * (Jupiter, Saturn) that are within ACTIVE_AT_START_ORB of exact when the window opens.
 * Targets: natal Sun, Moon (only when the birth time is known: the caller leaves it out otherwise),
 * Mercury, Venus, Mars, Jupiter, Saturn, ASC and MC. New and full moons are checked against the same targets.
 */
export function computeTransitAspects(natal: AspectPoint[], from: Date, to: Date): TransitAspect[] {
  const targets = natal.filter((p) => !p.outer);
  const out: TransitAspect[] = [];
  const t0 = from.getTime();
  const t1 = to.getTime();

  for (const tb of TRANSIT_BODIES) {
    const step = tb.stepHours * HOUR;
    const lon = (t: number) => longitude(tb.body, new Date(t));
    // Sample once per step, then look for sign changes of each aspect function between samples.
    const times: number[] = [];
    for (let t = t0; t < t1; t += step) times.push(t);
    times.push(t1);
    const lons = times.map(lon);
    for (const target of targets) {
      if (tb.key === target.key) continue;
      for (const def of ASPECT_DEFS) {
        const goals = def.angle === 0 || def.angle === 180 ? [norm(target.longitude + def.angle)] : [norm(target.longitude + def.angle), norm(target.longitude - def.angle)];
        for (const goal of goals) {
          let prev = wrap180(lons[0] - goal);
          if (SLOW.has(tb.key) && Math.abs(prev) <= ACTIVE_AT_START_ORB && Math.abs(prev) > 0) {
            // Already within orb when the window opens: reported once, as "active".
            // A crossing inside the window (below) is reported too when it happens.
            out.push({
              transit: tb.key, transitHe: tb.nameHe, natal: target.key, natalHe: target.nameHe, kind: def.kind, he: def.he,
              exactAt: null, orb: round1(Math.abs(prev)), transitLongitude: round1(lons[0]),
            });
          }
          for (let i = 1; i < times.length; i++) {
            const cur = wrap180(lons[i] - goal);
            if (prev !== 0 && Math.sign(cur) !== Math.sign(prev) && Math.abs(cur - prev) < 90) {
              const f = (t: number) => wrap180(lon(t) - goal);
              const at = bisect(f, times[i - 1], times[i]);
              const speed = wrap180(lon(at + 3 * HOUR) - lon(at - 3 * HOUR));
              out.push({
                transit: tb.key, transitHe: tb.nameHe, natal: target.key, natalHe: target.nameHe, kind: def.kind, he: def.he,
                exactAt: new Date(at).toISOString(), orb: 0, retrograde: speed < 0, transitLongitude: round1(lon(at)),
              });
            }
            prev = cur;
          }
        }
      }
    }
  }

  // New and full moons close to a natal point.
  for (const m of moonPhases(new Date(t0 - DAY), new Date(t1 + DAY))) {
    if ((m.quarter !== 0 && m.quarter !== 2) || m.at.getTime() < t0 || m.at.getTime() > t1) continue;
    const moonLon = longitude("Moon", m.at);
    const key = m.quarter === 0 ? "new_moon" : "full_moon";
    for (const target of targets) {
      const asp = aspectBetween(moonLon, target.longitude, LUNATION_ORB);
      if (asp) {
        out.push({
          transit: key, transitHe: m.quarter === 0 ? "ירח חדש" : "ירח מלא", natal: target.key, natalHe: target.nameHe, kind: asp.kind, he: asp.he,
          exactAt: m.at.toISOString(), orb: asp.orb, transitLongitude: round1(moonLon),
        });
      }
    }
  }

  return out.sort((a, b) => {
    const ta = a.exactAt ? Date.parse(a.exactAt) : t0 - 1;
    const tb2 = b.exactAt ? Date.parse(b.exactAt) : t0 - 1;
    return ta - tb2 || a.transit.localeCompare(b.transit);
  });
}

// ---------------------------------------------------------------------------
// Scoring and verdict
// ---------------------------------------------------------------------------

type Tone = "soft" | "hard" | "conj";
const toneOf = (k: AspectKind): Tone => (k === "sextile" || k === "trine" ? "soft" : k === "conjunction" ? "conj" : "hard");

/**
 * Traditional nature of each transit, as points for the soft / conjunction / hard aspect.
 * Jupiter and Venus (benefics) support, Saturn and Mars (malefics) test, Mercury and the Sun are mild,
 * and a lunation is mildly supportive in soft aspect and mildly testing in hard aspect.
 */
const TRANSIT_POINTS: Record<string, Record<Tone, number>> = {
  jupiter: { soft: 3, conj: 3, hard: -0.5 },
  venus: { soft: 2, conj: 2, hard: -0.5 },
  mercury: { soft: 1, conj: 1, hard: -1 },
  sun: { soft: 1, conj: 1, hard: -1 },
  saturn: { soft: 1, conj: -2, hard: -3 },
  mars: { soft: 0.5, conj: -2, hard: -3 },
  new_moon: { soft: 1, conj: 1, hard: -1 },
  full_moon: { soft: 1, conj: 0, hard: -1 },
};
const NATAL_WEIGHT: Record<string, number> = { sun: 1.5, moon: 1.5, asc: 1.5, mc: 1.5 };

export function scoreTransitAspect(a: TransitAspect): number {
  const base = TRANSIT_POINTS[a.transit]?.[toneOf(a.kind)] ?? 0;
  return round1(base * (NATAL_WEIGHT[a.natal] ?? 1));
}

export const dmy = (iso: string | Date) => {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  return p; // dd/mm/yyyy
};

/** One sentence that names the aspect and its computed date: used as the "reason" line of a window. */
export function describeTransitAspect(a: TransitAspect): string {
  const when = a.exactAt ? `מדויק ב-${dmy(a.exactAt)}` : `פעיל בתחילת הטווח, מרחק ${a.orb}° מהמדויק`;
  const what = a.transit === "new_moon" || a.transit === "full_moon" ? `${a.transitHe} ב${signOf(a.transitLongitude).sign}` : `${a.transitHe} במעבר`;
  return `${what} ${a.he} ל${a.natalHe} הנטאלי (${when})`;
}

export interface WindowLike {
  start: Date | string;
  end: Date | string;
  score: number;
  reasons: Array<{ rule?: string; text: string; points: number }>;
}
export interface RankedWindow {
  start: string;
  end: string;
  /** Electional rules score + aspect score. */
  score: number;
  ruleScore: number;
  aspectScore: number;
  reasons: string[];
  aspects: TransitAspect[];
}
export interface AspectVerdict extends TimingVerdict {
  basis: "aspects";
  windows: RankedWindow[];
}

/** Exact aspects within this many days of a window count for it, the slow active ones count for every window. */
const WINDOW_REACH_DAYS = 3;

/**
 * Combines the electional windows (retrograde / void-of-course / Moon rules, already computed)
 * with the transit-to-natal aspects: each window gets the aspects that peak within three days of it,
 * plus the slow transits that are active, and the best 1-3 windows are returned with reasons.
 */
export function rankWindowsWithAspects(windows: WindowLike[], aspects: TransitAspect[]): RankedWindow[] {
  const ranked: RankedWindow[] = windows.map((w) => {
    const s = new Date(w.start).getTime();
    const e = new Date(w.end).getTime();
    const near = aspects.filter((a) => {
      if (a.exactAt === null) return true;
      const t = Date.parse(a.exactAt);
      return t >= s - WINDOW_REACH_DAYS * DAY && t <= e + WINDOW_REACH_DAYS * DAY;
    });
    const aspectScore = round1(near.reduce((sum, a) => sum + scoreTransitAspect(a), 0));
    const reasons = [
      ...w.reasons.filter((r) => r.points > 0).map((r) => r.text),
      ...near.filter((a) => scoreTransitAspect(a) !== 0).map((a) => `${describeTransitAspect(a)}: ${scoreTransitAspect(a) > 0 ? "תומך" : "מחייב זהירות"}`),
    ];
    return {
      start: new Date(w.start).toISOString(),
      end: new Date(w.end).toISOString(),
      ruleScore: w.score,
      aspectScore,
      score: round1(w.score + aspectScore),
      reasons,
      aspects: near,
    };
  });
  return ranked.sort((a, b) => b.score - a.score || a.start.localeCompare(b.start)).slice(0, 3);
}

/**
 * Verdict from the transit-to-natal aspects and the electional windows (never from the Sun sign alone).
 * favorable: the best window has an aspect score of +2 or more; challenging: -2 or less, or no window passes the rules;
 * neutral otherwise.
 */
export function buildAspectVerdict(args: { natalSunSign: string; aspects: TransitAspect[]; windows: WindowLike[]; mercuryRetrogradeNow?: boolean; now?: Date }): AspectVerdict {
  const ranked = rankWindowsWithAspects(args.windows, args.aspects);
  const best = ranked[0];
  const now = args.now ?? new Date();
  const slowNow = (key: string) => signOf(longitude(key === "jupiter" ? "Jupiter" : "Saturn", now)).sign;

  let verdict: TimingVerdict["verdict"];
  if (!best) verdict = "challenging";
  else if (best.aspectScore >= 2) verdict = "favorable";
  else if (best.aspectScore <= -2) verdict = "challenging";
  else verdict = "neutral";

  // The transit that moves the verdict most (largest absolute score in the best window, or overall when there is no window).
  const pool = best ? best.aspects : args.aspects;
  const dominant = [...pool].filter((a) => SLOW.has(a.transit)).sort((x, y) => Math.abs(scoreTransitAspect(y)) - Math.abs(scoreTransitAspect(x)))[0];
  const transitPlanet: TimingVerdict["transitPlanet"] = dominant?.transit === "saturn" ? "Saturn" : "Jupiter";
  const transitSign = slowNow(transitPlanet === "Saturn" ? "saturn" : "jupiter") as TimingVerdict["transitSign"];

  const top = best ? best.aspects.filter((a) => scoreTransitAspect(a) !== 0).sort((x, y) => Math.abs(scoreTransitAspect(y)) - Math.abs(scoreTransitAspect(x))).slice(0, 3) : [];
  const relationToNatalSun = dominant ? `${dominant.he} של ${dominant.transitHe} ל${dominant.natalHe} הנטאלי` : "אין היבט מעבר מובהק";
  let explanationHebrew: string;
  if (!best) {
    explanationHebrew = "בטווח שנבחר לא נמצא חלון שעומד בכללי העיתוי (נסיגת מרקורי, ירח ריק ממהלך, שבת וימים שסומנו). אפשר להרחיב את הטווח.";
  } else if (top.length) {
    explanationHebrew = `החלון המומלץ ביותר נשען על המעברים הבאים, כפי שחושבו: ${top.map(describeTransitAspect).join("; ")}.`;
  } else {
    explanationHebrew = "בחלון המומלץ אין היבט מעבר מובהק למפת הלידה. ההמלצה נשענת על כללי העיתוי (ירח, נסיגות) בלבד.";
  }
  if (args.mercuryRetrogradeNow) explanationHebrew += " מרקורי בנסיגה כרגע לפי החישוב, ולכן יש זהירות בחתימות ובמו״מ.";

  const verdictLabel = verdict === "favorable" ? "חלון עיתוי תומך" : verdict === "challenging" ? "מומלץ להמתין ולבדוק שוב" : "עיתוי ניטרלי";
  const nextWindowHint = best
    ? `החלון המומלץ הקרוב ביותר לפי הציון המשולב: ${dmy(best.start)}.`
    : "מומלץ להרחיב את טווח התאריכים ולבדוק שוב.";
  return { verdict, verdictLabel, transitPlanet, transitSign, relationToNatalSun, explanationHebrew, nextWindowHint, basis: "aspects", windows: ranked };
}
