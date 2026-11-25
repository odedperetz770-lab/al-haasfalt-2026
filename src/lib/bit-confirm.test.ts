import assert from "node:assert/strict";
import { bitPaymentRef, parseBitAmount, renderBitConfirmPage, waNumber } from "./bit-confirm.ts";

assert.equal(bitPaymentRef("abc"), "BIT-abc");

// Only a positive number Oded typed counts; nothing is guessed.
assert.equal(parseBitAmount("5"), 5);
assert.equal(parseBitAmount("5.00 ₪"), 5);
assert.equal(parseBitAmount("12,5"), 12.5);
assert.equal(parseBitAmount(""), null);
assert.equal(parseBitAmount("0"), null);
assert.equal(parseBitAmount("abc"), null);
assert.equal(parseBitAmount("-5"), null);

assert.equal(waNumber("052-111-2233"), "972521112233");
assert.equal(waNumber("+972 52 111 2233"), "972521112233");

// The page never pre-fills an amount and always requires the explicit confirmation tick.
const html = renderBitConfirmPage({
  q: "",
  rows: [{ kind: "sr", id: "r1", orderNo: "AS-1", name: "דנה", phone: "0501234567", email: "", service: "קורות חיים", status: "AWAITING_PAYMENT", createdAt: "2026-10-17T10:00:00Z" }],
});
assert.match(html, /name="confirm" value="1" required/);
assert.match(html, /name="amount"[^>]*required/);
assert.doesNotMatch(html, /name="amount"[^>]*value=/);
assert.match(html, /value="sr:r1"/);

console.log("bit-confirm tests passed");
