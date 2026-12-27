import assert from "node:assert/strict";
import {
  DatabaseCrawlerAgent,
  PLACES_SKIPPED_NO_KEY,
  placesRunAllowance,
  syncCursorKey,
} from "./crawler-agent.ts";
import { buildSearchQueue } from "./google-places-provider.ts";
import { OSM_CATEGORY_FILTERS, osmSupportsCategory } from "./overpass-provider.ts";
import { localityHebrewName } from "./locality.ts";

// --- cursor keys -----------------------------------------------------------
assert.equal(syncCursorKey("places"), "places:*|*|*");
assert.equal(syncCursorKey("osm", { categoryId: "all" }), "osm:*|*|*");
assert.equal(syncCursorKey("osm", { categoryId: "dentists", regionId: "north" }), "osm:dentists|north|*");
assert.notEqual(syncCursorKey("places", { regionId: "south" }), syncCursorKey("osm", { regionId: "south" }));

// --- Places budget pacing ----------------------------------------------------
// October 2026: 26 non-Saturday fill runs x 25 + 4 Sunday scans x 50 = 850 calls of demand.
const oct1 = new Date("2026-10-01T08:00:00Z");
assert.equal(placesRunAllowance({ remaining: 900, nominal: 25, now: oct1 }), 25, "enough budget -> nominal");
assert.equal(placesRunAllowance({ remaining: 425, nominal: 25, now: oct1 }), 12, "half the budget -> half of every run");
assert.equal(placesRunAllowance({ remaining: 425, nominal: 50, now: oct1 }), 25);
assert.equal(placesRunAllowance({ remaining: 0, nominal: 50, now: oct1 }), 0);
assert.equal(placesRunAllowance({ remaining: 3, nominal: 50, now: new Date("2026-10-31T03:00:00Z") }), 3, "never more than is left");

// Whole month with demand above the budget: never exceeds it, and the last week still gets calls.
for (const budget of [900, 600, 300]) {
  let remaining = budget;
  let lastWeekCalls = 0;
  for (let day = 1; day <= 31; day++) {
    const sunday = new Date(Date.UTC(2026, 9, day)).getUTCDay() === 0;
    const saturday = new Date(Date.UTC(2026, 9, day)).getUTCDay() === 6;
    // Two full scans a week (cron + a manual run) on top of the daily fill.
    const runs: number[] = [];
    if (sunday) runs.push(50, 50);
    if (!saturday) runs.push(25);
    for (const nominal of runs) {
      const take = placesRunAllowance({ remaining, nominal, now: new Date(Date.UTC(2026, 9, day, 8)) });
      assert.ok(take <= nominal && take <= remaining);
      remaining -= take;
      if (day >= 25) lastWeekCalls += take;
    }
  }
  assert.ok(remaining >= 0, `budget ${budget} never exceeded`);
  assert.ok(lastWeekCalls > 0, `budget ${budget}: last week still has Places calls`);
}

// --- fake D1 ---------------------------------------------------------------
type Biz = { id: string; business_name: string; city: string; region: string; category: string; phone: string; phone_norm: string; address: string; company_id: string | null; is_active: number };

function makeFakeD1(opts: { legacyCursor?: number; stalest?: string } = {}) {
  const businesses: Biz[] = [];
  const cursors = new Map<string, number>();
  const reviews = new Set<string>();
  const usage = new Map<string, number>();
  const sqlLog: string[] = [];
  const notifications: string[] = [];
  let fillCursor = 0;
  let filledRows = 0;

  const stmt = (sql: string, args: any[] = []): any => ({
    bind: (...a: any[]) => stmt(sql, a),
    async run() {
      sqlLog.push(sql);
      if (sql.includes("INSERT INTO business_sync_cursors")) cursors.set(args[0], args[1]);
      else if (sql.includes("INSERT INTO notifications_log")) notifications.push(args[1]);
      else if (sql.includes("INSERT INTO business_duplicate_review")) {
        const key = `${args[1]}|${args[2]}|${args[6]}`;
        if (reviews.has(key)) return { meta: { changes: 0 } };
        reviews.add(key);
        return { meta: { changes: 1 } };
      } else if (sql.includes("INSERT INTO local_businesses")) {
        businesses.push({ id: args[0], business_name: args[1], city: args[2], region: args[3], category: args[4], phone: args[5], phone_norm: args[6] ?? "", address: args[7], company_id: args[13], is_active: 1 });
      } else if (sql.includes("UPDATE local_businesses SET\n        phone = CASE")) filledRows++;
      else if (sql.includes("INSERT INTO database_fill_cursor")) fillCursor = args[0];
      return { meta: { changes: 1 } };
    },
    async first() {
      sqlLog.push(sql);
      if (sql.includes("FROM business_sync_cursors WHERE cursor_key")) {
        return cursors.has(args[0]) ? { cursor_position: cursors.get(args[0]) } : null;
      }
      if (sql.includes("FROM business_sync_cursor WHERE id = 1")) {
        return opts.legacyCursor === undefined ? null : { cursor_position: opts.legacyCursor };
      }
      if (sql.includes("HAVING newest <")) return opts.stalest ? { category: opts.stalest } : null;
      if (sql.includes("INSERT INTO places_usage")) {
        const [month, cap] = args;
        const calls = usage.get(month) ?? 0;
        if (calls >= cap) return null;
        usage.set(month, calls + 1);
        return { calls: calls + 1 };
      }
      if (sql.includes("SELECT calls FROM places_usage")) return usage.has(args[0]) ? { calls: usage.get(args[0]) } : null;
      if (sql.includes("FROM database_fill_cursor")) return { cursor_position: fillCursor };
      if (sql.includes("SELECT id FROM local_businesses")) {
        const [category, , , name, city, phoneNorm] = args;
        const hit = businesses.find((b) => b.category === category && ((b.business_name === name && b.city === city) || (phoneNorm && b.phone_norm === phoneNorm)));
        return hit ? { id: hit.id } : null;
      }
      return null;
    },
    async all() {
      sqlLog.push(sql);
      if (sql.includes("WHERE category = ? AND region = ?")) {
        return { results: businesses.filter((b) => b.category === args[0] && b.region === args[1]) };
      }
      if (sql.includes("GROUP BY category, region")) {
        const m = new Map<string, { category: string; region: string; n: number }>();
        for (const b of businesses) {
          const k = `${b.category}|${b.region}`;
          m.set(k, { category: b.category, region: b.region, n: (m.get(k)?.n ?? 0) + 1 });
        }
        return { results: [...m.values()] };
      }
      return { results: [] };
    },
  });
  return { db: { prepare: (sql: string) => stmt(sql) } as any, businesses, cursors, reviews, usage, sqlLog, notifications, filled: () => filledRows };
}

// Overpass answers the first search with: one new shop, one already in the DB, one near-duplicate.
const firstOsm = buildSearchQueue({}).filter((e) => osmSupportsCategory(e.categoryId))[0];
const city = localityHebrewName(firstOsm.locality);
const realFetch = globalThis.fetch;
let overpassCalls = 0;
let placesCalls = 0;
const firstOsmQuery = (body: string) => {
  const q = decodeURIComponent(body.replace(/^data=/, ""));
  return q.includes(`${firstOsm.locality.lat},${firstOsm.locality.lon}`) && q.includes(OSM_CATEGORY_FILTERS[firstOsm.categoryId]);
};
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input);
  if (url.includes("overpass")) {
    overpassCalls++;
    const elements = firstOsmQuery(String(init?.body ?? ""))
      ? [
          { type: "node", id: 1, tags: { name: "קרמיקה חדשה", "addr:street": "רחוב העצמאות", "addr:housenumber": "3" } },
          { type: "node", id: 2, tags: { name: "אמבטיות כהן", "addr:street": "רחוב יפו", "addr:housenumber": "40" } },
          { type: "node", id: 3, tags: { name: "כלי עבודה לוי ובניו", "addr:street": "רחוב הרצל", "addr:housenumber": "12" } },
        ]
      : [];
    return new Response(JSON.stringify({ elements }), { status: 200 });
  }
  if (url.includes("places.googleapis.com")) {
    placesCalls++;
    return new Response(JSON.stringify({ places: [] }), { status: 200 });
  }
  return new Response("", { status: 404 });
}) as typeof fetch;

const realWarn = console.warn;
const warnings: string[] = [];
console.warn = (...args: any[]) => {
  warnings.push(args.map(String).join(" "));
};

try {
  const fake = makeFakeD1({ legacyCursor: 5 });
  const seed = (name: string, address: string): Biz => ({
    id: `seed-${name}`, business_name: name, city, region: firstOsm.locality.regionId, category: firstOsm.categoryId,
    phone: "", phone_norm: "", address, company_id: null, is_active: 1,
  });
  fake.businesses.push(seed("אמבטיות כהן", `רחוב יפו 40 ${city}`), seed("כלי עבודה לוי", `רחוב הרצל 12 ${city}`));

  // 1. No Places key: OSM only, one warning, honest counts.
  const noKey = new DatabaseCrawlerAgent(fake.db, {} as any);
  const run1 = await noKey.runScheduledScan("all");
  assert.deepEqual(run1.warnings, [PLACES_SKIPPED_NO_KEY]);
  assert.equal(warnings.filter((w) => w.includes("GOOGLE_PLACES_API_KEY")).length, 1, "warned once per run");
  assert.ok(run1.statusMessage.includes(PLACES_SKIPPED_NO_KEY));
  assert.equal(run1.scannedRecords, 8, "8 OSM searches, nothing else counted");
  assert.equal(run1.addedRecords, 1);
  assert.equal(run1.updatedRecords, 1, "only the row a search really matched");
  assert.equal(run1.duplicateReviewQueued, 1);
  assert.equal(fake.filled(), 1);
  assert.ok(run1.statusMessage.includes("נוספו 1") && run1.statusMessage.includes("1 נשלחו לבדיקת כפילות"));
  assert.equal(fake.notifications[0], run1.statusMessage);
  assert.ok(!fake.sqlLog.some((q) => q.includes("LIMIT 400")), "no blanket touch of the first 400 rows");
  assert.equal(fake.cursors.get("osm:*|*|*"), 8, "OSM saves its own cursor");
  assert.ok(!fake.cursors.has("places:*|*|*"), "Places cursor untouched without a key");
  assert.equal(placesCalls, 0);

  // 2. Next run continues where OSM stopped.
  const run2 = await noKey.runScheduledScan("all");
  assert.equal(fake.cursors.get("osm:*|*|*"), 16);
  assert.equal(run2.addedRecords, 0);

  // 3. Filtered manual runs progress on their own cursor. The first one searches the same
  // locality again: the new shop is now known and the pending review is not counted twice.
  const sameCell = await noKey.runScheduledScan(firstOsm.categoryId, { regionId: firstOsm.locality.regionId });
  assert.equal(sameCell.addedRecords, 0);
  assert.equal(sameCell.updatedRecords, 2);
  assert.equal(sameCell.duplicateReviewQueued, 0, "already-pending candidate is not re-counted");
  assert.equal(fake.cursors.get(syncCursorKey("osm", { categoryId: firstOsm.categoryId, regionId: firstOsm.locality.regionId })), 8);
  await noKey.runScheduledScan("dentists", { regionId: "north" });
  const dentistsNorth = buildSearchQueue({ categoryId: "dentists", regionId: "north" }).length;
  assert.equal(fake.cursors.get("osm:dentists|north|*"), 8 % dentistsNorth);
  await noKey.runScheduledScan("dentists", { regionId: "north" });
  assert.equal(fake.cursors.get("osm:dentists|north|*"), 16 % dentistsNorth);
  assert.equal(fake.cursors.get("osm:*|*|*"), 16, "global OSM cursor unaffected by filtered runs");

  // 4. With a key: Places starts from the legacy single-row cursor and keeps its own.
  warnings.length = 0;
  const withKey = new DatabaseCrawlerAgent(fake.db, { GOOGLE_PLACES_API_KEY: "test", PLACES_MONTHLY_CAP: "100000" } as any);
  const run4 = await withKey.runScheduledScan("all");
  assert.deepEqual(run4.warnings, []);
  assert.equal(run4.placesAllowance, 50);
  assert.equal(run4.placesCalls, 50);
  assert.equal(placesCalls, 50);
  assert.equal(fake.cursors.get("places:*|*|*"), 55, "legacy position 5 + 50");
  assert.equal(fake.cursors.get("osm:*|*|*"), 24, "OSM keeps its own position");
  assert.equal(run4.scannedRecords, 58);

  // 5. Places respects the paced allowance when the month's budget is short.
  const month = new Date().toISOString().slice(0, 7);
  const tight = makeFakeD1();
  tight.usage.set(month, 880);
  placesCalls = 0;
  const run5 = await new DatabaseCrawlerAgent(tight.db, { GOOGLE_PLACES_API_KEY: "test" } as any).runScheduledScan("all");
  assert.ok((run5.placesCalls ?? 0) <= 20 && (run5.placesCalls ?? 0) === run5.placesAllowance);
  assert.ok(tight.usage.get(month)! <= 900, "cap never exceeded");

  // 6. Fill run without a key: flagged, and OSM advances its own fill cursor.
  warnings.length = 0;
  const fillFake = makeFakeD1();
  const fill1 = await new DatabaseCrawlerAgent(fillFake.db, {} as any).runFillBatch();
  assert.deepEqual(fill1.warnings, [PLACES_SKIPPED_NO_KEY]);
  assert.equal(warnings.filter((w) => w.includes("GOOGLE_PLACES_API_KEY")).length, 1);
  assert.equal(fillFake.cursors.get("fill-osm:*|*|*"), 8);
  await new DatabaseCrawlerAgent(fillFake.db, {} as any).runFillBatch();
  assert.equal(fillFake.cursors.get("fill-osm:*|*|*"), 16);

  // 7. The stalest category gets a small share of the same daily allowance, on its own cursor.
  const key = { GOOGLE_PLACES_API_KEY: "test", PLACES_MONTHLY_CAP: "100000" } as any;
  const stale = makeFakeD1({ stalest: "cnc_machining" });
  const fill7 = await new DatabaseCrawlerAgent(stale.db, key).runFillBatch();
  assert.equal(fill7.refreshedCategory, "cnc_machining");
  assert.equal(stale.cursors.get("places:cnc_machining|*|*"), 5);
  assert.equal(fill7.placesAllowance, 25);
  assert.equal(fill7.placesCalls, 25, "refresh is inside the daily allowance, not on top of it");
  const fresh = makeFakeD1();
  const fill8 = await new DatabaseCrawlerAgent(fresh.db, key).runFillBatch();
  assert.equal(fill8.refreshedCategory, null, "nothing stale: all calls go to the fill");
  assert.equal(fill8.placesCalls, 25);
} finally {
  globalThis.fetch = realFetch;
  console.warn = realWarn;
}

console.log("crawler-agent: ok");
