import type { Business, EvidenceSourceType } from "./models";

export type ResearchSourceType = EvidenceSourceType;

/** Provider-neutral input. Every business field is optional because public sources are often incomplete. */
export interface RawResearchRecord {
  sourceType?: ResearchSourceType;
  sourceRecordId?: string;
  sourceUrl?: string;
  businessName?: string;
  tradingName?: string;
  alternateNames?: string[];
  address?: string;
  locality?: string;
  regionHint?: string;
  phone?: string;
  phoneNumbers?: string[];
  mobile?: string;
  mobileNumbers?: string[];
  whatsapp?: string;
  website?: string;
  email?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  contactPerson?: string;
  owner?: string;
  manager?: string;
  companyIdentifier?: string;
  categoryHints?: string[];
  brandsOrProducts?: string[];
  businessDescription?: string;
  notes?: string;
  collectedAt?: string;
  metadata?: Record<string, unknown>;
}

export interface CandidateFieldEvidence {
  id?: string;
  candidateId?: string;
  field: keyof Business | "categoryIds" | "brands" | "description" | "alternateNames";
  value: string;
  sourceType: ResearchSourceType;
  sourceReference: string;
  sourceIdentifier?: string;
  collectedAt: string;
  lastVerifiedAt?: string;
  confidence?: number;
  notes?: string;
}
