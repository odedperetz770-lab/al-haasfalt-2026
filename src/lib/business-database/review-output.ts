import type { DuplicateOutcome } from "./deduplication";
import type { ResearchSourceType } from "./research-record";

export interface BusinessCandidateReviewOutput {
  candidateId: string;
  normalizedBusinessName: string;
  locality?: string;
  categoryIds: string[];
  phone?: string;
  mobile?: string;
  website?: string;
  socialLinks: { facebook?: string; instagram?: string };
  evidenceCount: number;
  sources: ResearchSourceType[];
  confidence: number;
  duplicateStatus: DuplicateOutcome;
  reviewNeeded: boolean;
  missingImportantFields: string[];
}
