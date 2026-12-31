import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { cleanQuestion, deleteOldQuestions, QUESTION_LOG_DAYS } from "./question-log.ts";
import { classifyGate } from "./public-gate.ts";

test("cleanQuestion masks emails, phones in every common form and long numbers", () => {
  for (const p of ["050-123-4567", "0501234567", "050 1234567", "050-1234567", "(050) 123-4567", "03-6123456", "077-1234567", "+972-50-123-4567", "+972501234567", "972 50 123 4567"]) {
    const out = cleanQuestion(`תחזרו אליי ל ${p} בבקשה`);
    assert.ok(!/\d/.test(out), `${p} -> ${out}`);
    assert.ok(out.startsWith("תחזרו אליי ל [PHONE]") && out.endsWith("בבקשה"), out);
  }
  assert.equal(cleanQuestion("המייל a.b@c.co.il"), "המייל [EMAIL]");
  assert.equal(cleanQuestion("דוח מספר 90512345678"), "דוח מספר [NUMBER]");
  assert.equal(cleanQuestion("ת.ז 123456789"), "ת.ז [NUMBER]");
});

test("cleanQuestion keeps ordinary numbers readable", () => {
  for (const q of ["תביעה עד 39,900 ₪ ב-2026", "עיכוב של 9 שעות, 1,199 ₪", "דיון ב-31.12.2026", "סעיף 30א"]) assert.equal(cleanQuestion(q), q);
  assert.equal(cleanQuestion("א".repeat(500)).length, 300);
});

test("questions older than 90 days are deleted from both tables; a missing table does not throw", async () => {
  const sql = new DatabaseSync(":memory:");
  const db = { prepare: (s: string) => ({ bind: (...v: unknown[]) => ({ run: async () => sql.prepare(s).run(...(v as string[])) }) }) };
  await deleteOldQuestions(db);
  const now = Date.now();
  const ago = (d: number) => new Date(now - d * 86_400_000).toISOString();
  for (const t of ["assistant_unanswered_log", "concierge_log"]) {
    sql.exec(`CREATE TABLE ${t} (id TEXT, created_at TEXT)`);
    sql.prepare(`INSERT INTO ${t} VALUES ('old', ?), ('new', ?)`).run(ago(QUESTION_LOG_DAYS + 1), ago(QUESTION_LOG_DAYS - 1));
  }
  await deleteOldQuestions(db, now);
  for (const t of ["assistant_unanswered_log", "concierge_log"]) assert.deepEqual(sql.prepare(`SELECT id FROM ${t}`).all().map((r) => r.id), ["new"]);
  await deleteOldQuestions(undefined);
});

test("the assistant is rate limited, uses the cleaner, and the policy (he / ar) says what happens", () => {
  const rule = classifyGate("/api/assistant/chat", "POST");
  assert.deepEqual(rule?.limits.map((l) => [l.limit, l.windowSec]), [[30, 3600], [100, 86400]]);
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  for (const p of ["src/lib/oded-assistant-ai.ts", "src/lib/ai-agents/concierge-agent.ts"]) {
    const s = read(p);
    assert.ok(s.includes("cleanQuestion(") && s.includes("deleteOldQuestions("), p);
  }
  const he = read("src/pages/privacy.astro");
  assert.ok(he.includes('id="assistant"') && he.includes(`${QUESTION_LOG_DAYS} יום`) && he.includes("Anthropic"));
  assert.ok(read("src/pages/ar/privacy.astro").includes('id="assistant"'));
  const w = read("src/components/OdedAssistantWidget.astro");
  assert.ok(w.includes('id="oded-privacy"') && !w.includes("oded-mute-btn"));
});
