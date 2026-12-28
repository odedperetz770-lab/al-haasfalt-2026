import { jaroWinkler, fuzzyBusinessSimilarity, FUZZY_DUPLICATE_THRESHOLD } from "./business-database/deduplication.ts";
import { signQuickApprovePath, verifyQuickApprove, isQuickApprovable, QUICK_APPROVE_TTL_MS } from "./quick-approve.ts";
import { buildMorningDocumentBody, morningConfigured } from "./tax-invoice.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// Jaro-Winkler: textbook value, identity, disjoint.
assert(Math.abs(jaroWinkler("MARTHA", "MARHTA") - 0.961) < 0.001, `MARTHA/MARHTA ${jaroWinkler("MARTHA", "MARHTA")}`);
assert(jaroWinkler("טמבור", "טמבור") === 1, "identical = 1");
assert(jaroWinkler("abc", "xyz") === 0, "disjoint = 0");

// Same shop, spelling drift -> review queue; different shops stay separate.
const drift = fuzzyBusinessSimilarity(
  { name: "חומרי בניין כהן בע\"מ", address: "הרצל 12 חדרה" },
  { name: "חומרי בנין כהן", address: "הרצל 12, חדרה" },
);
assert(drift >= FUZZY_DUPLICATE_THRESHOLD, `drift should be flagged, got ${drift}`);
const different = fuzzyBusinessSimilarity({ name: "מוסך השרון" }, { name: "טמבוריית הגליל" });
assert(different < FUZZY_DUPLICATE_THRESHOLD, `different shops should not be flagged, got ${different}`);

// One-tap approve links: valid, tamper-proof, bound to the request, expiring.
const secret = "test-admin-secret";
const id = "11111111-2222-3333-4444-555555555555";
const now = Date.parse("2026-10-01T09:00:00Z");
const path = await signQuickApprovePath(secret, id, now);
const [, , , pid, exp, sig] = path.split("/");
assert(pid === id, "path carries the request id");
assert((await verifyQuickApprove(secret, id, exp, sig, now)) === "ok", "fresh link ok");
assert((await verifyQuickApprove(secret, "99999999-2222-3333-4444-555555555555", exp, sig, now)) === "invalid", "can't retarget");
assert((await verifyQuickApprove("other-secret", id, exp, sig, now)) === "invalid", "wrong secret");
assert((await verifyQuickApprove(secret, id, String(Number(exp) + 1), sig, now)) === "invalid", "can't extend expiry");
assert((await verifyQuickApprove(secret, id, exp, sig, now + QUICK_APPROVE_TTL_MS + 1)) === "expired", "expires");
assert((await verifyQuickApprove("", id, exp, sig, now)) === "invalid", "no secret, no approvals");
assert(isQuickApprovable("driver_shield") && !isQuickApprovable("cv_polish"), "approvable types");

// Morning invoice body: tax invoice-receipt, VAT-inclusive 5 ILS, PayPal payment line.
const body = buildMorningDocumentBody({
  paypalOrderId: "ORDER1",
  customerName: "יוסי",
  customerEmail: "y@example.com",
  description: "מגן נהג",
  amountIls: 5,
  paidOn: new Date("2026-10-01T09:00:00Z"),
}) as { type: number; income: { price: number; vatType: number }[]; payment: { price: number; date: string }[]; client: { emails: string[] } };
assert(body.type === 320, "חשבונית מס קבלה");
assert(body.income[0].price === 5 && body.income[0].vatType === 1, "5 ILS, final price");
assert(body.payment[0].price === 5 && body.payment[0].date === "2026-10-01", "payment line");
assert(body.client.emails[0] === "y@example.com", "emailed to customer");
assert(!morningConfigured({}), "off without keys");
