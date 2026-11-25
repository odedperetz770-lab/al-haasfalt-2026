import { findBestDuplicate, type DuplicateAssessment } from "./deduplication";
import type { Business, BusinessCategoryAssignment } from "./models";
import { normalizeBusinessName, normalizeDomain, normalizeLocation, normalizePhone } from "./normalization";

export type ImportSourceFormat = "csv" | "json" | "manual";

export interface BusinessImportRecord {
  canonicalName?: string;
  tradingName?: string;
  address?: string;
  locality?: string;
  regionId?: string;
  phone?: string;
  mobile?: string;
  whatsapp?: string;
  website?: string;
  email?: string;
  facebook?: string;
  instagram?: string;
  contactPerson?: string;
  companyIdentifier?: string;
  notes?: string;
  categoryIds?: string[];
}

export interface ImportContext {
  format: ImportSourceFormat;
  existingBusinesses: readonly Business[];
  validRegionIds: ReadonlySet<string>;
  validCategoryIds: ReadonlySet<string>;
  now?: () => string;
  createId?: () => string;
}

export type ImportDisposition = "create" | "skip-duplicate" | "manual-review" | "invalid";

export interface BusinessImportResult {
  row: number;
  disposition: ImportDisposition;
  business?: Business;
  categoryAssignments: BusinessCategoryAssignment[];
  duplicateAssessment?: DuplicateAssessment;
  errors: string[];
}

function clean(value: string | undefined): string | undefined {
  const cleaned = value?.normalize("NFKC").trim();
  return cleaned || undefined;
}

function normalizeRecord(record: BusinessImportRecord): BusinessImportRecord {
  const website = clean(record.website);
  const domain = website ? normalizeDomain(website) : "";
  return {
    ...record,
    canonicalName: clean(record.canonicalName),
    tradingName: clean(record.tradingName),
    address: record.address ? normalizeLocation(record.address) : undefined,
    locality: record.locality ? normalizeLocation(record.locality) : undefined,
    regionId: clean(record.regionId),
    phone: record.phone ? normalizePhone(record.phone) : undefined,
    mobile: record.mobile ? normalizePhone(record.mobile) : undefined,
    whatsapp: record.whatsapp ? normalizePhone(record.whatsapp) : undefined,
    website: domain ? `https://${domain}` : undefined,
    email: clean(record.email)?.toLocaleLowerCase(),
    categoryIds: [...new Set(record.categoryIds ?? [])],
  };
}

export function importBusinessRecords(records: readonly BusinessImportRecord[], context: ImportContext): BusinessImportResult[] {
  const now = context.now ?? (() => new Date().toISOString());
  const createId = context.createId ?? (() => crypto.randomUUID());
  const knownBusinesses = [...context.existingBusinesses];

  return records.map((raw, index) => {
    const record = normalizeRecord(raw);
    const errors: string[] = [];
    if (!record.canonicalName || normalizeBusinessName(record.canonicalName).length < 2) errors.push("canonicalName is required");
    if (!record.regionId || !context.validRegionIds.has(record.regionId)) errors.push("regionId is missing or unknown");
    const categoryIds = (record.categoryIds ?? []).filter((id) => context.validCategoryIds.has(id));
    if (categoryIds.length === 0) errors.push("at least one known categoryId is required");
    if (errors.length > 0) return { row: index + 1, disposition: "invalid", categoryAssignments: [], errors };

    const timestamp = now();
    const business: Business = {
      id: createId(), canonicalName: record.canonicalName!, tradingName: record.tradingName, address: record.address,
      locality: record.locality, regionId: record.regionId!, phone: record.phone, mobile: record.mobile, whatsapp: record.whatsapp,
      website: record.website, email: record.email, facebook: clean(record.facebook), instagram: clean(record.instagram),
      contactPerson: clean(record.contactPerson), companyIdentifier: clean(record.companyIdentifier), notes: clean(record.notes),
      status: "active", createdAt: timestamp, updatedAt: timestamp,
    };
    const duplicateAssessment = findBestDuplicate(business, knownBusinesses);
    if (duplicateAssessment.outcome !== "separate") {
      return { row: index + 1, disposition: duplicateAssessment.outcome === "definite_duplicate" ? "skip-duplicate" : "manual-review", business, categoryAssignments: [], duplicateAssessment, errors };
    }

    knownBusinesses.push(business);
    return {
      row: index + 1, disposition: "create", business, duplicateAssessment, errors,
      categoryAssignments: categoryIds.map((categoryId) => ({ businessId: business.id, categoryId, createdAt: timestamp })),
    };
  });
}
