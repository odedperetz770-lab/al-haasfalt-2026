import assert from "node:assert/strict";
import { groupDuplicates, normalizePhone, type DedupRow } from "./dedup-groups.ts";

const row = (id: string, category: string, phone: string, extra: Partial<DedupRow> = {}): DedupRow => ({
  id, category, company_id: null, phone_norm: normalizePhone(phone), is_verified: 0, quality_score: 0.8, created_at: "2026-01-01", filled: 1, ...extra,
});

assert.equal(normalizePhone("+972 4-123-4567"), "041234567");
assert.equal(normalizePhone("04-1234567"), "041234567");
assert.equal(normalizePhone("123"), "");

// Same phone in the same category -> one group, best row first.
const groups = groupDuplicates([
  row("a", "ceramics_sanitary", "04-1234567"),
  row("b", "ceramics_sanitary", "+972 4 123 4567", { quality_score: 0.95 }),
  row("c", "claddings", "04-1234567"), // same business, other category: allowed
  row("d", "ceramics_sanitary", "04-7654321"),
]);
assert.equal(groups.length, 1);
assert.deepEqual(groups[0].map((r) => r.id), ["b", "a"]);

// Linked through ח.פ and phone transitively.
const chain = groupDuplicates([
  row("x", "cnc_machining", "03-1111112", { company_id: "515000001" }),
  row("y", "cnc_machining", "03-2222223", { company_id: "515000001" }),
  row("z", "cnc_machining", "03-2222223"),
]);
assert.equal(chain.length, 1);
assert.equal(chain[0].length, 3);

console.log("crawler-dedup: ok");
