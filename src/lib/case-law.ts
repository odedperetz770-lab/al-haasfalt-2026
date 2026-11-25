/**
 * Retrieval over the imported Supreme Court verdicts (case_law, see
 * migration 0053 and scripts/import_case_law.py). The AI may cite a verdict
 * only if it arrives through here, with its exact case number.
 */
import type { D1Database } from "@cloudflare/workers-types";

export interface CaseLawRow {
  case_number: string;
  case_name: string;
  court: string;
  decision_date: string | null;
  topic: string;
  excerpt: string;
}

/** Topics searched for each service (see TOPICS in the import script). */
export const SERVICE_CASE_TOPICS: Record<string, string[]> = {
  driver_shield: ["traffic", "municipal"],
  small_claim_filing: ["small_claims", "contracts", "consumer", "torts"],
  statement_of_defense: ["small_claims", "contracts", "consumer", "torts"],
  goready: ["labor"],
  goready_inheritance: ["inheritance"],
  goready_torts: ["torts"],
  goready_civil: ["small_claims", "contracts", "consumer", "rental"],
  employer_claim: ["labor"],
  worsened_terms: ["labor"],
  "before-you-sign": ["labor", "contracts"],
  deposit_recovery: ["rental", "small_claims", "contracts"],
  deal_cancellation: ["consumer", "small_claims", "contracts"],
};

const STOPWORDS = new Set(
  "של את על עם לא כי אם גם או אבל כל זה זו זאת הוא היא הם הן אני אנחנו אתם יש אין היה היתה היו להיות רק עוד כבר מאוד לפי בין אחרי לפני כדי אשר שלא מה מי איך למה כמו ללא אצל".split(" "),
);

/** Distinct content words from the case facts, longest first (most specific). */
export function queryTerms(text: string, max = 12): string[] {
  const out: string[] = [];
  for (const raw of (text || "").replace(/[^֐-׿a-zA-Z0-9\s]/g, " ").split(/\s+/)) {
    const w = raw.trim();
    if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
    out.push(w);
    // Common one-letter prefixes (ו/ה/ב/ל) also searched without them: "והעובד" -> "העובד" -> "עובד".
    let base = w;
    while (base.length >= 5 && /^[והבל]/.test(base)) {
      base = base.slice(1);
      if (!STOPWORDS.has(base)) out.push(base);
    }
  }
  return [...new Set(out)].sort((a, b) => b.length - a.length).slice(0, max);
}

export async function searchCaseLaw(
  db: D1Database | undefined,
  text: string,
  opts: { topics?: string[]; limit?: number } = {},
): Promise<CaseLawRow[]> {
  if (!db) return [];
  const terms = queryTerms(text);
  if (!terms.length) return [];
  const match = terms.map((t) => `"${t.replace(/"/g, "")}"`).join(" OR ");
  const topics = opts.topics?.length ? opts.topics : null;
  try {
    const { results } = await db.prepare(`
      SELECT c.case_number, c.case_name, c.court, c.decision_date, c.topic, c.excerpt
      FROM case_law_fts f JOIN case_law c ON c.id = f.rowid
      WHERE case_law_fts MATCH ?1
        ${topics ? `AND c.topic IN (${topics.map((_, i) => `?${i + 3}`).join(", ")})` : ""}
      ORDER BY bm25(case_law_fts)
      LIMIT ?2
    `).bind(match, opts.limit ?? 3, ...(topics ?? [])).all<CaseLawRow>();
    return results ?? [];
  } catch (e) {
    // Table not imported yet, or an FTS syntax edge case: no case law rather than a failure.
    console.warn("[case-law] search failed", e);
    return [];
  }
}

export function formatCaseLawForPrompt(rows: CaseLawRow[], charsEach = 1400): string {
  if (!rows.length) return "";
  const parts = rows.map((r) => {
    const excerpt = r.excerpt.length > charsEach ? r.excerpt.slice(0, charsEach) + "…" : r.excerpt;
    return `### ${r.case_number} — ${r.case_name}\n${r.court}${r.decision_date ? `, ${r.decision_date}` : ""}\n${excerpt}`;
  });
  return [
    "",
    "פסקי דין של בתי המשפט בישראל שנשלפו מהמאגר לפי עובדות המקרה (מאגרים פתוחים). פסק דין של ערכאה דיונית (שלום, תעבורה, תביעות קטנות) אינו תקדים מחייב — הציגו אותו כדוגמה לאופן שבו בית משפט הכריע, לא כהלכה:",
    "מותר לצטט פסק דין רק מתוך הרשימה הזו ורק עם מספר התיק כפי שהוא מופיע כאן. אסור להזכיר פסק דין אחר, ואסור להמציא מספר תיק או ציטוט. אם פסק דין לא רלוונטי למקרה — אל תשתמשו בו:",
    ...parts,
  ].join("\n\n");
}

/** Verdicts for a service, searched by the facts and restricted to its topics, plus the prompt block. */
export async function caseLawFor(db: D1Database | undefined, serviceKey: string, facts: string): Promise<{ rows: CaseLawRow[]; block: string }> {
  const rows = await searchCaseLaw(db, facts, { topics: SERVICE_CASE_TOPICS[serviceKey], limit: 3 });
  return { rows, block: formatCaseLawForPrompt(rows) };
}

/** One line per source actually handed to the AI for this document. */
export function groundingLines(statutes: Array<{ title: string; url: string }>, verdicts: CaseLawRow[]): string[] {
  return [
    ...statutes.map((st) => `לשון החוק: ${st.title} (${st.url})`),
    ...verdicts.map((v) => `פסק דין: ${v.case_number} — ${v.case_name}${v.decision_date ? ` (${v.decision_date})` : ""}, ${v.court}`),
  ];
}
