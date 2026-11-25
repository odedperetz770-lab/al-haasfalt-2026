import type { ResearchAdapterResult, ResearchIngestionAdapter } from "./research-adapter";
import type { RawResearchRecord, ResearchSourceType } from "./research-record";

export interface GoogleBusinessPayload { placeId?: string; name?: string; address?: string; locality?: string; coordinates?: { latitude: number; longitude: number }; phone?: string; website?: string; categoryHints?: string[]; businessStatus?: string; sourceUrl?: string }
export interface MetaPagePayload { pageId?: string; pageName?: string; categoryHints?: string[]; publicUrl?: string; publicPhone?: string; publicEmail?: string; publicWebsite?: string }

abstract class OfflineAdapterStub<TPayload> implements ResearchIngestionAdapter<TPayload> {
  abstract readonly sourceType: ResearchSourceType;
  abstract normalize(input: TPayload): RawResearchRecord[];
  ingest(_input: TPayload): ResearchAdapterResult { return { candidates: [], errors: [{ code: "ADAPTER_NOT_CONNECTED", message: `${this.sourceType} adapter is a non-network integration stub` }] }; }
}

export class GoogleBusinessAdapterStub extends OfflineAdapterStub<GoogleBusinessPayload> {
  readonly sourceType = "google" as const;
  normalize(input: GoogleBusinessPayload): RawResearchRecord[] { return [{ sourceType: this.sourceType, sourceRecordId: input.placeId, sourceUrl: input.sourceUrl, businessName: input.name, address: input.address, locality: input.locality, phone: input.phone, website: input.website, categoryHints: input.categoryHints, metadata: { coordinates: input.coordinates, businessStatus: input.businessStatus } }]; }
}
export class MetaFacebookAdapterStub extends OfflineAdapterStub<MetaPagePayload> {
  readonly sourceType = "facebook" as const;
  normalize(input: MetaPagePayload): RawResearchRecord[] { return [{ sourceType: this.sourceType, sourceRecordId: input.pageId, sourceUrl: input.publicUrl, businessName: input.pageName, categoryHints: input.categoryHints, phone: input.publicPhone, email: input.publicEmail, website: input.publicWebsite, facebook: input.publicUrl }]; }
}

function genericStub(sourceType: ResearchSourceType) { return class extends OfflineAdapterStub<Record<string, unknown>> { readonly sourceType = sourceType; normalize(input: Record<string, unknown>): RawResearchRecord[] { return [{ sourceType, metadata: input }]; } }; }
export class EasyAdapterStub extends genericStub("easy") {}
export class DapeiZahavAdapterStub extends genericStub("yellow-pages") {}
export class OfficialWebsiteAdapterStub extends genericStub("business-website") {}
export class ManufacturerDirectoryAdapterStub extends genericStub("manufacturer-or-distributor") {}
