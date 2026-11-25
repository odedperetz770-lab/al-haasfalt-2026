import { INITIAL_PRODUCT_CATALOG } from "./catalog";
import { PRODUCT_RELATIONSHIPS } from "./relationships";
import type { AudienceId, Product, ProductAvailability, ProductGroupId, ProductRelationship, ProductType } from "./models";

export interface ProductFilter {
  query?: string;
  audienceIds?: AudienceId[];
  groupIds?: ProductGroupId[];
  types?: ProductType[];
  availability?: ProductAvailability[];
  enabledOnly?: boolean;
  visibleOnly?: boolean;
  purchasableOnly?: boolean;
  featuredOnly?: boolean;
}

export function getProductByCode(code: string, products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product | undefined {
  return products.find((product) => product.code === code);
}

export function getProductBySlug(slug: string, products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function getProductsByAudience(audienceId: AudienceId, products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product[] {
  return products.filter((product) => product.audienceIds.includes(audienceId));
}

export function getProductsByGroup(groupId: ProductGroupId, products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product[] {
  return products.filter((product) => product.groupId === groupId).sort((a, b) => a.priorities.merchandising - b.priorities.merchandising);
}

export function getFeaturedProducts(products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product[] {
  return products.filter((product) => product.featureFlags.enabled && product.featureFlags.visible && product.featureFlags.featured).sort((a, b) => a.priorities.merchandising - b.priorities.merchandising);
}

export function getActiveProducts(products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product[] {
  return products.filter((product) => product.featureFlags.enabled && product.availability === "active");
}

export function getPurchasableProducts(products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product[] {
  return products.filter((product) => product.featureFlags.enabled && product.featureFlags.purchasable && product.availability === "active");
}

export function getRelatedProducts(code: string, products: readonly Product[] = INITIAL_PRODUCT_CATALOG, relationships: readonly ProductRelationship[] = PRODUCT_RELATIONSHIPS): Product[] {
  return relationships.filter((relationship) => relationship.fromProductCode === code).sort((a, b) => a.priority - b.priority).map((relationship) => getProductByCode(relationship.toProductCode, products)).filter((product): product is Product => Boolean(product));
}

export function searchProducts(filter: ProductFilter, products: readonly Product[] = INITIAL_PRODUCT_CATALOG): Product[] {
  const query = filter.query?.trim().toLocaleLowerCase();
  return products.filter((product) => {
    if (query && !`${product.title} ${product.shortDescription} ${product.code}`.toLocaleLowerCase().includes(query)) return false;
    if (filter.audienceIds?.length && !filter.audienceIds.some((id) => product.audienceIds.includes(id))) return false;
    if (filter.groupIds?.length && !filter.groupIds.includes(product.groupId)) return false;
    if (filter.types?.length && !filter.types.includes(product.type)) return false;
    if (filter.availability?.length && !filter.availability.includes(product.availability)) return false;
    if (filter.enabledOnly && !product.featureFlags.enabled) return false;
    if (filter.visibleOnly && !product.featureFlags.visible) return false;
    if (filter.purchasableOnly && !product.featureFlags.purchasable) return false;
    if (filter.featuredOnly && !product.featureFlags.featured) return false;
    return true;
  });
}
