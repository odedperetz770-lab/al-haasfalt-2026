// D1 + R2 query helpers for candidate screening ("Last Mile"). Same
// conventions as before-sign-db.ts: ISO string timestamps, crypto.randomUUID()
// ids. CV storage reuses the existing CV_FILES R2 bucket under a
// `screening/` key prefix; video storage reuses the already-live
// `screening_videos/` prefix from the worker.ts upload-video handler.

function nowIso(): string {
  return new Date().toISOString();
}

export function generateScreeningCvStorageKey(originalFilename: string): string {
  const ext = originalFilename.includes(".") ? originalFilename.slice(originalFilename.lastIndexOf(".")) : "";
  return `screening/${crypto.randomUUID()}${ext}`;
}

export interface ScreeningRequestRow {
  id: string;
  service_request_id: string;
  customer_id: string | null;
  company_name: string;
  hr_email: string;
  hr_phone: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ScreeningCandidateRow {
  id: string;
  screening_request_id: string;
  slot: number;
  full_name: string;
  phone: string;
  role_definition: string | null;
  dilemma: string | null;
  notes: string | null;
  cv_file_key: string | null;
  cv_original_filename: string | null;
  invite_token: string;
  invite_sent_at: string | null;
  question_ids_json: string | null;
  video_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScreeningVideoRow {
  id: string;
  candidate_id: string;
  question_id: string;
  question_text: string;
  storage_key: string;
  ai_content_summary: string | null;
  ai_notable_observations_json: string | null;
  created_at: string;
}

export interface ScreeningReportRow {
  id: string;
  screening_request_id: string;
  status: "DRAFT" | "PUBLISHED";
  comparative_assessment: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export async function createScreeningRequest(
  db: D1Database,
  args: { serviceRequestId: string; customerId?: string | null; companyName: string; hrEmail: string; hrPhone?: string },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO screening_requests (id, service_request_id, customer_id, company_name, hr_email, hr_phone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', ?, ?)`,
    )
    .bind(id, args.serviceRequestId, args.customerId ?? null, args.companyName, args.hrEmail, args.hrPhone ?? null, ts, ts)
    .run();
  return id;
}

export async function getScreeningRequest(db: D1Database, id: string): Promise<ScreeningRequestRow | null> {
  const row = await db.prepare(`SELECT * FROM screening_requests WHERE id = ?`).bind(id).first<ScreeningRequestRow>();
  return row ?? null;
}

export async function getScreeningRequestByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<ScreeningRequestRow | null> {
  const row = await db
    .prepare(`SELECT * FROM screening_requests WHERE service_request_id = ?`)
    .bind(serviceRequestId)
    .first<ScreeningRequestRow>();
  return row ?? null;
}

export async function listScreeningRequests(db: D1Database): Promise<ScreeningRequestRow[]> {
  const { results } = await db.prepare(`SELECT * FROM screening_requests ORDER BY created_at DESC`).all<ScreeningRequestRow>();
  return results ?? [];
}

export async function updateScreeningRequestStatus(db: D1Database, id: string, status: string): Promise<void> {
  await db.prepare(`UPDATE screening_requests SET status = ?, updated_at = ? WHERE id = ?`).bind(status, nowIso(), id).run();
}

// ---------------------------------------------------------------------------
// Candidates
// ---------------------------------------------------------------------------

export async function createScreeningCandidate(
  db: D1Database,
  args: {
    screeningRequestId: string;
    slot: number;
    fullName: string;
    phone: string;
    roleDefinition?: string;
    dilemma?: string;
    notes?: string;
    cvFileKey?: string;
    cvOriginalFilename?: string;
    inviteToken: string;
    questionIds: string[];
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO screening_candidates (
        id, screening_request_id, slot, full_name, phone, role_definition, dilemma, notes,
        cv_file_key, cv_original_filename, invite_token, invite_sent_at, question_ids_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.screeningRequestId,
      args.slot,
      args.fullName,
      args.phone,
      args.roleDefinition ?? null,
      args.dilemma ?? null,
      args.notes ?? null,
      args.cvFileKey ?? null,
      args.cvOriginalFilename ?? null,
      args.inviteToken,
      null,
      JSON.stringify(args.questionIds),
      ts,
      ts,
    )
    .run();
  return id;
}

export async function getScreeningCandidateByToken(db: D1Database, token: string): Promise<ScreeningCandidateRow | null> {
  const row = await db.prepare(`SELECT * FROM screening_candidates WHERE invite_token = ?`).bind(token).first<ScreeningCandidateRow>();
  return row ?? null;
}

export async function listScreeningCandidates(db: D1Database, screeningRequestId: string): Promise<ScreeningCandidateRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM screening_candidates WHERE screening_request_id = ? ORDER BY slot ASC`)
    .bind(screeningRequestId)
    .all<ScreeningCandidateRow>();
  return results ?? [];
}

export async function markScreeningCandidateVideoComplete(db: D1Database, candidateId: string): Promise<void> {
  await db.prepare(`UPDATE screening_candidates SET video_completed_at = ?, updated_at = ? WHERE id = ?`).bind(nowIso(), nowIso(), candidateId).run();
}

export async function markScreeningInvitesSent(db: D1Database, screeningRequestId: string): Promise<void> {
  const ts = nowIso();
  await db
    .prepare(
      `UPDATE screening_candidates SET invite_sent_at = ?, updated_at = ? WHERE screening_request_id = ? AND invite_sent_at IS NULL`,
    )
    .bind(ts, ts, screeningRequestId)
    .run();
}

// ---------------------------------------------------------------------------
// Videos
// ---------------------------------------------------------------------------

export async function insertScreeningVideo(
  db: D1Database,
  args: {
    candidateId: string;
    questionId: string;
    questionText: string;
    storageKey: string;
    aiContentSummary?: string;
    aiNotableObservations?: string[];
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const summaryText = args.aiContentSummary ?? null;

  await db
    .prepare(
      `INSERT INTO screening_candidate_videos (id, candidate_id, question_id, question_text, storage_key, ai_content_summary, ai_notable_observations_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.candidateId,
      args.questionId,
      args.questionText,
      args.storageKey,
      summaryText,
      args.aiNotableObservations ? JSON.stringify(args.aiNotableObservations) : null,
      nowIso(),
    )
    .run();
  return id;
}

export async function listScreeningVideosForCandidate(db: D1Database, candidateId: string): Promise<ScreeningVideoRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM screening_candidate_videos WHERE candidate_id = ? ORDER BY created_at ASC`)
    .bind(candidateId)
    .all<ScreeningVideoRow>();
  return results ?? [];
}

// ---------------------------------------------------------------------------
// Reports - one row per request; created lazily on first admin edit.
// ---------------------------------------------------------------------------

export async function getScreeningReport(db: D1Database, screeningRequestId: string): Promise<ScreeningReportRow | null> {
  const row = await db.prepare(`SELECT * FROM screening_reports WHERE screening_request_id = ?`).bind(screeningRequestId).first<ScreeningReportRow>();
  return row ?? null;
}

export async function getOrCreateScreeningReport(db: D1Database, screeningRequestId: string): Promise<ScreeningReportRow> {
  const existing = await getScreeningReport(db, screeningRequestId);
  if (existing) return existing;
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(`INSERT INTO screening_reports (id, screening_request_id, status, created_at, updated_at) VALUES (?, ?, 'DRAFT', ?, ?)`)
    .bind(id, screeningRequestId, ts, ts)
    .run();
  return (await getScreeningReport(db, screeningRequestId))!;
}

export async function updateScreeningReport(db: D1Database, reportId: string, comparativeAssessment: string): Promise<void> {
  await db
    .prepare(`UPDATE screening_reports SET comparative_assessment = ?, updated_at = ? WHERE id = ?`)
    .bind(comparativeAssessment, nowIso(), reportId)
    .run();
}

export async function publishScreeningReport(db: D1Database, reportId: string): Promise<void> {
  const ts = nowIso();
  await db.prepare(`UPDATE screening_reports SET status = 'PUBLISHED', published_at = ?, updated_at = ? WHERE id = ?`).bind(ts, ts, reportId).run();
}
