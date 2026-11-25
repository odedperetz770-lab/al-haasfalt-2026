import type { DuplicateAssessment, DuplicateOutcome } from "./deduplication";
import type { BusinessMasterRecord } from "./models";
import { normalizeBusinessName } from "./normalization";
import type { QualityEvaluation } from "./quality";
import type { CandidateFieldEvidence } from "./research-record";
import type { ManualReviewItem } from "./review-queue";

export interface BusinessReviewViewModel {
  businessId: string; displayName: string; normalizedName: string; locality?: string; regionId: string; categoryIds: string[];
  phones: string[]; mobiles: string[]; website?: string; socialLinks: { facebook?: string; instagram?: string; linkedin?: string };
  sourceTypes: string[]; evidenceCount: number; duplicateStatus: DuplicateOutcome; qualityDimensions: QualityEvaluation["dimensions"];
  qualityLevel: QualityEvaluation["level"]; freshness: QualityEvaluation["freshnessStatus"]; missingImportantFields: string[];
  reviewNeeded: boolean; reviewReasons: string[];
}

export function createBusinessReviewViewModel(business: BusinessMasterRecord, evidence: readonly CandidateFieldEvidence[], quality: QualityEvaluation, duplicate?: DuplicateAssessment, reviewItems: readonly ManualReviewItem[] = []): BusinessReviewViewModel {
  return { businessId: business.id, displayName: business.tradingName ?? business.canonicalName, normalizedName: normalizeBusinessName(business.canonicalName),
    locality: business.locality, regionId: business.regionId, categoryIds: [...business.categoryIds], phones: [...business.phones], mobiles: [...business.mobiles], website: business.website,
    socialLinks: { facebook: business.facebook, instagram: business.instagram, linkedin: business.linkedin }, sourceTypes: [...new Set(evidence.map((item) => item.sourceType))], evidenceCount: evidence.length,
    duplicateStatus: duplicate?.outcome ?? "separate", qualityDimensions: quality.dimensions, qualityLevel: quality.level, freshness: quality.freshnessStatus,
    missingImportantFields: [...quality.missingImportantFields], reviewNeeded: quality.level === "review_required" || reviewItems.some((item) => item.status === "pending" || item.status === "needs_research"),
    reviewReasons: reviewItems.filter((item) => item.status === "pending" || item.status === "needs_research").map((item) => item.reason) };
}
