/**
 * Marks how well a /ask/ answer is backed by the sources that were passed to
 * the model. Pure and deterministic: no network, no model.
 *
 * A "claim sentence" has a digit, a shekel amount, or one of the words
 * סעיף / יום / ימים / חודש / תקנה. It is backed when it cites [n] for an
 * existing source AND a number from the sentence appears in that source's text.
 */
export type VerificationLevel = "verified" | "partial" | "unverified";

export interface AnswerVerification {
  level: VerificationLevel;
  /** Claim sentences that are not backed by a cited source. */
  uncited: number;
  /** [n] markers that point to no source. */
  badRefs: number[];
}

export interface VerifiableSource {
  n: number;
  text: string;
}

const CITATION = /\[(\d+(?:\s*[,،]\s*\d+)*)\]/g;
const CLAIM_WORDS = /₪|סעיף|תקנה|תקנות|חודש|(?:^|[^א-ת])(?:יום|ימים|יומיים)(?![א-ת])/;

function normalizeNumbers(s: string): string {
  // "39,900" and "39900" are the same number.
  return s.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
}

function citedNumbers(sentence: string): number[] {
  const out: number[] = [];
  for (const m of sentence.matchAll(CITATION)) {
    for (const part of m[1].split(/[,،]/)) out.push(Number(part.trim()));
  }
  return out;
}

function splitSentences(answer: string): string[] {
  const out: string[] = [];
  for (const line of answer.split(/\r?\n/)) {
    // Split after . ! ? when followed by whitespace or the end ("1.5" stays whole).
    for (const part of line.split(/(?<=[.!?])(?=\s|$)/)) {
      const t = part.trim();
      if (t) out.push(t);
    }
  }
  return out;
}

export function verifyAnswer(answer: string, sources: VerifiableSource[]): AnswerVerification {
  const byN = new Map<number, string>();
  for (const s of sources) byN.set(s.n, normalizeNumbers(s.text));

  const badRefs = new Set<number>();
  let claims = 0;
  let backed = 0;

  for (const raw of splitSentences(answer)) {
    const cited = citedNumbers(raw);
    for (const n of cited) if (!byN.has(n)) badRefs.add(n);

    // Drop the citations and a leading list marker before looking for claims.
    const body = normalizeNumbers(raw.replace(CITATION, " ").replace(/^\s*\d+[.)]\s+/, ""));
    const numbers = [...new Set(body.match(/\d+(?:\.\d+)?/g) ?? [])];
    if (!(numbers.length > 0 || CLAIM_WORDS.test(body))) continue;
    claims++;

    const ok = cited.some((n) => {
      const text = byN.get(n);
      if (text === undefined) return false;
      return numbers.some((num) => new RegExp(`(?<![\\d.])${num.replace(".", "\\.")}(?!\\d)`).test(text));
    });
    if (ok) backed++;
  }

  const bad = [...badRefs].sort((a, b) => a - b);
  const uncited = claims - backed;
  let level: VerificationLevel;
  if (claims === 0) level = "partial";
  else if (backed === 0) level = "unverified";
  else if (uncited === 0 && bad.length === 0) level = "verified";
  else level = "partial";
  return { level, uncited, badRefs: bad };
}
