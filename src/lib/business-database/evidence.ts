import type { Business } from "./models";
import type { CandidateFieldEvidence, ResearchSourceType } from "./research-record";
import { calculateFieldConfidence } from "./source-confidence";

export type EvidenceField = keyof Business | "categoryIds" | "brands" | "description" | "alternateNames";

export interface ResolvedFieldValue {
  field: EvidenceField;
  value: string;
  confidence: number;
  sourceTypes: ResearchSourceType[];
  evidence: CandidateFieldEvidence[];
}

export function groupEvidenceByFieldAndValue(evidence: readonly CandidateFieldEvidence[]): Map<string, CandidateFieldEvidence[]> {
  const groups = new Map<string, CandidateFieldEvidence[]>();
  for (const item of evidence) {
    const key = `${String(item.field)}\u0000${item.value.normalize("NFKC").trim().toLocaleLowerCase()}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

export function resolveEvidenceValues(evidence: readonly CandidateFieldEvidence[]): ResolvedFieldValue[] {
  return [...groupEvidenceByFieldAndValue(evidence).values()].map((items) => ({
    field: items[0].field as EvidenceField,
    value: items[0].value,
    confidence: calculateFieldConfidence(items),
    sourceTypes: [...new Set(items.map((item) => item.sourceType))],
    evidence: items,
  })).sort((a, b) => b.confidence - a.confidence);
}

export function evidenceForField(evidence: readonly CandidateFieldEvidence[], field: EvidenceField): CandidateFieldEvidence[] {
  return evidence.filter((item) => item.field === field);
}
