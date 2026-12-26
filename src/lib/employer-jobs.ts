/**
 * Free employer field-sales job submissions (/shetach/jobs/ -> POST /api/jobs/submit).
 * Stored as `pending` in D1 until Oded clicks the one-time HMAC-signed approval link emailed to support@.
 * Approved jobs appear in GET /api/jobs with `source: "employer"` ("פורסם ע״י המעסיק") for 30 days.
 */
import { JOB_REGIONS, type BoardJob } from "./jobs-board";

export interface EmployerJobRow {
  id: string;
  company: string;
  role: string;
  region: string;
  sector: string;
  description: string;
  apply_contact: string;
  status: "pending" | "approved" | "deleted";
  token_used: number;
  published_at: string;
  expires_at: string;
  created_at: string;
}

export interface EmployerJobInput {
  company: string;
  role: string;
  region: string;
  sector: string;
  description: string;
  applyContact: string;
}

const VALID_SUBMIT_REGIONS: readonly string[] = JOB_REGIONS.filter((r) => r !== "הכל");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DAY_MS = 86_400_000;

export async function ensureEmployerJobsTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS employer_jobs (
        id TEXT PRIMARY KEY,
        company TEXT NOT NULL,
        role TEXT NOT NULL,
        region TEXT NOT NULL,
        sector TEXT NOT NULL,
        description TEXT NOT NULL,
        apply_contact TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        token_used INTEGER NOT NULL DEFAULT 0,
        published_at TEXT NOT NULL DEFAULT '',
        expires_at TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS employer_job_rate_limits (
        ip_hash TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL
      )`,
    )
    .run();
}

/** Persistent D1 rate limiter: max 3 submissions per rolling 60 minutes per IP hash. */
export async function checkEmployerJobRateLimit(
  db: D1Database,
  ipHash: string,
  maxPerHour = 3,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; count: number }> {
  await ensureEmployerJobsTable(db);
  const cutoff = nowMs - 3_600_000;
  // Prune old entries outside the 1-hour window
  await db.prepare("DELETE FROM employer_job_rate_limits WHERE created_at_ms < ?").bind(cutoff).run();
  const row = await db
    .prepare("SELECT COUNT(*) AS cnt FROM employer_job_rate_limits WHERE ip_hash = ? AND created_at_ms >= ?")
    .bind(ipHash, cutoff)
    .first<{ cnt: number }>();
  const count = Number(row?.cnt ?? 0);
  if (count >= maxPerHour) {
    return { allowed: false, count };
  }
  await db
    .prepare("INSERT INTO employer_job_rate_limits (ip_hash, created_at_ms) VALUES (?, ?)")
    .bind(ipHash, nowMs)
    .run();
  return { allowed: true, count: count + 1 };
}

export function validateEmployerJobInput(
  raw: Record<string, unknown>,
): { ok: true; data: EmployerJobInput } | { ok: false; error: string } {
  const honeypot = String(raw.website ?? raw.hp ?? "").trim();
  if (honeypot) return { ok: false, error: "שליחה נדחתה (בדיקת ספאם)." };

  const agreed = raw.agreedTerms === true || raw.agreedTerms === "1" || raw.agreedTerms === "on" || raw.agreedTerms === "true";
  if (!agreed) return { ok: false, error: "יש לאשר את תנאי הפרסום לפני השליחה." };

  const clean = (v: unknown, max: number) =>
    String(v ?? "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);

  const company = clean(raw.company, 100);
  const role = clean(raw.role, 120);
  const region = clean(raw.region, 40);
  const sector = clean(raw.sector, 80);
  const description = clean(raw.description, 400);
  const applyContact = clean(raw.applyContact, 240);

  if (company.length < 2) return { ok: false, error: "יש להזין שם חברה (לפחות 2 תווים)." };
  if (role.length < 3) return { ok: false, error: "יש להזין שם תפקיד ברור (לפחות 3 תווים)." };
  if (!VALID_SUBMIT_REGIONS.includes(region)) return { ok: false, error: "יש לבחור אזור מהרשימה." };
  if (sector.length < 2) return { ok: false, error: "יש להזין תחום פעילות." };
  if (description.length < 15) return { ok: false, error: "יש להזין תיאור קצר של המשרה (לפחות 15 תווים)." };

  const isEmail = EMAIL_RE.test(applyContact);
  let isHttps = false;
  if (!isEmail) {
    try {
      const u = new URL(applyContact);
      isHttps = u.protocol === "https:" && u.hostname.includes(".");
    } catch {
      isHttps = false;
    }
  }
  if (!isEmail && !isHttps) {
    return { ok: false, error: "יש להזין כתובת מייל תקינה או קישור HTTPS מלא להגשת מועמדות." };
  }

  return { ok: true, data: { company, role, region, sector, description, applyContact } };
}

export async function signEmployerJobToken(id: string, action: "approve" | "remove", secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret || "al-haasfalt-employer-jobs-v1"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${action}:${id}`));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export async function verifyEmployerJobToken(
  id: string,
  action: "approve" | "remove",
  provided: string,
  secret: string,
): Promise<boolean> {
  if (!provided || provided.length < 16) return false;
  const expected = await signEmployerJobToken(id, action, secret);
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  return diff === 0;
}

export function employerRowToBoardJob(row: EmployerJobRow): BoardJob {
  const isEmail = EMAIL_RE.test(row.apply_contact);
  const sourceUrl = isEmail
    ? `mailto:${row.apply_contact}?subject=${encodeURIComponent(`מועמדות למשרת ${row.role} — דרך על האספלט`)}`
    : row.apply_contact;
  return {
    id: row.id,
    title: row.role,
    company_field: `${row.company} · ${row.sector}`,
    region: row.region,
    role: row.role,
    tags: [row.sector, "פורסם ע״י המעסיק"],
    note: row.description,
    source_url: sourceUrl,
    published_at: row.published_at,
    expires_at: row.expires_at,
    source: "employer",
  };
}

export function employerExpiryIso(now = new Date()): { publishedAt: string; expiresAt: string } {
  const publishedAt = now.toISOString().slice(0, 10);
  const expiresAt = new Date(now.getTime() + 30 * DAY_MS).toISOString().slice(0, 10);
  return { publishedAt, expiresAt };
}

export async function listApprovedEmployerJobs(db: D1Database, now = new Date()): Promise<BoardJob[]> {
  try {
    await ensureEmployerJobsTable(db);
    const today = now.toISOString().slice(0, 10);
    const res = await db
      .prepare(
        `SELECT id, company, role, region, sector, description, apply_contact, status, token_used, published_at, expires_at, created_at
         FROM employer_jobs
         WHERE status = 'approved' AND expires_at >= ?
         ORDER BY published_at DESC, created_at DESC
         LIMIT 100`,
      )
      .bind(today)
      .all<EmployerJobRow>();
    return (res.results ?? []).map(employerRowToBoardJob);
  } catch {
    return [];
  }
}
