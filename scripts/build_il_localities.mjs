#!/usr/bin/env node
/**
 * Writes src/data/il_localities.json: every Israeli locality (Hebrew and English name,
 * from the official data.gov.il localities list) -> its crawler region, by sub-district (נפה).
 * Used by resolveCityRegion() (src/lib/business-database/territory-resolver.ts) so an
 * import never guesses a territory: a city not in this list or in locality.ts goes to review.
 *
 * Judea and Samaria sub-districts are left out on purpose: the site's territories do not
 * follow them (Ariel is sold with center, Ma'ale Adumim with Jerusalem), so those towns
 * resolve only through the curated locality.ts list.
 *
 * Usage: node scripts/build_il_localities.mjs
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RESOURCE = "5c78e9fa-c2e2-4771-93ff-7f400a12f7ba";
const REGION_BY_SUBDISTRICT = {
  "עכו": "north", "עפולה": "north", "גולן": "north", "כנרת": "north", "צפת": "north", "נצרת": "north", "חיפה": "north", "חדרה": "north",
  "פתח תקווה": "center", "רמלה": "center", "השרון": "center", "רחובות": "center", "חולון": "center", "רמת גן": "center", "תל אביב": "center",
  "באר שבע": "south", "אשקלון": "south",
  "ירושלים": "jerusalem",
};

const res = await fetch(`https://data.gov.il/api/3/action/datastore_search?resource_id=${RESOURCE}&limit=5000`, {
  headers: { "User-Agent": "al-haasfalt.com localities (https://al-haasfalt.com)" },
});
if (!res.ok) throw new Error(`data.gov.il ${res.status}`);
const { result } = await res.json();

const map = {};
const conflicts = new Set();
let skipped = 0;
for (const r of result.records) {
  const region = REGION_BY_SUBDISTRICT[String(r["שם_נפה"] ?? "").trim()];
  if (!region) { skipped++; continue; }
  for (const raw of [r["שם_ישוב"], r["שם_ישוב_לועזי"]]) {
    const name = String(raw ?? "").replace(/\s+/g, " ").trim();
    if (!name) continue;
    if (map[name] && map[name] !== region) conflicts.add(name);
    map[name] = region;
  }
}
for (const name of conflicts) delete map[name];

const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b, "he")));
const out = join(dirname(fileURLToPath(import.meta.url)), "../src/data/il_localities.json");
writeFileSync(out, JSON.stringify({ source: `data.gov.il resource ${RESOURCE}`, generated_at: new Date().toISOString(), regions: sorted }, null, 1) + "\n");
console.log(`${Object.keys(sorted).length} names written, ${skipped} Judea/Samaria rows skipped, ${conflicts.size} conflicting names dropped.`);
