import { INITIAL_PRODUCT_CATALOG } from "./catalog";
import { PRODUCT_BUNDLES, PRODUCT_RELATIONSHIPS } from "./relationships";
import { AUDIENCES, PRODUCT_GROUPS } from "./taxonomies";
import { buildProductAdminRows, buildProductHubViewModel } from "./view-models";
import { getActiveProducts, getFeaturedProducts, getProductByCode, getProductBySlug, getProductsByAudience, getProductsByGroup, getPurchasableProducts, getRelatedProducts, searchProducts, type ProductFilter } from "./queries";
import { validateProductPlatform } from "./validation";

export const ProductPlatform = {
  products: INITIAL_PRODUCT_CATALOG,
  audiences: AUDIENCES,
  groups: PRODUCT_GROUPS,
  relationships: PRODUCT_RELATIONSHIPS,
  bundles: PRODUCT_BUNDLES,
  getProductByCode: (code: string) => getProductByCode(code),
  getProductBySlug: (slug: string) => getProductBySlug(slug),
  getProductsByAudience: (audienceId: Parameters<typeof getProductsByAudience>[0]) => getProductsByAudience(audienceId),
  getProductsByGroup: (groupId: Parameters<typeof getProductsByGroup>[0]) => getProductsByGroup(groupId),
  getFeaturedProducts: () => getFeaturedProducts(),
  getActiveProducts: () => getActiveProducts(),
  getPurchasableProducts: () => getPurchasableProducts(),
  getRelatedProducts: (code: string) => getRelatedProducts(code),
  searchProducts: (filter: ProductFilter) => searchProducts(filter),
  buildHubViewModel: () => buildProductHubViewModel(INITIAL_PRODUCT_CATALOG, PRODUCT_GROUPS),
  buildAdminRows: () => buildProductAdminRows(INITIAL_PRODUCT_CATALOG),
  validate: () => validateProductPlatform({ products: INITIAL_PRODUCT_CATALOG, audiences: AUDIENCES, groups: PRODUCT_GROUPS, relationships: PRODUCT_RELATIONSHIPS, bundles: PRODUCT_BUNDLES }),
} as const;

export type ProductPlatformApi = typeof ProductPlatform;
