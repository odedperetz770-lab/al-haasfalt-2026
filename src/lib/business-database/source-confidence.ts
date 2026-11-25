import type { CandidateFieldEvidence, ResearchSourceType } from "./research-record";

export type ConfidenceBand = "higher" | "medium" | "contextual";

export interface SourceConfidenceRule {
  sourceType: ResearchSourceType;
  band: ConfidenceBand;
  defaultConfidence: number;
  guidance: string;
}

export const SOURCE_CONFIDENCE_POLICY: Record<ResearchSourceType, SourceConfidenceRule> = {
  "business-website": { sourceType: "business-website", band: "higher", defaultConfidence: 0.9, guidance: "Strong for the business's own contact and identity claims; still verify freshness." },
  "manufacturer-or-distributor": { sourceType: "manufacturer-or-distributor", band: "higher", defaultConfidence: 0.88, guidance: "Strong for an active commercial relationship and published dealer details." },
  "public-business-registry": { sourceType: "public-business-registry", band: "higher", defaultConfidence: 0.95, guidance: "Strong for registry facts only; it may not reflect current trading details." },
  google: { sourceType: "google", band: "medium", defaultConfidence: 0.75, guidance: "Useful business listing evidence; ownership and freshness can vary." },
  easy: { sourceType: "easy", band: "medium", defaultConfidence: 0.7, guidance: "Useful directory evidence that should be corroborated when practical." },
  "yellow-pages": { sourceType: "yellow-pages", band: "medium", defaultConfidence: 0.7, guidance: "Useful directory evidence that should be corroborated when practical." },
  facebook: { sourceType: "facebook", band: "contextual", defaultConfidence: 0.6, guidance: "Useful when the page is clearly official and current." },
  instagram: { sourceType: "instagram", band: "contextual", defaultConfidence: 0.6, guidance: "Useful when the account is clearly official and current." },
  "public-directory": { sourceType: "public-directory", band: "contextual", defaultConfidence: 0.55, guidance: "Supporting evidence; assess provenance and freshness." },
  "manual-research": { sourceType: "manual-research", band: "contextual", defaultConfidence: 0.65, guidance: "Confidence depends on the references recorded by the researcher." },
  other: { sourceType: "other", band: "contextual", defaultConfidence: 0.4, guidance: "Unknown provenance; require review or corroboration." },
};

/** Independent corroboration raises confidence without making source priority absolute. */
export function calculateFieldConfidence(evidence: readonly CandidateFieldEvidence[]): number {
  const independentSources = new Map<ResearchSourceType, number>();
  for (const item of evidence) {
    const confidence = item.confidence ?? SOURCE_CONFIDENCE_POLICY[item.sourceType].defaultConfidence;
    independentSources.set(item.sourceType, Math.max(independentSources.get(item.sourceType) ?? 0, confidence));
  }
  let remainingDoubt = 1;
  for (const confidence of independentSources.values()) remainingDoubt *= 1 - Math.max(0, Math.min(1, confidence));
  return Math.round((1 - remainingDoubt) * 100) / 100;
}
