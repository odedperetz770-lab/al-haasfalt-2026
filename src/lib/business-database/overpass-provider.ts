/**
 * OpenStreetMap Overpass — a real, keyless second discovery source.
 * Only categories with honest OSM tags are queried. No invented shops.
 * Does not scrape Facebook/Instagram/Waze; reads OSM tags (including
 * contact:facebook when a mapper already stored a public URL).
 */

import {
  localityHebrewName,
  localitySearchRadiusMeters,
  type LocalityDefinition,
} from "./locality";
import { preferredPublicUrl } from "./public-profile-url";

export interface OsmPlaceResult {
  name: string;
  formattedAddress?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  osmId: string;
}

/** Categories that OSM can actually describe. Everything else stays Google-only. */
export const OSM_CATEGORY_FILTERS: Record<string, string> = {
  work_tools: '["shop"~"^(hardware|doityourself|trade)$"]',
  ceramics_sanitary: '["shop"~"^(tiles|bathroom_furnishing)$"]',
  spare_parts_automotive: '["shop"~"^(car_parts|tyres)$"]',
  spare_parts_motorcycles: '["shop"="motorcycle"]',
  iron_metals: '["shop"~"^(metal|building_materials)$"]',
  dentists: '["amenity"="dentist"]',
  medical_equipment: '["shop"="medical_supply"]',
  // Free fallback while the Google Places budget waits for the monthly reset:
  // stonemasons (marble / stone works) and fuel sellers (heating oil, diesel, gas; not filling stations).
  claddings: '["craft"="stonemason"]',
  fuels_oils: '["shop"="fuel"]',
};

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

export function osmSupportsCategory(categoryId: string): boolean {
  return Boolean(OSM_CATEGORY_FILTERS[categoryId]);
}

export async function searchOverpass(
  categoryId: string,
  locality: LocalityDefinition,
): Promise<OsmPlaceResult[]> {
  const tagFilter = OSM_CATEGORY_FILTERS[categoryId];
  if (!tagFilter) return [];
  if (typeof locality.lat !== "number" || typeof locality.lon !== "number") return [];

  const radius = localitySearchRadiusMeters(locality);
  const query = `[out:json][timeout:25];
(
  nwr${tagFilter}(around:${radius},${locality.lat},${locality.lon});
);
out center tags 25;`;

  let lastError = "";
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "User-Agent": "al-haasfalt.com locality crawler (https://al-haasfalt.com/database)",
        },
        body: `data=${encodeURIComponent(query)}`,
        // A hung mirror must not stall the whole scheduled run (the daily report is sent at its end).
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        lastError = `Overpass error ${response.status} at ${endpoint}`;
        continue;
      }

      const data = (await response.json()) as {
        elements?: Array<{
          type: string;
          id: number;
          tags?: Record<string, string>;
        }>;
      };

      const cityName = localityHebrewName(locality);
      const seen = new Set<string>();
      const results: OsmPlaceResult[] = [];

      for (const el of data.elements ?? []) {
        const tags = el.tags ?? {};
        const name = tags.name || tags["name:he"] || tags["name:en"];
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const website = preferredPublicUrl(
          tags.website || tags["contact:website"] || tags["contact:facebook"] || tags["contact:instagram"],
        );
        const phone = tags.phone || tags["contact:phone"] || tags["contact:mobile"];
        const addressParts = [tags["addr:street"], tags["addr:housenumber"], tags["addr:city"] || cityName].filter(Boolean);
        results.push({
          name,
          formattedAddress: addressParts.join(" ") || undefined,
          internationalPhoneNumber: phone,
          websiteUri: website || undefined,
          osmId: `${el.type}/${el.id}`,
        });
      }

      return results;
    } catch (e: any) {
      lastError = e?.message || String(e);
    }
  }

  throw new Error(lastError || "Overpass unreachable");
}
