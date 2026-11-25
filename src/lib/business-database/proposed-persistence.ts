/** Documentation-only table shapes. These are not migrations or production bindings. */
export const PROPOSED_BUSINESS_DATABASE_TABLES = {
  businesses: "One row per real business; region_id references regions.id",
  categories: "Editable category taxonomy",
  businessCategories: "Unique (business_id, category_id) many-to-many join",
  regions: "Editable geographic taxonomy",
  localityRegions: "Curated locality-to-region assignments without hardcoded boundary logic",
  businessEvidence: "Multiple source/evidence rows per business, optionally tied to a field",
  businessFieldValues: "Alternate and preferred field values resolved from evidence without destructive overwrites",
  researchSources: "Provider-neutral source registry and source-specific public identifiers",
  reviewItems: "Human decisions for duplicates, conflicts, quality gaps, and ambiguous mappings",
  databasePacks: "Purchasable category_id × region_id definition with price stored in agorot",
} as const;

export const PROPOSED_CONSTRAINTS = [
  "foreign keys from relationships to their parent records",
  "unique business-category pairs",
  "unique database-pack category-region pairs",
  "indexes on normalized name, normalized phone, website domain, locality, category, and region",
  "confidence constrained to 0..1 when present",
  "portable scalar columns and normalized relationships; no D1- or Postgres-specific domain behavior",
] as const;
