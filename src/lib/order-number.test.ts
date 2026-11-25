import assert from "node:assert/strict";
import { generateOrderNo, isOrderNo, ensureOrderNo } from "./order-number.ts";

const seen = new Set<string>();
for (let i = 0; i < 10000; i++) {
  const n = generateOrderNo();
  assert.ok(isOrderNo(n), n);
  seen.add(n);
}
assert.ok(seen.size > 9900, "random, rarely repeating");
const sorted = [...seen].slice(0, 50);
assert.notDeepEqual(sorted, [...sorted].sort(), "not sequential");

// Collision: the first candidate hits the unique index, the second is stored.
let stored: string | null = null;
let calls = 0;
const db: any = {
  prepare: (sql: string) => ({
    bind: (...args: any[]) => ({
      first: async () => ({ order_no: stored }),
      run: async () => {
        calls++;
        if (calls === 1) throw new Error("UNIQUE constraint failed: service_requests.order_no");
        stored = args[0];
        return { meta: { changes: 1 } };
      },
    }),
  }),
};
const no = await ensureOrderNo(db, "x");
assert.ok(no && isOrderNo(no) && no === stored, "retries after a collision");
assert.equal(await ensureOrderNo(db, "x"), stored, "stable once assigned");
console.log("order-number ok");
