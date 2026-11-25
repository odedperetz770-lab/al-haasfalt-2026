// One place that turns a city name into a crawler region for every import.
// The old one-off ingest scripts matched substrings of city+address, fell back to
// the phone prefix and finally to "center" - which put Afula and Be'er Sheva rows
// in center. Here an unknown city resolves to null and goes to review instead.

import ilLocalities from "../../data/il_localities.json";
import { assignRegion } from "./locality";
import { normalizeLocation } from "./normalization";

export type CrawlerRegion = "north" | "center" | "south" | "jerusalem";

export interface CityRegion {
  region: CrawlerRegion;
  /** Which list decided it: the site's curated localities, or the official localities list. */
  via: "locality" | "official";
}

/** Industrial-zone and settlement-type prefixes that are not part of the town name. */
const PREFIX = /^(?:א\.?\s?ת\.?|א"ת|אזור תעשייה|אזה"ת|פארק תעשיות|קיבוץ|מושב)\s+/;

function keyOf(name: string): string {
  return normalizeLocation(name.replace(PREFIX, ""))
    .replace(/קריית/g, "קרית")
    .replace(/תקוה/g, "תקווה");
}

// No spelling-insensitive fallback: dropping yod/vav matched שיבלי to שובל and קדימה to קדמה.
const officialByKey = new Map<string, CrawlerRegion>();
for (const [name, region] of Object.entries((ilLocalities as { regions: Record<string, CrawlerRegion> }).regions)) {
  officialByKey.set(keyOf(name), region);
}

/** A city's crawler region, or null when the city is empty, generic ("ישראל") or not known for certain. */
export function resolveCityRegion(city: string | null | undefined): CityRegion | null {
  const raw = (city ?? "").trim();
  if (!raw || raw === "ישראל") return null;
  const stripped = raw.replace(PREFIX, "");
  for (const candidate of [raw, stripped]) {
    const curated = assignRegion(candidate);
    if (!curated.ambiguous && curated.regionId) return { region: curated.regionId as CrawlerRegion, via: "locality" };
  }
  const official = officialByKey.get(keyOf(raw));
  return official ? { region: official, via: "official" } : null;
}
