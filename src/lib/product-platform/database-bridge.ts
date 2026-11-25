import type { BuiltDatabasePack } from "../business-database/pack-builder";
import type { Product } from "./models";

export interface DatabasePackSellabilityThresholds {
  minimumBusinessCount: number;
  minimumUsableRatio: number;
  maximumStaleRatio: number;
  maximumUnresolvedReviewCount: number;
  maximumDuplicateRiskRatio: number;
  minimumContactCompletenessRatio: number;
  minimumAverageQualityScore: number;
}

export const DEFAULT_DATABASE_PACK_THRESHOLDS: DatabasePackSellabilityThresholds = {
  minimumBusinessCount: 20,
  minimumUsableRatio: 0.8,
  maximumStaleRatio: 0.25,
  maximumUnresolvedReviewCount: 0,
  maximumDuplicateRiskRatio: 0.05,
  minimumContactCompletenessRatio: 0.7,
  minimumAverageQualityScore: 60,
};

export type SellabilityStatus = "sellable" | "sellable-with-warning" | "not-ready";

export interface SellabilityReason {
  code: string;
  severity: "warning" | "blocking";
  message: string;
  actual?: number;
  threshold?: number;
}

export interface DatabasePackSellabilityInput {
  pack: BuiltDatabasePack;
  unresolvedReviewCount?: number;
  duplicateRiskCount?: number;
}

export interface DatabasePackSellabilityResult {
  status: SellabilityStatus;
  reasons: SellabilityReason[];
  metrics: {
    businessCount: number;
    usableRatio: number;
    staleRatio: number;
    contactCompletenessRatio: number;
    averageQualityScore: number;
    unresolvedReviewCount: number;
    duplicateRiskRatio: number;
  };
}

export function evaluateDatabasePackSellability(
  input: DatabasePackSellabilityInput,
  thresholds: DatabasePackSellabilityThresholds = DEFAULT_DATABASE_PACK_THRESHOLDS,
): DatabasePackSellabilityResult {
  const { pack } = input;
  const count = pack.metadata.businessCount;
  const usableCount = pack.businesses.filter((row) => row.qualityLevel === "excellent" || row.qualityLevel === "good" || row.qualityLevel === "usable").length;
  const staleCount = pack.businesses.filter((row) => row.freshness === "stale" || row.freshness === "unknown").length;
  const contactCount = pack.businesses.filter((row) => row.phones.length > 0 || row.mobiles.length > 0 || row.emails.length > 0 || row.websites.length > 0).length;
  const unresolvedReviewCount = input.unresolvedReviewCount ?? pack.qualitySummary.excludedManualReviewCount;
  const duplicateRiskRatio = count === 0 ? 0 : (input.duplicateRiskCount ?? 0) / count;
  const metrics = {
    businessCount: count,
    usableRatio: count === 0 ? 0 : usableCount / count,
    staleRatio: count === 0 ? 1 : staleCount / count,
    contactCompletenessRatio: count === 0 ? 0 : contactCount / count,
    averageQualityScore: count === 0 ? 0 : pack.businesses.reduce((sum, row) => sum + ({ excellent: 100, good: 80, usable: 60, weak: 30, review_required: 0 }[row.qualityLevel]), 0) / count,
    unresolvedReviewCount,
    duplicateRiskRatio,
  };
  const reasons: SellabilityReason[] = [];
  const blocking = (code: string, message: string, actual: number, threshold: number) => reasons.push({ code, severity: "blocking", message, actual, threshold });
  const warning = (code: string, message: string, actual: number, threshold: number) => reasons.push({ code, severity: "warning", message, actual, threshold });
  if (metrics.businessCount < thresholds.minimumBusinessCount) blocking("business-count-low", "The pack contains too few businesses.", metrics.businessCount, thresholds.minimumBusinessCount);
  if (metrics.usableRatio < thresholds.minimumUsableRatio) blocking("usable-ratio-low", "Too few records meet the usable quality level.", metrics.usableRatio, thresholds.minimumUsableRatio);
  if (metrics.unresolvedReviewCount > thresholds.maximumUnresolvedReviewCount) blocking("reviews-unresolved", "Manual-review items remain unresolved.", metrics.unresolvedReviewCount, thresholds.maximumUnresolvedReviewCount);
  if (metrics.duplicateRiskRatio > thresholds.maximumDuplicateRiskRatio) blocking("duplicate-risk-high", "Duplicate risk exceeds the configured limit.", metrics.duplicateRiskRatio, thresholds.maximumDuplicateRiskRatio);
  if (metrics.staleRatio > thresholds.maximumStaleRatio) warning("freshness-low", "The stale or unknown freshness ratio is high.", metrics.staleRatio, thresholds.maximumStaleRatio);
  if (metrics.contactCompletenessRatio < thresholds.minimumContactCompletenessRatio) warning("contact-completeness-low", "Contact coverage is below the preferred level.", metrics.contactCompletenessRatio, thresholds.minimumContactCompletenessRatio);
  if (metrics.averageQualityScore < thresholds.minimumAverageQualityScore) warning("quality-score-low", "Average record quality is below the preferred score.", metrics.averageQualityScore, thresholds.minimumAverageQualityScore);
  return { status: reasons.some((reason) => reason.severity === "blocking") ? "not-ready" : reasons.length ? "sellable-with-warning" : "sellable", reasons, metrics };
}

export function databasePackToProduct(input: DatabasePackSellabilityInput): Product {
  const { pack } = input;
  const evaluation = evaluateDatabasePackSellability(input);
  const sellable = evaluation.status !== "not-ready";
  return {
    id: `product_database_pack_${pack.metadata.id}`,
    code: `database-pack:${pack.metadata.id}`,
    slug: pack.metadata.id.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
    title: pack.metadata.title,
    shortDescription: `${pack.metadata.businessCount} businesses in a focused database pack.`,
    type: "database-pack",
    audienceIds: ["field-sales-professional", "sales-manager", "organization"],
    groupId: "tools-data",
    availability: sellable ? "active" : "paused",
    pricing: { model: "fixed", currency: pack.metadata.currency, amountMinor: pack.metadata.priceAgorot },
    fulfillment: { modes: ["database-access"] },
    primaryCta: sellable ? { label: "לרכישה", action: "buy-now", priority: 10 } : { label: "לא זמין כרגע", action: "coming-soon", priority: 10 },
    categoryId: pack.metadata.categoryId,
    regionId: pack.metadata.regionId,
    featureFlags: { enabled: true, visible: true, purchasable: sellable, featured: false, beta: false, internalOnly: false },
    priorities: { navigation: 100, merchandising: 100, recommendation: 100 },
    createdAt: pack.metadata.generatedAt,
    updatedAt: pack.metadata.generatedAt,
  };
}
