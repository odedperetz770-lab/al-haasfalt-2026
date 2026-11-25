import type { DuplicateAssessment } from "./deduplication";
import type { DomainResult } from "./domain-results";
import type { BusinessCategoryAssignment, BusinessMasterRecord } from "./models";
import type { QualityEvaluation, QualityLevel } from "./quality";
import type { CandidateFieldEvidence } from "./research-record";
import type { ManualReviewItem } from "./review-queue";

export interface PackBusinessInput {
  business: BusinessMasterRecord;
  evidence: readonly CandidateFieldEvidence[];
  quality: QualityEvaluation;
  duplicate?: DuplicateAssessment;
  reviewItems?: readonly ManualReviewItem[];
}

export interface PackBuildOptions {
  packId: string;
  title: string;
  regionId: string;
  categoryId: string;
  minimumQuality: Exclude<QualityLevel, "review_required">;
  businesses: readonly PackBusinessInput[];
  categoryAssignments: readonly BusinessCategoryAssignment[];
  generatedAt?: string;
}

export interface PackBusinessRow {
  businessId: string;
  businessName: string;
  tradingName?: string;
  locality?: string;
  regionId: string;
  categoryIds: string[];
  phones: string[];
  mobiles: string[];
  whatsappNumbers: string[];
  emails: string[];
  websites: string[];
  facebook?: string;
  instagram?: string;
  contactPerson?: string;
  companyIdentifier?: string;
  evidenceCount: number;
  sourceTypes: string[];
  lastVerifiedAt?: string;
  qualityLevel: QualityLevel;
  freshness: QualityEvaluation["freshnessStatus"];
}

export interface PackQualitySummary {
  totalBusinesses: number;
  withPhone: number;
  withMobile: number;
  withWhatsapp: number;
  withWebsite: number;
  withFacebook: number;
  withInstagram: number;
  withOwnerOrContact: number;
  averageEvidenceCount: number;
  freshCount: number;
  agingCount: number;
  staleCount: number;
  excludedManualReviewCount: number;
}

export interface BuiltDatabasePack {
  metadata: {
    id: string;
    title: string;
    regionId: string;
    categoryId: string;
    priceAgorot: 2000;
    currency: "ILS";
    businessCount: number;
    generatedAt: string;
    freshnessSummary: Pick<PackQualitySummary, "freshCount" | "agingCount" | "staleCount">;
  };
  businesses: PackBusinessRow[];
  qualitySummary: PackQualitySummary;
}

const QUALITY_RANK: Record<Exclude<QualityLevel, "review_required">, number> = { weak: 0, usable: 1, good: 2, excellent: 3 };

function latestVerifiedAt(evidence: readonly CandidateFieldEvidence[]): string | undefined {
  return evidence.map((item) => item.lastVerifiedAt ?? item.collectedAt).filter((value) => !Number.isNaN(Date.parse(value))).sort().at(-1);
}

export function summarizePackQuality(rows: readonly PackBusinessRow[], excludedManualReviewCount = 0): PackQualitySummary {
  const count = (predicate: (row: PackBusinessRow) => boolean) => rows.filter(predicate).length;
  return {
    totalBusinesses: rows.length,
    withPhone: count((row) => row.phones.length > 0),
    withMobile: count((row) => row.mobiles.length > 0),
    withWhatsapp: count((row) => row.whatsappNumbers.length > 0),
    withWebsite: count((row) => row.websites.length > 0),
    withFacebook: count((row) => !!row.facebook),
    withInstagram: count((row) => !!row.instagram),
    withOwnerOrContact: count((row) => !!row.contactPerson),
    averageEvidenceCount: rows.length ? Math.round((rows.reduce((sum, row) => sum + row.evidenceCount, 0) / rows.length) * 10) / 10 : 0,
    freshCount: count((row) => row.freshness === "fresh"),
    agingCount: count((row) => row.freshness === "aging"),
    staleCount: count((row) => row.freshness === "stale"),
    excludedManualReviewCount,
  };
}

export function buildDatabasePack(options: PackBuildOptions): DomainResult<BuiltDatabasePack> {
  if (!options.packId || !options.title || !options.regionId || !options.categoryId) {
    return { ok: false, issues: [{ code: "INVALID_PACK_CONFIGURATION", message: "Pack ID, title, region, and category are required", severity: "error" }] };
  }
  const assignedIds = new Set(options.categoryAssignments.filter((assignment) => assignment.categoryId === options.categoryId).map((assignment) => assignment.businessId));
  const seen = new Set<string>();
  let excludedManualReviewCount = 0;
  const rows: PackBusinessRow[] = [];
  for (const input of options.businesses) {
    const business = input.business;
    if (business.status !== "active" || business.regionId !== options.regionId || seen.has(business.id)) continue;
    if (!assignedIds.has(business.id) && !business.categoryIds.includes(options.categoryId)) continue;
    const pendingReview = input.reviewItems?.some((item) => item.status === "pending" || item.status === "needs_research") ?? false;
    const unresolvedDuplicate = input.duplicate && input.duplicate.outcome !== "separate" && input.duplicate.outcome !== "definite_duplicate";
    if (pendingReview || unresolvedDuplicate || input.quality.level === "review_required") { excludedManualReviewCount++; continue; }
    if (input.duplicate?.outcome === "definite_duplicate") continue;
    if (QUALITY_RANK[input.quality.level] < QUALITY_RANK[options.minimumQuality]) continue;
    seen.add(business.id);
    rows.push({
      businessId: business.id, businessName: business.canonicalName, tradingName: business.tradingName, locality: business.locality,
      regionId: business.regionId, categoryIds: [...business.categoryIds], phones: [...business.phones], mobiles: [...business.mobiles],
      whatsappNumbers: [...business.whatsappNumbers], emails: [...business.emails], websites: [...business.websites], facebook: business.facebook,
      instagram: business.instagram, contactPerson: business.contactPerson, companyIdentifier: business.companyIdentifier,
      evidenceCount: input.evidence.length, sourceTypes: [...new Set(input.evidence.map((item) => item.sourceType))],
      lastVerifiedAt: latestVerifiedAt(input.evidence), qualityLevel: input.quality.level, freshness: input.quality.freshnessStatus,
    });
  }
  const qualitySummary = summarizePackQuality(rows, excludedManualReviewCount);
  return { ok: true, issues: [], value: {
    metadata: { id: options.packId, title: options.title, regionId: options.regionId, categoryId: options.categoryId, priceAgorot: 2000, currency: "ILS", businessCount: rows.length, generatedAt: options.generatedAt ?? new Date().toISOString(), freshnessSummary: { freshCount: qualitySummary.freshCount, agingCount: qualitySummary.agingCount, staleCount: qualitySummary.staleCount } },
    businesses: rows, qualitySummary,
  } };
}
