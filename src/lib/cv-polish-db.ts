// D1 query helpers for the CV Polish service request workflow. All timestamps
// are ISO strings (D1/SQLite has no native datetime type). All IDs are
// crypto.randomUUID() - not sequential, so a leaked/guessed service request
// id alone reveals nothing usable without also matching a secure_links token.

export interface CvPolishPayload {
  salesDomain: string;
  desiredRole: string;
  workArea: string;
  experience: string;
  standoutQualities: string;
  underratedAchievements: string;
  freeText: string;
}

export interface ServiceRequestRow {
  id: string;
  service_type: string;
  status: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  payload_json: string;
  revision_count: number;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
  /** Customer-facing AS-XXXXXX order number. */
  order_no?: string | null;
}

export interface CustomerRow {
  id: string;
  email: string | null;
  phone: string | null;
  first_seen: string;
  last_seen: string;
}

export interface FollowUpRow {
  id: string;
  service_request_id: string;
  sequence_number: number;
  token: string;
  scheduled_for: string;
  sent_at: string | null;
  responded_at: string | null;
  response: string | null;
  response_note: string | null;
  requires_attention: number;
  status: "PENDING" | "SENT" | "RESPONDED" | "STOPPED";
  created_at: string;
  updated_at: string;
}

export interface CvFileRow {
  id: string;
  service_request_id: string;
  version_number: number;
  uploaded_by: "client" | "admin" | "system";
  storage_key: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

import { ensureOrderNo } from "./order-number";

function nowIso(): string {
  return new Date().toISOString();
}

export async function createServiceRequest(
  db: D1Database,
  args: { serviceType: string; contactName: string; contactEmail: string; contactPhone: string; payload: Record<string, unknown> },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  const rawInput = args.payload.rawInput ?? { ...args.payload };
  const tosAcceptedAt = args.payload.tosAcceptedAt ?? args.payload.selfHelpAckAt ?? ts;
  const enrichedPayload = {
    ...args.payload,
    tosAcceptedAt,
    rawInput,
  };
  await db
    .prepare(
      `INSERT INTO service_requests (id, service_type, status, contact_name, contact_email, contact_phone, payload_json, revision_count, created_at, updated_at)
       VALUES (?, ?, 'NEW', ?, ?, ?, ?, 0, ?, ?)`,
    )
    .bind(id, args.serviceType, args.contactName, args.contactEmail, args.contactPhone, JSON.stringify(enrichedPayload), ts, ts)
    .run();
  await ensureOrderNo(db, id);
  return id;
}

export async function getServiceRequest(db: D1Database, id: string): Promise<ServiceRequestRow | null> {
  const row = await db.prepare(`SELECT * FROM service_requests WHERE id = ?`).bind(id).first<ServiceRequestRow>();
  return row ?? null;
}

export async function listServiceRequests(db: D1Database, serviceType: string): Promise<ServiceRequestRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM service_requests WHERE service_type = ? ORDER BY created_at DESC`)
    .bind(serviceType)
    .all<ServiceRequestRow>();
  return results ?? [];
}

/** All service requests regardless of type, for the shared admin dashboard. */
export async function listAllServiceRequests(db: D1Database): Promise<ServiceRequestRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM service_requests ORDER BY created_at DESC`)
    .all<ServiceRequestRow>();
  return results ?? [];
}

export async function updateServiceRequestStatus(db: D1Database, id: string, status: string): Promise<void> {
  // Completion is the delivery moment: it starts the 30-day access window.
  await db
    .prepare(`UPDATE service_requests SET status = ?1, updated_at = ?2,
              delivered_at = CASE WHEN ?1 = 'COMPLETED' THEN COALESCE(delivered_at, ?2) ELSE delivered_at END
              WHERE id = ?3`)
    .bind(status, nowIso(), id)
    .run();
}

/**
 * Atomically increments revision_count only if it's below maxRevisions.
 * Returns the new count, or null if the request was already at the cap -
 * the caller must treat null as "reject the request", not just a UI hint.
 */
export async function tryIncrementRevisionCount(db: D1Database, id: string, maxRevisions: number): Promise<number | null> {
  const result = await db
    // Never on a case whose content was purged (retention-purge.ts): a revision there has nothing to work on.
    .prepare(`UPDATE service_requests SET revision_count = revision_count + 1, updated_at = ? WHERE id = ? AND revision_count < ? AND payload_json NOT LIKE '%"purgedAt"%' RETURNING revision_count`)
    .bind(nowIso(), id, maxRevisions)
    .first<{ revision_count: number }>();
  return result ? result.revision_count : null;
}

export async function insertCvFile(
  db: D1Database,
  args: Omit<CvFileRow, "id" | "created_at">,
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO cv_files (id, service_request_id, version_number, uploaded_by, storage_key, original_filename, mime_type, file_size, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, args.service_request_id, args.version_number, args.uploaded_by, args.storage_key, args.original_filename, args.mime_type, args.file_size, nowIso())
    .run();
  return id;
}

export async function getLatestCvFile(db: D1Database, serviceRequestId: string): Promise<CvFileRow | null> {
  const row = await db
    .prepare(`SELECT * FROM cv_files WHERE service_request_id = ? ORDER BY version_number DESC LIMIT 1`)
    .bind(serviceRequestId)
    .first<CvFileRow>();
  return row ?? null;
}

export async function getCvFileByVersion(
  db: D1Database,
  serviceRequestId: string,
  versionNumber: number,
): Promise<CvFileRow | null> {
  const row = await db
    .prepare(`SELECT * FROM cv_files WHERE service_request_id = ? AND version_number = ? LIMIT 1`)
    .bind(serviceRequestId, versionNumber)
    .first<CvFileRow>();
  return row ?? null;
}

/** Finished drafts stay in R2 for admin until Oded releases them from /admin. */
export function clientMaySeeUpgradedCv(status: string): boolean {
  return status === "WAITING_FOR_CLIENT" || status === "COMPLETED";
}

export async function getPortalCvFileForClient(
  db: D1Database,
  serviceRequestId: string,
  status: string,
): Promise<CvFileRow | null> {
  if (clientMaySeeUpgradedCv(status)) {
    return getLatestCvFile(db, serviceRequestId);
  }
  return getCvFileByVersion(db, serviceRequestId, 0);
}

export async function listCvFiles(db: D1Database, serviceRequestId: string): Promise<CvFileRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM cv_files WHERE service_request_id = ? ORDER BY version_number ASC`)
    .bind(serviceRequestId)
    .all<CvFileRow>();
  return results ?? [];
}

export async function insertRevisionRequest(
  db: D1Database,
  args: { serviceRequestId: string; revisionNumber: number; message: string },
): Promise<void> {
  await db
    .prepare(`INSERT INTO revision_requests (id, service_request_id, revision_number, message, created_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), args.serviceRequestId, args.revisionNumber, args.message, nowIso())
    .run();
}

export async function insertSecureLink(db: D1Database, serviceRequestId: string, token: string): Promise<void> {
  await db
    .prepare(`INSERT INTO secure_links (id, token, service_request_id, created_at) VALUES (?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), token, serviceRequestId, nowIso())
    .run();
}

export async function getPortalTokenForRequest(db: D1Database, serviceRequestId: string): Promise<string | null> {
  const row = await db
    .prepare(`SELECT token FROM secure_links WHERE service_request_id = ? ORDER BY created_at ASC LIMIT 1`)
    .bind(serviceRequestId)
    .first<{ token: string }>();
  return row ? row.token : null;
}

export async function resolveSecureLink(db: D1Database, token: string): Promise<string | null> {
  const row = await db.prepare(`SELECT service_request_id FROM secure_links WHERE token = ?`).bind(token).first<{ service_request_id: string }>();
  if (!row) return null;
  await db.prepare(`UPDATE secure_links SET last_accessed_at = ? WHERE token = ?`).bind(nowIso(), token).run();
  return row.service_request_id;
}

export async function markServiceRequestDelivered(db: D1Database, id: string): Promise<void> {
  await db
    .prepare(`UPDATE service_requests SET delivered_at = ?, updated_at = ? WHERE id = ? AND delivered_at IS NULL`)
    .bind(nowIso(), nowIso(), id)
    .run();
}

// ---------------------------------------------------------------------------
// Customer identity (Customer Success & Follow-Up) - matched by phone/email,
// no login/account system. See migrations/0002_followups.sql.
// ---------------------------------------------------------------------------

/** Finds an existing customer by phone or email, or creates one. Updates last_seen either way. */
export async function upsertCustomer(db: D1Database, args: { email: string; phone: string }): Promise<string> {
  const email = args.email || null;
  const phone = args.phone || null;
  const ts = nowIso();

  const existing = await db
    .prepare(
      `SELECT id FROM customers WHERE (phone IS NOT NULL AND phone = ?) OR (email IS NOT NULL AND email = ?) LIMIT 1`,
    )
    .bind(phone, email)
    .first<{ id: string }>();

  if (existing) {
    await db
      .prepare(`UPDATE customers SET last_seen = ?, email = COALESCE(email, ?), phone = COALESCE(phone, ?) WHERE id = ?`)
      .bind(ts, email, phone, existing.id)
      .run();
    return existing.id;
  }

  const id = crypto.randomUUID();
  await db
    .prepare(`INSERT INTO customers (id, email, phone, first_seen, last_seen) VALUES (?, ?, ?, ?, ?)`)
    .bind(id, email, phone, ts, ts)
    .run();
  return id;
}

// ---------------------------------------------------------------------------
// Follow-ups - one row per follow-up touch. Sending is admin-triggered only
// in this phase (no scheduler yet - see the scheduler proposal).
// ---------------------------------------------------------------------------

export async function listFollowUps(db: D1Database, serviceRequestId: string): Promise<FollowUpRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM follow_ups WHERE service_request_id = ? ORDER BY sequence_number ASC`)
    .bind(serviceRequestId)
    .all<FollowUpRow>();
  return results ?? [];
}

export async function createFollowUp(
  db: D1Database,
  args: { serviceRequestId: string; token: string; scheduledFor: string },
): Promise<string> {
  const existing = await listFollowUps(db, args.serviceRequestId);
  const nextSequence = existing.length + 1;
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO follow_ups (id, service_request_id, sequence_number, token, scheduled_for, sent_at, status, requires_attention, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'SENT', 0, ?, ?)`,
    )
    .bind(id, args.serviceRequestId, nextSequence, args.token, args.scheduledFor, ts, ts, ts)
    .run();
  return id;
}

export async function resolveFollowUpToken(db: D1Database, token: string): Promise<FollowUpRow | null> {
  const row = await db.prepare(`SELECT * FROM follow_ups WHERE token = ?`).bind(token).first<FollowUpRow>();
  return row ?? null;
}

/** Responses flagged requires_attention that Oded hasn't yet resolved (status stays RESPONDED until manually closed via the service request's own status). */
export async function listFollowUpsRequiringAttention(db: D1Database): Promise<(FollowUpRow & { contact_name: string; service_type: string })[]> {
  const { results } = await db
    .prepare(
      `SELECT f.*, r.contact_name, r.service_type FROM follow_ups f
       JOIN service_requests r ON r.id = f.service_request_id
       WHERE f.requires_attention = 1 AND f.status = 'RESPONDED'
       ORDER BY f.responded_at DESC`,
    )
    .all<FollowUpRow & { contact_name: string; service_type: string }>();
  return results ?? [];
}

/** Requires-attention responses (e.g. "I want to consult") are flagged for Oded, not auto-handled. */
export async function recordFollowUpResponse(
  db: D1Database,
  args: { id: string; response: string; note: string; requiresAttention: boolean },
): Promise<void> {
  await db
    .prepare(
      `UPDATE follow_ups SET response = ?, response_note = ?, responded_at = ?, requires_attention = ?, status = 'RESPONDED', updated_at = ? WHERE id = ?`,
    )
    .bind(args.response, args.note, nowIso(), args.requiresAttention ? 1 : 0, nowIso(), args.id)
    .run();
}

// ---------------------------------------------------------------------------
// cv_polish_requests - Parsed & Anonymized ATS CV Data Persistence
// ---------------------------------------------------------------------------

export interface CvPolishParsedRow {
  id: string;
  service_request_id: string | null;
  candidate_id: string;
  preferred_role: string | null;
  experience_years: number;
  sector: string | null;
  preferred_region: string | null;
  achievements: string | null;
  skills_json: string | null;
  anonymized_cv_text: string | null;
  raw_json: string;
  created_at: string;
  updated_at: string;
}

export async function insertCvPolishParsedRequest(
  db: D1Database,
  args: {
    serviceRequestId?: string;
    candidateId: string;
    preferredRole: string;
    experienceYears: number;
    sector: string;
    preferredRegion: string;
    achievements: string;
    skills: string[];
    anonymizedCvText: string;
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  const rawJson = JSON.stringify({
    candidate_id: args.candidateId,
    preferred_role: args.preferredRole,
    experience_years: args.experienceYears,
    sector: args.sector,
    preferred_region: args.preferredRegion,
    achievements: args.achievements,
    skills: args.skills,
  });

  await db
    .prepare(
      `INSERT INTO cv_polish_requests (
        id, service_request_id, candidate_id, preferred_role, experience_years,
        sector, preferred_region, achievements, skills_json, anonymized_cv_text,
        raw_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.serviceRequestId || null,
      args.candidateId,
      args.preferredRole,
      args.experienceYears,
      args.sector,
      args.preferredRegion,
      args.achievements,
      JSON.stringify(args.skills),
      args.anonymizedCvText,
      rawJson,
      ts,
      ts,
    )
    .run();
  return id;
}

export async function getCvPolishParsedRequest(
  db: D1Database,
  serviceRequestId: string,
): Promise<CvPolishParsedRow | null> {
  const row = await db
    .prepare(`SELECT * FROM cv_polish_requests WHERE service_request_id = ? ORDER BY created_at DESC LIMIT 1`)
    .bind(serviceRequestId)
    .first<CvPolishParsedRow>();
  return row ?? null;
}

