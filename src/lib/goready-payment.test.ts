import assert from "node:assert/strict";
import { isGoReadyPaymentRow, paymentServiceId } from "./goready-payment.ts";

const HE_NAME = "מגיעים מוכנים 2.0 — דוח מצב לפני דיון";
const goreadyOrder = JSON.stringify({ customId: "goready:1::::v3" });

// Hebrew item name + serviceId goready -> true (by service id).
assert.equal(isGoReadyPaymentRow({ status: "COMPLETED", item_name: HE_NAME, raw_event_json: goreadyOrder }), true);
// Service id alone is enough, even with no item name.
assert.equal(isGoReadyPaymentRow({ status: "COMPLETED", item_name: null, raw_event_json: goreadyOrder }), true);
// Fallback: Hebrew name only (webhook-first rows may lack the order json).
assert.equal(isGoReadyPaymentRow({ status: "COMPLETED", item_name: HE_NAME, raw_event_json: null }), true);
assert.equal(isGoReadyPaymentRow({ status: "COMPLETED", item_name: "GoReady", raw_event_json: null }), true);

// Unrelated payment -> false.
assert.equal(
  isGoReadyPaymentRow({ status: "COMPLETED", item_name: "בדיקת חוזה עבודה", raw_event_json: JSON.stringify({ customId: "contract_check:1::::v3" }) }),
  false,
);
assert.equal(isGoReadyPaymentRow({ status: "COMPLETED", item_name: null, raw_event_json: "not json" }), false);

// Unpaid -> false, even for the right service.
for (const status of ["PENDING", "FAILED"]) {
  assert.equal(isGoReadyPaymentRow({ status, item_name: HE_NAME, raw_event_json: goreadyOrder }), false);
}
assert.equal(isGoReadyPaymentRow(null), false);
assert.equal(paymentServiceId({ raw_event_json: goreadyOrder }), "goready");

// A readable other service id wins over a goready-looking item name.
assert.equal(
  isGoReadyPaymentRow({ status: "COMPLETED", item_name: "מגיעים מוכנים", raw_event_json: JSON.stringify({ customId: "contract_check:1::::v3" }) }),
  false,
);
assert.equal(isGoReadyPaymentRow({ status: "COMPLETED", item_name: "goready", service_id: "contract_check" }), false);

console.log("goready-payment tests passed");
