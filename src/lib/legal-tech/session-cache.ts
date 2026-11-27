/**
 * Frictionless State Validation & Progress Persistence
 *
 * Caches step-by-step wizard progress in Cloudflare D1 / in-memory KV,
 * preventing data loss during network hiccups or multi-step wizard abandonment.
 */

import { signToken } from "../quick-approve";
import { constantTimeEqual } from "../constant-time";
import { linkSigningKey } from "../signing-key";
import { exceedsTextCaps } from "../input-limits";

/**
 * Session ids are issued by the server: 32 random hex chars followed by a
 * 16-char tag signed with the link-signing key (48 hex in all). A client cannot
 * pick its own id, and an id can never look like a case id ("lt_case_...").
 * Without a signing key (local dev) any 32+ hex id the server could have issued is accepted.
 */
export async function issueSessionId(secret: string): Promise<string> {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const random = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  if (!secret) return random;
  return random + (await signToken(secret, "lt-session", random)).slice(0, 16);
}

export async function isValidSessionId(id: unknown, secret: string): Promise<boolean> {
  if (typeof id !== "string" || id.startsWith("lt_case_")) return false;
  if (!/^[a-f0-9]{32,64}$/.test(id)) return false;
  if (!secret) return true;
  if (id.length !== 48) return false;
  const random = id.slice(0, 32);
  const tag = (await signToken(secret, "lt-session", random)).slice(0, 16);
  return constantTimeEqual(tag, id.slice(32));
}

export interface WizardProgressPayload {
  session_id: string;
  wizard_type: "small_claim" | "statement_of_defense" | "goready" | "driver_shield" | "insolvency";
  current_step: number;
  form_data: Record<string, any>;
  last_validated_at?: string;
}

// In-memory fallback cache for fast recovery (<5ms)
const IN_MEMORY_SESSION_STORE = new Map<string, {
  wizard_type: string;
  current_step: number;
  form_data: Record<string, any>;
  updated_at: number;
}>();

// Clean up sessions older than 7 days
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cleanupOldSessions() {
  const cutoff = Date.now() - SESSION_TTL_MS;
  for (const [id, entry] of IN_MEMORY_SESSION_STORE.entries()) {
    if (entry.updated_at < cutoff) {
      IN_MEMORY_SESSION_STORE.delete(id);
    }
  }
}

/**
 * Persists wizard state into D1 lt_case_answers or in-memory fallback.
 */
export async function saveWizardState(
  payload: WizardProgressPayload,
  db?: any
): Promise<{ ok: boolean; session_id: string; step: number }> {
  if (!payload || !payload.session_id) {
    throw new Error("Missing required session_id");
  }
  if (String(payload.session_id).startsWith("lt_case_")) {
    throw new Error("Invalid session_id");
  }

  const now = Date.now();
  cleanupOldSessions();

  // Store in fast memory cache
  IN_MEMORY_SESSION_STORE.set(payload.session_id, {
    wizard_type: payload.wizard_type,
    current_step: payload.current_step,
    form_data: payload.form_data,
    updated_at: now,
  });

  // Persist to D1 database if table exists
  if (db) {
    try {
      await db.prepare(`
        INSERT INTO lt_case_answers (
          id, case_id, step_name, question_key, answer_text, created_at
        ) VALUES (?, ?, ?, 'wizard_state', ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET answer_text = excluded.answer_text, created_at = datetime('now')
      `).bind(
        `sess_${payload.session_id}_step_${payload.current_step}`,
        payload.session_id,
        `step_${payload.current_step}`,
        JSON.stringify(payload.form_data)
      ).run();
    } catch (e) {
      console.warn("[SessionCache] D1 save fallback to memory:", e);
    }
  }

  return {
    ok: true,
    session_id: payload.session_id,
    step: payload.current_step,
  };
}

/**
 * Retrieves cached wizard progress to resume seamlessly.
 */
export async function getWizardState(
  sessionId: string,
  db?: any
): Promise<{ ok: boolean; session_id: string; data?: any } | null> {
  if (!sessionId) return null;

  // 1. Check memory cache first (<1ms)
  const cached = IN_MEMORY_SESSION_STORE.get(sessionId);
  if (cached) {
    return {
      ok: true,
      session_id: sessionId,
      data: cached,
    };
  }

  // 2. Fallback to D1
  if (db) {
    try {
      const rows = await db.prepare(`
        SELECT step_name, answer_text, created_at
        FROM lt_case_answers
        WHERE case_id = ? AND question_key = 'wizard_state'
        ORDER BY created_at DESC LIMIT 1
      `).bind(sessionId).first();

      if (rows && rows.answer_text) {
        return {
          ok: true,
          session_id: sessionId,
          data: {
            current_step: Number(String(rows.step_name).replace("step_", "")) || 1,
            form_data: JSON.parse(rows.answer_text),
            updated_at: rows.created_at,
          },
        };
      }
    } catch (e) {
      console.warn("[SessionCache] D1 read error:", e);
    }
  }

  return null;
}

/**
 * Worker API Handler for wizard state persistence
 */
export async function handleSessionCacheApi(
  request: Request,
  env?: any
): Promise<Response> {
  const method = request.method;
  const url = new URL(request.url);

  const secret = linkSigningKey(env || {});

  if (method === "POST") {
    try {
      const body = (await request.json().catch(() => ({}))) as WizardProgressPayload;
      if (!body || typeof body !== "object" || exceedsTextCaps(body.form_data, 20_000, 60_000)) {
        return Response.json({ ok: false, error: "הטקסט ארוך מדי." }, { status: 413 });
      }
      // No id yet: the server issues one and returns it; the client keeps it for later saves and reads.
      if (!body.session_id) {
        body.session_id = await issueSessionId(secret);
      } else if (!(await isValidSessionId(body.session_id, secret))) {
        return Response.json({ ok: false, error: "Invalid session" }, { status: 403 });
      }
      const res = await saveWizardState(body, env?.DB);
      return Response.json(res, { status: 200 });
    } catch (err: any) {
      return Response.json({ ok: false, error: err?.message || "Failed to save state" }, { status: 400 });
    }
  }

  if (method === "GET") {
    const sessionId = url.searchParams.get("session_id") || url.pathname.split("/").pop() || "";
    if (!(await isValidSessionId(sessionId, secret))) {
      return Response.json({ ok: false, error: "Session not found" }, { status: 404 });
    }
    const state = await getWizardState(sessionId, env?.DB);
    if (!state) {
      return Response.json({ ok: false, error: "Session not found" }, { status: 404 });
    }
    return Response.json(state, { status: 200 });
  }

  return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
}
