import type { Product, ProductGroup, ProductRelationship } from "../product-platform/models";
import { DENSITY_LIMITS, EXPOSURE_POLICIES, PRIMARY_NAVIGATION, PROMINENT_CTAS, UTILITY_NAVIGATION } from "./config";
import type { BreadcrumbItem, DeepLinkDescriptor, EmptyStateKind, EmptyStateModel, MegaMenuModel, MobileNavigationModel, NavigationItem, ProductHubGroupView, RouteDescriptor } from "./models";

const planned = (key: string): RouteDescriptor => ({ kind: "planned", key });
const productDestination = (product: Product): RouteDescriptor => product.route ? { kind: "route", path: product.route } : planned(`product:${product.code}`);
const productItem = (product: Product): NavigationItem => ({ id: `product-${product.code}`, label: product.title, destination: productDestination(product), type: "product", priority: product.priorities.navigation, enabled: product.featureFlags.enabled, visible: product.featureFlags.visible, audienceIds: [...product.audienceIds], analyticsId: `product-${product.code}`, accessibility: { accessibleLabel: product.title, keyboard: ["tab", "enter"] }, interaction: { emphasis: "medium", hoverIntent: "reveal", activeState: false, focusable: true, disabled: !product.featureFlags.enabled } });

export function buildProductHub(products: readonly Product[], groups: readonly ProductGroup[]): ProductHubGroupView[] {
  return groups.filter((g) => g.enabled).sort((a, b) => a.order - b.order).map((group) => {
    const all = products.filter((p) => p.groupId === group.id && p.featureFlags.visible && !p.featureFlags.internalOnly);
    const featured = all.filter((p) => ["hero", "featured"].includes(EXPOSURE_POLICIES.find((e) => e.productCode === p.code)?.tier ?? "standard") && p.availability !== "coming-soon").slice(0, DENSITY_LIMITS.hubFeaturedMax);
    const comingSoon = all.filter((p) => p.availability === "coming-soon").slice(0, Math.max(1, Math.floor(DENSITY_LIMITS.hubVisibleProducts * DENSITY_LIMITS.comingSoonRatio)));
    return { groupId: group.id, title: group.label, shortDescription: group.description, destination: planned(`product-group:${group.id}`), audienceIds: [...new Set(all.flatMap((p) => p.audienceIds))], priority: group.order, featuredProducts: featured, standardProducts: all.filter((p) => !featured.includes(p) && p.availability !== "coming-soon").slice(0, DENSITY_LIMITS.hubVisibleProducts - featured.length), comingSoonProducts: comingSoon, cta: PROMINENT_CTAS.find((c) => ({ "field-sales-career": "field-sales-entry", "employers-managers": "employers-entry", "tools-data": "tools-data-entry", "knowledge-field": "" }[group.id] === c.id)), productCount: all.length, visibleProductLimit: DENSITY_LIMITS.hubVisibleProducts, overflow: "view-all" };
  });
}

export function buildMegaMenu(products: readonly Product[], groups: readonly ProductGroup[]): MegaMenuModel {
  const hubs = buildProductHub(products, groups);
  return { id: "products-mega-menu", triggerNavigationId: "products", columns: 4, sections: hubs.map((hub) => ({ id: hub.groupId, title: hub.title, description: hub.shortDescription, productWorldId: hub.groupId, items: [...hub.featuredProducts, ...hub.standardProducts].slice(0, DENSITY_LIMITS.megaMenuItemsPerSection).map(productItem), maximumItems: DENSITY_LIMITS.megaMenuItemsPerSection, overflowDestination: hub.destination })), featuredPanel: { productCodes: products.filter((p) => EXPOSURE_POLICIES.some((e) => e.productCode === p.code && e.contexts.includes("mega-menu") && e.tier === "featured")).slice(0, 2).map((p) => p.code), title: "מומלצים" }, utilityLinks: [], mobileFallback: "product-world-list" };
}

export function buildMobileNavigation(products: readonly Product[], groups: readonly ProductGroup[]): MobileNavigationModel {
  const hubs = buildProductHub(products, groups);
  return { groups: hubs.map((hub) => ({ id: hub.groupId, label: hub.title, items: [...hub.featuredProducts, ...hub.standardProducts].slice(0, DENSITY_LIMITS.mobileFeaturedProducts).map(productItem), defaultExpanded: false })), primaryCta: PROMINENT_CTAS[0], productWorldEntries: hubs.map((hub) => ({ id: `mobile-${hub.groupId}`, label: hub.title, destination: hub.destination, type: "product-world", priority: hub.priority, enabled: true, visible: true, audienceIds: hub.audienceIds, analyticsId: `mobile-world-${hub.groupId}`, accessibility: { accessibleLabel: hub.title, keyboard: ["tab", "enter", "space", "escape"] }, interaction: { emphasis: "strong", hoverIntent: "none", activeState: false, focusable: true, disabled: false } })), utilityAtBottom: [...UTILITY_NAVIGATION], maximumDepth: DENSITY_LIMITS.mobileMaximumDepth, backBehavior: "close-at-root", stickyCta: PROMINENT_CTAS[0] };
}

export function buildHomepageDiscovery(products: readonly Product[]) {
  const visible = products.filter((p) => p.featureFlags.visible && p.featureFlags.enabled && !p.featureFlags.internalOnly);
  const byTier = (tier: string) => visible.filter((p) => EXPOSURE_POLICIES.some((e) => e.productCode === p.code && e.tier === tier && e.contexts.includes("homepage")));
  return { brandMessageKey: "homepage.brand-message", entryPoints: PROMINENT_CTAS.filter((c) => c.enabled).slice(0, DENSITY_LIMITS.homepageWorldCtas), heroProducts: byTier("hero").slice(0, DENSITY_LIMITS.homepageHeroProducts), featuredProducts: byTier("featured").slice(0, DENSITY_LIMITS.homepageFeaturedProducts), toolsAndData: visible.filter((p) => p.groupId === "tools-data").slice(0, 1), employerSolution: visible.filter((p) => p.groupId === "employers-managers" && p.featureFlags.featured).slice(0, 1), knowledge: visible.filter((p) => p.groupId === "knowledge-field").slice(0, 2) };
}

export function getContextualNextSteps(code: string, products: readonly Product[], relationships: readonly ProductRelationship[]): Product[] { return relationships.filter((r) => r.fromProductCode === code).sort((a, b) => a.priority - b.priority).map((r) => products.find((p) => p.code === r.toProductCode)).filter((p): p is Product => Boolean(p)); }
export function getBreadcrumbs(items: Array<{ label: string; destination?: RouteDescriptor }>): BreadcrumbItem[] { return items.map((item, index) => ({ ...item, current: index === items.length - 1, order: index + 1 })); }
export function resolveDeepLink(link: DeepLinkDescriptor): RouteDescriptor { switch (link.kind) { case "product": return planned(`product:${link.productCode}`); case "product-group": return planned(`product-group:${link.groupId}`); case "database-pack": return planned(`database-pack:${link.packId}`); case "category": return planned(`database-category:${link.categoryId}`); case "region": return planned(`database-region:${link.regionId}`); case "discovery-result": return planned(`discovery:${link.sessionId}${link.productCode ? `:${link.productCode}` : ""}`); case "filtered-product-hub": return planned(`product-hub-filter:${encodeURIComponent(JSON.stringify(link.filter))}`); } }

export function getEmptyState(kind: EmptyStateKind): EmptyStateModel {
  const states: Record<EmptyStateKind, EmptyStateModel> = {
    "empty-group": { kind, messageKey: "empty.group", defaultMessage: "אין כרגע מוצרים זמינים בקבוצה זו.", fallbackAction: { label: "לכל השירותים", destination: { kind: "route", path: "/services/" } } },
    "no-database-packs": { kind, messageKey: "empty.database-packs", defaultMessage: "לא נמצאו חבילות באזור ובקטגוריה שנבחרו.", fallbackAction: { label: "שינוי סינון", destination: planned("database-filters") }, relatedGroupId: "tools-data" },
    "no-search-results": { kind, messageKey: "empty.search", defaultMessage: "לא נמצאו תוצאות לחיפוש.", fallbackAction: { label: "למרכז המוצרים", destination: planned("product-hub") } },
    "no-filter-matches": { kind, messageKey: "empty.filters", defaultMessage: "אין התאמות לסינון הנוכחי.", fallbackAction: { label: "איפוס מסננים", destination: planned("clear-product-filters") } },
    "temporarily-unavailable": { kind, messageKey: "empty.unavailable", defaultMessage: "המוצר אינו זמין כרגע.", fallbackAction: { label: "למוצרים קשורים", destination: planned("related-products") } },
  }; return states[kind];
}

export const getPrimaryNavigation = () => [...PRIMARY_NAVIGATION];
export const getUtilityNavigation = () => [...UTILITY_NAVIGATION];
