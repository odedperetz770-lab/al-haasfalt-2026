import type { BusinessData } from "./database-builder";
import { DATABASE_TERRITORIES, salesTerritory } from "./database-access";
import { resolveCityRegion } from "./business-database/territory-resolver";

/** The row's sales territory id from its city (one source, see salesTerritory); the stored label only as a fallback. */
export function rowTerritory(biz: Pick<BusinessData, "city" | "territory">): string {
  return salesTerritory(biz.city, biz.territory, (c) => resolveCityRegion(c)?.region) ?? String(biz.territory ?? "");
}

/**
 * Territory per city for a whole list: a city the lookup does not know takes the territory most of its rows
 * carry (ties: the first in DATABASE_TERRITORIES order), so one city never shows under two territories.
 */
function territoriesByCity(all: readonly BusinessData[]): Map<string, string> {
  const votes = new Map<string, Map<string, number>>();
  for (const biz of all) {
    const city = String(biz.city ?? "").trim();
    if (!city || city === "ישראל") continue; // generic: no city to decide by, keep the row's own label
    const t = rowTerritory(biz);
    const m = votes.get(city) ?? new Map<string, number>();
    m.set(t, (m.get(t) ?? 0) + 1);
    votes.set(city, m);
  }
  const order = DATABASE_TERRITORIES.map((t) => t.id as string);
  const out = new Map<string, string>();
  for (const [city, m] of votes) {
    const best = [...m].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))[0][0];
    out.set(city, best);
  }
  return out;
}

/**
 * Rows for the public /database/ preview (filters + teaser cards). Only what those cards show:
 * no contact names, emails or notes; a phone only on the first three open preview rows.
 */
export function publicDatabaseRows(all: readonly BusinessData[]): Record<string, unknown>[] {
  const cityTerritory = territoriesByCity(all);
  return all.map((biz, idx) => {
    const row: Record<string, unknown> = {
      id: biz.id, name: biz.name, category: biz.category, subcategory: biz.subcategory,
      territory: cityTerritory.get(String(biz.city ?? "").trim()) ?? rowTerritory(biz), city: biz.city,
    };
    if (biz.address) row.address = biz.address;
    if (biz.website) row.website = biz.website;
    if (idx < 3 && biz.phone) row.phone = biz.phone;
    return row;
  });
}
