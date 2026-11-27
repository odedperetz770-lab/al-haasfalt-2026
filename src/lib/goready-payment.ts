/**
 * GoReady payment gate. The payments table has no service-id column; the server-built
 * PayPal custom_id ("<serviceId>:qty:...") is stored inside raw_event_json, so the service
 * is verified from there first. item_name is client-sent free text (Hebrew in practice),
 * so it is only a fallback: it must contain "goready" or the Hebrew product name.
 */
export interface GoReadyPaymentRow {
  status: string;
  item_name?: string | null;
  raw_event_json?: string | null;
  /** Future-proof: used when a service id column exists. */
  service_id?: string | null;
}

export function paymentServiceId(row: Pick<GoReadyPaymentRow, "raw_event_json" | "service_id">): string {
  if (row.service_id) return String(row.service_id).trim().toLowerCase();
  try {
    const order = JSON.parse(row.raw_event_json || "{}") as { customId?: unknown };
    return typeof order.customId === "string" ? (order.customId.split(":")[0] ?? "").trim().toLowerCase() : "";
  } catch {
    return "";
  }
}

export function isGoReadyPaymentRow(row: GoReadyPaymentRow | null | undefined): boolean {
  if (!row || row.status !== "COMPLETED") return false;
  const serviceId = paymentServiceId(row);
  // A readable service id decides on its own; the item name is only a fallback when none is readable.
  if (serviceId) return serviceId === "goready";
  return /goready|מגיעים מוכנים/i.test(row.item_name ?? "");
}
