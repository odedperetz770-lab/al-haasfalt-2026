/**
 * Free-text questions kept for improving the site (assistant_unanswered_log, concierge_log).
 * Before saving: emails, phone numbers and long numbers are masked. After QUESTION_LOG_DAYS the
 * rows are deleted, by the next question that arrives (no cron needed). Privacy policy §8 says the same.
 */
export const QUESTION_LOG_DAYS = 90;

type Db = { prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown> } } };

/** Masks emails, then "+972 50-123-4567" style phones, then any other run of 6+ digits (ID, ticket, card). */
export function cleanQuestion(text: string, max = 300): string {
  return String(text || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL]")
    .replace(/(?<!\d)(?:\+|00)?972[-\s().]*(?:\d[-\s().]*){7,9}\d?(?!\d)/g, "[PHONE] ")
    .replace(/(?<!\d)\(?0\d{1,2}\)?[-\s.]*\d(?:[-\s.]*\d){6}(?!\d)/g, "[PHONE]")
    .replace(/(?<!\d)\d(?:[- ]?\d){5,}(?!\d)/g, "[NUMBER]")
    .replace(/ {2,}/g, " ")
    .trim()
    .slice(0, max);
}

const TABLES = ["assistant_unanswered_log", "concierge_log"] as const;

/** Never throws: a missing table or a DB error must not block an answer. */
export async function deleteOldQuestions(db: Db | null | undefined, nowMs = Date.now()): Promise<void> {
  if (!db) return;
  const cut = new Date(nowMs - QUESTION_LOG_DAYS * 86_400_000).toISOString();
  for (const table of TABLES) {
    try {
      await db.prepare(`DELETE FROM ${table} WHERE created_at < ?`).bind(cut).run();
    } catch {
      // the table is created on the first saved question
    }
  }
}
