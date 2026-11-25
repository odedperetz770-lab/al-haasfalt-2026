import { DatabaseSync } from "node:sqlite";
import { PRICES } from "../config/prices.ts";
import { getFlatPrice, setFlatPrice, listServicePrices, listListPrices, upsertServicePrice, getServicePriceIls } from "./service-prices.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

/** D1 surface over node:sqlite: prepare/bind/run/all, enough for service-prices.ts. */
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
      async all<T>() {
        return { results: sqlite.prepare(sql).all(...(args as any[])) as T[] };
      },
    };
    return stmt;
  };
  return { prepare } as any;
}

const db = fakeD1();
const env5 = { LAUNCH_TEST_PRICE_ILS: "5" };

// The 5 ₪ flat price is retired (19.11.2026): the env var no longer starts it and the admin switch cannot turn it on.
let flat = await getFlatPrice(db, env5);
assert(flat.amount === null && flat.source === "none", "env var does not set a flat price");
assert((await getServicePriceIls(db, "cv_polish", flat.amount)) === PRICES.cv_polish, "own list price charged");
let flatThrew = false;
try { await setFlatPrice(db, true, 9); } catch { flatThrew = true; }
assert(flatThrew, "turning a flat price on is refused");
await setFlatPrice(db, false, 0);
flat = await getFlatPrice(db, env5);
assert(flat.amount === null, "still no flat price after the admin off switch");

// Admin changes one service's own price.
await upsertServicePrice(db, "cv_polish", 79);
assert((await getServicePriceIls(db, "cv_polish", flat.amount)) === 79, "edited list price is charged");
assert((await getServicePriceIls(db, "driver_shield", flat.amount)) === PRICES.driver_shield, "other services keep their own price");
await upsertServicePrice(db, "driver_shield", 120, false);
const list = new Map((await listListPrices(db)).map((p) => [p.serviceId, p]));
assert(list.get("cv_polish")?.amountIls === 79, "list price is stored");
assert(list.get("driver_shield")?.followsFlat === false, "opt-out is stored");
const charged = new Map((await listServicePrices(db, flat.amount)).map((p) => [p.serviceId, p.amountIls]));
assert(charged.get("driver_shield") === 120, "charged price is the stored one");

// Bad input is refused.
let threw = false;
try { await setFlatPrice(db, true, 0); } catch { threw = true; }
assert(threw, "flat price 0 refused");
threw = false;
try { await upsertServicePrice(db, "no_such_service", 10); } catch { threw = true; }
assert(threw, "unknown service refused");

console.log("service-prices-admin: ok");
