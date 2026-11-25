import type { BuiltDatabasePack } from "../business-database/pack-builder";
import {
  DEFAULT_DATABASE_PACK_THRESHOLDS,
  evaluateDatabasePackSellability,
  type DatabasePackSellabilityThresholds,
} from "../product-platform/database-bridge";

export type DatabaseSeoState = "not-indexable" | "indexable-with-warning" | "indexable";

export interface DatabaseSeoInput {
  pack?: BuiltDatabasePack;
  uniqueUsefulContent: boolean;
}

export interface DatabaseSeoEvaluation {
  state: DatabaseSeoState;
  reasons: string[];
}

function packContradictions(pack: BuiltDatabasePack): string[] {
  const reasons: string[] = [];
  const actualCount = pack.businesses.length;
  if (!pack.metadata.id || !pack.metadata.title || !pack.metadata.categoryId || !pack.metadata.regionId) reasons.push("invalid-pack-metadata");
  if (pack.metadata.businessCount !== actualCount || pack.qualitySummary.totalBusinesses !== actualCount) reasons.push("contradictory-record-count");

  const freshCount = pack.businesses.filter((row) => row.freshness === "fresh").length;
  const agingCount = pack.businesses.filter((row) => row.freshness === "aging").length;
  const staleCount = pack.businesses.filter((row) => row.freshness === "stale").length;
  const summary = pack.metadata.freshnessSummary;
  if (summary.freshCount !== freshCount || summary.agingCount !== agingCount || summary.staleCount !== staleCount) reasons.push("contradictory-freshness-summary");
  if (pack.businesses.some((row) => row.freshness === "unknown")) reasons.push("freshness-unknown");
  if (staleCount > 0) reasons.push("freshness-stale");
  if (pack.businesses.some((row) => row.qualityLevel === "review_required")) reasons.push("quality-review-required");
  return reasons;
}

export function evaluateDatabaseSeo(
  input: DatabaseSeoInput,
  thresholds: DatabasePackSellabilityThresholds = DEFAULT_DATABASE_PACK_THRESHOLDS,
): DatabaseSeoEvaluation {
  if (!input.pack) return { state: "not-indexable", reasons: ["missing-built-pack"] };

  const reasons = packContradictions(input.pack);
  if (!input.uniqueUsefulContent) reasons.push("thin-content");

  const sellability = evaluateDatabasePackSellability({ pack: input.pack }, thresholds);
  if (sellability.status === "not-ready") reasons.push(...sellability.reasons.filter((reason) => reason.severity === "blocking").map((reason) => reason.code));
  if (reasons.length) return { state: "not-indexable", reasons: [...new Set(reasons)] };

  const warnings = sellability.reasons.filter((reason) => reason.severity === "warning").map((reason) => reason.code);
  if (input.pack.businesses.some((row) => row.freshness === "aging")) warnings.push("freshness-aging");
  return warnings.length
    ? { state: "indexable-with-warning", reasons: [...new Set(warnings)] }
    : { state: "indexable", reasons: [] };
}

export type DatabaseSeoView = {
  title: string;
  description: string;
  category: { name: string; slug: string };
  region: { name: string; slug: string };
  businessCount: number;
  freshness: string;
  verificationDate: string;
  quality: string;
  breadcrumbs: { name: string; url: string }[];
  canonical: string;
  productOfferEligible: boolean;
  relatedPacks: string[];
  parentCategory: string;
  parentRegion: string;
};

export function databaseUrls(categorySlug: string, regionSlug: string) {
  const safe = (value: string) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error("invalid-ascii-slug");
    return value;
  };
  return { category: `/data/${safe(categorySlug)}/`, region: `/data/region/${safe(regionSlug)}/`, pack: `/data/${safe(categorySlug)}/${safe(regionSlug)}/` };
}
