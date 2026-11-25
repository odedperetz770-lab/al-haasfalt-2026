import {
  parseCheckoutCustomId,
  requestTypeForPayment,
  serviceIdMatchesRequestType,
  verifyCapturedPayment,
  captureReplayState,
  paymentBypassAllowed,
} from "./payment-verify.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// custom_id = service:qty:region:coupon:category (quoteCheckout).
const full = parseCheckoutCustomId("database_access:2:north:SAVE10:ceramics_sanitary");
assert(full?.serviceId === "database_access" && full.quantity === 2 && full.region === "north" && full.coupon === "SAVE10" && full.category === "ceramics_sanitary", "full custom id parsed");
const short = parseCheckoutCustomId("cv_polish:1");
assert(short?.serviceId === "cv_polish" && short.quantity === 1 && short.coupon === "", "trimmed custom id parsed");
assert(parseCheckoutCustomId("") === null, "empty → null");
assert(parseCheckoutCustomId(undefined) === null, "missing → null");
assert(parseCheckoutCustomId("cv_polish:0") === null, "quantity 0 rejected");
assert(parseCheckoutCustomId("cv_polish:abc") === null, "garbage quantity rejected");
assert(parseCheckoutCustomId("<script>:1") === null, "garbage service rejected");

// Request type → catalog id.
assert(serviceIdMatchesRequestType("interview_prep", "interview_prep"), "identity mapping");
assert(serviceIdMatchesRequestType("before_you_sign", "before_sign"), "before_sign pays as before_you_sign");
assert(!serviceIdMatchesRequestType("before_sign", "interview_prep"), "unrelated service rejected");
assert(serviceIdMatchesRequestType("cv_custom", "cv_custom_bilingual"), "cv_custom family both ways");
assert(!serviceIdMatchesRequestType("cv_polish", "cv_executive"), "cv_polish order cannot pay an executive request");
assert(requestTypeForPayment("lt_case_abc", null) === "legal_tech_case", "legal-tech case ids");
assert(requestTypeForPayment("uuid", "goready") === "goready", "service request type");
assert(requestTypeForPayment(null, null) === null, "no request");

const ok = { status: "COMPLETED", amount: { currencyCode: "ILS", value: "65.00" }, customId: "cv_polish:1" };

// Happy path.
const good = verifyCapturedPayment({ order: ok, requestType: "cv_polish", expectedAmountIls: 65 });
assert(good.ok, "matching order passes");
assert(verifyCapturedPayment({ order: { ...ok, amount: { currencyCode: "ILS", value: "65.04" } }, requestType: "cv_polish", expectedAmountIls: 65 }).ok, "within 0.05 tolerance");
assert(verifyCapturedPayment({ order: ok, requestType: null, expectedAmountIls: 65 }).ok, "no linked request: amount-only check");

function reason(v: ReturnType<typeof verifyCapturedPayment>): string {
  return v.ok ? "ok" : v.reason;
}

// The attack: pay for a cheap service, claim a pricier request.
assert(reason(verifyCapturedPayment({ order: { ...ok, amount: { currencyCode: "ILS", value: "39" }, customId: "cv_custom:1" }, requestType: "interview_prep", expectedAmountIls: 39 })) === "service_mismatch", "cheap order cannot activate a pricier request");
assert(reason(verifyCapturedPayment({ order: { ...ok, status: "APPROVED" }, requestType: "cv_polish", expectedAmountIls: 65 })) === "not_completed", "approved-only order rejected");
assert(reason(verifyCapturedPayment({ order: { ...ok, amount: { currencyCode: "USD", value: "65" } }, requestType: "cv_polish", expectedAmountIls: 65 })) === "currency", "non-ILS rejected");
assert(reason(verifyCapturedPayment({ order: { ...ok, customId: undefined }, requestType: "cv_polish", expectedAmountIls: 65 })) === "missing_custom_id", "order without custom_id rejected");
assert(reason(verifyCapturedPayment({ order: ok, requestType: "cv_polish", expectedAmountIls: null })) === "expected_unknown", "unknown expected amount fails closed");
assert(reason(verifyCapturedPayment({ order: { ...ok, amount: { currencyCode: "ILS", value: "64.90" } }, requestType: "cv_polish", expectedAmountIls: 65 })) === "amount_mismatch", "underpaid beyond tolerance");
assert(reason(verifyCapturedPayment({ order: { ...ok, amount: { currencyCode: "ILS", value: "nope" } }, requestType: "cv_polish", expectedAmountIls: 65 })) === "amount_mismatch", "non-numeric amount");
assert(reason(verifyCapturedPayment({ order: { ...ok, amount: undefined }, requestType: "cv_polish", expectedAmountIls: 65 })) === "currency", "missing capture amount");

// Idempotency / replay.
assert(captureReplayState(null, "sr-1") === "fresh", "no row → fresh");
assert(captureReplayState({ status: "FAILED", service_request_id: "sr-1" }, "sr-1") === "fresh", "failed row → fresh");
assert(captureReplayState({ status: "COMPLETED", service_request_id: "sr-1", verification_source: "order_capture_confirm" }, "sr-1") === "already_processed", "same request twice → already processed");
assert(captureReplayState({ status: "COMPLETED", service_request_id: "sr-1" }, null) === "already_processed", "repeat without request id → already processed");
assert(captureReplayState({ status: "COMPLETED", service_request_id: "sr-1" }, "sr-2") === "bound_to_other_request", "paid order cannot be replayed onto another request");
assert(captureReplayState({ status: "COMPLETED", service_request_id: null, verification_source: "webhook" }, "sr-1") === "fresh", "webhook-only row still needs the confirm activation");
assert(captureReplayState({ status: "COMPLETED", service_request_id: null, verification_source: "order_capture_confirm" }, null) === "already_processed", "no-request purchase confirmed twice");

// Bypass gate.
assert(!paymentBypassAllowed("live"), "never with live PayPal");
assert(!paymentBypassAllowed("unknown"), "fails closed when the mode can't be resolved");
assert(paymentBypassAllowed("sandbox"), "sandbox ok");
assert(!paymentBypassAllowed("unconfigured"), "no PayPal configured is refused (fail closed)");

console.log("payment-verify: ok");
