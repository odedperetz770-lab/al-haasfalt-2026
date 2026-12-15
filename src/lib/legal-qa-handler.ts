/**
 * POST /api/ask — the free "יש לי שאלה" flow. Answers only from retrieved
 * sources, with hard daily limits so the prepaid AI budget cannot be drained:
 * per visitor (hashed IP) and overall (ASK_DAILY_CAP, default 40).
 */
import type { D1Database } from "@cloudflare/workers-types";
import { AiGenerationError, generateText, type GenerateEnv } from "./ai-generate";
import { QA_DISCLAIMER_SUFFIX, QA_TOPICS, oldestAsOf, qaSystemPrompt, qaUserPrompt, topicById } from "./legal-qa";
import { buildQaSources } from "./legal-qa-context";
import { fixFeeMinimum } from "./small-claim-rules";
import { verifyAnswer } from "./answer-verification";

export interface AskEnv extends GenerateEnv {
  DB: D1Database;
  ASK_DAILY_CAP?: string;
}

const PER_VISITOR_DAILY = 5;
const DEFAULT_DAILY_CAP = 40;

async function hashIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ask:${ip}`));
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureTables(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS legal_qa_usage (day TEXT NOT NULL, visitor TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, visitor))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS legal_qa_log (
      id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, topic TEXT NOT NULL, question TEXT NOT NULL,
      sources INTEGER NOT NULL, laws INTEGER NOT NULL, verdicts INTEGER NOT NULL, guides INTEGER NOT NULL,
      answered INTEGER NOT NULL, model TEXT)`),
  ]);
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function handleAskTopics(): Response {
  return json({
    ok: true,
    topics: QA_TOPICS.map((t) => ({ id: t.id, label: t.label, icon: t.icon, clarify: t.clarify, sensitive: Boolean(t.sensitive) })),
  });
}

export async function handleAsk(request: Request, env: AskEnv): Promise<Response> {
  let body: { topic?: string; question?: string; clarifications?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "בקשה לא תקינה" }, 400);
  }
  const topic = topicById(String(body.topic ?? ""));
  const question = String(body.question ?? "").trim().slice(0, 1200);
  const clarifications = Array.isArray(body.clarifications) ? body.clarifications.map((c) => String(c).slice(0, 80)).slice(0, 4) : [];
  if (!topic) return json({ ok: false, error: "בחרו נושא" }, 400);
  if (question.length < 8) return json({ ok: false, error: "כתבו את השאלה במשפט אחד לפחות" }, 400);

  await ensureTables(env.DB);
  const day = new Date().toISOString().slice(0, 10);
  const visitor = await hashIp(request.headers.get("CF-Connecting-IP") ?? "unknown");
  const cap = Math.max(0, Number(env.ASK_DAILY_CAP ?? DEFAULT_DAILY_CAP) || DEFAULT_DAILY_CAP);
  const usage = await env.DB.prepare(
    `SELECT COALESCE(SUM(count), 0) AS total, COALESCE(SUM(CASE WHEN visitor = ?2 THEN count END), 0) AS mine FROM legal_qa_usage WHERE day = ?1`,
  ).bind(day, visitor).first<{ total: number; mine: number }>();
  if (Number(usage?.mine ?? 0) >= PER_VISITOR_DAILY) {
    return json({ ok: false, limit: true, error: `אפשר לשאול עד ${PER_VISITOR_DAILY} שאלות ביום. נשמח לעזור שוב מחר, או דרך אחד השירותים למטה.`, referrals: topic.referrals }, 429);
  }
  if (Number(usage?.total ?? 0) >= cap) {
    return json({ ok: false, limit: true, error: "הגענו למכסת השאלות היומית של האתר. נסו שוב מחר, או המשיכו לאחד השירותים למטה.", referrals: topic.referrals }, 429);
  }
  // Count before the call, so parallel requests cannot slip past the cap.
  await env.DB.prepare(
    `INSERT INTO legal_qa_usage (day, visitor, count) VALUES (?1, ?2, 1) ON CONFLICT(day, visitor) DO UPDATE SET count = count + 1`,
  ).bind(day, visitor).run();

  const sources = await buildQaSources(env.DB, topic, question, clarifications);
  const counts = {
    laws: sources.filter((s) => s.kind === "law").length,
    verdicts: sources.filter((s) => s.kind === "verdict").length,
    guides: sources.filter((s) => s.kind === "guide").length,
  };
  const asOf = oldestAsOf(sources);
  const publicSources = sources.map((s) => ({ n: s.n, kind: s.kind, title: s.title, url: s.url ?? null }));
  const log = (answered: boolean, model: string | null) =>
    env.DB.prepare(
      `INSERT INTO legal_qa_log (created_at, topic, question, sources, laws, verdicts, guides, answered, model) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(new Date().toISOString(), topic.id, question, sources.length, counts.laws, counts.verdicts, counts.guides, answered ? 1 : 0, model).run().catch(() => undefined);

  if (!sources.length) {
    await log(false, null);
    return json({
      ok: true,
      answer: `במקורות שבידינו לא נמצא מידע שעונה על השאלה הזו, ולכן לא נענה עליה מהזיכרון. נסו לנסח אותה אחרת (למשל עם מילים כמו 'פיצויים', 'דוח', 'פיקדון'), או המשיכו לשירות המתאים למטה.\n\n${QA_DISCLAIMER_SUFFIX}`,
      sources: [],
      counts,
      asOf,
      referrals: topic.referrals,
    });
  }

  try {
    const result = await generateText(env, "legal_qa", {
      system: qaSystemPrompt(topic),
      prompt: qaUserPrompt(topic, question, clarifications, sources),
      maxTokens: 4096,
    });
    await log(true, result.model);
    const answerText = fixFeeMinimum(result.text);
    const hasDisclaimer =
      answerText.includes("ℹ️ תשובה זו מספקת מידע משפטי כללי בלבד") ||
      answerText.includes("תשובה זו מספקת מידע משפטי כללי בלבד ואינה מהווה ייעוץ משפטי");
    const finalAnswer = hasDisclaimer
      ? answerText
      : `${answerText.trim()}\n\n${QA_DISCLAIMER_SUFFIX}`;
    const verification = verifyAnswer(answerText, sources.map((s) => ({ n: s.n, text: s.text })));
    return json({ ok: true, answer: finalAnswer, sources: publicSources, counts, asOf, referrals: topic.referrals, verification });
  } catch (e) {
    console.error("[ask] generation failed", e instanceof AiGenerationError ? `${e.kind}: ${e.message}` : e);
    await log(false, null);
    return json({
      ok: false,
      error: "לא הצלחנו לנסח תשובה כרגע. המקורות שנמצאו לשאלה שלך מופיעים למטה.",
      sources: publicSources,
      counts,
      asOf,
      referrals: topic.referrals,
    }, 503);
  }
}
