import assert from "node:assert/strict";
import {
  daysLeft,
  databasePurchaseMissing,
  DATABASE_ALL_CATEGORIES,
  DATABASE_TERRITORIES,
  EFFECTIVE_REGION_SQL,
  grantCoversCategory,
  grantCoversRegion,
  isDatabaseGrantRegion,
  isValidIsraeliBusinessId,
  parseDatabaseGrantTokens,
  territoryRecordCount,
  wazeNavigateUrl,
} from "./database-access.ts";

const url = wazeNavigateUrl({ name: "טמבוריה השרון", city: "נתניה", address: "הרצל 12" });
assert.ok(url);
assert.ok(url.includes("waze.com/ul"));
assert.ok(url.includes("navigate=yes"));
assert.ok(decodeURIComponent(url).includes("נתניה"));
assert.equal(wazeNavigateUrl({ name: "x", city: "חיפה", lat: 32.8, lon: 35.0 }), "https://waze.com/ul?ll=32.8,35&navigate=yes");
assert.ok(wazeNavigateUrl({ name: "x", city: "חיפה", lat: null, lon: null })?.includes("q="));

assert.equal(isDatabaseGrantRegion("center"), true);
assert.equal(isDatabaseGrantRegion("all"), false);

const token = "a".repeat(32);
const header = `foo=1; asphalt_db_grant=${encodeURIComponent(token)}; bar=2`;
assert.deepEqual(parseDatabaseGrantTokens(header), [token]);

assert.equal(isDatabaseGrantRegion("sharon"), true);
assert.equal(DATABASE_TERRITORIES.length, 5);
assert.equal(new Set(DATABASE_TERRITORIES.map((t) => t.color)).size, 5, "each territory has its own color");
assert.ok(EFFECTIVE_REGION_SQL.includes("'נתניה'"));
assert.ok(EFFECTIVE_REGION_SQL.includes("WHEN region = 'shfela' THEN 'center'"), "shfela is sold with center");

assert.equal(isValidIsraeliBusinessId("515036697"), true);
assert.equal(isValidIsraeliBusinessId("515036694"), false);

const now = Date.parse("2026-09-01T00:00:00Z");
assert.equal(daysLeft("2026-10-01T00:00:00Z", now), 30);
assert.equal(daysLeft("2026-08-31T00:00:00Z", now), 0);

// Purchase is blocked until both a territory and a category are chosen.
assert.deepEqual(databasePurchaseMissing({ region: "", category: "" }), ["region", "category"]);
assert.deepEqual(databasePurchaseMissing({ region: "north", category: "" }), ["category"]);
assert.deepEqual(databasePurchaseMissing({ region: "all", category: "ceramics" }), ["region"]);
assert.deepEqual(databasePurchaseMissing({ region: null, category: undefined }), ["region", "category"]);
assert.deepEqual(databasePurchaseMissing({ region: "center", category: "ceramics" }), []);
// One category in one territory (Oded 14.11): "all" is no longer sold.
assert.deepEqual(databasePurchaseMissing({ region: "south", category: DATABASE_ALL_CATEGORIES }), ["category"]);

// Records per territory are shown before purchase; dentists include implants, "all" sums every category.
const tc = { dentists: { north: 83, sharon: 47 }, dental_implants: { north: 73 }, iron_metals: { south: 52 } };
assert.equal(territoryRecordCount(tc, "dentists", "north"), 156);
assert.equal(territoryRecordCount(tc, "iron_metals", "sharon"), 0);
assert.equal(territoryRecordCount(tc, "storage_products", "north"), 0);
assert.equal(territoryRecordCount(tc, DATABASE_ALL_CATEGORIES, "north"), 156);
assert.equal(territoryRecordCount(tc, DATABASE_ALL_CATEGORIES, "south"), 52);

console.log("database-access tests ok");

// A grant opens only the category bought; older grants (no category / "all") keep the whole territory.
{
  const g = (region: "north" | "center", category: string | null) => ({ id: "x", token: "t", region, expires_at: "2099-01-01", category });
  assert.equal(grantCoversRegion([g("north", "ceramics")], "north", "ceramics"), true);
  assert.equal(grantCoversRegion([g("north", "ceramics")], "north", "claddings"), false, "another category stays locked");
  assert.equal(grantCoversRegion([g("north", "ceramics")], "center", "ceramics"), false, "another territory stays locked");
  assert.equal(grantCoversRegion([g("north", null)], "north", "claddings"), true, "legacy grant without a category");
  assert.equal(grantCoversRegion([g("north", "all")], "north", "claddings"), true, "legacy all-categories grant");
  assert.equal(grantCoversRegion([g("north", "ceramics,claddings")], "north", "claddings"), true, "employer category list");
  assert.equal(grantCoversRegion([g("north", "dentists")], "north", "dental_implants"), true, "dentists include implants");
  assert.equal(grantCoversCategory("ceramics", "ceramics"), true);
}
