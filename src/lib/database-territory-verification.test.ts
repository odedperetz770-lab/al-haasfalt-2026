// 14.12.2026 (0.9): Every (16 categories x 5 territories) combination resolves to valid keys & verified counts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MATCH_CATEGORIES } from "./field-dictionary.ts";
import { DATABASE_CATEGORY_TAGS } from "./database-categories.ts";
import {
  DATABASE_GRANT_REGIONS,
  DATABASE_TERRITORIES,
  databasePurchaseMissing,
  territoryRecordCount,
} from "./database-access.ts";
import { parseDatabaseCategories } from "./checkout-pricing.ts";

const root = join(import.meta.dirname, "..", "..");
const tc = JSON.parse(readFileSync(join(root, "src/data/territory_counts.json"), "utf8"));
const saleCounts = tc.sale_counts as Record<string, Record<string, number>>;
const knownTags = new Set(Object.keys(DATABASE_CATEGORY_TAGS));

assert.equal(MATCH_CATEGORIES.length, 16, "exactly 16 commercial categories");
assert.equal(DATABASE_GRANT_REGIONS.length, 5, "exactly 5 sales territories");
assert.equal(DATABASE_TERRITORIES.length, 5);

let verifiedPairs = 0;
for (const [category] of MATCH_CATEGORIES) {
  assert.ok(knownTags.has(category), `${category} is in server DATABASE_CATEGORY_TAGS allowlist`);
  const parsed = parseDatabaseCategories(category, knownTags);
  assert.equal(parsed.ok, true, `${category} accepted by checkout parseDatabaseCategories`);

  for (const region of DATABASE_GRANT_REGIONS) {
    assert.deepEqual(databasePurchaseMissing({ region, category }), [], `${category} x ${region} passes preflight`);
    const count = territoryRecordCount(saleCounts, category, region);
    assert.ok(Number.isFinite(count) && count > 0, `${category} x ${region} has verified count (${count})`);
    verifiedPairs += 1;
  }
}
assert.equal(verifiedPairs, 80, "all 16 x 5 = 80 category x territory combinations verified");

// Guard against browse-filter coupling regression in src/pages/database/index.astro
const dbIndex = readFileSync(join(root, "src/pages/database/index.astro"), "utf8");
assert.ok(!/selectedRecords[\s\S]{0,400}__dbCountUnverified/.test(dbIndex), "purchase verification is decoupled from browse filter unverified flag");
assert.ok(!dbIndex.includes("גוש דן, מרכז ושפלה"), "canonical territory label גוש דן והמרכז used consistently");
assert.ok(dbIndex.includes("לא הצלחנו לאמת את כמות הרשומות"), "plain Hebrew fallback error present");

console.log(`database-territory-verification ok (${verifiedPairs} pairs)`);
