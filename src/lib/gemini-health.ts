// Tells you when Gemini has stopped working, instead of you hearing it from a
// customer.
//
// This exists because of a real incident (2026-09-18): the free-tier key's
// quota was fully spent, so CV Polish drafting, scanned-CV OCR, the
// before-you-sign Q&A, screening video summaries and contract checking all
// failed silently for an unknown length of time. Every call site already had a
// try/catch that logged to the console and moved on - and nobody reads a
// Worker console.
//
// Deliberately deduplicated per day per kind: an exhausted quota fails every
// single request, and a hundred identical alerts is the same as none.

export type GeminiFailureKind = "quota" | "auth" | "other";
export type AiProviderLabel = "Claude" | "Gemini";

export interface GeminiFailureNote {
  kind: GeminiFailureKind;
  provider?: AiProviderLabel;
  status: number | null;
  detail: string;
  service: string;
}

let healthTableChecked = false;

async function ensureGeminiHealthTable(db: D1Database): Promise<void> {
  if (healthTableChecked) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS gemini_health_alerts (
        alert_key TEXT PRIMARY KEY,
        first_seen_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        hits INTEGER NOT NULL DEFAULT 1,
        detail TEXT
      )`,
    )
    .run();
  healthTableChecked = true;
}

function detectProvider(error: unknown, text: string): AiProviderLabel {
  const errObj = error as { provider?: string } | null;
  if (errObj && typeof errObj === "object") {
    if (errObj.provider === "gemini") return "Gemini";
    if (errObj.provider === "anthropic") return "Claude";
  }
  if (/gemini|generativelanguage|GOOGLE_AI|RESOURCE_EXHAUSTED|API_KEY_INVALID/i.test(text) && !/claude|anthropic/i.test(text)) {
    return "Gemini";
  }
  return "Claude";
}

/** Classifies an error thrown by an AI provider helper and records which provider failed. */
export function classifyGeminiError(error: unknown): GeminiFailureNote {
  const text = String(error);
  const statusMatch = text.match(/\b(4\d\d|5\d\d)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : null;
  let kind: GeminiFailureKind = "other";
  if (status === 429 || /quota|RESOURCE_EXHAUSTED|rate limit/i.test(text)) kind = "quota";
  else if (status === 401 || status === 403 || /API key|PERMISSION_DENIED|API_KEY_INVALID/i.test(text)) kind = "auth";
  return { kind, provider: detectProvider(error, text), status, detail: text.slice(0, 400), service: "" };
}

function alertSubject(note: GeminiFailureNote): string {
  const provider = note.provider ?? "Claude";
  if (note.kind === "quota") return `מכסת ${provider} מומשה — שירותי AI באתר לא עובדים`;
  if (note.kind === "auth") return `מפתח ${provider} נדחה — שירותי AI באתר לא עובדים`;
  return `שגיאת ${provider} חוזרת באתר`;
}

function alertHtml(note: GeminiFailureNote, affected: string[]): string {
  const provider = note.provider ?? "Claude";
  const isGemini = provider === "Gemini";
  const action = isGemini
    ? note.kind === "quota"
      ? `<p><strong>מה לעשות:</strong> להפעיל חיוב בפרויקט שאליו משויך המפתח — <a href="https://aistudio.google.com/apikey">aistudio.google.com/apikey</a>. אותו מפתח, בלי שינוי באתר. לחלופין המכסה מתאפסת מעצמה בתחילת היום הבא.</p>`
      : note.kind === "auth"
        ? `<p><strong>מה לעשות:</strong> לבדוק את הסוד <code>GEMINI_API_KEY</code> ב-Cloudflare — המפתח נדחה, לא נגמר.</p>`
        : `<p><strong>מה לעשות:</strong> לבדוק את הפירוט למטה. אם זה חוזר, ייתכן שינוי בצד גוגל.</p>`
    : note.kind === "quota"
      ? `<p><strong>מה לעשות:</strong> לבדוק יתרה ומגבלות שימוש בחשבון Anthropic — <a href="https://console.anthropic.com/settings/billing">console.anthropic.com/settings/billing</a>.</p>`
      : note.kind === "auth"
        ? `<p><strong>מה לעשות:</strong> לבדוק את הסוד <code>ANTHROPIC_API_KEY</code> ב-Cloudflare — המפתח נדחה, לא נגמר.</p>`
        : `<p><strong>מה לעשות:</strong> לבדוק את הפירוט למטה. אם זה חוזר, ייתכן עומס או תקלה בצד Anthropic.</p>`;
  const providerSourceLabel = isGemini ? "פירוט מגוגל" : "פירוט מ-Anthropic (Claude)";
  return `<div dir="rtl" style="font-family:Heebo,Arial,sans-serif;color:#1a2a4a">
    <h2 style="margin:0 0 10px">${alertSubject(note)}</h2>
    <p>התקלה זוהתה בשירות: <strong>${note.service || "לא צוין"}</strong> (${provider})${note.status ? ` · HTTP ${note.status}` : ""}</p>
    ${action}
    <p><strong>שירותים שנפגעים כשזה קורה:</strong> ${affected.join(" · ")}</p>
    <p style="font-size:12px;color:#667">${providerSourceLabel}: ${note.detail.replace(/[<>]/g, "")}</p>
    <p style="font-size:12px;color:#667">התראה זו נשלחת פעם ביום לכל סוג תקלה, גם אם היא חוזרת בכל בקשה.</p>
  </div>`;
}

/** Services that stop producing output when Gemini is down. */
const AI_DEPENDENT_SERVICES = [
  "CV Polish / קורות חיים לבכירים (ניסוח)",
  "OCR לקורות חיים סרוקים",
  "שאלות-תשובות ב'לפני שחותמים'",
  "סיכומי וידאו בסינון מועמדים",
  "בדיקת חוזה העסקה",
];

/**
 * Records a Gemini failure and sends at most one ops alert per kind per day.
 *
 * Never throws and never blocks the caller: a monitoring path must not be able
 * to break the request it is monitoring, so every failure here is swallowed.
 */
export async function noteGeminiFailure(
  env: { DB?: D1Database },
  error: unknown,
  service: string,
  sendOpsAlert: (args: { subject: string; html: string }) => Promise<unknown>,
): Promise<void> {
  try {
    const note = { ...classifyGeminiError(error), service };
    if (!env.DB) return;
    await ensureGeminiHealthTable(env.DB);
    const day = new Date().toISOString().slice(0, 10);
    const key = `${note.kind}:${day}`;
    const now = new Date().toISOString();
    const existing = await env.DB.prepare(`SELECT hits FROM gemini_health_alerts WHERE alert_key = ?`)
      .bind(key)
      .first<{ hits: number }>();
    if (existing) {
      await env.DB.prepare(`UPDATE gemini_health_alerts SET last_seen_at = ?, hits = hits + 1 WHERE alert_key = ?`)
        .bind(now, key)
        .run();
      return;
    }
    await env.DB.prepare(
      `INSERT INTO gemini_health_alerts (alert_key, first_seen_at, last_seen_at, hits, detail) VALUES (?, ?, ?, 1, ?)`,
    )
      .bind(key, now, now, note.detail)
      .run();
    await sendOpsAlert({ subject: alertSubject(note), html: alertHtml(note, AI_DEPENDENT_SERVICES) });
  } catch {
    // Monitoring must never surface as a user-facing error.
  }
}

export interface GeminiHealthRow {
  alert_key: string;
  first_seen_at: string;
  last_seen_at: string;
  hits: number;
  detail: string | null;
}

/** Recent failure buckets, for the admin dashboard. */
export async function listGeminiHealth(db: D1Database, limit = 7): Promise<GeminiHealthRow[]> {
  await ensureGeminiHealthTable(db);
  const { results } = await db
    .prepare(`SELECT * FROM gemini_health_alerts ORDER BY first_seen_at DESC LIMIT ?`)
    .bind(limit)
    .all<GeminiHealthRow>();
  return results ?? [];
}

/**
 * One minimal live call to Claude (Haiku, a single token), used only on the
 * failure path to find out WHY an AI step produced nothing.
 */
export async function probeClaudeHealth(
  apiKey: string,
): Promise<{ ok: boolean; kind: GeminiFailureKind; status: number | null; detail: string }> {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 1, messages: [{ role: "user", content: "1" }] }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return { ok: true, kind: "other", status: 200, detail: "" };
    const body = (await res.text().catch(() => "")).slice(0, 200);
    const kind: GeminiFailureKind = res.status === 429 ? "quota" : res.status === 401 || res.status === 403 ? "auth" : "other";
    return { ok: false, kind, status: res.status, detail: body };
  } catch (e) {
    return { ok: false, kind: "other", status: null, detail: String(e).slice(0, 200) };
  }
}

/**
 * Called when an AI step produced no output. Establishes whether Claude is the
 * reason, alerts once a day if so, and tells the caller what to show.
 * Returns a Hebrew line for the admin view when Claude is at fault, and null
 * when Claude is healthy (the empty output was then a property of the input).
 */
export async function explainMissingAiOutput(
  env: { DB?: D1Database; ANTHROPIC_API_KEY?: string },
  service: string,
  sendOpsAlert: (args: { subject: string; html: string }) => Promise<unknown>,
): Promise<string | null> {
  if (!env.ANTHROPIC_API_KEY) {
    return "לא הופק פלט AI: לא מוגדר מפתח Claude (ANTHROPIC_API_KEY) באתר.";
  }
  const health = await probeClaudeHealth(env.ANTHROPIC_API_KEY);
  if (health.ok) return null;
  await noteGeminiFailure(env, `Claude HTTP ${health.status} ${health.detail}`, service, sendOpsAlert);
  if (health.kind === "quota") {
    return "לא הופק פלט AI: מכסת Claude מומשה או שנגמרה היתרה בחשבון Anthropic. זו לא בעיה בקובץ שהלקוח העלה.";
  }
  if (health.kind === "auth") {
    return "לא הופק פלט AI: מפתח Claude נדחה. יש לבדוק את הסוד ANTHROPIC_API_KEY ב-Cloudflare.";
  }
  return `לא הופק פלט AI: שגיאה בצד Claude${health.status ? ` (HTTP ${health.status})` : ""}.`;
}
