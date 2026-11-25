// Contact form outcome rules (pure, dependency-injected so it is testable without D1 or Resend).
//   saved + email ok            -> ok:true
//   saved + email failed        -> ok:true, row marked notify_status='pending' (retried by the cron, visible in admin)
//   save failed + email ok      -> ok:true (Oded still got the inquiry by email)
//   save failed + email failed  -> ok:false (honest error, the form shows its error text)

export interface ContactNotifyResult {
  ok: boolean;
  error?: string | null;
}

export interface ContactDeps {
  /** Stores the inquiry. Returns the request id; throws when D1 fails. */
  save(): Promise<string>;
  /** Sends the notification to Oded. requestId is null when saving failed. A throw counts as failure. */
  notify(requestId: string | null): Promise<ContactNotifyResult>;
  /** Marks a saved row as waiting for a notification retry. */
  markPending(requestId: string, error: string): Promise<void>;
  /** Best-effort extras after at least one channel worked (customer copy, Gmail label). Never affects the result. */
  afterSuccess?(requestId: string | null): Promise<void>;
  log?(message: string, detail?: unknown): void;
}

export interface ContactOutcome {
  status: number;
  body: { ok: true; requestId: string | null } | { ok: false; error: string };
}

export const CONTACT_FAILURE_MESSAGE = "לא הצלחנו לקבל את הפנייה כרגע. נסו שוב בעוד כמה דקות.";

export async function processContactInquiry(deps: ContactDeps): Promise<ContactOutcome> {
  const log = deps.log ?? (() => {});
  let requestId: string | null = null;
  let saveFailed = false;
  try {
    requestId = await deps.save();
  } catch (e) {
    saveFailed = true;
    log("[contact] D1 save failed", e);
  }

  let mail: ContactNotifyResult;
  try {
    mail = await deps.notify(requestId);
  } catch (e) {
    mail = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  if (!requestId && !mail.ok) {
    log("[contact] both D1 save and notification email failed", { mailError: mail.error });
    return { status: 502, body: { ok: false, error: CONTACT_FAILURE_MESSAGE } };
  }

  if (requestId && !mail.ok) {
    const reason = mail.error || "notification email failed";
    log("[contact] saved but notification email failed - marked pending", { requestId, reason });
    try {
      await deps.markPending(requestId, reason);
    } catch (e) {
      log("[contact] could not mark pending", e);
    }
  }
  if (saveFailed && mail.ok) log("[contact] inquiry delivered by email only (not stored)");

  try {
    await deps.afterSuccess?.(requestId);
  } catch (e) {
    log("[contact] afterSuccess failed", e);
  }
  return { status: 200, body: { ok: true, requestId } };
}

export const MAX_NOTIFY_ATTEMPTS = 20;
export const NOTIFY_RETRY_BATCH = 5;
export const NOTIFY_RETRY_MIN_GAP_MS = 10 * 60_000;

export interface PendingRow {
  id: string;
  notify_attempts: number;
}

export interface RetryDeps {
  now(): Date;
  listPending(olderThanIso: string, limit: number): Promise<PendingRow[]>;
  resend(id: string): Promise<ContactNotifyResult>;
  record(id: string, status: "sent" | "pending" | "failed", attempts: number, error: string | null, atIso: string): Promise<void>;
}

/** Retries pending notifications: bounded batch, spaced attempts, gives up after MAX_NOTIFY_ATTEMPTS. */
export async function retryPendingContactNotifications(deps: RetryDeps): Promise<{ tried: number; sent: number }> {
  const now = deps.now();
  const rows = await deps.listPending(new Date(now.getTime() - NOTIFY_RETRY_MIN_GAP_MS).toISOString(), NOTIFY_RETRY_BATCH);
  let sent = 0;
  for (const row of rows) {
    const attempts = row.notify_attempts + 1;
    let res: ContactNotifyResult;
    try {
      res = await deps.resend(row.id);
    } catch (e) {
      res = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
    const status = res.ok ? "sent" : attempts >= MAX_NOTIFY_ATTEMPTS ? "failed" : "pending";
    if (res.ok) sent++;
    await deps.record(row.id, status, attempts, res.ok ? null : (res.error ?? "unknown"), now.toISOString());
  }
  return { tried: rows.length, sent };
}
