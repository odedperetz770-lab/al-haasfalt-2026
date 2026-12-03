import { namesConflict, normalizeEmployerName } from "./blacklist";
import { hashPassword, hashToken, issueRawToken, minutesFromNow, newSaltHex, nowIso, passwordMeetsPolicy, verifyPassword } from "./crypto";
import type { MatchRole, ProductComplexity } from "./vectors";
import { MATCH_TERRITORIES, PRODUCT_COMPLEXITY, scoreFourVectors, toBlindCard, type FourVectors, type MatchTerritory } from "./vectors";
import { evaluateVehiclePolicy, LEGAL_REVIEW_SUMMARY } from "./legal-car";
import { ensureMatchPlatformSchema } from "./schema-bootstrap";
import { matchGoogleClientId } from "../google-oauth-client";
import { canonicalSiteOrigin, matchGoogleRedirectUri } from "../public-site-origin";
import { recordCustomerAccountSignup } from "../customer-account-signup";
import { fetchOrderDetails } from "../paypal";

export type MatchMailer = (args: { to: string; subject: string; html: string }) => Promise<{ ok: boolean }>;

const SESSION_COOKIE = "match_platform_session";
const TERMS_COOKIE = "match_accepted_terms";
const CANDIDATE_FEE = 35;
const EMPLOYER_FEE = 50;
const LEGAL_FEE = 29;
const SHELLY = "shelly770a@gmail.com";
const GENERIC_AUTH_MSG = "אם הכתובת רשומה במערכת, נשלח מייל עם ההמשך.";

type UserRow = {
  id: string;
  role: MatchRole;
  email: string;
  google_id: string | null;
  password_hash: string | null;
  password_salt: string | null;
  accepted_terms_at?: string | null;
};

type CandidateRow = {
  id: string;
  user_id: string;
  agent_profile_id: string | null;
  territory: MatchTerritory;
  industry_category: string;
  b2b_years_experience: number;
  product_complexity: ProductComplexity;
  current_employer_norm: string | null;
  status: string;
};

type JobRow = {
  id: string;
  user_id: string;
  job_id: string | null;
  company_tax_id: string;
  billing_email: string;
  territory: MatchTerritory;
  industry_category: string;
  min_b2b_years: number;
  product_complexity: ProductComplexity;
  status: string;
};

type MatchRow = {
  id: string;
  candidate_id: string;
  employer_job_id: string;
  score: number;
  status: string;
  unblinded_at: string | null;
};

function json(data: unknown, status = 200, extra?: HeadersInit): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const m = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 14}`;
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function acceptedTermsFromBody(body: Record<string, unknown>): boolean {
  const v = body.acceptedTerms ?? body.accepted_terms;
  return v === true || v === "true" || v === "1" || v === 1;
}

function acceptedTermsFromCookie(request: Request): boolean {
  return parseCookie(request.headers.get("Cookie"), TERMS_COOKIE) === "1";
}

function originOf(request: Request): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function recordMatchPlatformPayment(
  db: D1Database,
  mail: MatchMailer,
  args: {
    kind: "candidate_card" | "employer_net30" | "legal_29";
    amountIls: number;
    userId?: string | null;
    matchId?: string | null;
    serviceRequestId?: string | null;
    paypalOrderId?: string | null;
    companyName?: string | null;
    companyTaxId?: string | null;
    billingEmail?: string | null;
    dueAt?: string | null;
  },
): Promise<string> {
  await ensureMatchPlatformSchema(db);
  const id = crypto.randomUUID();
  const created = nowIso();
  await db
    .prepare(
      `INSERT INTO match_payments (
        id, kind, amount_ils, currency, user_id, match_id, service_request_id, paypal_order_id,
        company_name, company_tax_id, billing_email, due_at, webhook_logged_at, created_at
      ) VALUES (?, ?, ?, 'ILS', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.kind,
      args.amountIls,
      args.userId ?? null,
      args.matchId ?? null,
      args.serviceRequestId ?? null,
      args.paypalOrderId ?? null,
      args.companyName ?? null,
      args.companyTaxId ?? null,
      args.billingEmail ?? null,
      args.dueAt ?? null,
      created,
      created,
    )
    .run();

  const html =
    args.kind === "legal_29"
      ? `<div dir="rtl"><h2>MATCH — בדיקת חוזה (${args.amountIls} ₪ כולל מע״מ)</h2>
         <p>סכום: ${args.amountIls} ₪ כולל מע״מ</p>
         <p>PayPal: ${args.paypalOrderId ?? "-"}</p>
         <p>בקשת שירות: ${args.serviceRequestId ?? "-"}</p>
         <p>תאריך: ${created}</p></div>`
      : args.kind === "candidate_card"
      ? `<div dir="rtl"><h2>MATCH — תשלום סוכן (${args.amountIls} ₪ כולל מע״מ)</h2>
         <p>סכום: ${args.amountIls} ₪ כולל מע״מ</p>
         <p>PayPal: ${args.paypalOrderId ?? "-"}</p>
         <p>בקשת שירות: ${args.serviceRequestId ?? "-"}</p>
         <p>תאריך: ${created}</p></div>`
      : `<div dir="rtl"><h2>MATCH — דרישת מעסיק (${args.amountIls} ₪ כולל מע״מ, שוטף+30)</h2>
         <p>חברה: ${args.companyName ?? "-"}</p>
         <p>ח.פ/ע.מ: ${args.companyTaxId ?? "-"}</p>
         <p>מייל הנהלת חשבונות: ${args.billingEmail ?? "-"}</p>
         <p>סכום: ${args.amountIls} ₪ כולל מע״מ</p>
         <p>לתשלום עד: ${args.dueAt ?? "-"}</p></div>`;
  await mail({
    to: SHELLY,
    subject:
      args.kind === "legal_29"
        ? `[MATCH] בדיקת חוזה ${args.amountIls} ₪ כולל מע״מ — להפקת חשבונית`
        : args.kind === "candidate_card"
          ? `[MATCH] תשלום סוכן ${args.amountIls} ₪ כולל מע״מ — להפקת חשבונית`
          : `[MATCH] דרישת מעסיק ${args.amountIls} ₪ כולל מע״מ שוטף+30`,
    html,
  });
  return id;
}

async function getUserByEmail(db: D1Database, email: string): Promise<UserRow | null> {
  return (await db.prepare(`SELECT * FROM match_users WHERE email = ?`).bind(email.toLowerCase()).first<UserRow>()) ?? null;
}

async function getUser(db: D1Database, id: string): Promise<UserRow | null> {
  return (await db.prepare(`SELECT * FROM match_users WHERE id = ?`).bind(id).first<UserRow>()) ?? null;
}

async function sessionUser(db: D1Database, request: Request): Promise<UserRow | null> {
  const raw = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE);
  if (!raw) return null;
  const hash = await hashToken(raw);
  const row = await db
    .prepare(
      `SELECT u.* FROM match_auth_tokens t JOIN match_users u ON u.id = t.user_id
       WHERE t.token_hash = ? AND t.purpose = 'session' AND t.used_at IS NULL AND t.expires_at > ?`,
    )
    .bind(hash, nowIso())
    .first<UserRow>();
  return row ?? null;
}

async function createSession(db: D1Database, userId: string): Promise<string> {
  const token = issueRawToken();
  await db
    .prepare(
      `INSERT INTO match_auth_tokens (id, user_id, token_hash, purpose, expires_at, created_at)
       VALUES (?, ?, ?, 'session', ?, ?)`,
    )
    .bind(crypto.randomUUID(), userId, await hashToken(token), minutesFromNow(60 * 24 * 14), nowIso())
    .run();
  return token;
}

function vectorsOfCandidate(row: CandidateRow): FourVectors {
  return {
    territory: row.territory,
    industry_category: row.industry_category,
    b2b_years_experience: row.b2b_years_experience,
    product_complexity: row.product_complexity,
  };
}

function vectorsOfJob(row: JobRow): FourVectors {
  return {
    territory: row.territory,
    industry_category: row.industry_category,
    b2b_years_experience: row.min_b2b_years,
    product_complexity: row.product_complexity,
  };
}

async function blacklistBlocks(db: D1Database, candidate: CandidateRow, job: JobRow): Promise<boolean> {
  const listed = await db
    .prepare(`SELECT employer_norm FROM match_blacklists WHERE candidate_id = ?`)
    .bind(candidate.id)
    .all<{ employer_norm: string }>();
  const norms = (listed.results ?? []).map((r) => r.employer_norm);
  if (candidate.current_employer_norm && namesConflict(candidate.current_employer_norm, job.company_tax_id)) return true;
  if (candidate.current_employer_norm && norms.some((n) => namesConflict(n, candidate.current_employer_norm ?? ""))) return true;
  if (job.company_tax_id && norms.some((n) => namesConflict(n, job.company_tax_id))) return true;
  return false;
}

export async function runMatchPlatformReminders(db: D1Database, mail: MatchMailer): Promise<void> {
  await ensureMatchPlatformSchema(db);
  const now = nowIso();
  const pending = await db
    .prepare(`SELECT * FROM match_matches WHERE status = 'PENDING_CANDIDATE'`)
    .all<MatchRow & { invited_at: string | null; reminder_48h_at: string | null; expires_at: string | null; candidate_id: string }>();
  for (const row of pending.results ?? []) {
    if (row.expires_at && row.expires_at < now) {
      await db
        .prepare(`UPDATE match_matches SET status = 'EXPIRED', updated_at = ? WHERE id = ?`)
        .bind(now, row.id)
        .run();
      continue;
    }
    const invited = row.invited_at ? Date.parse(row.invited_at) : 0;
    if (!row.reminder_48h_at && invited && Date.now() - invited >= 48 * 3600_000) {
      const cand = await db.prepare(`SELECT user_id FROM match_candidates WHERE id = ?`).bind(row.candidate_id).first<{ user_id: string }>();
      const user = cand ? await getUser(db, cand.user_id) : null;
      if (user) {
        await mail({
          to: user.email,
          subject: "עדכון חדש בלוח MATCH האישי שלך",
          html: `<div dir="rtl"><p>יש בקשה ממתינה בלוח MATCH האישי שלך.</p></div>`,
        });
      }
      await db.prepare(`UPDATE match_matches SET reminder_48h_at = ?, updated_at = ? WHERE id = ?`).bind(now, now, row.id).run();
      await db
        .prepare(`INSERT INTO match_reminders_log (id, kind, target_id, sent_at) VALUES (?, 'invite_48h', ?, ?)`)
        .bind(crypto.randomUUID(), row.id, now)
        .run();
    }
  }

  const monthAgo = new Date(Date.now() - 30 * 86400_000).toISOString();
  const stale = await db
    .prepare(
      `SELECT c.id, u.email FROM match_candidates c JOIN match_users u ON u.id = c.user_id
       WHERE c.status = 'ACTIVE' AND c.updated_at < ?`,
    )
    .bind(monthAgo)
    .all<{ id: string; email: string }>();
  for (const row of stale.results ?? []) {
    const already = await db
      .prepare(`SELECT id FROM match_reminders_log WHERE kind = 'pool_30d' AND target_id = ? AND sent_at > ?`)
      .bind(row.id, monthAgo)
      .first();
    if (already) continue;
    await mail({
      to: row.email,
      subject: "עדכון חדש בלוח MATCH האישי שלך",
      html: `<div dir="rtl"><p>האם הפרופיל עדיין פעיל במאגר? אפשר לאשר או להסיר בלוח האישי.</p></div>`,
    });
    await db
      .prepare(`INSERT INTO match_reminders_log (id, kind, target_id, sent_at) VALUES (?, 'pool_30d', ?, ?)`)
      .bind(crypto.randomUUID(), row.id, now)
      .run();
  }

}

export type NewCustomerAccountHook = (info: {
  userId: string;
  email: string;
  role: MatchRole;
  method: "password" | "google";
}) => Promise<void>;

async function handleRegister(
  db: D1Database,
  request: Request,
  onNewCustomerAccount?: NewCustomerAccountHook,
): Promise<Response> {
  const body = await readJson(request);
  if (!body) return json({ error: "invalid_json" }, 400);
  const email = asString(body.email).toLowerCase();
  const password = asString(body.password);
  const roleRaw = asString(body.role);
  const role: MatchRole = roleRaw === "employer" ? "employer" : "candidate";
  if (!email.includes("@")) return json({ error: "invalid_input" }, 400);
  if (!passwordMeetsPolicy(password)) return json({ error: "weak_password" }, 400);
  if (!acceptedTermsFromBody(body)) return json({ error: "terms_required" }, 400);
  if (await getUserByEmail(db, email)) return json({ error: "exists" }, 409);
  const salt = newSaltHex();
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO match_users (id, role, email, password_hash, password_salt, created_at, updated_at, accepted_terms_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, role, email, await hashPassword(password, salt), salt, ts, ts, ts)
    .run();
  const signup = { userId: id, email, role, method: "password" as const };
  try {
    await recordCustomerAccountSignup(db, signup);
  } catch (e) {
    console.error("[match-platform] customer_account row", e);
  }
  if (onNewCustomerAccount) {
    try {
      await onNewCustomerAccount(signup);
    } catch (e) {
      console.error("[match-platform] signup admin notify", e);
    }
  }
  const token = await createSession(db, id);
  return json({ ok: true, role }, 201, { "Set-Cookie": sessionCookie(token) });
}

async function handleLogin(db: D1Database, request: Request): Promise<Response> {
  const body = await readJson(request);
  if (!body) return json({ error: "invalid_json" }, 400);
  const user = await getUserByEmail(db, asString(body.email).toLowerCase());
  const password = asString(body.password);
  if (!user?.password_hash || !user.password_salt) return json({ error: "invalid_credentials" }, 401);
  if (!(await verifyPassword(password, user.password_salt, user.password_hash))) {
    return json({ error: "invalid_credentials" }, 401);
  }
  const token = await createSession(db, user.id);
  return json({ ok: true, role: user.role }, 200, { "Set-Cookie": sessionCookie(token) });
}

async function handleMagicStart(db: D1Database, mail: MatchMailer, request: Request): Promise<Response> {
  const body = await readJson(request);
  const email = asString(body?.email).toLowerCase();
  const user = email.includes("@") ? await getUserByEmail(db, email) : null;
  if (user) {
    const token = issueRawToken();
    await db
      .prepare(
        `INSERT INTO match_auth_tokens (id, user_id, token_hash, purpose, expires_at, created_at)
         VALUES (?, ?, ?, 'magic', ?, ?)`,
      )
      .bind(crypto.randomUUID(), user.id, await hashToken(token), minutesFromNow(15), nowIso())
      .run();
    const link = `${originOf(request)}/api/match/auth/magic?token=${token}`;
    await mail({
      to: user.email,
      subject: "עדכון חדש בלוח MATCH האישי שלך",
      html: `<div dir="rtl"><p>קישור כניסה חד-פעמי (בתוקף 15 דקות):</p><p><a href="${link}">כניסה ללוח</a></p></div>`,
    });
  }
  return json({ ok: true, message: GENERIC_AUTH_MSG });
}

async function handleMagicConsume(db: D1Database, request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!token) return json({ error: "missing_token" }, 400);
  const hash = await hashToken(token);
  const row = await db
    .prepare(
      `SELECT * FROM match_auth_tokens WHERE token_hash = ? AND purpose = 'magic' AND used_at IS NULL AND expires_at > ?`,
    )
    .bind(hash, nowIso())
    .first<{ id: string; user_id: string }>();
  if (!row) return json({ error: "invalid_token" }, 401);
  await db.prepare(`UPDATE match_auth_tokens SET used_at = ? WHERE id = ?`).bind(nowIso(), row.id).run();
  const session = await createSession(db, row.user_id);
  return new Response(null, {
    status: 302,
    headers: { Location: "/match/portal/", "Set-Cookie": sessionCookie(session) },
  });
}

async function handleResetRequest(db: D1Database, mail: MatchMailer, request: Request): Promise<Response> {
  const body = await readJson(request);
  const email = asString(body?.email).toLowerCase();
  const user = email.includes("@") ? await getUserByEmail(db, email) : null;
  if (user) {
    const token = issueRawToken();
    await db
      .prepare(
        `INSERT INTO match_password_resets (id, user_id, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(crypto.randomUUID(), user.id, await hashToken(token), minutesFromNow(15), nowIso())
      .run();
    const link = `${originOf(request)}/match/portal/?reset=${token}`;
    await mail({
      to: user.email,
      subject: "עדכון חדש בלוח MATCH האישי שלך",
      html: `<div dir="rtl"><p>איפוס סיסמה (15 דקות, חד-פעמי):</p><p><a href="${link}">המשך</a></p></div>`,
    });
  }
  return json({ ok: true, message: GENERIC_AUTH_MSG });
}

async function handleResetConfirm(db: D1Database, request: Request): Promise<Response> {
  const body = await readJson(request);
  const token = asString(body?.token);
  const password = asString(body?.password);
  if (!passwordMeetsPolicy(password)) return json({ error: "weak_password" }, 400);
  const hash = await hashToken(token);
  const row = await db
    .prepare(`SELECT * FROM match_password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`)
    .bind(hash, nowIso())
    .first<{ id: string; user_id: string }>();
  if (!row) return json({ error: "invalid_token" }, 401);
  const salt = newSaltHex();
  await db
    .prepare(`UPDATE match_users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?`)
    .bind(await hashPassword(password, salt), salt, nowIso(), row.user_id)
    .run();
  await db.prepare(`UPDATE match_password_resets SET used_at = ? WHERE id = ?`).bind(nowIso(), row.id).run();
  return json({ ok: true });
}

function handleGoogleStatus(env: { GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string }): Response {
  return json({ configured: Boolean(matchGoogleClientId(env) && env.GOOGLE_CLIENT_SECRET) });
}

async function handleGoogleStart(env: { GOOGLE_CLIENT_ID?: string }, request: Request): Promise<Response> {
  const clientId = matchGoogleClientId(env);
  if (!clientId) return json({ error: "google_oauth_not_configured" }, 501);
  const redirect = matchGoogleRedirectUri(request);
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", clientId);
  u.searchParams.set("redirect_uri", redirect);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email");
  u.searchParams.set("access_type", "online");
  return Response.redirect(u.toString(), 302);
}

async function handleGoogleCallback(
  db: D1Database,
  env: { GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string },
  request: Request,
  onNewCustomerAccount?: NewCustomerAccountHook,
): Promise<Response> {
  const clientId = matchGoogleClientId(env);
  if (!clientId || !env.GOOGLE_CLIENT_SECRET) return json({ error: "google_oauth_not_configured" }, 501);
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!code) return json({ error: "missing_code" }, 400);
  const redirect = matchGoogleRedirectUri(request);
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirect,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return json({ error: "google_token_failed" }, 401);
  const tokens = (await tokenRes.json()) as { id_token?: string };
  const payload = decodeJwtEmail(tokens.id_token ?? "");
  if (!payload.email || !payload.sub) return json({ error: "google_profile_failed" }, 401);
  let user = await db.prepare(`SELECT * FROM match_users WHERE google_id = ?`).bind(payload.sub).first<UserRow>();
  if (!user) user = await getUserByEmail(db, payload.email);
  const ts = nowIso();
  if (!user) {
    if (!acceptedTermsFromCookie(request)) {
      return Response.redirect(`${canonicalSiteOrigin(request)}/account/?error=terms_required`, 302);
    }
    const id = crypto.randomUUID();
    const email = payload.email.toLowerCase();
    await db
      .prepare(
        `INSERT INTO match_users (id, role, email, google_id, created_at, updated_at, accepted_terms_at) VALUES (?, 'candidate', ?, ?, ?, ?, ?)`,
      )
      .bind(id, email, payload.sub, ts, ts, ts)
      .run();
    user = await getUser(db, id);
    const signup = { userId: id, email, role: "candidate" as const, method: "google" as const };
    try {
      await recordCustomerAccountSignup(db, signup);
    } catch (e) {
      console.error("[match-platform] google customer_account row", e);
    }
    if (onNewCustomerAccount) {
      try {
        await onNewCustomerAccount(signup);
      } catch (e) {
        console.error("[match-platform] google signup admin notify", e);
      }
    }
  } else if (!user.google_id) {
    await db.prepare(`UPDATE match_users SET google_id = ?, updated_at = ? WHERE id = ?`).bind(payload.sub, ts, user.id).run();
  }
  if (!user) return json({ error: "google_user_failed" }, 500);
  const session = await createSession(db, user.id);
  return new Response(null, {
    status: 302,
    headers: { Location: "/match/portal/", "Set-Cookie": sessionCookie(session) },
  });
}

function decodeJwtEmail(idToken: string): { email?: string; sub?: string } {
  try {
    const part = idToken.split(".")[1];
    if (!part) return {};
    const jsonText = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(jsonText) as { email?: string; sub?: string };
  } catch {
    return {};
  }
}

async function handleMe(db: D1Database, request: Request): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user) return json({ error: "unauthorized" }, 401);
  return json({
    id: user.id,
    role: user.role,
    email: user.email,
    accepted_terms_at: user.accepted_terms_at ?? null,
  });
}

async function handleUpsertProfile(db: D1Database, request: Request): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user) return json({ error: "unauthorized" }, 401);
  const body = await readJson(request);
  if (!body) return json({ error: "invalid_json" }, 400);
  const territory = asString(body.territory) as MatchTerritory;
  const industry = asString(body.industry_category);
  const complexity = asString(body.product_complexity) as ProductComplexity;
  const years = Number(body.b2b_years_experience ?? 0);
  if (!MATCH_TERRITORIES.includes(territory) || !PRODUCT_COMPLEXITY.includes(complexity) || !industry) {
    return json({ error: "invalid_vectors" }, 400);
  }
  const ts = nowIso();
  if (user.role === "candidate") {
    const employerNorm = normalizeEmployerName(asString(body.current_employer));
    const existing = await db.prepare(`SELECT id FROM match_candidates WHERE user_id = ?`).bind(user.id).first<{ id: string }>();
    const id = existing?.id ?? crypto.randomUUID();
    if (existing) {
      await db
        .prepare(
          `UPDATE match_candidates SET territory=?, industry_category=?, b2b_years_experience=?, product_complexity=?, current_employer_norm=?, updated_at=? WHERE id=?`,
        )
        .bind(territory, industry, years, complexity, employerNorm || null, ts, id)
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO match_candidates (id, user_id, territory, industry_category, b2b_years_experience, product_complexity, current_employer_norm, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
        )
        .bind(id, user.id, territory, industry, years, complexity, employerNorm || null, ts, ts)
        .run();
    }
    if (employerNorm) {
      await db.prepare(`DELETE FROM match_blacklists WHERE candidate_id = ? AND reason = 'current_employer'`).bind(id).run();
      await db
        .prepare(
          `INSERT INTO match_blacklists (id, candidate_id, employer_norm, reason, created_at) VALUES (?, ?, ?, 'current_employer', ?)`,
        )
        .bind(crypto.randomUUID(), id, employerNorm, ts)
        .run();
    }
    return json({ ok: true, candidateId: id });
  }
  const taxId = asString(body.company_tax_id);
  const billing = asString(body.billing_email) || user.email;
  const existing = await db.prepare(`SELECT id FROM match_employers_jobs WHERE user_id = ? AND status = 'ACTIVE'`).bind(user.id).first<{ id: string }>();
  const id = existing?.id ?? crypto.randomUUID();
  if (existing) {
    await db
      .prepare(
        `UPDATE match_employers_jobs SET company_tax_id=?, billing_email=?, territory=?, industry_category=?, min_b2b_years=?, product_complexity=?, updated_at=? WHERE id=?`,
      )
      .bind(taxId, billing, territory, industry, years, complexity, ts, id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO match_employers_jobs (id, user_id, company_tax_id, billing_email, territory, industry_category, min_b2b_years, product_complexity, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
      )
      .bind(id, user.id, taxId, billing, territory, industry, years, complexity, ts, ts)
      .run();
  }
  return json({ ok: true, jobId: id });
}

async function handleFeed(db: D1Database, request: Request): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user || user.role !== "employer") return json({ error: "unauthorized" }, 401);
  const job = await db
    .prepare(`SELECT * FROM match_employers_jobs WHERE user_id = ? AND status = 'ACTIVE' ORDER BY created_at DESC LIMIT 1`)
    .bind(user.id)
    .first<JobRow>();
  if (!job) return json({ cards: [] });
  const cands = await db.prepare(`SELECT * FROM match_candidates WHERE status = 'ACTIVE'`).all<CandidateRow>();
  const cards = [];
  for (const c of cands.results ?? []) {
    if (await blacklistBlocks(db, c, job)) continue;
    const score = scoreFourVectors(vectorsOfCandidate(c), vectorsOfJob(job));
    cards.push(toBlindCard(c.id, vectorsOfCandidate(c), score));
  }
  cards.sort((a, b) => b.score - a.score);
  return json({ cards });
}

function inviteButtonState(status: string, unblinded: boolean): { state: string; label: string } {
  if (unblinded || status === "APPROVED_VIDEO" || status === "APPROVED_DIRECT") {
    return { state: "unblinded", label: "הפרטים נחשפו — תאם ראיון 🔓" };
  }
  if (status === "PENDING_CANDIDATE") return { state: "pending", label: "ממתין לאישור הסוכן ⏳" };
  return { state: "active", label: "זימון לראיון דיסקרטי (חינם)" };
}

async function handleInvite(
  db: D1Database,
  mail: MatchMailer,
  request: Request,
): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user || user.role !== "employer") return json({ error: "unauthorized" }, 401);
  const body = await readJson(request);
  const candidateId = asString(body?.candidateId);
  const job = await db
    .prepare(`SELECT * FROM match_employers_jobs WHERE user_id = ? AND status = 'ACTIVE' ORDER BY created_at DESC LIMIT 1`)
    .bind(user.id)
    .first<JobRow>();
  const candidate = await db.prepare(`SELECT * FROM match_candidates WHERE id = ? AND status = 'ACTIVE'`).bind(candidateId).first<CandidateRow>();
  if (!job || !candidate) return json({ error: "not_found" }, 404);
  if (await blacklistBlocks(db, candidate, job)) return json({ error: "blacklist_conflict" }, 409);
  const existing = await db
    .prepare(`SELECT * FROM match_matches WHERE candidate_id = ? AND employer_job_id = ?`)
    .bind(candidate.id, job.id)
    .first<MatchRow>();
  if (existing) return json({ match: existing, button: inviteButtonState(existing.status, Boolean(existing.unblinded_at)) });
  const score = scoreFourVectors(vectorsOfCandidate(candidate), vectorsOfJob(job));
  const id = crypto.randomUUID();
  const ts = nowIso();
  const expires = new Date(Date.now() + 5 * 86400_000).toISOString();
  await db
    .prepare(
      `INSERT INTO match_matches (id, candidate_id, employer_job_id, score, status, invited_at, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'PENDING_CANDIDATE', ?, ?, ?, ?)`,
    )
    .bind(id, candidate.id, job.id, score, ts, expires, ts, ts)
    .run();
  const candUser = await getUser(db, candidate.user_id);
  if (candUser) {
    await mail({
      to: candUser.email,
      subject: "עדכון חדש בלוח MATCH האישי שלך",
      html: `<div dir="rtl"><p>יש עדכון בלוח MATCH האישי שלך.</p><p><a href="${originOf(request)}/match/portal/">ללוח</a></p></div>`,
    });
  }
  // Interview invites are free during launch (no Net+30 billing).
  return json({
    matchId: id,
    button: inviteButtonState("PENDING_CANDIDATE", false),
  });
}

async function handleRespond(db: D1Database, mail: MatchMailer, request: Request, matchId: string): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user || user.role !== "candidate") return json({ error: "unauthorized" }, 401);
  const candidate = await db.prepare(`SELECT * FROM match_candidates WHERE user_id = ?`).bind(user.id).first<CandidateRow>();
  const match = await db.prepare(`SELECT * FROM match_matches WHERE id = ?`).bind(matchId).first<MatchRow & { candidate_id: string }>();
  if (!candidate || !match || match.candidate_id !== candidate.id) return json({ error: "not_found" }, 404);
  const body = await readJson(request);
  const action = asString(body?.action);
  const ts = nowIso();
  if (action === "decline") {
    await db
      .prepare(`UPDATE match_matches SET status='DECLINED', candidate_opt_in='DECLINE', updated_at=? WHERE id=?`)
      .bind(ts, matchId)
      .run();
    const job = await db.prepare(`SELECT user_id FROM match_employers_jobs WHERE id = ?`).bind(match.employer_job_id).first<{ user_id: string }>();
    const emp = job ? await getUser(db, job.user_id) : null;
    if (emp) {
      await mail({
        to: emp.email,
        subject: "עדכון חדש בלוח MATCH האישי שלך",
        html: `<div dir="rtl"><p>הבקשה לא התקדמה. אין פרטים מזהים.</p></div>`,
      });
    }
    return json({ ok: true, status: "DECLINED" });
  }
  if (action !== "approve_video" && action !== "approve_direct") return json({ error: "invalid_action" }, 400);
  const status = action === "approve_video" ? "APPROVED_VIDEO" : "APPROVED_DIRECT";
  await db
    .prepare(
      `UPDATE match_matches SET status=?, candidate_opt_in=?, unblinded_at=?, updated_at=? WHERE id=?`,
    )
    .bind(status, action.toUpperCase(), ts, ts, matchId)
    .run();
  if (action === "approve_video") {
    await db
      .prepare(
        `INSERT INTO match_media_video_sessions (id, match_id, ai_insights_json, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        matchId,
        JSON.stringify({ status: "pending_manager", note: "אין ניתוח מיקרו-הבעות אוטומטי. סרטון ההיכרות מתואם ידנית מול עודד (אין הקלטה מיידית בפורטל)." }),
        ts,
      )
      .run();
  }
  return json({ ok: true, status });
}

async function handleDashboard(db: D1Database, request: Request): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user) return json({ error: "unauthorized" }, 401);
  if (user.role === "candidate") {
    const candidate = await db.prepare(`SELECT * FROM match_candidates WHERE user_id = ?`).bind(user.id).first<CandidateRow>();
    const invites = candidate
      ? (await db.prepare(`SELECT id, status, score, unblinded_at FROM match_matches WHERE candidate_id = ?`).bind(candidate.id).all<MatchRow>()).results ?? []
      : [];
    return json({
      role: "candidate",
      email: user.email,
      invites: invites.map((i) => ({
        id: i.id,
        status: i.status,
        score: i.score,
        actions: i.status === "PENDING_CANDIDATE" ? ["approve_video", "approve_direct", "decline"] : [],
      })),
      legalReviews: await listLegalReviewsForUser(db, user.id),
    });
  }
  const job = await db
    .prepare(`SELECT * FROM match_employers_jobs WHERE user_id = ? AND status = 'ACTIVE' ORDER BY created_at DESC LIMIT 1`)
    .bind(user.id)
    .first<JobRow>();
  const matches = job
    ? (await db.prepare(`SELECT * FROM match_matches WHERE employer_job_id = ?`).bind(job.id).all<MatchRow>()).results ?? []
    : [];
  const unblinded = [];
  for (const m of matches) {
    if (!m.unblinded_at) {
      unblinded.push({
        matchId: m.id,
        button: inviteButtonState(m.status, false),
        candidateId: m.candidate_id,
      });
      continue;
    }
    const cand = await db.prepare(`SELECT user_id FROM match_candidates WHERE id = ?`).bind(m.candidate_id).first<{ user_id: string }>();
    const cu = cand ? await getUser(db, cand.user_id) : null;
    const agent = await db
      .prepare(`SELECT full_name, phone, email FROM match_agent_profiles WHERE id = (SELECT agent_profile_id FROM match_candidates WHERE id = ?)`)
      .bind(m.candidate_id)
      .first<{ full_name: string; phone: string; email: string | null }>();
    unblinded.push({
      matchId: m.id,
      button: inviteButtonState(m.status, true),
      contact: agent
        ? { name: agent.full_name, phone: agent.phone, email: agent.email }
        : { email: cu?.email ?? null, name: null, phone: null },
      video: m.status === "APPROVED_VIDEO",
    });
  }
  return json({ role: "employer", matches: unblinded });
}

async function handleDropOff(db: D1Database, request: Request): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user) return json({ error: "unauthorized" }, 401);
  const ts = nowIso();
  if (user.role === "candidate") {
    const cand = await db.prepare(`SELECT * FROM match_candidates WHERE user_id = ?`).bind(user.id).first<CandidateRow>();
    if (!cand) return json({ error: "not_found" }, 404);
    await db.prepare(`UPDATE match_candidates SET status='HIRED_CLOSED', updated_at=? WHERE id=?`).bind(ts, cand.id).run();
    await db.prepare(`UPDATE match_matches SET status='HIRED_CLOSED', updated_at=? WHERE candidate_id=? AND status IN ('PENDING_CANDIDATE','APPROVED_VIDEO','APPROVED_DIRECT','INVITE_READY')`).bind(ts, cand.id).run();
    if (cand.agent_profile_id) {
      await db.prepare(`UPDATE match_agent_profiles SET status='CLOSED', updated_at=? WHERE id=?`).bind(ts, cand.agent_profile_id).run();
    }
  } else {
    await db.prepare(`UPDATE match_employers_jobs SET status='HIRED_CLOSED', updated_at=? WHERE user_id=? AND status='ACTIVE'`).bind(ts, user.id).run();
  }
  return json({ ok: true, status: "HIRED_CLOSED" });
}

const DEFAULT_FOCUS = {
  commission_and_quotas: true,
  company_vehicle_policy: true,
  territory_and_noncompete: true,
  post_termination_rights: true,
};

async function listLegalReviewsForUser(db: D1Database, userId: string) {
  try {
    const rows =
      (
        await db
          .prepare(
            `SELECT r.id, r.status, r.amount_ils, r.submitted_at, r.completed_at, p.overall_risk_score, p.vehicle_policy_audit_json, p.report_pdf_url
             FROM match_legal_contract_reviews r
             LEFT JOIN match_legal_review_reports p ON p.review_request_id = r.id
             WHERE r.user_id = ?
             ORDER BY r.created_at DESC`,
          )
          .bind(userId)
          .all()
      ).results ?? [];
    return rows.map((row) => {
      const r = row as Record<string, unknown>;
      let vehicle = null;
      try {
        vehicle = r.vehicle_policy_audit_json ? JSON.parse(String(r.vehicle_policy_audit_json)) : null;
      } catch {
        vehicle = null;
      }
      return {
        id: r.id,
        status: r.status,
        amount_ils: r.amount_ils,
        submitted_at: r.submitted_at,
        completed_at: r.completed_at,
        overall_risk_score: r.overall_risk_score ?? null,
        vehicle_policy_audit: vehicle,
        report_pdf_url: r.report_pdf_url ?? null,
      };
    });
  } catch {
    return [];
  }
}

async function handleLegalCreate(db: D1Database, request: Request): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user) return json({ error: "unauthorized" }, 401);
  const body = await readJson(request);
  const documentUrl = asString(body?.document_url);
  if (!documentUrl) return json({ error: "missing_document" }, 400);
  const candidate = await db.prepare(`SELECT id FROM match_candidates WHERE user_id = ?`).bind(user.id).first<{ id: string }>();
  const id = crypto.randomUUID();
  const ts = nowIso();
  const focus = body?.focus_areas && typeof body.focus_areas === "object" ? body.focus_areas : DEFAULT_FOCUS;
  await db
    .prepare(
      `INSERT INTO match_legal_contract_reviews (
        id, user_id, candidate_id, document_url, focus_areas_json, specific_concerns, vehicle_audit_enabled,
        amount_ils, status, submitted_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_PAYMENT', ?, ?, ?)`,
    )
    .bind(
      id,
      user.id,
      candidate?.id ?? null,
      documentUrl,
      JSON.stringify(focus),
      asString(body?.specific_concerns) || null,
      body?.vehicle_audit_enabled === false ? 0 : 1,
      LEGAL_FEE,
      ts,
      ts,
      ts,
    )
    .run();
  return json({ ok: true, reviewId: id, amount_ils: LEGAL_FEE, existingCheckout: "/services/before-you-sign/" });
}

async function handleLegalPay(db: D1Database, env: unknown, mail: MatchMailer, request: Request, reviewId: string): Promise<Response> {
  const user = await sessionUser(db, request);
  if (!user) return json({ error: "unauthorized" }, 401);
  const review = await db
    .prepare(`SELECT * FROM match_legal_contract_reviews WHERE id = ? AND user_id = ?`)
    .bind(reviewId, user.id)
    .first<{ id: string; status: string }>();
  if (!review) return json({ error: "not_found" }, 404);
  const body = await readJson(request);
  // The order id comes from the browser: confirm it with PayPal (captured, ILS, enough money, not used
  // before) before anything is recorded or emailed to the bookkeeper.
  const orderId = asString(body?.paypal_order_id);
  if (!orderId) return json({ error: "payment_not_verified" }, 402);
  try {
    const order = await fetchOrderDetails(env as never, orderId);
    const paid = Number(order.amount?.value);
    if (order.status !== "COMPLETED" || order.amount?.currencyCode !== "ILS" || !Number.isFinite(paid) || paid < LEGAL_FEE) {
      return json({ error: "payment_not_verified" }, 402);
    }
  } catch {
    return json({ error: "payment_not_verified" }, 402);
  }
  const used = await db.prepare(`SELECT 1 AS x FROM match_payments WHERE paypal_order_id = ? LIMIT 1`).bind(orderId).first();
  if (used) return json({ error: "payment_already_used" }, 409);
  const ts = nowIso();
  const payId = await recordMatchPlatformPayment(db, mail, {
    kind: "legal_29",
    amountIls: LEGAL_FEE,
    userId: user.id,
    paypalOrderId: asString(body?.paypal_order_id) || null,
    serviceRequestId: asString(body?.service_request_id) || null,
  });
  const evaled = evaluateVehiclePolicy(body?.vehicle);
  await db
    .prepare(
      `UPDATE match_legal_contract_reviews SET status='IN_REVIEW', payment_id=?, service_request_id=?, shelly_notified_at=?, updated_at=? WHERE id=?`,
    )
    .bind(payId, asString(body?.service_request_id) || null, ts, ts, reviewId)
    .run();
  await db
    .prepare(
      `INSERT INTO match_legal_review_reports (
        id, review_request_id, overall_risk_score, executive_summary, red_flags_json,
        verified_standard_clauses_json, vehicle_policy_audit_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      reviewId,
      evaled.risk,
      LEGAL_REVIEW_SUMMARY,
      JSON.stringify(evaled.redFlags),
      JSON.stringify(evaled.standard),
      JSON.stringify(evaled.audit),
      ts,
      ts,
    )
    .run();
  return json({ ok: true, status: "IN_REVIEW", risk: evaled.risk, note: "טיוטה פנימית. נשלח ללקוח לאחר השלמת הניתוח." });
}

async function handleLegalComplete(db: D1Database, request: Request, isAdmin: boolean, reviewId: string): Promise<Response> {
  if (!isAdmin) return json({ error: "unauthorized" }, 401);
  const ts = nowIso();
  await db
    .prepare(`UPDATE match_legal_contract_reviews SET status='COMPLETED', completed_at=?, updated_at=? WHERE id=?`)
    .bind(ts, ts, reviewId)
    .run();
  return json({ ok: true, status: "COMPLETED" });
}

async function handleAdminFinance(db: D1Database, request: Request, isAdmin: boolean): Promise<Response> {
  if (!isAdmin) return json({ error: "unauthorized" }, 401);
  if (request.method === "POST") {
    const body = await readJson(request);
    const id = asString(body?.id);
    const invoiceNo = asString(body?.invoice_no);
    if (!id) return json({ error: "missing_id" }, 400);
    if (invoiceNo) {
      await db
        .prepare(`UPDATE match_payments SET invoice_no = ?, settled_at = COALESCE(settled_at, ?) WHERE id = ?`)
        .bind(invoiceNo, nowIso(), id)
        .run();
    }
    return json({ ok: true });
  }
  const rows = (await db.prepare(`SELECT * FROM match_payments ORDER BY created_at DESC LIMIT 200`).all()).results ?? [];
  return json({ payments: rows });
}

export async function handleMatchPlatformRequest(
  request: Request,
  env: {
    DB: D1Database;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
  },
  mail: MatchMailer,
  isAdmin: boolean,
  onNewCustomerAccount?: NewCustomerAccountHook,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const method = request.method;
  if (!path.startsWith("/api/match")) return null;
  if (path === "/api/match/public-listings" || path.startsWith("/api/match/status")) return null;

  if (!env.DB) return json({ error: "db" }, 503);

  try {
    try {
      await ensureMatchPlatformSchema(env.DB);
    } catch (schemaErr) {
      console.error("[match-platform] schema", schemaErr);
      return json({ error: "schema_error" }, 503);
    }
    if (path === "/api/match/auth/register" && method === "POST") {
      return await handleRegister(env.DB, request, onNewCustomerAccount);
    }
    if (path === "/api/match/auth/login" && method === "POST") return await handleLogin(env.DB, request);
    if (path === "/api/match/auth/magic-link" && method === "POST") return await handleMagicStart(env.DB, mail, request);
    if (path === "/api/match/auth/magic" && method === "GET") return await handleMagicConsume(env.DB, request);
    if (path === "/api/match/auth/google/status" && method === "GET") return handleGoogleStatus(env);
    if (path === "/api/match/auth/google/start" && (method === "GET" || method === "HEAD")) {
      return await handleGoogleStart(env, request);
    }
    if (path === "/api/match/auth/google/callback" && method === "GET") {
      return await handleGoogleCallback(env.DB, env, request, onNewCustomerAccount);
    }
    if (path === "/api/match/auth/password-reset/request" && method === "POST") return await handleResetRequest(env.DB, mail, request);
    if (path === "/api/match/auth/password-reset/confirm" && method === "POST") return await handleResetConfirm(env.DB, request);
    if (path === "/api/match/me" && method === "GET") return await handleMe(env.DB, request);
    if (path === "/api/match/profile" && method === "POST") return await handleUpsertProfile(env.DB, request);
    if (path === "/api/match/feed" && method === "GET") return await handleFeed(env.DB, request);
    if (path === "/api/match/invites" && method === "POST") return await handleInvite(env.DB, mail, request);
    const respond = path.match(/^\/api\/match\/invites\/([a-f0-9-]{36})\/respond$/);
    if (respond && method === "POST") return await handleRespond(env.DB, mail, request, respond[1]);
    if (path === "/api/match/dashboard" && method === "GET") return await handleDashboard(env.DB, request);
    if (path === "/api/match/drop-off" && method === "POST") return await handleDropOff(env.DB, request);
    if (path === "/api/match/legal/reviews" && method === "POST") return await handleLegalCreate(env.DB, request);
    if (path === "/api/match/legal/reviews" && method === "GET") {
      const user = await sessionUser(env.DB, request);
      if (!user) return json({ error: "unauthorized" }, 401);
      return json({ reviews: await listLegalReviewsForUser(env.DB, user.id) });
    }
    const legalPay = path.match(/^\/api\/match\/legal\/reviews\/([a-f0-9-]{36})\/pay$/);
    if (legalPay && method === "POST") return await handleLegalPay(env.DB, env, mail, request, legalPay[1]);
    const legalDone = path.match(/^\/api\/match\/legal\/reviews\/([a-f0-9-]{36})\/complete$/);
    if (legalDone && method === "POST") return await handleLegalComplete(env.DB, request, isAdmin, legalDone[1]);
    if (path === "/api/match/admin/finance" && (method === "GET" || method === "POST")) {
      return await handleAdminFinance(env.DB, request, isAdmin);
    }
    if (path === "/api/match/cron/tick" && method === "POST") {
      if (!isAdmin) return json({ error: "unauthorized" }, 401);
      await runMatchPlatformReminders(env.DB, mail);
      return json({ ok: true });
    }
  } catch (e) {
    console.error("[match-platform]", e);
    return json({ error: "server_error" }, 500);
  }
  return json({ error: "not_found" }, 404);
}

export { CANDIDATE_FEE, EMPLOYER_FEE, LEGAL_FEE, sessionUser as getMatchSessionUser };
