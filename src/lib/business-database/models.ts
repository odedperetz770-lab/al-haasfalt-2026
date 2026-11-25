export type BusinessStatus = "active" | "inactive";

export interface Business {
  id: string;
  canonicalName: string;
  tradingName?: string;
  address?: string;
  locality?: string;
  regionId: string;
  phone?: string;
  mobile?: string;
  whatsapp?: string;
  website?: string;
  email?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  contactPerson?: string;
  companyIdentifier?: string;
  notes?: string;
  status: BusinessStatus;
  createdAt: string;
  updatedAt: string;
}

/** Evidence-resolved master record; multi-value contacts preserve valid alternatives. */
export interface BusinessMasterRecord extends Business {
  alternateNames: string[];
  phones: string[];
  mobiles: string[];
  whatsappNumbers: string[];
  emails: string[];
  websites: string[];
  facebookUrls: string[];
  instagramUrls: string[];
  linkedinUrls: string[];
  categoryIds: string[];
  brands: string[];
  description?: string;
  evidenceIds: string[];
}

export interface BusinessCategoryAssignment {
  businessId: string;
  categoryId: string;
  createdAt: string;
}

export type EvidenceSourceType =
  | "google"
  | "facebook"
  | "instagram"
  | "easy"
  | "yellow-pages"
  | "business-website"
  | "manufacturer-or-distributor"
  | "public-business-registry"
  | "public-directory"
  | "manual-research"
  | "other";

export interface BusinessEvidence {
  id: string;
  businessId: string;
  sourceType: EvidenceSourceType;
  sourceReference: string;
  /** Optional field name when this evidence supports one specific fact. */
  field?: keyof Business;
  collectedAt: string;
  lastVerifiedAt?: string;
  confidence?: number;
  notes?: string;
}

export type DatabasePackStatus = "draft" | "active" | "archived";

export interface DatabasePack {
  id: string;
  categoryId: string;
  regionId: string;
  title: string;
  priceAgorot: 2000;
  currency: "ILS";
  status: DatabasePackStatus;
  businessCount?: number;
  generatedAt?: string;
  updatedAt: string;
}
