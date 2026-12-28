import { signToken, verifyToken } from "./quick-approve";

export const FEEDBACK_TOKEN_PURPOSE = "order-feedback";
export const FEEDBACK_MIN_DELAY_HOURS = 48;
export const FEEDBACK_MAX_WINDOW_HOURS = 96;

export interface OrderFeedbackRow {
  id: string;
  service_request_id: string;
  service_type: string;
  contact_email: string;
  first_name: string;
  rating: number | null;
  comment: string;
  can_publish: number;
  display_mode: "first_name" | "anonymous";
  approved: number;
  unsubscribed: number;
  email_sent_at: string | null;
  submitted_at: string | null;
  unsubscribed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EligibleOrderRow {
  id: string;
  service_type: string;
  contact_name: string;
  contact_email: string;
  delivered_at: string;
}

export const SERVICE_LABELS_HE: Record<string, string> = {
  cv_polish: "שדרוג קורות החיים",
  cv_custom: "קורות החיים המותאמים למשרה",
  cv_interview_pack: "ערכת ההכנה לראיון והפנייה למגייס",
  cv_executive: "קורות החיים לבכירים",
  small_claim_filing: "טיוטת כתב התביעה הקטנה",
  statement_of_defense: "טיוטת כתב ההגנה",
  driver_shield: "מכתב הערעור במגן נהג",
  before_you_sign: "בדיקת החוזה לפני חתימה",
  employer_claim: "מסמך התביעה מול מעסיק",
  database_access: "הגישה למאגר העסקים B2B",
  right_timing: "דוח בצומת החלטות",
  goready: "דוח ההכנה לדיון (GoReady)",
  doc_document: "המסמך שהפקת באתר",
  flight_compensation: "מכתב פיצוי הטיסה",
  deposit_recovery: "דרישת השבת הפיקדון",
  deal_cancellation: "מכתב ביטול העסקה",
  demand_letter_response: "המענה למכתב ההתראה",
};

export function serviceLabelHe(serviceType: string): string {
  return SERVICE_LABELS_HE[serviceType] || "הכלי הדיגיטלי באתר על האספלט";
}

export function extractFirstName(fullName: string | null | undefined): string {
  const cleaned = String(fullName || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned.split(" ")[0].slice(0, 40);
}

export function maskEmail(email: string): string {
  const [local, domain] = String(email || "").split("@");
  if (!local || !domain) return "***";
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

function escapeHtml(s: string): string {
  return String(s || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]!);
}

export async function signFeedbackToken(signingKey: string, orderId: string): Promise<string> {
  return signToken(signingKey, FEEDBACK_TOKEN_PURPOSE, orderId);
}

export async function verifyFeedbackToken(signingKey: string, orderId: string, token: string): Promise<boolean> {
  if (!orderId || !token) return false;
  return verifyToken(signingKey, FEEDBACK_TOKEN_PURPOSE, orderId, token);
}

export function buildFeedbackUrls(baseUrl: string, orderId: string, token: string): {
  feedbackUrl: string;
  unsubscribeUrl: string;
} {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const qs = `order=${encodeURIComponent(orderId)}&token=${encodeURIComponent(token)}`;
  return {
    feedbackUrl: `${cleanBase}/feedback/?${qs}`,
    unsubscribeUrl: `${cleanBase}/feedback/?${qs}&action=unsubscribe`,
  };
}

export function buildFeedbackEmail(args: {
  firstName: string;
  serviceType: string;
  feedbackUrl: string;
  unsubscribeUrl: string;
}): { subject: string; html: string } {
  const greeting = args.firstName ? `היי ${escapeHtml(args.firstName)},` : "שלום,";
  const label = escapeHtml(serviceLabelHe(args.serviceType));
  const subject = "הכלי עזר לך? נשמח לדירוג מהיר (20 שניות) | על האספלט";
  const html = `<div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#222120;background:#FFFBF4;border:1px solid #D7DDC8;border-radius:12px;padding:24px;line-height:1.65;">
  <p style="margin:0 0 12px;font-size:16px;font-weight:700;">${greeting}</p>
  <p style="margin:0 0 12px;font-size:15px;">עברו יומיים מאז שקיבלת את <strong>${label}</strong> באתר על האספלט.</p>
  <p style="margin:0 0 18px;font-size:15px;font-weight:700;color:#2B331B;">הכלי עזר לך? נשמח לדירוג מהיר (1–5) ומשפט קצר.</p>
  <p style="margin:0 0 20px;">
    <a href="${escapeHtml(args.feedbackUrl)}" style="display:inline-block;background:#3F4A28;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:800;font-size:15px;">לדירוג מהיר (לוקח 20 שניות) ←</a>
  </p>
  <p style="margin:0 0 16px;font-size:13px;color:#4B4F57;">המשוב נשאר פנימי בלבד, אלא אם תסמנו במפורש שניתן לפרסם אותו באתר (בשם פרטי או כאנונימי).</p>
  <p style="margin:0;font-size:14px;font-weight:700;">תודה,<br/>עודד פרץ · על האספלט</p>
  <hr style="border:0;border-top:1px solid #E5DEC9;margin:20px 0 12px;" />
  <p style="margin:0;font-size:12px;color:#6B6E75;">לא מעוניינים לקבל בקשות משוב בעתיד? <a href="${escapeHtml(args.unsubscribeUrl)}" style="color:#3F4A28;text-decoration:underline;">לחצו כאן להסרה</a>.</p>
</div>`;
  return { subject, html };
}

export async function ensureOrderFeedbackTable(db: D1Database): Promise<void> {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS order_feedback (
      id TEXT PRIMARY KEY,
      service_request_id TEXT NOT NULL UNIQUE,
      service_type TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      first_name TEXT NOT NULL DEFAULT '',
      rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
      comment TEXT NOT NULL DEFAULT '',
      can_publish INTEGER NOT NULL DEFAULT 0,
      display_mode TEXT NOT NULL DEFAULT 'anonymous' CHECK (display_mode IN ('first_name', 'anonymous')),
      approved INTEGER NOT NULL DEFAULT 0,
      unsubscribed INTEGER NOT NULL DEFAULT 0,
      email_sent_at TEXT,
      submitted_at TEXT,
      unsubscribed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
  ).run();
}

export async function findEligibleOrdersForFeedback(
  db: D1Database,
  nowMs = Date.now(),
  limit = 50,
): Promise<EligibleOrderRow[]> {
  await ensureOrderFeedbackTable(db);
  const olderThan = new Date(nowMs - FEEDBACK_MIN_DELAY_HOURS * 3600_000).toISOString();
  const newerThan = new Date(nowMs - FEEDBACK_MAX_WINDOW_HOURS * 3600_000).toISOString();
  const { results } = await db.prepare(
    `SELECT r.id, r.service_type, r.contact_name, r.contact_email, r.delivered_at
     FROM service_requests r
     WHERE r.delivered_at IS NOT NULL
       AND r.delivered_at <= ?1
       AND r.delivered_at >= ?2
       AND r.contact_email <> ''
       AND LOWER(r.contact_email) NOT LIKE '%@example.com'
       AND NOT EXISTS (
         SELECT 1 FROM order_feedback f WHERE f.service_request_id = r.id
       )
       AND NOT EXISTS (
         SELECT 1 FROM order_feedback u
         WHERE LOWER(u.contact_email) = LOWER(r.contact_email) AND u.unsubscribed = 1
       )
     ORDER BY r.delivered_at ASC
     LIMIT ?3`,
  ).bind(olderThan, newerThan, limit).all<EligibleOrderRow>();
  return results ?? [];
}

export async function runOrderFeedbackSweep(
  db: D1Database,
  opts: {
    signingKey: string;
    baseUrl: string;
    dryRun: boolean;
    sendEmail: (args: { to: string; subject: string; html: string }) => Promise<unknown>;
    nowMs?: number;
    limit?: number;
  },
): Promise<{
  dryRun: boolean;
  eligibleCount: number;
  sentCount: number;
  preview?: { orderId: string; maskedEmail: string; serviceType: string; subject: string; html: string };
}> {
  const rows = await findEligibleOrdersForFeedback(db, opts.nowMs ?? Date.now(), opts.limit ?? 50);
  if (opts.dryRun) {
    let preview;
    if (rows.length > 0) {
      const first = rows[0];
      const token = await signFeedbackToken(opts.signingKey, first.id);
      const urls = buildFeedbackUrls(opts.baseUrl, first.id, token);
      const mail = buildFeedbackEmail({
        firstName: extractFirstName(first.contact_name),
        serviceType: first.service_type,
        ...urls,
      });
      preview = {
        orderId: first.id,
        maskedEmail: maskEmail(first.contact_email),
        serviceType: first.service_type,
        subject: mail.subject,
        html: mail.html,
      };
    }
    return { dryRun: true, eligibleCount: rows.length, sentCount: 0, preview };
  }

  let sentCount = 0;
  const nowIso = new Date(opts.nowMs ?? Date.now()).toISOString();
  for (const row of rows) {
    const token = await signFeedbackToken(opts.signingKey, row.id);
    const urls = buildFeedbackUrls(opts.baseUrl, row.id, token);
    const firstName = extractFirstName(row.contact_name);
    const mail = buildFeedbackEmail({
      firstName,
      serviceType: row.service_type,
      ...urls,
    });
    const fbId = crypto.randomUUID();
    const inserted = await db.prepare(
      `INSERT OR IGNORE INTO order_feedback
       (id, service_request_id, service_type, contact_email, first_name, email_sent_at, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, ?6)`,
    ).bind(fbId, row.id, row.service_type || "", row.contact_email, firstName, nowIso).run();
    if (!inserted.meta?.changes) continue;

    try {
      await opts.sendEmail({ to: row.contact_email, subject: mail.subject, html: mail.html });
      sentCount += 1;
    } catch (err) {
      console.warn("[order-feedback] email send failed for", row.id, err);
    }
  }
  return { dryRun: false, eligibleCount: rows.length, sentCount };
}

export async function getFeedbackStatus(
  db: D1Database,
  orderId: string,
): Promise<{
  found: boolean;
  alreadySubmitted: boolean;
  unsubscribed: boolean;
  firstName: string;
  serviceType: string;
  serviceLabel: string;
}> {
  await ensureOrderFeedbackTable(db);
  const fb = await db.prepare(
    `SELECT service_type, first_name, submitted_at, unsubscribed FROM order_feedback WHERE service_request_id = ?1`,
  ).bind(orderId).first<{ service_type: string; first_name: string; submitted_at: string | null; unsubscribed: number }>();

  if (fb) {
    return {
      found: true,
      alreadySubmitted: Boolean(fb.submitted_at),
      unsubscribed: fb.unsubscribed === 1,
      firstName: fb.first_name || "",
      serviceType: fb.service_type || "",
      serviceLabel: serviceLabelHe(fb.service_type || ""),
    };
  }

  const req = await db.prepare(
    `SELECT service_type, contact_name FROM service_requests WHERE id = ?1`,
  ).bind(orderId).first<{ service_type: string; contact_name: string }>();

  if (!req) {
    return {
      found: false,
      alreadySubmitted: false,
      unsubscribed: false,
      firstName: "",
      serviceType: "",
      serviceLabel: serviceLabelHe(""),
    };
  }

  return {
    found: true,
    alreadySubmitted: false,
    unsubscribed: false,
    firstName: extractFirstName(req.contact_name),
    serviceType: req.service_type || "",
    serviceLabel: serviceLabelHe(req.service_type || ""),
  };
}

export async function submitOrderFeedback(
  db: D1Database,
  input: {
    orderId: string;
    rating: number;
    comment?: string;
    canPublish?: boolean;
    displayMode?: "first_name" | "anonymous";
    nowMs?: number;
  },
): Promise<{ ok: true } | { ok: false; error: "invalid_rating" | "already_submitted" | "order_not_found" }> {
  const rating = Math.round(Number(input.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "invalid_rating" };
  }
  await ensureOrderFeedbackTable(db);
  const nowIso = new Date(input.nowMs ?? Date.now()).toISOString();
  const comment = String(input.comment || "").trim().slice(0, 500);
  const canPublish = input.canPublish === true ? 1 : 0;
  const displayMode: "first_name" | "anonymous" =
    canPublish && input.displayMode === "first_name" ? "first_name" : "anonymous";

  const existing = await db.prepare(
    `SELECT id, submitted_at FROM order_feedback WHERE service_request_id = ?1`,
  ).bind(input.orderId).first<{ id: string; submitted_at: string | null }>();

  if (existing?.submitted_at) {
    return { ok: false, error: "already_submitted" };
  }

  if (existing) {
    await db.prepare(
      `UPDATE order_feedback
       SET rating = ?1, comment = ?2, can_publish = ?3, display_mode = ?4,
           approved = 0, submitted_at = ?5, updated_at = ?5
       WHERE service_request_id = ?6 AND submitted_at IS NULL`,
    ).bind(rating, comment, canPublish, displayMode, nowIso, input.orderId).run();
    return { ok: true };
  }

  const req = await db.prepare(
    `SELECT service_type, contact_name, contact_email FROM service_requests WHERE id = ?1`,
  ).bind(input.orderId).first<{ service_type: string; contact_name: string; contact_email: string }>();

  if (!req) {
    return { ok: false, error: "order_not_found" };
  }

  await db.prepare(
    `INSERT INTO order_feedback
     (id, service_request_id, service_type, contact_email, first_name, rating, comment, can_publish, display_mode, approved, submitted_at, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 0, ?10, ?10, ?10)`,
  ).bind(
    crypto.randomUUID(),
    input.orderId,
    req.service_type || "",
    req.contact_email || "",
    extractFirstName(req.contact_name),
    rating,
    comment,
    canPublish,
    displayMode,
    nowIso,
  ).run();

  return { ok: true };
}

export async function unsubscribeOrderFeedback(
  db: D1Database,
  orderId: string,
  nowMs = Date.now(),
): Promise<{ ok: boolean }> {
  await ensureOrderFeedbackTable(db);
  const nowIso = new Date(nowMs).toISOString();
  const existing = await db.prepare(
    `SELECT id FROM order_feedback WHERE service_request_id = ?1`,
  ).bind(orderId).first<{ id: string }>();

  if (existing) {
    await db.prepare(
      `UPDATE order_feedback SET unsubscribed = 1, unsubscribed_at = ?1, updated_at = ?1 WHERE service_request_id = ?2`,
    ).bind(nowIso, orderId).run();
    return { ok: true };
  }

  const req = await db.prepare(
    `SELECT service_type, contact_name, contact_email FROM service_requests WHERE id = ?1`,
  ).bind(orderId).first<{ service_type: string; contact_name: string; contact_email: string }>();

  if (!req) return { ok: false };

  await db.prepare(
    `INSERT INTO order_feedback
     (id, service_request_id, service_type, contact_email, first_name, unsubscribed, unsubscribed_at, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6, ?6)`,
  ).bind(
    crypto.randomUUID(),
    orderId,
    req.service_type || "",
    req.contact_email || "",
    extractFirstName(req.contact_name),
    nowIso,
  ).run();
  return { ok: true };
}
