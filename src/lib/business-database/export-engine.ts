import type { BuiltDatabasePack, PackBusinessRow } from "./pack-builder";
import type { BusinessReviewViewModel } from "./review-view-model";

export interface CustomerCsvRow {
  business_name: string; trading_name: string; locality: string; region: string; categories: string;
  phone: string; mobile: string; whatsapp: string; website: string; email: string;
  facebook: string; instagram: string; contact_person: string; business_identifier: string;
  evidence_count: number; source_types: string; last_verified: string; quality_level: string;
}

function customerRow(row: PackBusinessRow): CustomerCsvRow {
  return { business_name: row.businessName, trading_name: row.tradingName ?? "", locality: row.locality ?? "", region: row.regionId,
    categories: row.categoryIds.join("|"), phone: row.phones.join("|"), mobile: row.mobiles.join("|"), whatsapp: row.whatsappNumbers.join("|"),
    website: row.websites.join("|"), email: row.emails.join("|"), facebook: row.facebook ?? "", instagram: row.instagram ?? "",
    contact_person: row.contactPerson ?? "", business_identifier: row.companyIdentifier ?? "", evidence_count: row.evidenceCount,
    source_types: row.sourceTypes.join("|"), last_verified: row.lastVerifiedAt ?? "", quality_level: row.qualityLevel };
}

export function exportPackInternalJson(pack: BuiltDatabasePack): string { return JSON.stringify(pack, null, 2); }
export function exportReviewJson(viewModels: readonly BusinessReviewViewModel[]): string { return JSON.stringify(viewModels, null, 2); }
export function exportPackCsvRows(pack: BuiltDatabasePack): CustomerCsvRow[] { return pack.businesses.map(customerRow); }
export function exportPackCustomerJson(pack: BuiltDatabasePack): string { return JSON.stringify({ metadata: pack.metadata, businesses: pack.businesses.map(customerRow) }, null, 2); }
