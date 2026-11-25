#!/usr/bin/env node
/** Sanity-check locality × category coverage without importing TypeScript. */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const locality = readFileSync(join(root, "src/lib/business-database/locality.ts"), "utf8");
const places = readFileSync(join(root, "src/lib/business-database/google-places-provider.ts"), "utf8");
const osm = readFileSync(join(root, "src/lib/business-database/overpass-provider.ts"), "utf8");

const ids = [...locality.matchAll(/id: "([^"]+)"/g)].map((m) => m[1]).filter((id) => id !== "haifa" || true);
const unique = new Set(ids);
if (unique.size !== ids.length) throw new Error("Duplicate locality ids");

const typeCounts = { city: 0, village: 0, kibbutz: 0, moshav: 0 };
for (const t of Object.keys(typeCounts)) {
  typeCounts[t] = [...locality.matchAll(new RegExp(`settlementType: "${t}"`, "g"))].length;
}
for (const t of Object.keys(typeCounts)) {
  if (typeCounts[t] < 1) throw new Error(`Missing settlement type ${t}`);
}

const regionCounts = { north: 0, center: 0, south: 0, jerusalem: 0 };
for (const r of Object.keys(regionCounts)) {
  regionCounts[r] = [...locality.matchAll(new RegExp(`regionId: "${r}"`, "g"))].length;
}
for (const r of Object.keys(regionCounts)) {
  if (regionCounts[r] < 1) throw new Error(`Missing region ${r}`);
}

const categories = [...places.matchAll(/^  ([a-z_]+): "/gm)].map((m) => m[1]);
if (categories.length !== 16) throw new Error(`Expected 16 categories, got ${categories.length}`);

const osmCats = [...osm.matchAll(/^  ([a-z_]+): '/gm)].map((m) => m[1]);
if (osmCats.length < 5) throw new Error("OSM map too thin");

const pairCount = ids.length * 16;
console.log(JSON.stringify({
  localities: ids.length,
  categories: categories.length,
  googlePlacesPairs: pairCount,
  byRegion: regionCounts,
  byType: typeCounts,
  osmMappedCategories: osmCats,
}, null, 2));
