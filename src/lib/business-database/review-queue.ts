import type { CandidateFieldEvidence } from "./research-record";

export type ReviewReason = "probable_duplicate" | "possible_duplicate" | "conflicting_data" | "uncertain_category" | "weak_evidence" | "missing_critical_contact" | "inactive_business_suspicion" | "ambiguous_region" | "import_validation_issue";
export type ReviewSeverity = "low" | "medium" | "high";
export type ReviewStatus = "pending" | "approved" | "rejected" | "merged" | "needs_research";
export interface ManualReviewItem { id: string; subjectId: string; subjectType: "candidate" | "business"; reason: ReviewReason; severity: ReviewSeverity; evidence: CandidateFieldEvidence[]; recommendedAction: string; status: ReviewStatus; createdAt: string; updatedAt: string }

export function createReviewItem(input: Omit<ManualReviewItem, "id" | "status" | "createdAt" | "updatedAt">, createId: () => string = () => crypto.randomUUID(), now: () => string = () => new Date().toISOString()): ManualReviewItem {
  const timestamp = now();
  return { ...input, id: createId(), status: "pending", createdAt: timestamp, updatedAt: timestamp };
}
