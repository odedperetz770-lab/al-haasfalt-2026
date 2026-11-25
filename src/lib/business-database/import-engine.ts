import { mapCategoryHints } from "./category-hints";
import { findBestDuplicate, type DuplicateAssessment } from "./deduplication";
import type { DomainIssue } from "./domain-results";
import { assignRegion, type LocalityDefinition, NORTH_LOCALITIES } from "./locality";
import { resolveBusinessMaster } from "./master-resolution";
import type { BusinessMasterRecord } from "./models";
import { normalizeBusinessName, normalizeIsraeliPhone, normalizeSocialUrl, normalizeUrl } from "./normalization";
import { evaluateBusinessQuality, type QualityEvaluation } from "./quality";
import type { CandidateFieldEvidence, RawResearchRecord, ResearchSourceType } from "./research-record";
import { createReviewItem, type ManualReviewItem, type ReviewReason } from "./review-queue";

export type EngineImportOutcome = "CREATE" | "UPDATE_CANDIDATE" | "SKIP_DUPLICATE" | "MANUAL_REVIEW" | "INVALID";
export interface ImportEngineContext { existingBusinesses: readonly BusinessMasterRecord[]; localities?: readonly LocalityDefinition[]; now?: () => string; createId?: () => string }
export interface ImportEngineResult { row: number; outcome: EngineImportOutcome; raw: RawResearchRecord; master?: BusinessMasterRecord; evidence: CandidateFieldEvidence[]; duplicate?: DuplicateAssessment; quality?: QualityEvaluation; reviewItems: ManualReviewItem[]; issues: DomainIssue[] }

function sourceReference(record: RawResearchRecord): string { return record.sourceUrl ?? record.sourceRecordId ?? "manual-unreferenced"; }
function makeEvidence(record: RawResearchRecord, candidateId: string, now: string): CandidateFieldEvidence[] {
  const sourceType: ResearchSourceType = record.sourceType ?? "manual-research";
  const fields: [CandidateFieldEvidence["field"], string | undefined][] = [
    ["canonicalName", record.businessName], ["tradingName", record.tradingName], ["address", record.address], ["locality", record.locality],
    ["phone", record.phone], ["mobile", record.mobile], ["whatsapp", record.whatsapp], ["website", record.website], ["email", record.email],
    ["facebook", record.facebook], ["instagram", record.instagram], ["linkedin", record.linkedin], ["contactPerson", record.contactPerson ?? record.owner ?? record.manager],
    ["companyIdentifier", record.companyIdentifier], ["description", record.businessDescription],
    ...((record.phoneNumbers ?? []).map((value) => ["phone", value] as [CandidateFieldEvidence["field"], string])),
    ...((record.mobileNumbers ?? []).map((value) => ["mobile", value] as [CandidateFieldEvidence["field"], string])),
  ];
  return fields.filter((entry): entry is [CandidateFieldEvidence["field"], string] => !!entry[1]).map(([field, value], index) => ({ id: `${candidateId}:e:${index}`, candidateId, field, value, sourceType, sourceReference: sourceReference(record), sourceIdentifier: record.sourceRecordId, collectedAt: record.collectedAt ?? now }));
}

export function normalizeResearchRecord(record: RawResearchRecord): RawResearchRecord {
  const phone = record.phone ? normalizeIsraeliPhone(record.phone) : undefined;
  const mobile = record.mobile ? normalizeIsraeliPhone(record.mobile) : undefined;
  return { ...record, businessName: record.businessName?.normalize("NFKC").trim(), tradingName: record.tradingName?.normalize("NFKC").trim(), locality: record.locality?.normalize("NFKC").trim(), phone: phone?.canonical, mobile: mobile?.canonical, whatsapp: record.whatsapp ? normalizeIsraeliPhone(record.whatsapp).canonical : undefined, website: record.website ? normalizeUrl(record.website) : undefined, facebook: record.facebook ? normalizeSocialUrl(record.facebook) : undefined, instagram: record.instagram ? normalizeSocialUrl(record.instagram) : undefined, linkedin: record.linkedin ? normalizeSocialUrl(record.linkedin) : undefined, email: record.email?.trim().toLocaleLowerCase() };
}

function reviewReason(duplicate: DuplicateAssessment | undefined, categoryReview: boolean, regionAmbiguous: boolean, hasContact: boolean): ReviewReason | undefined {
  if (duplicate?.outcome === "probable_duplicate") return "probable_duplicate";
  if (duplicate?.outcome === "possible_duplicate") return "possible_duplicate";
  if (duplicate?.outcome === "manual_review") return "conflicting_data";
  if (categoryReview) return "uncertain_category";
  if (regionAmbiguous) return "ambiguous_region";
  if (!hasContact) return "missing_critical_contact";
  return undefined;
}

export function ingestResearchBatch(records: readonly RawResearchRecord[], context: ImportEngineContext): ImportEngineResult[] {
  const now = context.now ?? (() => new Date().toISOString());
  const createId = context.createId ?? (() => crypto.randomUUID());
  const known = [...context.existingBusinesses];
  return records.map((input, index) => {
    const raw = normalizeResearchRecord(input);
    const issues: DomainIssue[] = [];
    if (!raw.businessName || normalizeBusinessName(raw.businessName).length < 2) issues.push({ code: "INVALID_SOURCE_RECORD", message: "A usable business name is required", field: "businessName", severity: "error" });
    const categoryMatches = mapCategoryHints(raw.categoryHints ?? []);
    if (!categoryMatches.length) issues.push({ code: "UNSUPPORTED_CATEGORY", message: "No canonical category could be mapped", field: "categoryHints", severity: "warning" });
    const region = assignRegion(raw.locality, context.localities ?? NORTH_LOCALITIES);
    if (!region.regionId) issues.push({ code: region.ambiguous ? "AMBIGUOUS_REGION" : "UNKNOWN_LOCALITY", message: "Locality could not be assigned confidently", field: "locality", severity: "warning" });
    if (issues.some((issue) => issue.severity === "error")) return { row: index + 1, outcome: "INVALID", raw, evidence: [], reviewItems: [], issues };

    const id = createId();
    const timestamp = now();
    const evidence = makeEvidence(raw, id, timestamp);
    const resolved = resolveBusinessMaster(id, [raw], evidence, categoryMatches.map((match) => match.categoryId), region.regionId ?? raw.regionHint ?? "unknown", timestamp);
    const duplicate = findBestDuplicate(resolved.master, known);
    const quality = evaluateBusinessQuality(resolved.master, evidence, duplicate);
    const hasContact = !!(resolved.master.phone || resolved.master.mobile || resolved.master.website);
    const reason = reviewReason(duplicate, categoryMatches.some((match) => match.requiresReview), region.ambiguous, hasContact);
    const reviewItems = reason ? [createReviewItem({ subjectId: id, subjectType: "candidate", reason, severity: reason === "conflicting_data" ? "high" : "medium", evidence, recommendedAction: "Review source evidence and resolve the flagged condition before acceptance" }, createId, now)] : [];
    let outcome: EngineImportOutcome = "CREATE";
    if (duplicate.outcome === "definite_duplicate") outcome = "SKIP_DUPLICATE";
    else if (reason || resolved.reviewRequired || quality.level === "review_required") outcome = "MANUAL_REVIEW";
    else if (duplicate.matchedBusinessId) outcome = "UPDATE_CANDIDATE";
    if (outcome === "CREATE" || outcome === "MANUAL_REVIEW" || outcome === "UPDATE_CANDIDATE") known.push(resolved.master);
    return { row: index + 1, outcome, raw, master: resolved.master, evidence, duplicate, quality, reviewItems, issues };
  });
}

export function ingestResearchRecord(record: RawResearchRecord, context: ImportEngineContext): ImportEngineResult { return ingestResearchBatch([record], context)[0]; }
