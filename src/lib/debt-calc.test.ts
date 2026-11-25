import assert from "node:assert/strict";
import { computeDebt, RATE_SOURCES } from "./debt-calc.ts";

// Principal only.
const flat = computeDebt({ principal: 10_000, dueDate: "2026-01-01", calcDate: "2026-03-02", payments: [], sourceId: "none", ratePct: 0 });
assert.equal(flat.daysLate, 60);
assert.equal(flat.interest, 0);
assert.equal(flat.total, 10_000);
assert.match(flat.basis, /קרן בלבד/);

// 10% a year for 365 days on 10,000 = 1,000.
const year = computeDebt({ principal: 10_000, dueDate: "2025-01-01", calcDate: "2026-01-01", payments: [], sourceId: "contract", ratePct: 10 });
assert.equal(year.daysLate, 365);
assert.equal(year.interest, 1000);
assert.equal(year.total, 11_000);
assert.match(year.basis, /10% לשנה/);

// A payment goes to accrued interest first, then principal.
const part = computeDebt({
  principal: 10_000, dueDate: "2025-01-01", calcDate: "2026-01-01",
  payments: [{ date: "2025-07-02", amount: 3_000 }], sourceId: "contract", ratePct: 10,
});
// 182 days of interest before the payment = 498.63; the rest (2,501.37) reduces principal.
assert.equal(part.paid, 3000);
assert.equal(part.balancePrincipal, 7498.63);
assert.ok(part.total < year.total - 3000 + 1, "paying early lowers later interest");
assert.ok(part.total > 7498.63);

// Payment before the due date reduces the principal directly.
const early = computeDebt({ principal: 5_000, dueDate: "2026-02-01", calcDate: "2026-02-01", payments: [{ date: "2026-01-15", amount: 1_000 }], sourceId: "none", ratePct: 0 });
assert.equal(early.total, 4000);

// Errors, never a crash.
assert.ok(computeDebt({ principal: 0, dueDate: "", calcDate: "2026-01-01", payments: [], sourceId: "contract", ratePct: 200 }).errors.length >= 3);
assert.ok(computeDebt({ principal: 100, dueDate: "2026-02-01", calcDate: "2026-01-01", payments: [], sourceId: "none", ratePct: 0 }).errors.length === 1);

// Pluggable: every source states its basis.
for (const s of Object.values(RATE_SOURCES)) assert.ok(s.basis({ ratePct: 5 }).length > 10, s.id);
console.log("debt-calc ok");
