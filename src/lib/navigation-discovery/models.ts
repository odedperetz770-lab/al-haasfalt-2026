import type { AudienceId, PricingModel, Product, ProductAvailability, ProductCta, ProductGroupId, ProductType } from "../product-platform/models";

export type RouteDescriptor = { kind: "route"; path: string } | { kind: "planned"; key: string } | { kind: "external"; url: string };
export type NavigationItemType = "page" | "product-hub" | "product-world" | "product" | "utility" | "external";
export type ProductExposureTier = "hero" | "featured" | "standard" | "utility" | "hidden-internal";
export type ProductBadge = "new" | "featured" | "beta" | "coming-soon" | "popular" | "updated";

export interface InteractionSemantics { emphasis: "strong" | "medium" | "subtle"; hoverIntent: "reveal" | "lift" | "underline" | "none"; activeState: boolean; focusable: boolean; disabled: boolean; }
export interface AccessibilitySemantics { landmark?: "primary-navigation" | "secondary-navigation" | "footer-navigation" | "breadcrumb"; accessibleLabel: string; menuLabel?: string; expanded?: boolean; controlsId?: string; tabOrder?: number; keyboard: readonly ("tab" | "enter" | "space" | "escape" | "arrow-keys")[]; }

export interface NavigationItem {
  id: string; label: string; destination: RouteDescriptor; type: NavigationItemType; priority: number; enabled: boolean; visible: boolean;
  audienceIds: AudienceId[]; children?: NavigationItem[]; featuredProductCodes?: string[]; analyticsId: string;
  accessibility: AccessibilitySemantics; interaction: InteractionSemantics;
}

export interface UtilityNavigationGroup { id: "legal" | "company" | "support" | "social"; label: string; items: NavigationItem[]; }
export interface ProminentNavigationCta { id: string; label: string; audienceIds: AudienceId[]; destination: RouteDescriptor; priority: number; emphasis: "primary" | "secondary" | "tertiary"; enabled: boolean; analyticsId: string; visualSemantic?: string; hoverIntent: InteractionSemantics["hoverIntent"]; }

export interface ExposurePolicy { productCode: string; tier: ProductExposureTier; contexts: ("homepage" | "product-hub" | "mega-menu" | "mobile")[]; badges: ProductBadge[]; }
export interface DensityLimits { homepageWorldCtas: number; homepageHeroProducts: number; homepageFeaturedProducts: number; hubFeaturedMin: number; hubFeaturedMax: number; hubVisibleProducts: number; mobileFeaturedProducts: number; megaMenuItemsPerSection: number; mobileMaximumDepth: number; comingSoonRatio: number; }

export interface ProductHubGroupView { groupId: ProductGroupId; title: string; shortDescription: string; destination: RouteDescriptor; audienceIds: AudienceId[]; priority: number; featuredProducts: Product[]; standardProducts: Product[]; comingSoonProducts: Product[]; cta?: ProminentNavigationCta; productCount: number; visibleProductLimit: number; overflow: "view-all" | "paginate" | "load-more"; }

export interface MegaMenuSection { id: string; title: string; description?: string; productWorldId?: ProductGroupId; items: NavigationItem[]; maximumItems: number; overflowDestination?: RouteDescriptor; }
export interface MegaMenuModel { id: string; triggerNavigationId: string; columns: number; sections: MegaMenuSection[]; featuredPanel?: { productCodes: string[]; title: string }; utilityLinks: NavigationItem[]; mobileFallback: "accordion" | "product-world-list"; }
export interface MobileNavigationModel { groups: Array<{ id: string; label: string; items: NavigationItem[]; defaultExpanded: boolean }>; primaryCta?: ProminentNavigationCta; productWorldEntries: NavigationItem[]; utilityAtBottom: UtilityNavigationGroup[]; maximumDepth: number; backBehavior: "parent" | "close-at-root"; stickyCta?: ProminentNavigationCta; }

export type DiscoveryNeed = "improve-career-materials" | "prepare-interview" | "evaluate-job-offer" | "candidate-evaluation" | "improve-sales-operation" | "business-data" | "use-tools" | "learn-read";
export type DiscoveryUrgency = "immediate" | "exploratory";
export type DiscoveryFormat = "service" | "data" | "tool" | "knowledge";
export interface DiscoveryAnswers { audienceId?: AudienceId; need?: DiscoveryNeed; customerKind?: "individual" | "company"; urgency?: DiscoveryUrgency; format?: DiscoveryFormat; }
export interface DiscoveryRule { id: string; when: Partial<DiscoveryAnswers>; productCodes: string[]; fallbackGroupId: ProductGroupId; reason: string; weight: number; }
export interface DiscoveryRecommendation { productCode: string; title: string; relevanceScore: number; rank: number; reason: string; cta: ProductCta; fallbackGroupId: ProductGroupId; availability: ProductAvailability; }
export interface DiscoverySession { id: string; questions: DiscoveryQuestion[]; answers: DiscoveryAnswers; recommendations: DiscoveryRecommendation[]; fallbackGroupId?: ProductGroupId; }
export interface DiscoveryQuestion { id: keyof DiscoveryAnswers; prompt: string; required: boolean; options: Array<{ value: string; label: string }>; }

export interface BreadcrumbItem { label: string; destination?: RouteDescriptor; current: boolean; order: number; }
export type DeepLinkDescriptor =
  | { kind: "product"; productCode: string }
  | { kind: "product-group"; groupId: ProductGroupId }
  | { kind: "database-pack"; packId: string }
  | { kind: "category"; categoryId: string }
  | { kind: "region"; regionId: string }
  | { kind: "discovery-result"; sessionId: string; productCode?: string }
  | { kind: "filtered-product-hub"; filter: ProductHubFilter };

export interface ProductHubFilter { audienceIds?: AudienceId[]; groupIds?: ProductGroupId[]; types?: ProductType[]; availability?: ProductAvailability[]; pricingModels?: PricingModel[]; payment?: "free" | "paid"; format?: "service" | "tool" | "data" | "content"; exposureTiers?: ProductExposureTier[]; }
export interface ProductSearchDocument { productCode: string; title: string; description: string; aliases: string[]; keywords: string[]; audienceIds: AudienceId[]; groupId: ProductGroupId; type: ProductType; normalizedText: string; }

export type EmptyStateKind = "empty-group" | "no-database-packs" | "no-search-results" | "no-filter-matches" | "temporarily-unavailable";
export interface EmptyStateModel { kind: EmptyStateKind; messageKey: string; defaultMessage: string; fallbackAction: { label: string; destination: RouteDescriptor }; relatedGroupId?: ProductGroupId; relatedProductCode?: string; }

export interface NavigationAttributionContext { entryPoint: string; navigationSource: string; productGroupId?: ProductGroupId; discoverySessionId?: string; featuredPlacement?: string; campaign?: { source?: string; medium?: string; campaign?: string; content?: string }; }
export type NavigationAnalyticsEventName = "primary_nav_click" | "mega_menu_open" | "product_hub_group_view" | "product_hub_product_click" | "discovery_start" | "discovery_answer" | "discovery_result_view" | "discovery_result_click" | "database_category_filter" | "database_region_filter" | "database_pack_view" | "mobile_nav_open" | "footer_link_click";
export interface NavigationAnalyticsEvent { name: NavigationAnalyticsEventName; occurredAt: string; navigationId?: string; productCode?: string; groupId?: ProductGroupId; discoverySessionId?: string; attribution?: NavigationAttributionContext; metadata?: Record<string, string | number | boolean>; }

export interface ProductSearchOptions { limit?: number; filters?: ProductHubFilter; }
