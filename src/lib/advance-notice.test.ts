import assert from "node:assert/strict";
import { advanceNoticeFrom, advanceNoticeTable, type NoticeTable } from "./advance-notice.ts";
import { LEGAL_FACTS, type LegalFact } from "./legal-facts.ts";
import { noticePeriod } from "../data/document-formats.ts";

// Verified on 3.12.2026 (Oded); the copies below also test the unverified and broken cases.
assert.ok(advanceNoticeTable(), "the live fact is verified");

const raw = LEGAL_FACTS.find((f) => f.id === "advance-notice-table")!;
assert.ok(raw.value, "the table value is stored");
const verified: LegalFact[] = [{ ...raw, verified: true }];
const table = advanceNoticeTable(verified) as NoticeTable;
assert.ok(table, "verified copy gives the table");

for (const kind of ["salary", "wage"] as const) {
  for (let m = 0; m <= 48; m++) {
    assert.deepEqual(advanceNoticeFrom(table, kind, m), noticePeriod(kind, m), `${kind} ${m}`);
  }
}

// A bad shape is rejected.
assert.equal(advanceNoticeTable([{ ...raw, verified: true, value: { salary: [], wage: [] } }]), null);
assert.equal(advanceNoticeTable([{ ...raw, verified: true, value: { salary: [{ from: "0" }], wage: [] } }]), null);
assert.equal(advanceNoticeTable([{ ...raw, verified: true, value: null }]), null);

console.log("advance-notice tests ok");
