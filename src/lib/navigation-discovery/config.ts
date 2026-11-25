import type { DensityLimits, DiscoveryQuestion, DiscoveryRule, ExposurePolicy, NavigationItem, ProminentNavigationCta, UtilityNavigationGroup } from "./models";
const route = (path: string) => ({ kind: "route" as const, path });
const planned = (key: string) => ({ kind: "planned" as const, key });
const a11y = (label: string) => ({ accessibleLabel: label, keyboard: ["tab", "enter"] as const });
const interaction = { emphasis: "medium" as const, hoverIntent: "reveal" as const, activeState: false, focusable: true, disabled: false };

export const DENSITY_LIMITS: DensityLimits = { homepageWorldCtas: 3, homepageHeroProducts: 1, homepageFeaturedProducts: 4, hubFeaturedMin: 2, hubFeaturedMax: 4, hubVisibleProducts: 8, mobileFeaturedProducts: 2, megaMenuItemsPerSection: 5, mobileMaximumDepth: 2, comingSoonRatio: 0.4 };

export const PRIMARY_NAVIGATION: readonly NavigationItem[] = [
  ["home", "בית", route("/"), "page"], ["products", "שירותים ומוצרים", route("/services"), "product-hub"], ["tools-data", "כלים ונתונים", planned("tools-data-hub"), "product-world"], ["employers", "מעסיקים", route("/services#employers"), "product-world"], ["knowledge", "ידע", route("/blog"), "product-world"], ["about", "אודות", route("/about"), "page"], ["contact", "יצירת קשר", route("/contact"), "page"],
].map(([id, label, destination, type], priority) => ({ id: id as string, label: label as string, destination: destination as NavigationItem["destination"], type: type as NavigationItem["type"], priority: (priority + 1) * 10, enabled: true, visible: true, audienceIds: [], analyticsId: `primary-${id}`, accessibility: a11y(label as string), interaction }));

const utilityItem = (id: string, label: string, path: string): NavigationItem => ({ id, label, destination: route(path), type: "utility", priority: 10, enabled: true, visible: true, audienceIds: [], analyticsId: `utility-${id}`, accessibility: a11y(label), interaction: { ...interaction, emphasis: "subtle" } });
export const UTILITY_NAVIGATION: readonly UtilityNavigationGroup[] = [
  { id: "legal", label: "משפטי", items: [utilityItem("privacy", "פרטיות", "/privacy"), utilityItem("terms", "תנאי שימוש", "/terms"), utilityItem("accessibility", "נגישות", "/accessibility"), utilityItem("confidentiality", "סודיות ודיסקרטיות", "/confidentiality")] },
  { id: "company", label: "החברה", items: [utilityItem("about-footer", "אודות", "/about"), utilityItem("contact-footer", "יצירת קשר", "/contact")] },
  { id: "support", label: "תמיכה", items: [utilityItem("contact-support", "יצירת קשר", "/contact")] },
  { id: "social", label: "רשתות", items: [] },
] as const;

export const PROMINENT_CTAS: readonly ProminentNavigationCta[] = [
  { id: "field-sales-entry", label: "שירותים לאנשי מכירות שטח", audienceIds: ["field-sales-professional", "candidate-job-seeker"], destination: route("/services"), priority: 10, emphasis: "primary", enabled: true, analyticsId: "prominent-field-sales", visualSemantic: "career-path", hoverIntent: "reveal" },
  { id: "employers-entry", label: "למעסיקים", audienceIds: ["employer", "sales-manager", "organization"], destination: route("/services#employers"), priority: 20, emphasis: "secondary", enabled: true, analyticsId: "prominent-employers", visualSemantic: "organization", hoverIntent: "reveal" },
  { id: "tools-data-entry", label: "כלים ונתונים", audienceIds: ["field-sales-professional", "sales-manager", "organization"], destination: planned("tools-data-hub"), priority: 30, emphasis: "tertiary", enabled: true, analyticsId: "prominent-tools-data", visualSemantic: "territory-data", hoverIntent: "reveal" },
] as const;

export const EXPOSURE_POLICIES: readonly ExposurePolicy[] = [
  { productCode: "cv-polish", tier: "hero", contexts: ["homepage", "product-hub"], badges: ["featured"] },
  { productCode: "interview-prep", tier: "featured", contexts: ["homepage", "product-hub", "mega-menu", "mobile"], badges: ["featured"] },
  { productCode: "candidate-final-assessment", tier: "featured", contexts: ["homepage", "product-hub", "mega-menu", "mobile"], badges: ["featured"] },
  { productCode: "organizational-consulting", tier: "featured", contexts: ["homepage", "product-hub"], badges: ["featured"] },
  { productCode: "business-database-packs", tier: "featured", contexts: ["homepage", "product-hub", "mega-menu"], badges: ["coming-soon"] },
  { productCode: "blog-articles", tier: "featured", contexts: ["product-hub"], badges: ["featured"] },
  { productCode: "territory-business-tools", tier: "utility", contexts: ["product-hub"], badges: ["coming-soon"] },
  { productCode: "matching", tier: "utility", contexts: ["product-hub"], badges: ["coming-soon"] },
] as const;

export const DISCOVERY_QUESTIONS: readonly DiscoveryQuestion[] = [
  { id: "audienceId", prompt: "מי אתם?", required: true, options: [{ value: "field-sales-professional", label: "אנשי מכירות שטח" }, { value: "candidate-job-seeker", label: "מועמדים לעבודה" }, { value: "employer", label: "מעסיקים" }, { value: "sales-manager", label: "מנהלי מכירות" }, { value: "organization", label: "ארגון" }] },
  { id: "need", prompt: "מה אתם צריכים?", required: true, options: [{ value: "improve-career-materials", label: "לשפר חומרי קריירה" }, { value: "prepare-interview", label: "להתכונן לראיון" }, { value: "evaluate-job-offer", label: "לבחון הצעת עבודה" }, { value: "candidate-evaluation", label: "לבחור מועמד" }, { value: "improve-sales-operation", label: "לשפר מערך מכירות" }, { value: "business-data", label: "לקבל נתוני עסקים" }, { value: "use-tools", label: "להשתמש בכלים" }, { value: "learn-read", label: "ללמוד ולקרוא" }] },
  { id: "urgency", prompt: "מה רמת הדחיפות?", required: false, options: [{ value: "immediate", label: "מיידי" }, { value: "exploratory", label: "בוחנים אפשרויות" }] },
] as const;

export const DISCOVERY_RULES: readonly DiscoveryRule[] = [
  { id: "candidate-cv", when: { audienceId: "candidate-job-seeker", need: "improve-career-materials" }, productCodes: ["cv-polish"], fallbackGroupId: "field-sales-career", reason: "השירות מתאים לשיפור חומרי הקריירה של מועמדים.", weight: 100 },
  { id: "candidate-interview", when: { audienceId: "candidate-job-seeker", need: "prepare-interview" }, productCodes: ["interview-prep"], fallbackGroupId: "field-sales-career", reason: "השירות ממוקד בהכנה לראיון מכירה.", weight: 100 },
  { id: "candidate-offer", when: { audienceId: "candidate-job-seeker", need: "evaluate-job-offer" }, productCodes: ["before-you-sign", "second-opinion"], fallbackGroupId: "field-sales-career", reason: "המוצרים מסייעים בבחינת החלטה לפני התחייבות.", weight: 100 },
  { id: "employer-candidate", when: { need: "candidate-evaluation" }, productCodes: ["candidate-final-assessment"], fallbackGroupId: "employers-managers", reason: "האבחון מיועד להערכת מועמד בשלבי גיוס מתקדמים.", weight: 90 },
  { id: "organization-operations", when: { need: "improve-sales-operation" }, productCodes: ["organizational-consulting", "agent-circles"], fallbackGroupId: "employers-managers", reason: "שירותים אלה עוסקים בפיתוח מערך וצוות מכירות.", weight: 90 },
  { id: "data", when: { need: "business-data" }, productCodes: ["business-database-packs"], fallbackGroupId: "tools-data", reason: "חבילות המאגר מרכזות נתוני עסקים לפי אזור וקטגוריה.", weight: 100 },
  { id: "tools", when: { need: "use-tools" }, productCodes: ["territory-business-tools", "matching"], fallbackGroupId: "tools-data", reason: "קבוצת הכלים מרכזת יכולות דיגיטליות מתוכננות.", weight: 80 },
  { id: "knowledge", when: { need: "learn-read" }, productCodes: ["blog-articles", "book-lecture"], fallbackGroupId: "knowledge-field", reason: "מוצרי הידע מתאימים ללמידה מקצועית מהשטח.", weight: 100 },
] as const;
