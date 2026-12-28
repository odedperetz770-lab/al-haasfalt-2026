/**
 * Payment notice for the bookkeeper (Oded, 27.11.2026): every successful REAL payment emails Shelly
 * at once so she can issue the customer invoice. Pure helpers only; the worker sends and de-duplicates.
 */

export type PaymentNoticeChannel = "paypal" | "bit" | "test_bypass" | "free";
/** "invoice4u": the clearing company already issued the document, so it must not be issued again. */
export type InvoiceNoticeStatus = "issued" | "manual" | "invoice4u";

export interface PaymentNoticeInput {
  amount: string | number | null | undefined;
  currency: string | null | undefined;
  serviceName: string;
  /** PayPal order id, or the Bit reference. */
  orderRef: string;
  captureId?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  paidAt: Date;
  invoice: InvoiceNoticeStatus;
  channel?: PaymentNoticeChannel;
  /** Case / request id, when the site knows it. */
  caseRef?: string | null;
  /** Extra line (for example "the customer closed the page"); escaped here. */
  note?: string | null;
}

export const INVOICE_ISSUED_TEXT = "חשבונית הופקה אוטומטית";
export const INVOICE_MANUAL_TEXT = "לא הופקה – נדרשת הפקה ידנית";
export const INVOICE_I4U_TEXT = "הופק ונשלח ללקוח מ-Invoice4U. לא להפיק מסמך נוסף";

export function escapeNoticeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Date and time as Israel sees it, for example "27.11.2026 14:05". */
export function formatIsraelDateTime(date: Date): string {
  const parts = new Intl.DateTimeFormat("he-IL", {
    timeZone: "Asia/Jerusalem",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("day")}.${get("month")}.${get("year")} ${hour}:${get("minute")}`;
}

/**
 * True only for money that really arrived: a PayPal capture or a Bit payment the admin confirmed.
 * The test bypass, the free launch join, a zero amount and test-bypass references never email the bookkeeper.
 */
export function shouldNotifyBookkeeper(args: {
  channel: PaymentNoticeChannel;
  status: string;
  amount: string | number | null | undefined;
  orderRef: string;
}): boolean {
  if (args.channel !== "paypal" && args.channel !== "bit") return false;
  if (args.status !== "COMPLETED") return false;
  if (!args.orderRef || args.orderRef.startsWith("test-bypass-")) return false;
  const amount = Number(args.amount);
  return Number.isFinite(amount) && amount > 0;
}

/** Key that makes the notice once per capture (webhook, confirm-capture and the return page share it). */
export function bookkeeperNoticeKey(orderRef: string): string {
  return `shelly_paid:${orderRef}`;
}

export function buildBookkeeperPaymentNotice(input: PaymentNoticeInput): { subject: string; html: string } {
  const amount = input.amount == null || input.amount === "" ? "?" : String(input.amount);
  const currency = input.currency && input.currency !== "unknown" ? input.currency : "ILS";
  const symbol = currency === "ILS" ? "₪" : currency;
  const e = escapeNoticeHtml;
  const i4u = input.invoice === "invoice4u";
  const card = Boolean(input.captureId?.startsWith("I4U-"));
  const invoiceText = i4u ? INVOICE_I4U_TEXT : input.invoice === "issued" ? INVOICE_ISSUED_TEXT : INVOICE_MANUAL_TEXT;
  const invoiceColor = input.invoice === "manual" ? "#b91c1c" : "#166534";
  const subject = `תשלום התקבל - ${i4u ? "המסמך כבר הופק" : "להפקת חשבונית"}: ${input.serviceName} · ${amount} ${symbol}`;
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#57534e">${label}</td><td style="padding:4px 0"><strong>${value}</strong></td></tr>`;
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:560px">
<h2 style="margin:0 0 10px">${i4u ? "תשלום התקבל - אין צורך להפיק מסמך" : "תשלום התקבל - נדרשת חשבונית ללקוח"}</h2>
<table style="border-collapse:collapse;font-size:15px">
${row("סכום", `${e(amount)} ${e(currency)}`)}
${row("שירות", e(input.serviceName))}
${row(card ? "מספר הזמנה" : "מזהה עסקה (PayPal)", e(input.orderRef))}
${input.captureId ? row(card ? "מספר תשלום ב-Invoice4U" : "מזהה חיוב (capture)", e(card ? input.captureId.slice(4) : input.captureId)) : ""}
${row("לקוח", e(input.customerName?.trim() || "—"))}
${row("מייל הלקוח", e(input.customerEmail?.trim() || "—"))}
${row("תאריך ושעה (ישראל)", e(formatIsraelDateTime(input.paidAt)))}
${input.caseRef ? row("תיק באתר", e(input.caseRef)) : ""}
<tr><td style="padding:4px 12px 4px 0;color:#57534e">${card ? "קבלה" : "חשבונית Morning"}</td><td style="padding:4px 0;color:${invoiceColor}"><strong>${invoiceText}</strong></td></tr>
</table>
${input.note ? `<p style="margin:12px 0 0">${e(input.note)}</p>` : ""}
</div>`;
  return { subject, html };
}
