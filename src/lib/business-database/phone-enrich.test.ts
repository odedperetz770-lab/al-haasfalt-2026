import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { DatabaseCrawlerAgent } from "./crawler-agent.ts";

/** Minimal D1 surface over node:sqlite. */
function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  const prepare = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      bind(...values: unknown[]) {
        args = values;
        return stmt;
      },
      async run() {
        sqlite.prepare(sql).run(...(args as any[]));
        return { success: true };
      },
      async first<T>() {
        return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null;
      },
      async all<T>() {
        return { results: sqlite.prepare(sql).all(...(args as any[])) as T[] };
      },
    };
    return stmt;
  };
  return { db: { prepare } as any, sqlite };
}

const { db, sqlite } = fakeD1();
sqlite.exec(`
  CREATE TABLE local_businesses (id TEXT PRIMARY KEY, business_name TEXT, city TEXT, address TEXT, phone TEXT,
    phone_norm TEXT, website TEXT, is_active INTEGER DEFAULT 1, created_at TEXT);
  CREATE TABLE places_usage (month TEXT PRIMARY KEY, calls INTEGER NOT NULL DEFAULT 0);
  INSERT INTO local_businesses (id, business_name, city, created_at) VALUES
    ('a', 'קרמיקה הצפון', 'חיפה', '2026-01-01'),
    ('b', 'מסגריית אבי', 'עכו', '2026-01-02');
  INSERT INTO local_businesses (id, business_name, city, phone, created_at) VALUES ('c', 'יש טלפון', 'חיפה', '04-1111111', '2026-01-03');
`);

const realFetch = globalThis.fetch;
const queries: string[] = [];
globalThis.fetch = (async (_url: any, init?: any) => {
  const q = JSON.parse(init.body).textQuery as string;
  queries.push(q);
  const places = q.includes("קרמיקה הצפון")
    ? [{ id: "p1", displayName: { text: "קרמיקה הצפון" }, formattedAddress: "דרך העצמאות 10, חיפה", internationalPhoneNumber: "+972 4-123-4567", websiteUri: "https://example.co.il" }]
    : [{ id: "p2", displayName: { text: "פיצה דומינו" }, formattedAddress: "עכו", internationalPhoneNumber: "+972 4-999-9999" }];
  return new Response(JSON.stringify({ places }), { status: 200 });
}) as typeof fetch;

const agent = new DatabaseCrawlerAgent(db, { GOOGLE_PLACES_API_KEY: "k", PLACES_MONTHLY_CAP: "100000" } as any);
const run1 = await agent.runPhoneEnrichBatch();
assert.equal(run1.checked, 2, "only rows without a phone are looked up");
assert.equal(run1.filled, 1, "a different business name is never used");
assert.deepEqual(queries.sort(), ["מסגריית אבי עכו", "קרמיקה הצפון חיפה"]);

const a = sqlite.prepare(`SELECT phone, phone_norm, website, address, phone_lookup_at FROM local_businesses WHERE id = 'a'`).get() as any;
assert.equal(a.phone, "+972 4-123-4567");
assert.equal(a.phone_norm, "041234567");
assert.equal(a.website, "https://example.co.il");
assert.ok(a.phone_lookup_at);
const b = sqlite.prepare(`SELECT phone, phone_lookup_at FROM local_businesses WHERE id = 'b'`).get() as any;
assert.equal(b.phone, null, "no phone written on a mismatch");
assert.ok(b.phone_lookup_at, "mismatches are not retried");

const run2 = await agent.runPhoneEnrichBatch();
assert.equal(run2.checked, 0, "each row is tried once");
assert.equal((sqlite.prepare(`SELECT calls FROM places_usage`).get() as any).calls, 2, "lookups count against the monthly cap");

const noKey = await new DatabaseCrawlerAgent(db, {} as any).runPhoneEnrichBatch();
assert.equal(noKey.checked, 0);

globalThis.fetch = realFetch;
console.log("phone-enrich: ok");
