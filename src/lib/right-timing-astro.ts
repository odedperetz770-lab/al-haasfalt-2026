/**
 * Glue for the "right timing" job: from the stored natal chart (or the birth data of the row) and the rule-based
 * timing report, computes the transit-to-natal aspects, the aspect-based verdict, the ranked windows and the
 * computed-data block that the AI prompt and the output check use. Deterministic and AI-free.
 */
import { findIsraeliCityById } from "./israel-cities-geo";
import { computeTimingVerdict } from "./astrology-engine";
import { computeTransitAspects, type AspectVerdict, type RankedWindow, type TransitAspect, type WindowLike } from "./natal-aspects";
import {
  buildComputedAstro, buildDeterministicAstroSummary, chartAspectPoints, computeNatalChart, transitSky,
  type ComputedAstro, type NatalChart, type TransitSkyLine,
} from "./natal-chart";

export interface PreparedAstro {
  chart: NatalChart;
  transitAspects: TransitAspect[];
  sky: TransitSkyLine[];
  verdict: AspectVerdict;
  windows: RankedWindow[];
  computed: ComputedAstro;
  deterministicSummary: string;
}

const DAY = 86400_000;
const israelStart = (ymd: string) => new Date(`${ymd}T00:00:00+03:00`);

/** The natal chart for a request row: the stored one, or computed now from the birth date and city (legacy rows). */
export function chartForRow(
  row: { gregorian_dob?: string | null; birth_time?: string | null; birth_city_id?: string | null },
  stored?: NatalChart | null,
  birthTimeKnown?: boolean,
): NatalChart | null {
  if (stored && Array.isArray(stored.points) && stored.points.length) return stored;
  const dob = String(row.gregorian_dob || "");
  const city = row.birth_city_id ? findIsraeliCityById(String(row.birth_city_id)) : undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || !city) return null;
  return computeNatalChart({ dob, birthTime: birthTimeKnown ? String(row.birth_time || "") : "", city: { name: city.name, lat: city.lat, lon: city.lon } });
}

export function prepareRightTimingAstro(args: {
  chart: NatalChart;
  /** The stored rule-based report: windows and avoid periods (dates as Date or ISO string). */
  timingReport?: { windows?: WindowLike[]; avoid?: Array<{ start: Date | string; end: Date | string; text: string }> } | null;
  ask?: { from: string; to: string } | null;
  now?: Date;
  mercuryRetrogradeNow?: boolean;
}): PreparedAstro {
  const now = args.now ?? new Date();
  const from = args.ask?.from ? israelStart(args.ask.from) : now;
  const to = args.ask?.to ? new Date(israelStart(args.ask.to).getTime() + DAY) : new Date(now.getTime() + 60 * DAY);
  const natalPoints = chartAspectPoints(args.chart);
  const transitAspects = computeTransitAspects(natalPoints, from, to);
  const sky = transitSky(from, to);
  const sun = args.chart.points.find((p) => p.key === "sun");
  const verdict = computeTimingVerdict((sun?.sign ?? "טלה") as never, {
    aspects: transitAspects,
    windows: args.timingReport?.windows ?? [],
    mercuryRetrogradeNow: args.mercuryRetrogradeNow,
  }) as AspectVerdict;
  const computed = buildComputedAstro({
    chart: args.chart,
    from: from.toISOString(),
    to: new Date(to.getTime() - DAY).toISOString(),
    sky,
    transitAspects,
    windows: verdict.windows,
    avoid: (args.timingReport?.avoid ?? []).map((a) => ({ start: new Date(a.start).toISOString(), end: new Date(a.end).toISOString(), text: a.text })),
  });
  return {
    chart: args.chart,
    transitAspects,
    sky,
    verdict,
    windows: verdict.windows,
    computed,
    deterministicSummary: buildDeterministicAstroSummary({ chart: args.chart, transitAspects, windows: verdict.windows }),
  };
}

