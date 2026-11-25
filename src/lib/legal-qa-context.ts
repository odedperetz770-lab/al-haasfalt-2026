/**
 * Retrieval for "יש לי שאלה": law passages, court decisions and mirrored
 * explanatory sources that match the question, numbered for citation.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { findLaws, getLawText } from "./israeli-law-source";
import { searchCaseLaw } from "./case-law";
import { mirroredSource } from "./knowledge-bases/source-context";
import { SERVICE_KNOWLEDGE_PACKS, type ServiceKnowledgeId } from "./knowledge-bases/packs";
import { verifiedFactText } from "./legal-facts";
import { smallClaimFeeFactLine } from "./small-claim-rules";
import { bestPassages, questionTerms, type QaSource, type QaTopic } from "./legal-qa";

const MAX_LAW_SOURCES = 4;
const MAX_GUIDE_SOURCES = 3;
const MAX_VERDICTS = 3;

export async function buildQaSources(db: D1Database, topic: QaTopic, question: string, clarifications: string[]): Promise<QaSource[]> {
  const terms = questionTerms(`${question} ${clarifications.join(" ")}`);
  const out: QaSource[] = [];
  const add = (s: Omit<QaSource, "n">) => out.push({ ...s, n: out.length + 1 });

  // Site-verified facts come first and override everything else.
  for (const id of topic.facts ?? []) {
    const text = id === "small-claims-fee-formula" ? (smallClaimFeeFactLine() ?? verifiedFactText(id)) : verifiedFactText(id);
    if (text) add({ kind: "fact", title: "עובדות מאומתות באתר", text });
  }

  // Laws: the topic's statutes, keep the passages that match the question.
  const lawHits: Array<{ title: string; url: string; passages: string[]; score: number; asOf?: string }> = [];
  for (const title of topic.laws) {
    try {
      const [row] = await findLaws(db, title, 1);
      if (!row) continue;
      const law = await getLawText(db, row.law_id);
      if (!law?.text) continue;
      let passages = bestPassages(law.text, terms, { maxChars: 1100, count: 2 });
      if (!passages.length && lawHits.length < 2) {
        // Fallback: take the initial operative sections of the statute so grounding is never empty
        const initial = law.text.slice(0, 1100).trim();
        if (initial) passages = [initial];
      }
      if (passages.length) lawHits.push({ title: law.title, url: law.url, passages, score: passages.length, asOf: law.fetched_at });
    } catch (e) {
      console.warn("[qa] law lookup failed", title, e);
    }
  }
  for (const h of lawHits.slice(0, MAX_LAW_SOURCES)) add({ kind: "law", title: h.title, url: h.url, text: h.passages.join("\n…\n"), asOf: h.asOf });

  // Explanatory sources mirrored for the related services (Wikipedia, official guides).
  const seen = new Set<string>();
  const guides: Array<{ title: string; url: string; text: string; score: number; asOf?: string }> = [];
  for (const packId of topic.packs) {
    const pack = SERVICE_KNOWLEDGE_PACKS[packId as ServiceKnowledgeId];
    for (const src of pack?.sources ?? []) {
      if (seen.has(src.source_url)) continue;
      seen.add(src.source_url);
      const row = mirroredSource(src.source_url);
      if (!row?.text) continue;
      const passages = bestPassages(row.text, terms, { maxChars: 800, count: 1 });
      if (!passages.length) continue;
      const score = terms.filter((t) => passages[0].includes(t)).length;
      guides.push({ title: src.source_name, url: src.source_url, text: passages[0], score, asOf: row.fetchedAt || undefined });
    }
  }
  guides.sort((a, b) => b.score - a.score);
  for (const g of guides.slice(0, MAX_GUIDE_SOURCES)) add({ kind: "guide", title: g.title, url: g.url, text: g.text, asOf: g.asOf });

  // Court decisions matching the facts, within the topic.
  const verdicts = await searchCaseLaw(db, `${question} ${clarifications.join(" ")}`, { topics: topic.caseTopics, limit: MAX_VERDICTS });
  for (const v of verdicts) {
    add({
      kind: "verdict",
      title: `${v.case_number} — ${v.case_name}, ${v.court}${v.decision_date ? `, ${v.decision_date}` : ""}`,
      text: v.excerpt.length > 1100 ? v.excerpt.slice(0, 1100) + "…" : v.excerpt,
    });
  }
  return out;
}
