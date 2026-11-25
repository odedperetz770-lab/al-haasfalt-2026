export type ProductType =
  | "human-service"
  | "digital-service"
  | "database-pack"
  | "interactive-tool"
  | "employer-service"
  | "knowledge-product"
  | "content"
  | "bundle";

export type AudienceId =
  | "field-sales-professional"
  | "candidate-job-seeker"
  | "employer"
  | "sales-manager"
  | "organization"
  | "professional-reader";

export type ProductGroupId =
  | "field-sales-career"
  | "employers-managers"
  | "tools-data"
  | "knowledge-field";

export type PricingModel =
  | "fixed"
  | "per-unit"
  | "subscription"
  | "inquiry-only"
  | "externally-invoiced"
  | "free"
  | "not-defined";

export interface ProductPricing {
  model: PricingModel;
  currency?: "ILS";
  amountMinor?: number;
  unitLabel?: string;
  note?: string;
}

export type FulfillmentMode =
  | "expert-manual-review"
  | "async-document-delivery"
  | "scheduled-meeting"
  | "database-access"
  | "digital-tool-access"
  | "recurring-consulting"
  | "informational-content"
  | "external-manual";

export interface ProductFulfillment {
  modes: FulfillmentMode[];
  note?: string;
}

export type ProductActionType =
  | "start-form"
  | "buy-now"
  | "request-info"
  | "whatsapp"
  | "contact"
  | "schedule-call"
  | "read"
  | "open-tool"
  | "browse-database"
  | "coming-soon";

export interface ProductCta {
  label: string;
  action: ProductActionType;
  destination?: string;
  audienceIds?: AudienceId[];
  priority: number;
}

export type ProductAvailability =
  | "active"
  | "coming-soon"
  | "hidden"
  | "paused"
  | "inquiry-only";

export interface ProductFeatureFlags {
  enabled: boolean;
  visible: boolean;
  purchasable: boolean;
  featured: boolean;
  beta: boolean;
  internalOnly: boolean;
}

export interface ProductPriorities {
  navigation: number;
  merchandising: number;
  recommendation: number;
}

export interface Product {
  id: string;
  code: string;
  slug: string;
  title: string;
  shortDescription: string;
  longDescription?: string;
  type: ProductType;
  audienceIds: AudienceId[];
  groupId: ProductGroupId;
  availability: ProductAvailability;
  pricing: ProductPricing;
  fulfillment: ProductFulfillment;
  primaryCta: ProductCta;
  secondaryCta?: ProductCta;
  route?: string;
  categoryId?: string;
  regionId?: string;
  featureFlags: ProductFeatureFlags;
  priorities: ProductPriorities;
  createdAt: string;
  updatedAt: string;
}

export interface AudienceDefinition {
  id: AudienceId;
  label: string;
  description: string;
}

export interface ProductGroup {
  id: ProductGroupId;
  label: string;
  description: string;
  order: number;
  enabled: boolean;
  featuredProductCodes: string[];
}

export type ProductRelationshipType =
  | "related"
  | "upsell"
  | "next-logical-step"
  | "prerequisite"
  | "alternative";

export interface ProductRelationship {
  fromProductCode: string;
  toProductCode: string;
  type: ProductRelationshipType;
  priority: number;
}

export interface ProductBundle {
  id: string;
  code: string;
  title: string;
  productCodes: string[];
  pricing: ProductPricing;
  availability: ProductAvailability;
  enabled: boolean;
}
