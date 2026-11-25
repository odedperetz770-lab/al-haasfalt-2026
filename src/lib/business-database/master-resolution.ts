import { resolveEvidenceValues, type EvidenceField, type ResolvedFieldValue } from "./evidence";
import type { DomainResult } from "./domain-results";
import type { BusinessMasterRecord } from "./models";
import type { CandidateFieldEvidence, RawResearchRecord } from "./research-record";
import { normalizeBusinessName, normalizeIsraeliPhone, normalizeUrl } from "./normalization";

export interface FieldConflict { field: EvidenceField; alternatives: ResolvedFieldValue[]; meaningful: boolean }
export interface MasterResolutionResult { master: BusinessMasterRecord; evidence: CandidateFieldEvidence[]; conflicts: FieldConflict[]; reviewRequired: boolean }

function unique(values: (string | undefined)[], normalizer: (value: string) => string = (value) => value.normalize("NFKC").trim().toLocaleLowerCase()): string[] {
  const seen = new Set<string>();
  return values.filter((value): value is string => !!value).filter((value) => { const key = normalizer(value); if (!key || seen.has(key)) return false; seen.add(key); return true; });
}

export function resolveBusinessMaster(id: string, records: readonly RawResearchRecord[], evidence: readonly CandidateFieldEvidence[], categoryIds: readonly string[], regionId: string, now = new Date().toISOString()): MasterResolutionResult {
  const resolved = resolveEvidenceValues(evidence);
  const byField = (field: EvidenceField) => resolved.filter((item) => item.field === field);
  const preferred = (field: EvidenceField, fallback?: string) => byField(field)[0]?.value ?? fallback;
  const names = unique(records.flatMap((record) => [record.businessName, record.tradingName, ...(record.alternateNames ?? [])]), normalizeBusinessName);
  const phones = unique(records.flatMap((record) => [record.phone, ...(record.phoneNumbers ?? [])]), (value) => normalizeIsraeliPhone(value).canonical);
  const mobiles = unique(records.flatMap((record) => [record.mobile, ...(record.mobileNumbers ?? [])]), (value) => normalizeIsraeliPhone(value).canonical);
  const whatsapps = unique(records.map((record) => record.whatsapp), (value) => normalizeIsraeliPhone(value).canonical);
  const websites = unique(records.map((record) => record.website), normalizeUrl);
  const facebookUrls = unique(records.map((record) => record.facebook), normalizeUrl);
  const instagramUrls = unique(records.map((record) => record.instagram), normalizeUrl);
  const linkedinUrls = unique(records.map((record) => record.linkedin), normalizeUrl);
  const conflicts: FieldConflict[] = ["locality", "address", "companyIdentifier"].flatMap((field) => {
    const alternatives = byField(field as EvidenceField);
    return alternatives.length > 1 ? [{ field: field as EvidenceField, alternatives, meaningful: alternatives[1].confidence >= 0.6 }] : [];
  });
  const canonicalName = preferred("canonicalName", names[0]);
  if (!canonicalName) throw new Error("Master resolution requires at least one business name");
  const contactRecord = records.find((record) => record.contactPerson || record.owner || record.manager);
  const master: BusinessMasterRecord = {
    id, canonicalName, tradingName: preferred("tradingName", names[1]), alternateNames: names.slice(1), address: preferred("address", records.find((r) => r.address)?.address),
    locality: preferred("locality", records.find((r) => r.locality)?.locality), regionId, phone: phones[0], mobile: mobiles[0], whatsapp: whatsapps[0], website: websites[0],
    email: preferred("email", records.find((r) => r.email)?.email), facebook: preferred("facebook", facebookUrls[0]), instagram: preferred("instagram", instagramUrls[0]), linkedin: preferred("linkedin", linkedinUrls[0]),
    contactPerson: preferred("contactPerson", contactRecord?.contactPerson ?? contactRecord?.owner ?? contactRecord?.manager), companyIdentifier: preferred("companyIdentifier", records.find((r) => r.companyIdentifier)?.companyIdentifier),
    notes: records.map((r) => r.notes).filter(Boolean).join(" | ") || undefined, status: "active", createdAt: now, updatedAt: now,
    phones, mobiles, whatsappNumbers: whatsapps, emails: unique(records.map((r) => r.email)), websites, facebookUrls, instagramUrls, linkedinUrls,
    categoryIds: [...new Set(categoryIds)], brands: unique(records.flatMap((r) => r.brandsOrProducts ?? [])),
    description: preferred("description", records.find((r) => r.businessDescription)?.businessDescription), evidenceIds: evidence.map((item) => item.id).filter((value): value is string => !!value),
  };
  return { master, evidence: [...evidence], conflicts, reviewRequired: conflicts.some((conflict) => conflict.meaningful) };
}

export function tryResolveBusinessMaster(id: string, records: readonly RawResearchRecord[], evidence: readonly CandidateFieldEvidence[], categoryIds: readonly string[], regionId: string, now?: string): DomainResult<MasterResolutionResult> {
  if (!records.some((record) => !!record.businessName?.trim())) {
    return { ok: false, issues: [{ code: "INVALID_SOURCE_RECORD", message: "Master resolution requires a business name", field: "businessName", severity: "error" }] };
  }
  return { ok: true, value: resolveBusinessMaster(id, records, evidence, categoryIds, regionId, now), issues: [] };
}
