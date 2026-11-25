import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const jsonPath = join(process.cwd(), "src", "data", "google_places_discovered.json");
const places = JSON.parse(readFileSync(jsonPath, "utf8"));

function clean(s) {
  if (!s) return "NULL";
  return `'${String(s).replace(/'/g, "''").trim()}'`;
}

const lines = [
  "-- Migration 0040: Google Places B2B Discovered Enrichment",
  `-- Total records: ${places.length}`,
  "",
];

for (const p of places) {
  lines.push(`INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), ${clean(p.business_name)}, ${clean(p.city)}, ${clean(p.region)},
  ${clean(p.category)}, ${clean(p.phone)}, ${clean(p.address)}, ${clean(p.website)},
  ${clean(p.settlement_type)}, 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;`);
}

const targetFile = join(process.cwd(), "migrations", "0040_google_places_b2b_enrichment.sql");
writeFileSync(targetFile, lines.join("\n"), "utf8");
console.log(`Generated ${targetFile} with ${places.length} statements.`);
