/**
 * The sky table (src/data/timing-sky.ts, made by scripts/build-sky-table.mjs
 * with the same ephemeris functions) as a Sky source for buildTimingReport.
 * Outside the table's range it falls back to computing live.
 */
import table from "../data/timing-sky";
import type { RetrogradePeriod } from "./timing-ephemeris";
import { liveSky, type Sky } from "./timing-rules";

type Row = { pre: string | null; sr: string; sd: string; post: string | null; fromDegree: string; toDegree: string };
const d = (s: string | null) => (s ? new Date(s) : null);
const TABLE_FROM = new Date(table.from).getTime();
const TABLE_TO = new Date(table.to).getTime();
const RETRO = Object.fromEntries(
  Object.entries(table.retro as Record<string, Row[]>).map(([body, rows]) => [
    body,
    rows.map((r): RetrogradePeriod => ({
      body: body as RetrogradePeriod["body"],
      preShadowStart: d(r.pre), stationRetrograde: new Date(r.sr), stationDirect: new Date(r.sd), postShadowEnd: d(r.post),
      fromDegree: r.fromDegree, toDegree: r.toDegree,
    })),
  ]),
);
const VOC = (table.voc as [string, string][]).map(([a, b]) => ({ start: new Date(a), end: new Date(b) }));
const NEW_MOONS = (table.newMoons as string[]).map((s) => new Date(s));
const SLOTS = new Map((table.slots as [number, number, number][]).map(([min, phase, signIndex]) => [min * 60000, { phase, signIndex }]));

/** True when [from, to] (plus the margins the report looks at) is inside the table. */
export function skyTableCovers(from: Date, to: Date): boolean {
  return from.getTime() - 3 * 86400_000 >= TABLE_FROM && to.getTime() + 3 * 86400_000 <= TABLE_TO;
}

export const skyTableEnd = new Date(TABLE_TO);

export const tableSky: Sky = {
  retrogradePeriods(body, from, to) {
    if (!skyTableCovers(from, to)) return liveSky.retrogradePeriods(body, from, to);
    return (RETRO[body] ?? []).filter((p) => (p.postShadowEnd ?? p.stationDirect).getTime() >= from.getTime() && (p.preShadowStart ?? p.stationRetrograde).getTime() <= to.getTime());
  },
  voidOfCourse(from, to) {
    if (!skyTableCovers(from, to)) return liveSky.voidOfCourse(from, to);
    return VOC.filter((v) => v.end.getTime() > from.getTime() && v.start.getTime() < to.getTime());
  },
  newMoons(from, to) {
    if (!skyTableCovers(from, to)) return liveSky.newMoons(from, to);
    return NEW_MOONS.filter((t) => t.getTime() >= from.getTime() && t.getTime() <= to.getTime());
  },
  moonAt(at) {
    return SLOTS.get(at.getTime()) ?? liveSky.moonAt(at);
  },
};
