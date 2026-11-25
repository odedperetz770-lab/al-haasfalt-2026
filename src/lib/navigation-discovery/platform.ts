import type { BuiltDatabasePack } from "../business-database/pack-builder";
import { INITIAL_PRODUCT_CATALOG } from "../product-platform/catalog";
import { PRODUCT_RELATIONSHIPS } from "../product-platform/relationships";
import { PRODUCT_GROUPS } from "../product-platform/taxonomies";
import { DENSITY_LIMITS, EXPOSURE_POLICIES, PRIMARY_NAVIGATION, PROMINENT_CTAS, UTILITY_NAVIGATION } from "./config";
import { answerDiscovery, getDiscoveryResults, startDiscovery } from "./discovery";
import { buildDatabaseDiscovery, filterDatabaseBusinesses, filterDatabasePacks } from "./database-discovery";
import { buildHomepageDiscovery, buildMegaMenu, buildMobileNavigation, buildProductHub, getBreadcrumbs, getContextualNextSteps, getEmptyState, getPrimaryNavigation, getUtilityNavigation, resolveDeepLink } from "./navigation";
import { buildProductSearchIndex, filterProducts, searchProducts } from "./search";
import { validateNavigation } from "./validation";

export const NavigationDiscoveryPlatform = {
  products: INITIAL_PRODUCT_CATALOG, groups: PRODUCT_GROUPS, densityLimits: DENSITY_LIMITS, exposurePolicies: EXPOSURE_POLICIES,
  getPrimaryNavigation, getUtilityNavigation,
  getFooterNavigation: getUtilityNavigation,
  getMegaMenu: () => buildMegaMenu(INITIAL_PRODUCT_CATALOG, PRODUCT_GROUPS),
  getMobileNavigation: () => buildMobileNavigation(INITIAL_PRODUCT_CATALOG, PRODUCT_GROUPS),
  getHomepageEntryPoints: () => buildHomepageDiscovery(INITIAL_PRODUCT_CATALOG),
  getProductHub: () => buildProductHub(INITIAL_PRODUCT_CATALOG, PRODUCT_GROUPS),
  filterProducts: (filter: Parameters<typeof filterProducts>[1]) => filterProducts(INITIAL_PRODUCT_CATALOG, filter, EXPOSURE_POLICIES),
  searchProducts: (query: string, options?: Parameters<typeof searchProducts>[2]) => searchProducts(query, INITIAL_PRODUCT_CATALOG, options, EXPOSURE_POLICIES),
  getSearchIndex: () => buildProductSearchIndex(INITIAL_PRODUCT_CATALOG),
  startDiscovery,
  answerDiscovery: (session: Parameters<typeof answerDiscovery>[0], answer: Parameters<typeof answerDiscovery>[1]) => answerDiscovery(session, answer, INITIAL_PRODUCT_CATALOG),
  getDiscoveryResults: (answers: Parameters<typeof getDiscoveryResults>[0]) => getDiscoveryResults(answers, INITIAL_PRODUCT_CATALOG),
  getBreadcrumbs, resolveDeepLink, getEmptyState,
  getDatabaseDiscovery: (packs: readonly BuiltDatabasePack[]) => buildDatabaseDiscovery(packs),
  getDatabaseFilters: () => ({ filterDatabasePacks, filterDatabaseBusinesses }),
  getContextualNextSteps: (code: string) => getContextualNextSteps(code, INITIAL_PRODUCT_CATALOG, PRODUCT_RELATIONSHIPS),
  validateNavigation: () => validateNavigation({ primary: PRIMARY_NAVIGATION, utility: UTILITY_NAVIGATION, prominentCtas: PROMINENT_CTAS, megaMenu: buildMegaMenu(INITIAL_PRODUCT_CATALOG, PRODUCT_GROUPS), products: INITIAL_PRODUCT_CATALOG, groups: PRODUCT_GROUPS, exposurePolicies: EXPOSURE_POLICIES, limits: DENSITY_LIMITS }),
} as const;
export type NavigationDiscoveryPlatformApi = typeof NavigationDiscoveryPlatform;
