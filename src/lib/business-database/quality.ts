import type { DuplicateAssessment } from "./deduplication";
import { evaluateFreshness, type FreshnessStatus } from "./freshness";
import type { BusinessMasterRecord } from "./models";
import type { CandidateFieldEvidence } from "./research-record";

export type QualityLevel = "excellent" | "good" | "usable" | "weak" | "review_required";
export interface QualityDimensions { identityCompleteness: number; contactCompleteness: number; locationCompleteness: number; categoryConfidence: number; evidenceStrength: number; freshness: number; duplicateRisk: number }
export interface QualityEvaluation { level: QualityLevel; dimensions: QualityDimensions; missingImportantFields: string[]; recommendedEnrichmentActions: string[]; freshnessStatus: FreshnessStatus; explanations: string[] }

export function evaluateBusinessQuality(business: BusinessMasterRecord, evidence: readonly CandidateFieldEvidence[], duplicate?: DuplicateAssessment, now = new Date()): QualityEvaluation {
  const dimensions: QualityDimensions = {
    identityCompleteness: (business.canonicalName ? 60 : 0) + (business.companyIdentifier ? 25 : 0) + (business.tradingName || business.alternateNames.length ? 15 : 0),
    contactCompleteness: Math.min(100, (business.phones.length || business.mobiles.length ? 35 : 0) + (business.whatsappNumbers.length ? 15 : 0) + (business.websites.length ? 25 : 0) + (business.emails.length ? 15 : 0) + (business.contactPerson ? 10 : 0)),
    locationCompleteness: (business.locality ? 45 : 0) + (business.regionId ? 30 : 0) + (business.address ? 25 : 0),
    categoryConfidence: business.categoryIds.length ? 80 : 0,
    evidenceStrength: Math.min(100, new Set(evidence.map((item) => item.sourceType)).size * 25 + Math.min(25, evidence.length * 5)),
    freshness: evidence.length ? Math.round(evidence.reduce((sum, item) => sum + ({ fresh: 100, aging: 60, stale: 20, unknown: 0 }[evaluateFreshness(item, now)]), 0) / evidence.length) : 0,
    duplicateRisk: duplicate ? Math.max(0, 100 - duplicate.score) : 100,
  };
  const missingImportantFields = [!business.mobile && "mobile", !business.whatsapp && "whatsapp", !business.website && "website", !business.contactPerson && "contactPerson", !business.facebook && !business.instagram && "socialLinks", !business.companyIdentifier && "companyIdentifier"].filter((value): value is string => !!value);
  const recommendedEnrichmentActions = missingImportantFields.map((field) => `Find and verify ${field}`);
  const freshnessStatus: FreshnessStatus = dimensions.freshness >= 80 ? "fresh" : dimensions.freshness >= 50 ? "aging" : dimensions.freshness > 0 ? "stale" : "unknown";
  const average = Object.values(dimensions).reduce((sum, value) => sum + value, 0) / Object.keys(dimensions).length;
  const review = !!duplicate?.requiresManualReview || dimensions.identityCompleteness < 60 || dimensions.locationCompleteness < 45;
  const level: QualityLevel = review ? "review_required" : average >= 85 ? "excellent" : average >= 70 ? "good" : average >= 50 ? "usable" : "weak";
  return { level, dimensions, missingImportantFields, recommendedEnrichmentActions, freshnessStatus, explanations: [`Dimensional average: ${Math.round(average)}`, `${new Set(evidence.map((item) => item.sourceType)).size} independent source types`] };
}
