import type { AudienceId, Product, ProductBundle, ProductGroup, ProductRelationship } from "./models";

export interface ProductPlatformValidationIssue {
  code: string;
  severity: "error" | "warning";
  message: string;
  path?: string;
  reference?: string;
}

export interface ProductPlatformValidationResult {
  valid: boolean;
  issues: ProductPlatformValidationIssue[];
}

export interface ProductPlatformValidationInput {
  products: readonly Product[];
  audiences: readonly { id: AudienceId }[];
  groups: readonly ProductGroup[];
  relationships: readonly ProductRelationship[];
  bundles: readonly ProductBundle[];
}

export function validateProductPlatform(input: ProductPlatformValidationInput): ProductPlatformValidationResult {
  const issues: ProductPlatformValidationIssue[] = [];
  const error = (code: string, message: string, path?: string, reference?: string) => issues.push({ code, severity: "error", message, path, reference });
  const warning = (code: string, message: string, path?: string, reference?: string) => issues.push({ code, severity: "warning", message, path, reference });
  const duplicates = (values: string[]) => [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
  for (const field of ["id", "code", "slug"] as const) for (const value of duplicates(input.products.map((product) => product[field]))) error(`duplicate-${field}`, `Product ${field} must be unique.`, `products.${field}`, value);
  const audienceIds = new Set(input.audiences.map((audience) => audience.id));
  const groupIds = new Set(input.groups.map((group) => group.id));
  const productCodes = new Set(input.products.map((product) => product.code));
  for (const product of input.products) {
    const path = `products.${product.code}`;
    if (!product.id || !product.code || !product.slug || !product.title || !product.shortDescription) error("product-required-field", "Product identity and core content are required.", path);
    if (product.audienceIds.length === 0) error("product-audience-empty", "At least one audience is required.", `${path}.audienceIds`);
    for (const id of product.audienceIds) if (!audienceIds.has(id)) error("product-audience-invalid", "Product references an unknown audience.", `${path}.audienceIds`, id);
    if (!groupIds.has(product.groupId)) error("product-group-invalid", "Product references an unknown group.", `${path}.groupId`, product.groupId);
    const priced = ["fixed", "per-unit", "subscription"].includes(product.pricing.model);
    if (priced && (!Number.isInteger(product.pricing.amountMinor) || (product.pricing.amountMinor ?? 0) < 0 || !product.pricing.currency)) error("pricing-amount-invalid", "Priced products require a non-negative integer minor-unit amount and currency.", `${path}.pricing`);
    if (!priced && product.pricing.amountMinor !== undefined) error("pricing-amount-unexpected", "This pricing model must not define an amount.", `${path}.pricing.amountMinor`);
    if (product.pricing.model === "per-unit" && !product.pricing.unitLabel) error("pricing-unit-missing", "Per-unit pricing requires a unit label.", `${path}.pricing.unitLabel`);
    if (product.fulfillment.modes.length === 0) error("fulfillment-empty", "At least one fulfillment mode is required.", `${path}.fulfillment`);
    if (product.availability === "coming-soon" && product.primaryCta.action !== "coming-soon") error("cta-availability-conflict", "Coming-soon products need a coming-soon primary CTA.", `${path}.primaryCta`);
    if (product.featureFlags.purchasable && (product.availability !== "active" || !priced)) error("purchasable-conflict", "Purchasable products must be active and use a direct pricing model.", `${path}.featureFlags.purchasable`);
    if (product.primaryCta.priority < 0 || !Number.isFinite(product.primaryCta.priority)) error("cta-priority-invalid", "CTA priority must be a non-negative number.", `${path}.primaryCta.priority`);
    if (product.availability === "active" && product.primaryCta.action !== "coming-soon" && !(product.primaryCta.destination || product.route)) warning("cta-destination-missing", "An active CTA has no destination.", `${path}.primaryCta.destination`);
  }
  for (const group of input.groups) for (const code of group.featuredProductCodes) if (!productCodes.has(code)) error("group-featured-reference-invalid", "Featured product reference does not exist.", `groups.${group.id}.featuredProductCodes`, code);
  for (const relationship of input.relationships) {
    if (!productCodes.has(relationship.fromProductCode)) error("relationship-source-invalid", "Relationship source does not exist.", "relationships", relationship.fromProductCode);
    if (!productCodes.has(relationship.toProductCode)) error("relationship-target-invalid", "Relationship target does not exist.", "relationships", relationship.toProductCode);
    if (relationship.fromProductCode === relationship.toProductCode) error("relationship-self-reference", "A product cannot relate to itself.", "relationships", relationship.fromProductCode);
  }
  for (const bundle of input.bundles) {
    if (bundle.productCodes.length === 0) error("bundle-empty", "A bundle must contain products.", `bundles.${bundle.code}`);
    for (const code of bundle.productCodes) if (!productCodes.has(code)) error("bundle-product-invalid", "Bundle product reference does not exist.", `bundles.${bundle.code}.productCodes`, code);
  }
  return { valid: !issues.some((issue) => issue.severity === "error"), issues };
}
