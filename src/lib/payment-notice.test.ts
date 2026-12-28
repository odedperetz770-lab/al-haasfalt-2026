import {
  buildBookkeeperPaymentNotice,
  bookkeeperNoticeKey,
  formatIsraelDateTime,
  shouldNotifyBookkeeper,
  INVOICE_ISSUED_TEXT,
  INVOICE_MANUAL_TEXT,
} from "./payment-notice.ts";
import { OPS_PAYMENT_RECIPIENTS, SHELLY_GMAIL } from "./ops-contacts.ts";

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(`payment-notice: ${msg}`);
}

// Guard: only real money.
assert(shouldNotifyBookkeeper({ channel: "paypal", status: "COMPLETED", amount: "5.00", orderRef: "ORD12345" }), "paypal capture notifies");
assert(shouldNotifyBookkeeper({ channel: "bit", status: "COMPLETED", amount: 49, orderRef: "bit-1" }), "confirmed bit notifies");
assert(!shouldNotifyBookkeeper({ channel: "test_bypass", status: "COMPLETED", amount: "5", orderRef: "ORD1" }), "test bypass never notifies");
assert(!shouldNotifyBookkeeper({ channel: "free", status: "COMPLETED", amount: "0", orderRef: "ORD1" }), "free join never notifies");
assert(!shouldNotifyBookkeeper({ channel: "paypal", status: "COMPLETED", amount: "5", orderRef: "test-bypass-abc" }), "bypass ref never notifies");
assert(!shouldNotifyBookkeeper({ channel: "paypal", status: "FAILED", amount: "5", orderRef: "ORD1" }), "failed capture never notifies");
assert(!shouldNotifyBookkeeper({ channel: "paypal", status: "COMPLETED", amount: "0", orderRef: "ORD1" }), "zero amount never notifies");
assert(!shouldNotifyBookkeeper({ channel: "paypal", status: "COMPLETED", amount: "unknown", orderRef: "ORD1" }), "unknown amount never notifies");

assert(bookkeeperNoticeKey("ORD1") === "shelly_paid:ORD1", "dedupe key per order");
assert(OPS_PAYMENT_RECIPIENTS.includes(SHELLY_GMAIL), "payment recipients include the bookkeeper");

// Israel time (winter UTC+2, summer UTC+3).
assert(formatIsraelDateTime(new Date("2026-11-27T12:05:00Z")) === "27.11.2026 14:05", "winter time");
assert(formatIsraelDateTime(new Date("2026-07-01T21:30:00Z")) === "02.07.2026 00:30", "summer midnight rollover");

const notice = buildBookkeeperPaymentNotice({
  amount: "5.00",
  currency: "ILS",
  serviceName: "תביעות קטנות <b>",
  orderRef: "ORD12345",
  captureId: "CAP999",
  customerName: "דנה כהן",
  customerEmail: "dana@example.com",
  paidAt: new Date("2026-11-27T12:05:00Z"),
  invoice: "issued",
  caseRef: "sr-1",
});
for (const need of ["5.00", "ILS", "ORD12345", "CAP999", "דנה כהן", "dana@example.com", "27.11.2026 14:05", INVOICE_ISSUED_TEXT, "sr-1"]) {
  assert(notice.html.includes(need), `notice contains ${need}`);
}
assert(notice.subject.includes("5.00 ₪"), "subject has amount");
assert(!notice.html.includes("<b>"), "service name is escaped");
assert(!notice.html.includes(INVOICE_MANUAL_TEXT), "issued notice has no manual text");

const manual = buildBookkeeperPaymentNotice({
  amount: 49, currency: "ILS", serviceName: "x", orderRef: "O", paidAt: new Date(), invoice: "manual", note: "הלקוח סגר את הדף",
});
assert(manual.html.includes(INVOICE_MANUAL_TEXT), "manual invoice text");
assert(manual.html.includes("הלקוח סגר את הדף"), "note shown");

{
  const n = buildBookkeeperPaymentNotice({ amount: "29.00", currency: "ILS", serviceName: "בצומת החלטות", orderRef: "5AC64556VK5608923", captureId: "I4U-1", paidAt: new Date(), invoice: "invoice4u" });
  assert(!n.subject.includes("להפקת חשבונית") && !n.html.includes("Morning") && !n.html.includes("PayPal"), "an Invoice4U payment must not ask for a second document");
  assert(n.html.includes("לא להפיק מסמך נוסף"), "an Invoice4U payment says the document exists");
}
console.log("payment-notice tests passed");
