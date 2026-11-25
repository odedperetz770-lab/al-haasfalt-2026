export type ReceivableStatus = "open_net30" | "paid" | "void";

export interface Net30ReceivableRow {
  id: string;
  service_request_id: string;
  invoice_no: string;
  company_name: string;
  contact_name: string;
  phone: string;
  accounting_email: string;
  tax_id: string;
  service_type: string;
  amount_ils: number;
  currency: string;
  issued_at: string;
  due_at: string;
  status: ReceivableStatus;
  pay_path: string;
  reminder_5d_sent_at: string | null;
  reminder_due_sent_at: string | null;
  reminder_overdue_sent_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export function addCalendarDaysIso(from: Date, days: number): string {
  const d = new Date(from.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

export function formatDueDateHe(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });
}

export function makeInvoiceNo(prefix: string, id: string): string {
  return `${prefix}-${id.replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}

/**
 * Net+30 dunning ladder, counted from issue (due = issue + 30):
 * day 0 invoice (sent at order time), day 20 friendly reminder,
 * day 30 due-day notice, day 35 final notice + access lock.
 * Column names predate the ladder: reminder_5d_sent_at stamps the day-20 step.
 */
export type ReminderKind = "friendly_day20" | "due_day" | "lock_day35";

export const FRIENDLY_DAYS_BEFORE_DUE = 10;
export const LOCK_DAYS_AFTER_DUE = 5;

/** Pure clock: which reminder is due and not yet sent. */
export function nextReceivableReminder(
  row: Pick<Net30ReceivableRow, "status" | "due_at" | "reminder_5d_sent_at" | "reminder_due_sent_at" | "reminder_overdue_sent_at">,
  nowMs: number,
): ReminderKind | null {
  if (row.status !== "open_net30") return null;
  const dueMs = Date.parse(row.due_at);
  if (!Number.isFinite(dueMs)) return null;
  const dayMs = 24 * 60 * 60 * 1000;
  if (nowMs >= dueMs + LOCK_DAYS_AFTER_DUE * dayMs && !row.reminder_overdue_sent_at) return "lock_day35";
  if (nowMs >= dueMs && nowMs < dueMs + LOCK_DAYS_AFTER_DUE * dayMs && !row.reminder_due_sent_at) return "due_day";
  if (nowMs >= dueMs - FRIENDLY_DAYS_BEFORE_DUE * dayMs && nowMs < dueMs && !row.reminder_5d_sent_at) return "friendly_day20";
  return null;
}

export async function insertNet30Receivable(
  db: D1Database,
  row: Omit<Net30ReceivableRow, "reminder_5d_sent_at" | "reminder_due_sent_at" | "reminder_overdue_sent_at" | "paid_at" | "created_at" | "status"> & {
    status?: ReceivableStatus;
  },
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO net30_receivables (
        id, service_request_id, invoice_no, company_name, contact_name, phone,
        accounting_email, tax_id, service_type, amount_ils, currency, issued_at, due_at,
        status, pay_path, reminder_5d_sent_at, reminder_due_sent_at, reminder_overdue_sent_at,
        paid_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, ?)`,
    )
    .bind(
      row.id,
      row.service_request_id,
      row.invoice_no,
      row.company_name,
      row.contact_name,
      row.phone,
      row.accounting_email,
      row.tax_id,
      row.service_type,
      row.amount_ils,
      row.currency,
      row.issued_at,
      row.due_at,
      row.status ?? "open_net30",
      row.pay_path,
      now,
    )
    .run();
}

export async function listOpenReceivables(db: D1Database): Promise<Net30ReceivableRow[]> {
  const { results } = await db.prepare(`SELECT * FROM net30_receivables WHERE status = 'open_net30'`).all<Net30ReceivableRow>();
  return results ?? [];
}

export async function markReceivableReminderSent(db: D1Database, id: string, kind: ReminderKind): Promise<void> {
  const col =
    kind === "friendly_day20" ? "reminder_5d_sent_at" : kind === "due_day" ? "reminder_due_sent_at" : "reminder_overdue_sent_at";
  await db.prepare(`UPDATE net30_receivables SET ${col} = ? WHERE id = ?`).bind(new Date().toISOString(), id).run();
}

export async function markReceivablePaid(db: D1Database, id: string): Promise<void> {
  await db
    .prepare(`UPDATE net30_receivables SET status = 'paid', paid_at = ? WHERE id = ?`)
    .bind(new Date().toISOString(), id)
    .run();
}

export async function getReceivable(db: D1Database, id: string): Promise<Net30ReceivableRow | null> {
  return (await db.prepare(`SELECT * FROM net30_receivables WHERE id = ?`).bind(id).first<Net30ReceivableRow>()) ?? null;
}
