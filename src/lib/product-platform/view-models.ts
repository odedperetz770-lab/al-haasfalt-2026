import type { AudienceId, Product, ProductGroup } from "./models";
import type { ReadinessStatus } from "./readiness";
import { evaluateProductReadiness } from "./readiness";

export interface ProductHubProductView {
  code: string;
  title: string;
  description: string;
  availability: Product["availability"];
  pricing: Product["pricing"];
  cta: Product["primaryCta"];
  route?: string;
  featured: boolean;
}

export interface ProductHubGroupView {
  id: ProductGroup["id"];
  label: string;
  description: string;
  products: ProductHubProductView[];
}

export interface ProductHubViewModel {
  featured: ProductHubProductView[];
  groups: ProductHubGroupView[];
}

const toHubProduct = (product: Product): ProductHubProductView => ({ code: product.code, title: product.title, description: product.shortDescription, availability: product.availability, pricing: product.pricing, cta: product.primaryCta, route: product.route, featured: product.featureFlags.featured });

export function buildProductHubViewModel(products: readonly Product[], groups: readonly ProductGroup[]): ProductHubViewModel {
  const visible = products.filter((product) => product.featureFlags.enabled && product.featureFlags.visible && !product.featureFlags.internalOnly);
  return {
    featured: visible.filter((product) => product.featureFlags.featured).sort((a, b) => a.priorities.merchandising - b.priorities.merchandising).map(toHubProduct),
    groups: groups.filter((group) => group.enabled).sort((a, b) => a.order - b.order).map((group) => ({ id: group.id, label: group.label, description: group.description, products: visible.filter((product) => product.groupId === group.id).sort((a, b) => a.priorities.merchandising - b.priorities.merchandising).map(toHubProduct) })),
  };
}

export interface ProductAdminRow {
  id: string;
  code: string;
  title: string;
  type: Product["type"];
  groupId: Product["groupId"];
  audienceIds: AudienceId[];
  availability: Product["availability"];
  pricingModel: Product["pricing"]["model"];
  enabled: boolean;
  visible: boolean;
  purchasable: boolean;
  readiness: ReadinessStatus;
  readinessReasonCodes: string[];
  updatedAt: string;
}

export function buildProductAdminRows(products: readonly Product[]): ProductAdminRow[] {
  return products.map((product) => {
    const readiness = evaluateProductReadiness(product);
    return { id: product.id, code: product.code, title: product.title, type: product.type, groupId: product.groupId, audienceIds: [...product.audienceIds], availability: product.availability, pricingModel: product.pricing.model, enabled: product.featureFlags.enabled, visible: product.featureFlags.visible, purchasable: product.featureFlags.purchasable, readiness: readiness.status, readinessReasonCodes: readiness.reasons.map((reason) => reason.code), updatedAt: product.updatedAt };
  });
}
