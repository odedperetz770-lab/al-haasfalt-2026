// One verifier for every path that turns a PayPal capture into an activated
// service (confirm-capture and the webhook). PayPal only proves that *some*
// order was paid; this ties that order to what was bought. The order's
// custom_id is set server-side at create-order (quoteCheckout in worker.ts:
// service:qty:region:coupon:category), so it - not the client-supplied
// serviceRequestId - says which service and price the money is for.

/** Max rounding difference accepted between paid and expected (ILS). */
export const PAYMENT_AMOUNT_TOLERANCE_ILS = 0.05;

export interface CheckoutCustomId {
  serviceId: string;
  quantity: number;
  region: string;
  coupon: string;
  /** One category id, or a comma list (database multi-category). */
  category: string;
  /** Price-list version at create-order (checkout-pricing.ts PRICE_LIST_VERSION); "" = order from before 19.11.2026. */
  priceVersion: string;
}

/** Parses quoteCheckout's custom_id (service:qty:region:coupon:category:priceVersion). Null when absent or malformed. */
export function parseCheckoutCustomId(customId: string | null | undefined): CheckoutCustomId | null {
  const raw = typeof customId === "string" ? customId.trim() : "";
  if (!raw) return null;
  const [serviceId = "", qty = "", region = "", coupon = "", category = "", priceVersion = ""] = raw.split(":");
  if (!/^[a-z0-9_]{2,60}$/.test(serviceId)) return null;
  const quantity = qty === "" ? 1 : Number(qty);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return null;
  if (priceVersion && !/^p\d{8}$/.test(priceVersion)) return null;
  return { serviceId, quantity, region, coupon, category, priceVersion };
}

/**
 * Service-request types whose checkout uses a different catalog id
 * (service-prices.ts). Anything not listed must match one-to-one.
 */
const CATALOG_IDS_BY_REQUEST_TYPE: Readonly<Record<string, readonly string[]>> = {
  before_sign: ["before_you_sign"],
  // Hebrew-only and bilingual are one order flow; cvCustomPaidBilingual()
  // reads the paid option off the order, so either price may pay either request.
  cv_custom: ["cv_custom", "cv_custom_bilingual"],
  cv_custom_bilingual: ["cv_custom", "cv_custom_bilingual"],
  // Legal-tech cases live in lt_cases (id prefix lt_case_), not service_requests.
  legal_tech_case: ["legal_tech_case"],
};

/** The request "type" to match against: lt_case_* ids are legal-tech cases. */
export function requestTypeForPayment(requestId: string | null | undefined, serviceType: string | null | undefined): string | null {
  if (requestId && requestId.startsWith("lt_case_")) return "legal_tech_case";
  return serviceType ? String(serviceType) : null;
}

export function serviceIdMatchesRequestType(serviceId: string, requestType: string): boolean {
  const allowed = CATALOG_IDS_BY_REQUEST_TYPE[requestType] ?? [requestType];
  return allowed.includes(serviceId);
}

export type PaymentMismatchReason =
  | "not_completed"
  | "currency"
  | "missing_custom_id"
  | "service_mismatch"
  | "expected_unknown"
  | "amount_mismatch";

export type PaymentVerdict =
  | { ok: true; paid: number; expected: number }
  | { ok: false; reason: PaymentMismatchReason; paid: number | null; expected: number | null };

export interface CapturedOrderFacts {
  status: string;
  amount?: { currencyCode?: string; value?: string };
  customId?: string;
}

/**
 * Decides whether a captured order may activate anything.
 * - order COMPLETED, currency ILS
 * - custom_id present and (when a request is linked) its service matches the request's type
 * - paid amount equals the server-side expected amount within 0.05
 * `expectedAmountIls` is computed by the caller (it needs D1 prices, coupons,
 * LAUNCH_TEST_PRICE_ILS, or a request's own expected amount); null = unknown = reject.
 */
export function verifyCapturedPayment(input: {
  order: CapturedOrderFacts;
  requestType: string | null;
  expectedAmountIls: number | null;
}): PaymentVerdict {
  const { order, requestType, expectedAmountIls } = input;
  const paidRaw = Number(order.amount?.value);
  const paid = Number.isFinite(paidRaw) ? paidRaw : null;
  const expected = expectedAmountIls != null && Number.isFinite(expectedAmountIls) ? expectedAmountIls : null;
  const fail = (reason: PaymentMismatchReason): PaymentVerdict => ({ ok: false, reason, paid, expected });

  if (order.status !== "COMPLETED") return fail("not_completed");
  if ((order.amount?.currencyCode ?? "").toUpperCase() !== "ILS") return fail("currency");
  const custom = parseCheckoutCustomId(order.customId);
  if (!custom) return fail("missing_custom_id");
  if (requestType && !serviceIdMatchesRequestType(custom.serviceId, requestType)) return fail("service_mismatch");
  if (expected == null) return fail("expected_unknown");
  if (paid == null || Math.abs(paid - expected) > PAYMENT_AMOUNT_TOLERANCE_ILS) return fail("amount_mismatch");
  return { ok: true, paid, expected };
}

/** Hebrew line for the ops alert. */
export function paymentMismatchReasonHe(reason: PaymentMismatchReason): string {
  switch (reason) {
    case "not_completed":
      return "ההזמנה לא במצב COMPLETED ב-PayPal.";
    case "currency":
      return "המטבע אינו ILS.";
    case "missing_custom_id":
      return "להזמנה אין מזהה שירות (custom_id) מהשרת.";
    case "service_mismatch":
      return "השירות שנקנה בפועל אינו השירות של התיק.";
    case "expected_unknown":
      return "לא ניתן לחשב את הסכום הצפוי להזמנה.";
    case "amount_mismatch":
      return "הסכום שנגבה אינו תואם לסכום הצפוי.";
  }
}

export interface ExistingPaymentRow {
  status: string;
  service_request_id: string | null;
  verification_source?: string | null;
}

export type CaptureReplayState = "fresh" | "already_processed" | "bound_to_other_request";

/**
 * Idempotency for confirm-capture: a COMPLETED row that confirm-capture
 * already handled (it carries the request id, or was written by
 * confirm-capture itself) must not re-run grants, emails or match payments.
 * A paid order already tied to one request can never activate another.
 * A row the webhook wrote alone (no request id) is still "fresh": the
 * customer's confirm call is what links and activates the request.
 */
export function captureReplayState(existing: ExistingPaymentRow | null, linkedRequestId: string | null): CaptureReplayState {
  if (!existing || existing.status !== "COMPLETED") return "fresh";
  if (existing.service_request_id) {
    if (linkedRequestId && linkedRequestId !== existing.service_request_id) return "bound_to_other_request";
    return "already_processed";
  }
  return existing.verification_source === "order_capture_confirm" ? "already_processed" : "fresh";
}

/**
 * The payment test bypass and 100%-coupon unlock skip PayPal entirely, so
 * they are only allowed on a VERIFIED sandbox: resolvePayPalMode authenticated
 * real credentials against the sandbox. Live, a mode that could not be
 * resolved, and "no PayPal configured" are all refused (fail closed): a
 * missing or mis-set binding must never unlock paid services.
 */
export type PayPalModeForBypass = "live" | "sandbox" | "unconfigured" | "unknown";

/** Production hostnames where test-bypass and 100% free coupons are unconditionally forbidden. */
export function isProductionBypassHost(urlOrHost: string | undefined): boolean {
  if (!urlOrHost) return false;
  let host = urlOrHost.trim().toLowerCase();
  if (host.includes("://")) {
    try {
      host = new URL(host).hostname.toLowerCase();
    } catch {
      return true; // fail closed on malformed URL
    }
  }
  return host === "al-haasfalt.com" || host === "www.al-haasfalt.com" || host.endsWith(".workers.dev");
}

export function paymentBypassAllowed(mode: PayPalModeForBypass, requestUrl?: string): boolean {
  if (requestUrl && isProductionBypassHost(requestUrl)) return false;
  return mode === "sandbox";
}
