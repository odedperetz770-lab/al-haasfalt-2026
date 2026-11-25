/**
 * Legal facts (section, deadline, amount, ruling) from src/content/legal-facts.json.
 * The UI shows a legal fact only through verifiedFactText: an unverified fact stays hidden
 * (CLAUDE.md, X3 rule). Never read the JSON text directly from a page or component.
 */
import factsJson from "../content/legal-facts.json";

export type LegalFact = { id: string; text: string; source: string; verified: boolean; value?: unknown; verifiedBy?: string };

export const LEGAL_FACTS: readonly LegalFact[] = factsJson as LegalFact[];

export function legalFact(id: string, facts: readonly LegalFact[] = LEGAL_FACTS): LegalFact | undefined {
  return facts.find((f) => f.id === id);
}

/** The fact's text, or null unless it is marked verified: true. */
export function verifiedFactText(id: string, facts: readonly LegalFact[] = LEGAL_FACTS): string | null {
  const fact = legalFact(id, facts);
  return fact && fact.verified === true ? fact.text : null;
}

/** The fact's structured value (amount, days, table), or null unless verified: true and a value is set. */
export function verifiedFactValue<T = unknown>(id: string, facts: readonly LegalFact[] = LEGAL_FACTS): T | null {
  const fact = legalFact(id, facts);
  return fact && fact.verified === true && fact.value != null ? (fact.value as T) : null;
}
