/** Server-only first-party test unlock for Oded's own payment gates.
 * The expected code lives only in PAYMENT_TEST_BYPASS_CODE (Worker secret).
 * No in-repo fallback: with live PayPal, a code committed to a public repo
 * would unlock every paid service for free. Unset secret = bypass disabled.
 * Never import this module from Astro pages or client scripts. */

const REQUEST_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function expectedPaymentTestBypassCode(env: { PAYMENT_TEST_BYPASS_CODE?: string }): string {
  const fromEnv = typeof env.PAYMENT_TEST_BYPASS_CODE === "string" ? env.PAYMENT_TEST_BYPASS_CODE.trim() : "";
  return fromEnv;
}

export function isServiceRequestId(value: string): boolean {
  return REQUEST_ID_RE.test(value);
}

/** Length-padded XOR compare so wrong-length guesses don't short-circuit as obviously. */
export function submittedCodeMatches(submitted: string, expected: string): boolean {
  const max = Math.max(submitted.length, expected.length, 1);
  let diff = submitted.length ^ expected.length;
  for (let i = 0; i < max; i++) {
    diff |= (submitted.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  }
  return diff === 0;
}
