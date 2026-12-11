/**
 * Data retention (Privacy Protection Law, incl. Amendment 13: keep only what is
 * needed, for as long as needed). Customer content and files are purged a set
 * time after delivery; abandoned unpaid submissions sooner. The case row itself
 * (service, dates, status, and today also name and contact) stays.
 *
 * Periods: 90 days after delivery, 30 days unpaid. Source: commit 76bfa372
 * (1.10.2026, "approved 1.10.2026"); no record of Oded's own words was found.
 * Set RETENTION_ENFORCE to false to go back to report-only.
 */
export const RETENTION_ENFORCE = true;
export const DELIVERED_RETENTION_DAYS = 90;
export const UNPAID_RETENTION_DAYS = 30;
/** Maximum retention for any form submission unless keep_requested is true (12 months, approved 11.12.2026). */
export const MAX_FORM_RETENTION_DAYS = 365;

/**
 * Every change that makes MORE get deleted than before 19.11.2026 is behind a switch,
 * and every switch is OFF until Oded decides ("כל הרחבה נשארת כבויה עד החלטה").
 * Two kinds (see the session-1 delta package):
 *  A. deletion that the base rule meant but never reached (cases it skipped);
 *  B. a type of content the base purge did not delete.
 * Protections that only make LESS get deleted are not switches; they are always on.
 */
export const PENDING_APPROVAL = {
  /** A. Scan every due case, not only the 500 oldest rows (base window; due cases behind it were never reached). */
  fullQueueScan: false,
  /** A. Delivered cases waiting for the customer (cv_polish WAITING_FOR_CLIENT): the base never purged them. */
  purgeDeliveredAwaitingClient: false,
  /** B. Signature / selfie / annex images listed in docImages (today only the separate 30-day photo step handles them). */
  purgeDocImages: false,
  /** B. Unpaid submissions also lose name, email and phone. */
  clearUnpaidContact: false,
  /** B. The customer's revision messages (revision_requests). */
  purgeRevisionMessages: false,
  /** New capability: the admin early-deletion tool may delete (dry run works regardless). */
  earlyDeletionTool: false,
} as const;
export type RetentionOptions = { -readonly [K in keyof typeof PENDING_APPROVAL]: boolean };

/** Final statuses: the work is done and delivered. */
export const DELIVERED_STATUSES = ["COMPLETED", "CLOSED", "DELIVERED"] as const;
/** Delivered, waiting for the customer (may still ask for a revision). Behind purgeDeliveredAwaitingClient. */
export const AWAITING_CLIENT_STATUSES = ["WAITING_FOR_CLIENT"] as const;
/** service_requests statuses that mean "submitted, not paid". */
export const UNPAID_STATUSES = ["NEW", "AWAITING_PAYMENT", "WAITING_MANAGER_APPROVAL"] as const;

const DAY = 24 * 60 * 60 * 1000;

export interface RetentionCandidate {
  id: string;
  status: string;
  updated_at: string;
  delivered_at?: string | null;
  payload_json?: string | null;
  keep_requested?: boolean | number | null;
}

export type PurgeReason = "delivered" | "unpaid";

/** True when a form record is older than 12 months (365 days) and the customer did not request keeping it. */
export function isPastMaxRetention(
  row: Pick<RetentionCandidate, "updated_at" | "payload_json" | "keep_requested">,
  nowMs = Date.now(),
): boolean {
  const payload = row.payload_json ?? "";
  if (row.keep_requested || /"keep_requested"\s*:\s*true\b/.test(payload)) return false;
  const updated = Date.parse(row.updated_at);
  return Number.isFinite(updated) && nowMs - updated > MAX_FORM_RETENTION_DAYS * DAY;
}

export function finalStatuses(opts: RetentionOptions): string[] {
  return [...DELIVERED_STATUSES, ...(opts.purgeDeliveredAwaitingClient ? AWAITING_CLIENT_STATUSES : [])];
}

/**
 * Why a case's content is due for purging now, or null if it is not.
 * - Delivered: a final status, and 90 days since the LATER of delivered_at and
 *   updated_at. delivered_at keeps the first delivery only (COALESCE), so a
 *   revision delivered later restarts the clock through updated_at.
 * - Never while work is active: any other status (IN_PROGRESS during a revision,
 *   PAID before the files exist, partial delivery) or a pending AI job.
 * - Unpaid: 30 days after the last update, for a pre-payment status never delivered.
 * findDueCases mirrors these exact conditions in SQL; keep the two in step.
 */
export function purgeReason(row: RetentionCandidate, nowMs = Date.now(), opts: RetentionOptions = PENDING_APPROVAL): PurgeReason | null {
  const payload = row.payload_json ?? "";
  if (payload.includes('"purgedAt"')) return null;
  if (payload.includes('"aiJob"')) return null; // a job still running for this case
  if (row.keep_requested || /"keep_requested"\s*:\s*true\b/.test(payload)) return null;
  const updated = Date.parse(row.updated_at);
  const delivered = row.delivered_at ? Date.parse(row.delivered_at) : NaN;
  if (finalStatuses(opts).includes(row.status)) {
    const since = Math.max(Number.isFinite(delivered) ? delivered : -Infinity, Number.isFinite(updated) ? updated : -Infinity);
    return Number.isFinite(since) && nowMs - since > DELIVERED_RETENTION_DAYS * DAY ? "delivered" : null;
  }
  if (Number.isFinite(delivered)) return null; // delivered once, now active or awaiting: keep
  if ((UNPAID_STATUSES as readonly string[]).includes(row.status) && Number.isFinite(updated) && nowMs - updated > UNPAID_RETENTION_DAYS * DAY) {
    return "unpaid";
  }
  return null;
}
