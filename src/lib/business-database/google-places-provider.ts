// Real Google Places API (New) discovery by site category × locality
// (city / village / kibbutz / moshav) × region. Social URLs are taken only
// when Google already returns a facebook.com / instagram.com website — this
// code does not scrape Meta, Waze, or any login-walled network.

import {
  ISRAEL_LOCALITIES,
  localitySearchLabel,
  localitySearchRadiusMeters,
  type LocalityDefinition,
  type SettlementType,
} from "./locality";
import { preferredPublicUrl } from "./public-profile-url";

export interface GooglePlacesEnv {
  GOOGLE_PLACES_API_KEY?: string;
}

export const CATEGORY_SEARCH_TERMS: Record<string, string> = {
  ceramics_sanitary: "חנות קרמיקה וכלים סניטריים",
  work_tools: "חנות כלי עבודה וציוד טכני",
  claddings: "ספק חיפויי שיש ואבן",
  cnc_machining: "בית מלאכה עיבוד שבבי CNC",
  fuels_oils: "ספק דלקים ושמנים תעשייתיים",
  spare_parts_automotive: "חלקי חילוף לרכב מסחרי",
  spare_parts_tractors: "חלקי חילוף לטרקטורים וצמ\"ה",
  spare_parts_motorcycles: "חלקי חילוף לאופנועים",
  spare_parts_cranes: "חלקי חילוף לעגורנים ומנופים",
  storage_products: "מוצרי אחסון ומידוף תעשייתי",
  medical_equipment: "ספק ציוד רפואי",
  dental_implants: "ספק שתלים דנטליים וציוד למרפאות שיניים",
  dentists: "מרפאת שיניים",
  industrial_cleaning: "חומרי ניקוי תעשייתיים ודבקים",
  industrial_machines: "מכונות תעשייה וקווי ייצור",
  iron_metals: "ספק ברזל ומתכות",
};

export const SITE_CATEGORY_IDS = Object.keys(CATEGORY_SEARCH_TERMS);

export interface PlaceResult {
  name: string;
  formattedAddress?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  placeId: string;
}

interface PlacesApiResponse {
  places?: Array<{
    id: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    internationalPhoneNumber?: string;
    websiteUri?: string;
  }>;
}

export async function searchPlaces(
  env: GooglePlacesEnv,
  categoryId: string,
  locality: LocalityDefinition,
): Promise<PlaceResult[]> {
  if (!env.GOOGLE_PLACES_API_KEY) {
    throw new Error("GOOGLE_PLACES_API_KEY not configured");
  }
  const searchTerm = CATEGORY_SEARCH_TERMS[categoryId];
  if (!searchTerm) {
    throw new Error(`Unknown category: ${categoryId}`);
  }
  const label = localitySearchLabel(locality);

  const body: Record<string, unknown> = {
    textQuery: `${searchTerm} ${label}`,
    languageCode: "he",
    regionCode: "IL",
    maxResultCount: 10,
  };
  if (typeof locality.lat === "number" && typeof locality.lon === "number") {
    body.locationBias = {
      circle: {
        center: { latitude: locality.lat, longitude: locality.lon },
        radius: localitySearchRadiusMeters(locality),
      },
    };
  }

  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": env.GOOGLE_PLACES_API_KEY,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.websiteUri",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Places API error ${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await response.json()) as PlacesApiResponse;
  return (data.places ?? [])
    .filter((p) => p.displayName?.text)
    .map((p) => ({
      name: p.displayName!.text!,
      formattedAddress: p.formattedAddress,
      internationalPhoneNumber: p.internationalPhoneNumber,
      websiteUri: preferredPublicUrl(p.websiteUri) || p.websiteUri,
      placeId: p.id,
    }));
}

/**
 * One existing business by name + city (phone enrichment). Same fields and
 * billing SKU as searchPlaces; at most 3 candidates, the caller matches.
 */
export async function lookupPlaceByName(env: GooglePlacesEnv, name: string, city: string): Promise<PlaceResult[]> {
  if (!env.GOOGLE_PLACES_API_KEY) throw new Error("GOOGLE_PLACES_API_KEY not configured");
  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": env.GOOGLE_PLACES_API_KEY,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.websiteUri",
    },
    body: JSON.stringify({ textQuery: `${name} ${city}`.trim(), languageCode: "he", regionCode: "IL", maxResultCount: 3 }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Places API error ${response.status}: ${errText.slice(0, 200)}`);
  }
  const data = (await response.json()) as PlacesApiResponse;
  return (data.places ?? [])
    .filter((p) => p.displayName?.text)
    .map((p) => ({
      name: p.displayName!.text!,
      formattedAddress: p.formattedAddress,
      internationalPhoneNumber: p.internationalPhoneNumber,
      websiteUri: preferredPublicUrl(p.websiteUri) || p.websiteUri,
      placeId: p.id,
    }));
}

export interface SearchQueueFilters {
  categoryId?: string;
  regionId?: string;
  settlementType?: SettlementType;
}

export function buildSearchQueue(
  filters: SearchQueueFilters = {},
): Array<{ categoryId: string; locality: LocalityDefinition }> {
  const categories = filters.categoryId && filters.categoryId !== "all"
    ? SITE_CATEGORY_IDS.filter((id) => id === filters.categoryId)
    : SITE_CATEGORY_IDS;
  const localities = ISRAEL_LOCALITIES.filter((loc) => {
    if (filters.regionId && loc.regionId !== filters.regionId) return false;
    if (filters.settlementType && loc.settlementType !== filters.settlementType) return false;
    return true;
  });
  const queue: Array<{ categoryId: string; locality: LocalityDefinition }> = [];
  for (const categoryId of categories) {
    for (const locality of localities) {
      queue.push({ categoryId, locality });
    }
  }
  return queue;
}

export function queueCoverageSummary(filters: SearchQueueFilters = {}) {
  const queue = buildSearchQueue(filters);
  const byRegion: Record<string, number> = {};
  const byType: Record<string, number> = {};
  for (const loc of ISRAEL_LOCALITIES) {
    if (filters.regionId && loc.regionId !== filters.regionId) continue;
    if (filters.settlementType && loc.settlementType !== filters.settlementType) continue;
    byRegion[loc.regionId] = (byRegion[loc.regionId] || 0) + 1;
    byType[loc.settlementType] = (byType[loc.settlementType] || 0) + 1;
  }
  return {
    localityCount: ISRAEL_LOCALITIES.length,
    categoryCount: SITE_CATEGORY_IDS.length,
    pairCount: queue.length,
    localitiesByRegion: byRegion,
    localitiesBySettlementType: byType,
  };
}
