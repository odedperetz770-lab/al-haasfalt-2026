// D1 + R2 query helpers for ASPHALT MATCH. Same conventions as
// screening-db.ts/before-sign-db.ts: ISO string timestamps, crypto.randomUUID()
// ids. CV storage reuses the existing CV_FILES R2 bucket under a `match/`
// key prefix.

function nowIso(): string {
  return new Date().toISOString();
}

export function generateMatchCvStorageKey(originalFilename: string): string {
  const ext = originalFilename.includes(".") ? originalFilename.slice(originalFilename.lastIndexOf(".")) : "";
  return `match/${crypto.randomUUID()}${ext}`;
}

export interface MatchAgentProfileRow {
  id: string;
  service_request_id: string;
  customer_id: string | null;
  full_name: string;
  phone: string;
  email: string | null;
  region: "north" | "center" | "south" | "jerusalem" | "national";
  categories_json: string;
  customer_type: "b2b" | "b2c" | "both";
  experience_years: number;
  military_service: string | null;
  license_types_json: string | null;
  lang_hebrew_read: number | null; lang_hebrew_write: number | null; lang_hebrew_speak: number | null;
  lang_english_read: number | null; lang_english_write: number | null; lang_english_speak: number | null;
  lang_arabic_read: number | null; lang_arabic_write: number | null; lang_arabic_speak: number | null;
  lang_russian_read: number | null; lang_russian_write: number | null; lang_russian_speak: number | null;
  salary_expectation: string | null;
  wants_vehicle: number;
  wants_eshel: number;
  wants_study_fund: number;
  about_text: string | null;
  cv_file_key: string | null;
  cv_original_filename: string | null;
  screening_answers_json: string | null;
  status: "AWAITING_PAYMENT" | "ACTIVE" | "MATCHED" | "CLOSED";
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  last_nudged_at: string | null;
}

export interface MatchEmployerJobRow {
  id: string;
  service_request_id: string;
  customer_id: string | null;
  company_name: string | null;
  company_confidential: number;
  hr_contact_name: string;
  hr_email: string;
  hr_phone: string | null;
  role_title: string;
  region: "north" | "center" | "south" | "jerusalem" | "national";
  category: string;
  customer_type: "b2b" | "b2c" | "both";
  min_exp_years: number;
  salary_offered: string | null;
  salary_confidential: number;
  requires_license?: number;
  required_languages_json?: string | null;
  provides_vehicle: number;
  provides_eshel: number;
  eshel_after_months: number | null;
  provides_study_fund: number;
  vacation_days: number | null;
  work_days: string | null;
  friday_policy: string | null;
  work_hours: string | null;
  weekend_vehicle_use: number;
  toll_roads_covered: number;
  status: "ACTIVE" | "MATCHED" | "CLOSED";
  created_at: string;
  updated_at: string;
  last_nudged_at: string | null;
}

export interface MatchPairRow {
  id: string;
  agent_id: string;
  job_id: string;
  score: number;
  grade: string;
  /** When the internal ops alert for this pair went out. */
  notified_at: string | null;
  created_at: string;
  /** When each side was told a match exists (no contact details in that email). */
  agent_intro_sent_at?: string | null;
  employer_intro_sent_at?: string | null;
  /** When each side actively confirmed interest. Consent for the exchange. */
  agent_interest_at?: string | null;
  employer_interest_at?: string | null;
  /** When contact details were released to both sides. Requires both consents. */
  connected_at?: string | null;
}

/**
 * Two-sided introduction columns, added at runtime rather than in a migration:
 * D1 migrations are not applied by the deploy pipeline here, so a migration
 * file would leave this feature dormant in production. Mirrors the approach in
 * database-access.ts. Cheap and idempotent after the first call per isolate.
 */
const PAIR_CONSENT_COLUMNS: Array<[string, string]> = [
  ["agent_intro_sent_at", "TEXT"],
  ["employer_intro_sent_at", "TEXT"],
  ["agent_interest_at", "TEXT"],
  ["employer_interest_at", "TEXT"],
  ["connected_at", "TEXT"],
];
let pairConsentColumnsChecked = false;

export async function ensureMatchPairConsentColumns(db: D1Database): Promise<void> {
  if (pairConsentColumnsChecked) return;
  const { results } = await db.prepare(`PRAGMA table_info(match_pairs)`).all<{ name: string }>();
  const existing = new Set((results ?? []).map((c) => c.name));
  for (const [name, type] of PAIR_CONSENT_COLUMNS) {
    if (!existing.has(name)) {
      await db.prepare(`ALTER TABLE match_pairs ADD COLUMN ${name} ${type}`).run();
    }
  }
  pairConsentColumnsChecked = true;
}

export type MatchSide = "agent" | "employer";

export async function getMatchPairById(db: D1Database, id: string): Promise<MatchPairRow | null> {
  await ensureMatchPairConsentColumns(db);
  return db.prepare(`SELECT * FROM match_pairs WHERE id = ?`).bind(id).first<MatchPairRow>();
}

/** Pairs already introduced to at least one side, for resolving consent links. */
export async function listIntroducedMatchPairs(db: D1Database): Promise<MatchPairRow[]> {
  await ensureMatchPairConsentColumns(db);
  const { results } = await db
    .prepare(
      `SELECT * FROM match_pairs
        WHERE agent_intro_sent_at IS NOT NULL OR employer_intro_sent_at IS NOT NULL
        ORDER BY created_at DESC LIMIT 500`,
    )
    .all<MatchPairRow>();
  return results ?? [];
}

export async function markMatchPairIntroSent(db: D1Database, id: string, side: MatchSide): Promise<void> {
  await ensureMatchPairConsentColumns(db);
  const col = side === "agent" ? "agent_intro_sent_at" : "employer_intro_sent_at";
  await db.prepare(`UPDATE match_pairs SET ${col} = ? WHERE id = ?`).bind(nowIso(), id).run();
}

/** Records one side's consent. Returns the pair as it now stands. */
export async function recordMatchPairInterest(db: D1Database, id: string, side: MatchSide): Promise<MatchPairRow | null> {
  await ensureMatchPairConsentColumns(db);
  const col = side === "agent" ? "agent_interest_at" : "employer_interest_at";
  await db.prepare(`UPDATE match_pairs SET ${col} = COALESCE(${col}, ?) WHERE id = ?`).bind(nowIso(), id).run();
  return getMatchPairById(db, id);
}

export async function markMatchPairConnected(db: D1Database, id: string): Promise<void> {
  await ensureMatchPairConsentColumns(db);
  await db.prepare(`UPDATE match_pairs SET connected_at = ? WHERE id = ? AND connected_at IS NULL`).bind(nowIso(), id).run();
}

// ---------------------------------------------------------------------------
// Agent profiles (candidates)
// ---------------------------------------------------------------------------

export interface CreateMatchAgentArgs {
  serviceRequestId: string;
  customerId?: string | null;
  fullName: string;
  phone: string;
  email?: string;
  region: string;
  categories: string[];
  customerType: string;
  experienceYears: number;
  militaryService?: string;
  licenseTypes: string[];
  languages: Partial<{
    hebrewRead: number; hebrewWrite: number; hebrewSpeak: number;
    englishRead: number; englishWrite: number; englishSpeak: number;
    arabicRead: number; arabicWrite: number; arabicSpeak: number;
    russianRead: number; russianWrite: number; russianSpeak: number;
  }>;
  salaryExpectation?: string;
  wantsVehicle: boolean;
  wantsEshel: boolean;
  wantsStudyFund: boolean;
  aboutText?: string;
  cvFileKey?: string;
  cvOriginalFilename?: string;
  screeningAnswers?: string[];
}

export async function createMatchAgentProfile(db: D1Database, a: CreateMatchAgentArgs): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  const l = a.languages;
  await db
    .prepare(
      `INSERT INTO match_agent_profiles (
        id, service_request_id, customer_id, full_name, phone, email, region, categories_json, customer_type,
        experience_years, military_service, license_types_json,
        lang_hebrew_read, lang_hebrew_write, lang_hebrew_speak,
        lang_english_read, lang_english_write, lang_english_speak,
        lang_arabic_read, lang_arabic_write, lang_arabic_speak,
        lang_russian_read, lang_russian_write, lang_russian_speak,
        salary_expectation, wants_vehicle, wants_eshel, wants_study_fund, about_text,
        cv_file_key, cv_original_filename, screening_answers_json, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', ?, ?)`,
    )
    .bind(
      id, a.serviceRequestId, a.customerId ?? null, a.fullName, a.phone, a.email ?? null, a.region,
      JSON.stringify(a.categories), a.customerType, a.experienceYears, a.militaryService ?? null,
      JSON.stringify(a.licenseTypes),
      l.hebrewRead ?? null, l.hebrewWrite ?? null, l.hebrewSpeak ?? null,
      l.englishRead ?? null, l.englishWrite ?? null, l.englishSpeak ?? null,
      l.arabicRead ?? null, l.arabicWrite ?? null, l.arabicSpeak ?? null,
      l.russianRead ?? null, l.russianWrite ?? null, l.russianSpeak ?? null,
      a.salaryExpectation ?? null, a.wantsVehicle ? 1 : 0, a.wantsEshel ? 1 : 0, a.wantsStudyFund ? 1 : 0,
      a.aboutText ?? null, a.cvFileKey ?? null, a.cvOriginalFilename ?? null,
      a.screeningAnswers ? JSON.stringify(a.screeningAnswers) : null,
      ts, ts,
    )
    .run();
  return id;
}

export async function getMatchAgentProfile(db: D1Database, id: string): Promise<MatchAgentProfileRow | null> {
  const row = await db.prepare(`SELECT * FROM match_agent_profiles WHERE id = ?`).bind(id).first<MatchAgentProfileRow>();
  return row ?? null;
}

export async function getMatchAgentByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<MatchAgentProfileRow | null> {
  const row = await db.prepare(`SELECT * FROM match_agent_profiles WHERE service_request_id = ?`).bind(serviceRequestId).first<MatchAgentProfileRow>();
  return row ?? null;
}

export async function activateMatchAgentProfile(db: D1Database, id: string): Promise<void> {
  const ts = nowIso();
  await db.prepare(`UPDATE match_agent_profiles SET status = 'ACTIVE', paid_at = ?, updated_at = ? WHERE id = ?`).bind(ts, ts, id).run();
}

export async function listActiveMatchAgents(db: D1Database, opts: { excludeId?: string } = {}): Promise<MatchAgentProfileRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM match_agent_profiles WHERE status = 'ACTIVE' AND id != ? ORDER BY created_at DESC LIMIT 200`)
    .bind(opts.excludeId ?? "")
    .all<MatchAgentProfileRow>();
  return results ?? [];
}

/** Public credits board only — includes unpaid registrations. Pairing still uses listActiveMatchAgents. */
export async function listPublicBoardMatchAgents(db: D1Database): Promise<MatchAgentProfileRow[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM match_agent_profiles WHERE status IN ('ACTIVE', 'AWAITING_PAYMENT') ORDER BY created_at DESC LIMIT 200`,
    )
    .all<MatchAgentProfileRow>();
  return results ?? [];
}

// ---------------------------------------------------------------------------
// Employer jobs
// ---------------------------------------------------------------------------

export interface CreateMatchJobArgs {
  serviceRequestId: string;
  customerId?: string | null;
  companyName?: string;
  companyConfidential: boolean;
  hrContactName: string;
  hrEmail: string;
  hrPhone?: string;
  roleTitle: string;
  region: string;
  category: string;
  customerType: string;
  minExpYears: number;
  salaryOffered?: string;
  salaryConfidential: boolean;
  providesVehicle: boolean;
  providesEshel: boolean;
  eshelAfterMonths?: number;
  providesStudyFund: boolean;
  vacationDays?: number;
  workDays?: string;
  fridayPolicy?: string;
  workHours?: string;
  weekendVehicleUse: boolean;
  tollRoadsCovered: boolean;
  requiresLicense?: boolean;
  requiredLanguages?: string[];
}

export async function createMatchEmployerJob(db: D1Database, j: CreateMatchJobArgs): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  const langsJson =
    j.requiredLanguages && j.requiredLanguages.length ? JSON.stringify(j.requiredLanguages) : null;
  const shared = [
    id, j.serviceRequestId, j.customerId ?? null, j.companyName ?? null, j.companyConfidential ? 1 : 0,
    j.hrContactName, j.hrEmail, j.hrPhone ?? null, j.roleTitle, j.region, j.category, j.customerType,
    j.minExpYears, j.salaryOffered ?? null, j.salaryConfidential ? 1 : 0,
    j.providesVehicle ? 1 : 0, j.providesEshel ? 1 : 0, j.eshelAfterMonths ?? null, j.providesStudyFund ? 1 : 0,
    j.vacationDays ?? null, j.workDays ?? null, j.fridayPolicy ?? null, j.workHours ?? null,
    j.weekendVehicleUse ? 1 : 0, j.tollRoadsCovered ? 1 : 0,
  ] as const;
  try {
    await db
      .prepare(
        `INSERT INTO match_employer_jobs (
          id, service_request_id, customer_id, company_name, company_confidential, hr_contact_name, hr_email, hr_phone,
          role_title, region, category, customer_type, min_exp_years, salary_offered, salary_confidential,
          provides_vehicle, provides_eshel, eshel_after_months, provides_study_fund, vacation_days,
          work_days, friday_policy, work_hours, weekend_vehicle_use, toll_roads_covered,
          requires_license, required_languages_json, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
      )
      .bind(...shared, j.requiresLicense ? 1 : 0, langsJson, ts, ts)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!/no such column|requires_license|required_languages/i.test(msg)) throw err;
    await db
      .prepare(
        `INSERT INTO match_employer_jobs (
          id, service_request_id, customer_id, company_name, company_confidential, hr_contact_name, hr_email, hr_phone,
          role_title, region, category, customer_type, min_exp_years, salary_offered, salary_confidential,
          provides_vehicle, provides_eshel, eshel_after_months, provides_study_fund, vacation_days,
          work_days, friday_policy, work_hours, weekend_vehicle_use, toll_roads_covered,
          status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
      )
      .bind(...shared, ts, ts)
      .run();
  }
  return id;
}

export async function getMatchEmployerJob(db: D1Database, id: string): Promise<MatchEmployerJobRow | null> {
  const row = await db.prepare(`SELECT * FROM match_employer_jobs WHERE id = ?`).bind(id).first<MatchEmployerJobRow>();
  return row ?? null;
}

export async function listActiveMatchJobs(db: D1Database, opts: { excludeId?: string } = {}): Promise<MatchEmployerJobRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM match_employer_jobs WHERE status = 'ACTIVE' AND id != ? ORDER BY created_at DESC LIMIT 200`)
    .bind(opts.excludeId ?? "")
    .all<MatchEmployerJobRow>();
  return results ?? [];
}

/** Anonymized marketplace snapshot. Never include names, phones, emails, or HR contacts. */
export function parseMatchCategoriesJson(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0).slice(0, 8);
  } catch {
    return [];
  }
}

export interface PublicMatchCandidate {
  region: string;
  categories: string[];
  experienceYears: number;
}

export interface PublicMatchJob {
  region: string;
  category: string;
  roleTitle: string;
  companyName: string | null;
}

/** MATCH is for B2B field sales: driving, distribution and warehouse roles stay off the public feed. */
const NON_FIELD_SALES_ROLE = /נהג|נהיגה|הפצה|מפיץ|מחסן|מחסנאי|מלגז|שליח|ליקוט|לוגיסטיק|הובל|משלוח|driver|warehouse|delivery|forklift/i;

export function isFieldSalesJob(job: Pick<MatchEmployerJobRow, "role_title">): boolean {
  return !NON_FIELD_SALES_ROLE.test(job.role_title ?? "");
}

/** Internal test entries ("בדיקת מערכת …") never reach the public feed. */
const TEST_LISTING = /בדיק(ת|ה)\s*מערכת|(^|[^a-z])test([^a-z]|$)|טסט|דמו|demo/i;

export function isPublicListing(job: Pick<MatchEmployerJobRow, "role_title" | "company_name">): boolean {
  return !TEST_LISTING.test(`${job.role_title ?? ""} ${job.company_name ?? ""}`);
}

export function toPublicMatchListings(
  agents: MatchAgentProfileRow[],
  jobs: MatchEmployerJobRow[],
): { candidates: PublicMatchCandidate[]; jobs: PublicMatchJob[] } {
  return {
    candidates: agents.slice(0, 30).map((a) => ({
      region: a.region,
      categories: parseMatchCategoriesJson(a.categories_json),
      experienceYears: Number(a.experience_years) || 0,
    })),
    jobs: jobs.filter((j) => isFieldSalesJob(j) && isPublicListing(j)).slice(0, 30).map((j) => ({
      region: j.region,
      category: j.category,
      roleTitle: j.role_title,
      companyName: j.company_confidential ? null : j.company_name || null,
    })),
  };
}

// ---------------------------------------------------------------------------
// Match pairs
// ---------------------------------------------------------------------------

export async function upsertMatchPair(db: D1Database, args: { agentId: string; jobId: string; score: number; grade: string }): Promise<{ id: string; isNew: boolean; notified: boolean }> {
  const existing = await db
    .prepare(`SELECT id, notified_at FROM match_pairs WHERE agent_id = ? AND job_id = ?`)
    .bind(args.agentId, args.jobId)
    .first<{ id: string; notified_at: string | null }>();
  if (existing) {
    await db.prepare(`UPDATE match_pairs SET score = ?, grade = ? WHERE id = ?`).bind(args.score, args.grade, existing.id).run();
    return { id: existing.id, isNew: false, notified: Boolean(existing.notified_at) };
  }
  const id = crypto.randomUUID();
  await db
    .prepare(`INSERT INTO match_pairs (id, agent_id, job_id, score, grade, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(id, args.agentId, args.jobId, args.score, args.grade, nowIso())
    .run();
  return { id, isNew: true, notified: false };
}

export async function markMatchPairNotified(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE match_pairs SET notified_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}

export async function listTopMatchPairsForAgent(db: D1Database, agentId: string, limit = 10): Promise<MatchPairRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM match_pairs WHERE agent_id = ? ORDER BY score DESC LIMIT ?`)
    .bind(agentId, limit)
    .all<MatchPairRow>();
  return results ?? [];
}

export async function getMatchEmployerByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<MatchEmployerJobRow | null> {
  const row = await db.prepare(`SELECT * FROM match_employer_jobs WHERE service_request_id = ?`).bind(serviceRequestId).first<MatchEmployerJobRow>();
  return row ?? null;
}

export async function listMatchPairsForServiceRequest(db: D1Database, serviceRequestId: string): Promise<Array<{
  score: number;
  grade: string;
  agent_id: string;
  job_id: string;
  agent_region: string | null;
  job_region: string | null;
  role_title: string | null;
  notified_at: string | null;
}>> {
  const { results } = await db
    .prepare(
      `SELECT p.score, p.grade, p.agent_id, p.job_id, p.notified_at,
              a.region AS agent_region, j.region AS job_region, j.role_title
       FROM match_pairs p
       JOIN match_agent_profiles a ON a.id = p.agent_id
       JOIN match_employer_jobs j ON j.id = p.job_id
       WHERE a.service_request_id = ? OR j.service_request_id = ?
       ORDER BY p.score DESC LIMIT 25`,
    )
    .bind(serviceRequestId, serviceRequestId)
    .all();
  return (results ?? []) as Array<{
    score: number;
    grade: string;
    agent_id: string;
    job_id: string;
    agent_region: string | null;
    job_region: string | null;
    role_title: string | null;
    notified_at: string | null;
  }>;
}

// ---------------------------------------------------------------------------
// Nudge mechanism - gentle reminder to confirm a listing is still active,
// or close it out. Not automated matchmaking, just "are you still there?"
// ---------------------------------------------------------------------------

export async function listStaleActiveMatchAgents(db: D1Database, cutoffIso: string): Promise<MatchAgentProfileRow[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM match_agent_profiles
       WHERE status = 'ACTIVE' AND updated_at < ?
       AND (last_nudged_at IS NULL OR last_nudged_at < ?)`,
    )
    .bind(cutoffIso, cutoffIso)
    .all<MatchAgentProfileRow>();
  return results ?? [];
}

export async function listStaleActiveMatchJobs(db: D1Database, cutoffIso: string): Promise<MatchEmployerJobRow[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM match_employer_jobs
       WHERE status = 'ACTIVE' AND updated_at < ?
       AND (last_nudged_at IS NULL OR last_nudged_at < ?)`,
    )
    .bind(cutoffIso, cutoffIso)
    .all<MatchEmployerJobRow>();
  return results ?? [];
}

export async function markMatchAgentNudged(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE match_agent_profiles SET last_nudged_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}

export async function markMatchJobNudged(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE match_employer_jobs SET last_nudged_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}

/** Called when someone confirms via the status link that their listing is still relevant - resets the staleness clock. */
export async function touchMatchAgentProfile(db: D1Database, id: string): Promise<void> {
  const ts = nowIso();
  await db.prepare(`UPDATE match_agent_profiles SET updated_at = ?, last_nudged_at = NULL WHERE id = ?`).bind(ts, id).run();
}

export async function touchMatchEmployerJob(db: D1Database, id: string): Promise<void> {
  const ts = nowIso();
  await db.prepare(`UPDATE match_employer_jobs SET updated_at = ?, last_nudged_at = NULL WHERE id = ?`).bind(ts, id).run();
}

export async function closeMatchAgentProfile(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE match_agent_profiles SET status = 'CLOSED', updated_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}

export async function closeMatchEmployerJob(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE match_employer_jobs SET status = 'CLOSED', updated_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}

// ---------------------------------------------------------------------------
// Admin dashboard - system-wide views (not scoped to one service request).
// ---------------------------------------------------------------------------

export interface AdminMatchPairRow {
  id: string;
  score: number;
  grade: string;
  notified_at: string | null;
  created_at: string;
  agent_id: string;
  agent_name: string;
  agent_region: string;
  agent_status: string;
  job_id: string;
  role_title: string;
  company_name: string | null;
  company_confidential: number;
  job_region: string;
  job_status: string;
}

export async function listRecentMatchPairs(db: D1Database, limit = 50): Promise<AdminMatchPairRow[]> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.score, p.grade, p.notified_at, p.created_at,
              a.id AS agent_id, a.full_name AS agent_name, a.region AS agent_region, a.status AS agent_status,
              j.id AS job_id, j.role_title, j.company_name, j.company_confidential, j.region AS job_region, j.status AS job_status
       FROM match_pairs p
       JOIN match_agent_profiles a ON a.id = p.agent_id
       JOIN match_employer_jobs j ON j.id = p.job_id
       ORDER BY p.score DESC, p.created_at DESC
       LIMIT ?`,
    )
    .bind(limit)
    .all<AdminMatchPairRow>();
  return results ?? [];
}
