export const SEARCH_CONSOLE_READONLY_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly" as const;
export const SEARCH_CONSOLE_WRITE_SCOPE = "https://www.googleapis.com/auth/webmasters" as const;
export type SearchConsoleProperty = { siteUrl: string; permissionLevel: "siteOwner"|"siteFullUser"|"siteRestrictedUser"|"siteUnverifiedUser"; propertyType: "domain"|"url-prefix" };
export type AnalyticsDimension = "date"|"query"|"page"|"country"|"device"|"searchAppearance";
export type AnalyticsWindow = 7|28|90;
export type AnalyticsFilter = { dimension: Exclude<AnalyticsDimension,"date">; operator?: "equals"|"contains"|"notEquals"|"notContains"|"includingRegex"|"excludingRegex"; expression: string };
export type SearchAnalyticsRequest = { property: string; startDate: string; endDate: string; presetDays?: AnalyticsWindow; dimensions?: AnalyticsDimension[]; filters?: AnalyticsFilter[]; rowLimit?: number; startRow?: number; searchType?: "web"|"image"|"video"|"news"|"discover"|"googleNews" };
export type SearchAnalyticsRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
export type SearchAnalyticsResult = { performed: boolean; rows: SearchAnalyticsRow[]; aggregation?: "auto"|"byPage"|"byProperty"; dataAvailable: boolean; rawReference?: unknown };
export type UrlInspectionRequest = { property: string; url: string; languageCode?: string };
export type UrlInspectionResult = { performed: boolean; indexingVerdict?: string; coverageState?: string; robotsState?: string; crawlState?: string; lastCrawl?: string; userCanonical?: string; googleCanonical?: string; referringSitemaps: string[]; richResults?: unknown; rawReference?: unknown };
export type SitemapRecord = { path: string; type?: string; submitted?: string; lastDownloaded?: string; isPending?: boolean; isSitemapsIndex?: boolean; errors?: number; warnings?: number; rawReference?: unknown };
export type SearchConnectionState = "disconnected"|"auth-required"|"connected"|"property-missing"|"reauthorization-required"|"error";
export type SearchConnection = { id: string; googleIdentity?: string; scopes: string[]; property?: string; state: SearchConnectionState; tokenState: "missing"|"valid"|"expired"|"revoked"|"unknown"; lastSuccessfulQuery?: string; reauthorizationRequired: boolean; error?: string; health: "healthy"|"degraded"|"blocked"|"unknown" };
export type SearchAuditEvent = { operation: string; at: string; connectionId?: string; property?: string; outcome: "allowed"|"blocked"|"success"|"failure"; detail?: string };
export type SearchConsoleProvider = {
  listProperties(): Promise<SearchConsoleProperty[]>;
  getSearchAnalytics(request: SearchAnalyticsRequest): Promise<SearchAnalyticsResult>;
  inspectUrl(request: UrlInspectionRequest): Promise<UrlInspectionResult>;
  listSitemaps(property: string): Promise<SitemapRecord[]>;
  getSitemap(property: string, sitemapUrl: string): Promise<SitemapRecord|undefined>;
  submitSitemap(property: string, sitemapUrl: string): Promise<void>;
  deleteSitemap(property: string, sitemapUrl: string): Promise<void>;
};
export function propertyType(siteUrl: string): SearchConsoleProperty["propertyType"] { return siteUrl.startsWith("sc-domain:") ? "domain" : "url-prefix"; }
export function validateAnalyticsRequest(input: SearchAnalyticsRequest): string[] { const errors:string[]=[]; if (!input.property) errors.push("property-required"); if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(input.endDate)) errors.push("invalid-date"); if ((input.rowLimit??1000)<1||(input.rowLimit??1000)>25000) errors.push("row-limit"); if ((input.startRow??0)<0) errors.push("start-row"); return errors; }
