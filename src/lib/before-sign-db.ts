// D1 + R2 query helpers for the "לפני שחותמים" (Before You Sign) MVP. Same
// conventions as cv-polish-db.ts/agent-circles-db.ts: ISO string timestamps,
// crypto.randomUUID() ids. Storage reuses the existing CV_FILES R2 bucket
// binding and its putCvFile/getCvFile helpers (both already bucket/key
// agnostic despite the name) under a distinct `before-sign/` key prefix -
// no second bucket needed.

function nowIso(): string {
  return new Date().toISOString();
}

export function generateBeforeSignStorageKey(originalFilename: string): string {
  const ext = originalFilename.includes(".") ? originalFilename.slice(originalFilename.lastIndexOf(".")) : "";
  return `before-sign/${crypto.randomUUID()}${ext}`;
}

export interface BeforeSignRequestRow {
  id: string;
  service_request_id: string;
  customer_id: string | null;
  employment_type: string | null;
  employer_name: string | null;
  role_title: string | null;
  industry: string | null;
  work_region: string | null;
  offer_stage: string | null;
  deadline: string | null;
  salary_base: string | null;
  salary_currency: string | null;
  commission_summary: string | null;
  vehicle_terms: string | null;
  benefits_summary: string | null;
  candidate_questions: string | null;
  additional_context: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  review_started_at: string | null;
  review_completed_at: string | null;
  // Optional future ASPHALT MATCH association - see
  // migrations/0006_before_sign_match_refs.sql. Nothing writes these yet;
  // they exist so a future integration has somewhere to point without a
  // schema change. Architecture only, per this task's explicit scope -
  // Match logic itself is untouched.
  match_candidate_ref: string | null;
  match_opportunity_ref: string | null;
}

export interface BeforeSignDocumentRow {
  id: string;
  request_id: string;
  file_key: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  document_type: string;
  extracted_text: string | null;
  created_at: string;
}

export interface BeforeSignReviewItemRow {
  id: string;
  request_id: string;
  category: string;
  title: string;
  summary: string;
  severity: string;
  question_for_employer: string | null;
  source_reference: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BeforeSignReportRow {
  id: string;
  request_id: string;
  status: "DRAFT" | "PUBLISHED";
  executive_summary: string | null;
  questions_to_ask: string | null;
  decision_notes: string | null;
  disclaimer_version: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export interface CreateBeforeSignRequestArgs {
  serviceRequestId: string;
  customerId?: string | null;
  employmentType?: string;
  employerName?: string;
  roleTitle?: string;
  industry?: string;
  workRegion?: string;
  offerStage?: string;
  deadline?: string;
  salaryBase?: string;
  salaryCurrency?: string;
  commissionSummary?: string;
  vehicleTerms?: string;
  benefitsSummary?: string;
  candidateQuestions?: string;
  additionalContext?: string;
}

export async function createBeforeSignRequest(db: D1Database, args: CreateBeforeSignRequestArgs): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO before_sign_requests (
        id, service_request_id, customer_id, employment_type, employer_name, role_title, industry,
        work_region, offer_stage, deadline, salary_base, salary_currency, commission_summary,
        vehicle_terms, benefits_summary, candidate_questions, additional_context, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?)`,
    )
    .bind(
      id,
      args.serviceRequestId,
      args.customerId ?? null,
      args.employmentType ?? null,
      args.employerName ?? null,
      args.roleTitle ?? null,
      args.industry ?? null,
      args.workRegion ?? null,
      args.offerStage ?? null,
      args.deadline ?? null,
      args.salaryBase ?? null,
      args.salaryCurrency ?? null,
      args.commissionSummary ?? null,
      args.vehicleTerms ?? null,
      args.benefitsSummary ?? null,
      args.candidateQuestions ?? null,
      args.additionalContext ?? null,
      ts,
      ts,
    )
    .run();
  return id;
}

export async function getBeforeSignRequest(db: D1Database, id: string): Promise<BeforeSignRequestRow | null> {
  const row = await db.prepare(`SELECT * FROM before_sign_requests WHERE id = ?`).bind(id).first<BeforeSignRequestRow>();
  return row ?? null;
}

export async function getBeforeSignRequestByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<BeforeSignRequestRow | null> {
  const row = await db
    .prepare(`SELECT * FROM before_sign_requests WHERE service_request_id = ?`)
    .bind(serviceRequestId)
    .first<BeforeSignRequestRow>();
  return row ?? null;
}

/** Admin listing, most urgent first: requests with a deadline sort before those without, then soonest deadline first, then newest. */
export async function listBeforeSignRequests(db: D1Database): Promise<BeforeSignRequestRow[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM before_sign_requests
       ORDER BY (deadline IS NULL), deadline ASC, created_at DESC`,
    )
    .all<BeforeSignRequestRow>();
  return results ?? [];
}

export async function updateBeforeSignStatus(db: D1Database, id: string, status: string): Promise<void> {
  const ts = nowIso();
  const reviewStartedAt = status === "IN_REVIEW" ? ts : null;
  const reviewCompletedAt = status === "REPORT_READY" ? ts : null;
  await db
    .prepare(
      `UPDATE before_sign_requests
       SET status = ?, updated_at = ?,
           review_started_at = COALESCE(review_started_at, ?),
           review_completed_at = COALESCE(?, review_completed_at)
       WHERE id = ?`,
    )
    .bind(status, ts, reviewStartedAt, reviewCompletedAt, id)
    .run();
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export async function insertBeforeSignDocument(
  db: D1Database,
  args: { requestId: string; fileKey: string; originalFilename: string; mimeType: string; fileSize: number; documentType: string; extractedText?: string },
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO before_sign_documents (id, request_id, file_key, original_filename, mime_type, file_size, document_type, extracted_text, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, args.requestId, args.fileKey, args.originalFilename, args.mimeType, args.fileSize, args.documentType, args.extractedText ?? null, nowIso())
    .run();
  return id;
}

export async function listBeforeSignDocuments(db: D1Database, requestId: string): Promise<BeforeSignDocumentRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM before_sign_documents WHERE request_id = ? ORDER BY created_at ASC`)
    .bind(requestId)
    .all<BeforeSignDocumentRow>();
  return results ?? [];
}

/** Includes request_id so the caller can verify document ownership before serving the file - see handleBeforeSignDocumentView in worker.ts. */
export async function getBeforeSignDocument(db: D1Database, id: string): Promise<BeforeSignDocumentRow | null> {
  const row = await db.prepare(`SELECT * FROM before_sign_documents WHERE id = ?`).bind(id).first<BeforeSignDocumentRow>();
  return row ?? null;
}

// ---------------------------------------------------------------------------
// Review items
// ---------------------------------------------------------------------------

export async function createReviewItem(
  db: D1Database,
  args: {
    requestId: string;
    category: string;
    title: string;
    summary: string;
    severity: string;
    questionForEmployer?: string;
    sourceReference?: string;
    sortOrder?: number;
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO before_sign_review_items (id, request_id, category, title, summary, severity, question_for_employer, source_reference, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.requestId,
      args.category,
      args.title,
      args.summary,
      args.severity,
      args.questionForEmployer ?? null,
      args.sourceReference ?? null,
      args.sortOrder ?? 0,
      ts,
      ts,
    )
    .run();
  return id;
}

export async function listReviewItems(db: D1Database, requestId: string): Promise<BeforeSignReviewItemRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM before_sign_review_items WHERE request_id = ? ORDER BY sort_order ASC, created_at ASC`)
    .bind(requestId)
    .all<BeforeSignReviewItemRow>();
  return results ?? [];
}

export async function deleteReviewItem(db: D1Database, id: string): Promise<void> {
  await db.prepare(`DELETE FROM before_sign_review_items WHERE id = ?`).bind(id).run();
}

// ---------------------------------------------------------------------------
// Reports - one row per request; created lazily on first admin edit.
// ---------------------------------------------------------------------------

export async function getReport(db: D1Database, requestId: string): Promise<BeforeSignReportRow | null> {
  const row = await db.prepare(`SELECT * FROM before_sign_reports WHERE request_id = ?`).bind(requestId).first<BeforeSignReportRow>();
  return row ?? null;
}

export async function getOrCreateReport(db: D1Database, requestId: string, disclaimerVersion: string): Promise<BeforeSignReportRow> {
  const existing = await getReport(db, requestId);
  if (existing) return existing;
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO before_sign_reports (id, request_id, status, disclaimer_version, created_at, updated_at)
       VALUES (?, ?, 'DRAFT', ?, ?, ?)`,
    )
    .bind(id, requestId, disclaimerVersion, ts, ts)
    .run();
  return (await getReport(db, requestId))!;
}

export async function updateReportFields(
  db: D1Database,
  reportId: string,
  args: { executiveSummary?: string; questionsToAsk?: string; decisionNotes?: string },
): Promise<void> {
  await db
    .prepare(
      `UPDATE before_sign_reports SET executive_summary = ?, questions_to_ask = ?, decision_notes = ?, updated_at = ? WHERE id = ?`,
    )
    .bind(args.executiveSummary ?? null, args.questionsToAsk ?? null, args.decisionNotes ?? null, nowIso(), reportId)
    .run();
}

export async function publishReport(db: D1Database, reportId: string): Promise<void> {
  const ts = nowIso();
  await db.prepare(`UPDATE before_sign_reports SET status = 'PUBLISHED', published_at = ?, updated_at = ? WHERE id = ?`).bind(ts, ts, reportId).run();
}
