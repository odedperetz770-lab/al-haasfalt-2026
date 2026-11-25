import type { BuiltDatabasePack, PackBusinessRow } from "../business-database/pack-builder";
import { createIndexNowProvider } from "../indexnow/provider";
import { evaluateSearchOAuth, SEARCH_OAUTH_ARCHITECTURE } from "../search-operations/oauth";
import { createGoogleSearchConsoleProvider } from "../search-operations/provider";
import { evaluateDatabaseSeo, type DatabaseSeoInput } from "./database-seo";
import { validateArticleNode } from "./graph";
import { detectDuplicateArticleTitles, inspectToolDiscovery } from "./repository-audit";
import { validateStructuredData } from "./structured-data";

function pack(freshness: PackBusinessRow["freshness"] = "fresh"): BuiltDatabasePack {
  const businesses: PackBusinessRow[] = Array.from({ length: 20 }, (_, index) => ({
    businessId: `business-${index}`,
    businessName: `Business ${index}`,
    regionId: "north",
    categoryIds: ["retail"],
    phones: [`03-555-${String(index).padStart(4, "0")}`],
    mobiles: [],
    whatsappNumbers: [],
    emails: [],
    websites: [],
    evidenceCount: 2,
    sourceTypes: ["business-website", "public-directory"],
    lastVerifiedAt: "2026-01-01T00:00:00.000Z",
    qualityLevel: "good",
    freshness,
  }));
  const freshCount = freshness === "fresh" ? businesses.length : 0;
  const agingCount = freshness === "aging" ? businesses.length : 0;
  const staleCount = freshness === "stale" ? businesses.length : 0;
  return {
    metadata: {
      id: "retail-north",
      title: "Retail North",
      regionId: "north",
      categoryId: "retail",
      priceAgorot: 2000,
      currency: "ILS",
      businessCount: businesses.length,
      generatedAt: "2026-01-01T00:00:00.000Z",
      freshnessSummary: { freshCount, agingCount, staleCount },
    },
    businesses,
    qualitySummary: {
      totalBusinesses: businesses.length,
      withPhone: businesses.length,
      withMobile: 0,
      withWhatsapp: 0,
      withWebsite: 0,
      withFacebook: 0,
      withInstagram: 0,
      withOwnerOrContact: 0,
      averageEvidenceCount: 2,
      freshCount,
      agingCount,
      staleCount,
      excludedManualReviewCount: 0,
    },
  };
}

export async function runSearchSeoExercises() {
  const checks: Record<string, boolean> = {};
  checks.gscDisconnected = evaluateSearchOAuth().state === "auth-required";
  checks.gscOAuthNoGrant = evaluateSearchOAuth(undefined, "sc-domain:example.com").tokenState === "missing";
  checks.gscReadonlyScopeDefault = SEARCH_OAUTH_ARCHITECTURE.defaultScopes.length === 1 && SEARCH_OAUTH_ARCHITECTURE.defaultScopes[0].endsWith("webmasters.readonly") && SEARCH_OAUTH_ARCHITECTURE.writeScopeRequiresExplicitConsent;
  let searchWriteTransportCalled = false;
  const readOnlySearchProvider = createGoogleSearchConsoleProvider({ transport: async () => { searchWriteTransportCalled = true; return { ok: true, status: 200 }; } });
  let searchWriteBlocked = false;
  try { await readOnlySearchProvider.submitSitemap("sc-domain:example.com", "https://example.com/sitemap.xml"); } catch (error) { searchWriteBlocked = error instanceof Error && error.message === "search-console-writes-disabled"; }
  checks.gscWritesDisabledByDefault = searchWriteBlocked && !searchWriteTransportCalled;

  const disabled = createIndexNowProvider({ host: "example.com" });
  checks.indexNowCanonicalContract = disabled.provider === "indexnow";
  checks.indexNowDisabledByDefault = (await disabled.submit({ id: "1", type: "publish", url: "https://example.com/a", occurredAt: "2026-01-01" })).status === "disabled";

  const audit: string[] = [];
  const enabled = createIndexNowProvider({
    host: "example.com",
    key: "public-key",
    enabled: true,
    now: () => "2026-01-01T00:00:00.000Z",
    audit: (event) => audit.push(event.outcome),
    transport: async () => ({ status: 200 }),
  });
  const event = { id: "2", type: "update" as const, url: "https://example.com/a", occurredAt: "2026-01-01" };
  checks.indexNowUpdate = (await enabled.submit(event)).status === "submitted";
  checks.indexNowIdempotency = (await enabled.submit(event)).status === "duplicate";
  checks.indexNowPublish = (await enabled.submit({ ...event, id: "3", type: "publish", url: "https://example.com/b" })).status === "submitted";
  checks.indexNowDelete = (await enabled.submit({ ...event, id: "4", type: "delete", url: "https://example.com/c" })).status === "submitted";
  checks.indexNowCanonicalValidation = (await enabled.submit({ ...event, id: "5", url: "http://example.com/a" })).status === "rejected";
  checks.indexNowAudit = audit.includes("submitted") && audit.includes("duplicate") && audit.includes("rejected");
  const retry = createIndexNowProvider({ host: "example.com", key: "public-key", enabled: true, now: () => "2026-01-01T00:00:00.000Z", transport: async () => ({ status: 503 }) });
  checks.indexNowRetry = (await retry.submit({ ...event, id: "6" })).status === "retry-pending";

  checks.strongService = validateArticleNode({ slug: "a", title: "a", intent: "commercial-support", maxRecommendedLinks: 1, recommendations: [{ targetType: "service", target: "cv-polish", confidence: .92, reason: "direct", evidence: [{ source: "title", signal: "cv" }], manualReview: false }] }).length === 0;
  checks.knowledgeOnly = validateArticleNode({ slug: "k", title: "k", intent: "knowledge-only", maxRecommendedLinks: 0, recommendations: [] }).length === 0;
  checks.lowConfidence = validateArticleNode({ slug: "l", title: "l", intent: "manual-review", maxRecommendedLinks: 1, recommendations: [{ targetType: "pillar", target: "field-sales", confidence: .5, reason: "weak", evidence: [], manualReview: true }] }).length === 0;

  const eligiblePack = pack();
  checks.sellablePack = evaluateDatabaseSeo({ pack: eligiblePack, uniqueUsefulContent: true }).state === "indexable";
  checks.agingPack = evaluateDatabaseSeo({ pack: pack("aging"), uniqueUsefulContent: true }).state === "indexable-with-warning";
  checks.stalePack = evaluateDatabaseSeo({ pack: pack("stale"), uniqueUsefulContent: true }).state === "not-indexable";
  checks.missingPackFailsClosed = evaluateDatabaseSeo({ uniqueUsefulContent: true }).state === "not-indexable";
  const legacyBypass = { realPack: true, qualityApproved: true, recordCount: 100, minimumRecordCount: 1, freshness: "fresh", blockingConflicts: 0, sellable: true, uniqueUsefulContent: true } as unknown as DatabaseSeoInput;
  checks.legacyBooleanBypassRejected = evaluateDatabaseSeo(legacyBypass).state === "not-indexable";
  const blockedPack = pack();
  blockedPack.qualitySummary.excludedManualReviewCount = 1;
  checks.reviewBlockerCannotBeOverridden = evaluateDatabaseSeo({ pack: blockedPack, uniqueUsefulContent: true, sellable: true } as DatabaseSeoInput & { sellable: boolean }).state === "not-indexable";
  const contradictoryPack = pack();
  contradictoryPack.metadata.businessCount += 1;
  checks.contradictoryPackFailsClosed = evaluateDatabaseSeo({ pack: contradictoryPack, uniqueUsefulContent: true }).state === "not-indexable";

  checks.schemaPriceMismatch = validateStructuredData({ path: "/x", schemaTypes: ["Offer"], visibleCommercialState: "inquiry", structuredPriceIls: 3000, breadcrumbsVisible: false, breadcrumbSchema: false, indexable: true, canonical: "https://example.com/x" }).some((issue) => issue.code === "schema-visible-price-mismatch");
  checks.missingCanonical = validateStructuredData({ path: "/x", schemaTypes: ["BlogPosting"], visibleCommercialState: "none", breadcrumbsVisible: false, breadcrumbSchema: false, indexable: true }).some((issue) => issue.code === "missing-canonical");
  checks.invalidInternalLink = validateArticleNode({ slug: "x", title: "x", intent: "knowledge-only", maxRecommendedLinks: 1, recommendations: [{ targetType: "service", target: "x", confidence: .9, reason: "forced", evidence: [], manualReview: false }] }).includes("knowledge-sales-pressure");

  const toolDiscovery = inspectToolDiscovery(["/tools/interview-questions/", "/tools/onboarding-checklist/"]);
  checks.toolRoutesExist = toolDiscovery.every((result) => result.routeExists);
  checks.orphanToolsDetectedFromRepository = toolDiscovery.every((result) => result.status === "orphaned" && result.inboundFiles.length === 0);

  const duplicateTitleGroups = detectDuplicateArticleTitles();
  const detectedSlugGroups = duplicateTitleGroups.map((group) => group.slugs.join("|"));
  const knownDuplicateGroups = [
    "2026-07-20-blog-post_532|2026-08-05-blog-post_532",
    "2026-07-08-blog-post_80|2026-08-06-blog-post_80",
    "2026-07-25-blog-post_7|2026-08-05-blog-post_7",
  ];
  checks.duplicateTitlesDetectedFromMetadata = knownDuplicateGroups.every((group) => detectedSlugGroups.includes(group));

  const provider = createGoogleSearchConsoleProvider({ transport: async () => ({ ok: true, status: 200, json: { rows: [] } }) });
  checks.noInferredInspection = (await provider.getSearchAnalytics({ property: "sc-domain:example.com", startDate: "2026-01-01", endDate: "2026-01-07" })).dataAvailable === false;

  const failed = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
  return { passed: failed.length === 0, checks, failed, evidence: { toolDiscovery, duplicateTitleGroups } };
}
