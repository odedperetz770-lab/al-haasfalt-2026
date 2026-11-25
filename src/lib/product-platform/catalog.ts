import type { Product, ProductFeatureFlags, ProductPriorities } from "./models";

const CATALOG_TIMESTAMP = "2026-08-17T00:00:00.000Z";
const activeFlags = (featured = false): ProductFeatureFlags => ({ enabled: true, visible: true, purchasable: false, featured, beta: false, internalOnly: false });
const purchasableFlags = (featured = false): ProductFeatureFlags => ({ ...activeFlags(featured), purchasable: true });
const futureFlags = (): ProductFeatureFlags => ({ enabled: true, visible: true, purchasable: false, featured: false, beta: false, internalOnly: false });
const priority = (navigation: number, merchandising = navigation, recommendation = navigation): ProductPriorities => ({ navigation, merchandising, recommendation });

export const INITIAL_PRODUCT_CATALOG: readonly Product[] = [
  {
    id: "product_cv_polish", code: "cv-polish", slug: "cv-polish", title: "ליטוש קורות חיים", shortDescription: "ליטוש מקצועי של קורות חיים למכירות שטח.",
    type: "human-service", audienceIds: ["candidate-job-seeker", "field-sales-professional"], groupId: "field-sales-career", availability: "active",
    pricing: { model: "fixed", currency: "ILS", amountMinor: 25000 }, fulfillment: { modes: ["expert-manual-review", "async-document-delivery"] },
    primaryCta: { label: "מתחילים", action: "start-form", destination: "/services/cv-polish/", priority: 10 }, route: "/services/cv-polish/",
    featureFlags: purchasableFlags(true), priorities: priority(10), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_interview_prep", code: "interview-prep", slug: "interview-prep", title: "הכנה לראיון", shortDescription: "הכנה ממוקדת לראיונות מכירה.",
    type: "human-service", audienceIds: ["candidate-job-seeker", "field-sales-professional"], groupId: "field-sales-career", availability: "active",
    pricing: { model: "not-defined" }, fulfillment: { modes: ["scheduled-meeting", "expert-manual-review"] },
    primaryCta: { label: "לפרטים", action: "contact", destination: "/services/interview-prep/", priority: 20 }, route: "/services/interview-prep/",
    featureFlags: activeFlags(true), priorities: priority(20), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_before_sign", code: "before-you-sign", slug: "before-you-sign", title: "לפני שחותמים", shortDescription: "בדיקה אוטומטית של חוזה לפני חתימה על הצעת עבודה.",
    type: "human-service", audienceIds: ["candidate-job-seeker", "field-sales-professional"], groupId: "field-sales-career", availability: "coming-soon",
    pricing: { model: "not-defined" }, fulfillment: { modes: ["expert-manual-review"] }, primaryCta: { label: "בקרוב", action: "coming-soon", priority: 30 },
    featureFlags: futureFlags(), priorities: priority(30), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_second_opinion", code: "second-opinion", slug: "second-opinion", title: "חוות דעת שנייה", shortDescription: "נקודת מבט מקצועית על החלטת קריירה או מכירה.",
    type: "human-service", audienceIds: ["candidate-job-seeker", "field-sales-professional"], groupId: "field-sales-career", availability: "coming-soon",
    pricing: { model: "not-defined" }, fulfillment: { modes: ["expert-manual-review", "scheduled-meeting"] }, primaryCta: { label: "בקרוב", action: "coming-soon", priority: 40 },
    featureFlags: futureFlags(), priorities: priority(40), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_candidate_assessment", code: "candidate-final-assessment", slug: "candidate-final-assessment", title: "אבחון מועמד סופי", shortDescription: "אבחון ממוקד למועמד בשלבי גיוס מתקדמים.",
    type: "employer-service", audienceIds: ["employer", "sales-manager", "organization"], groupId: "employers-managers", availability: "hidden",
    pricing: { model: "per-unit", currency: "ILS", amountMinor: 60000, unitLabel: "candidate" }, fulfillment: { modes: ["expert-manual-review", "async-document-delivery"] },
    primaryCta: { label: "להתחלת אבחון", action: "start-form", destination: "/", priority: 10 }, route: "/",
    featureFlags: { enabled: false, visible: false, purchasable: false, featured: false, beta: false, internalOnly: true }, priorities: priority(10), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_organizational_consulting", code: "organizational-consulting", slug: "organizational-consulting", title: "ייעוץ ארגוני", shortDescription: "ייעוץ מעשי למערכי מכירות שטח.",
    type: "employer-service", audienceIds: ["employer", "sales-manager", "organization"], groupId: "employers-managers", availability: "inquiry-only",
    pricing: { model: "externally-invoiced" }, fulfillment: { modes: ["recurring-consulting", "external-manual"] },
    primaryCta: { label: "לבירור והתאמה", action: "request-info", destination: "/services/consulting/", priority: 20 }, route: "/services/consulting/",
    featureFlags: { enabled: false, visible: false, purchasable: false, featured: false, beta: false, internalOnly: true }, priorities: priority(20), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_agent_circles", code: "agent-circles", slug: "agent-circles", title: "מעגלי סוכנים", shortDescription: "מסגרת מקצועית לאנשי ומנהלי מכירות.",
    type: "employer-service", audienceIds: ["field-sales-professional", "sales-manager", "organization"], groupId: "employers-managers", availability: "inquiry-only",
    pricing: { model: "inquiry-only" }, fulfillment: { modes: ["scheduled-meeting", "recurring-consulting"] },
    primaryCta: { label: "לפרטים", action: "request-info", destination: "/services/circle/", priority: 30 }, route: "/services/circle/",
    featureFlags: { enabled: false, visible: false, purchasable: false, featured: false, beta: false, internalOnly: true }, priorities: priority(30), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_business_database_packs", code: "business-database-packs", slug: "business-database-packs", title: "חבילות מאגרי עסקים", shortDescription: "חבילות נתונים ממוקדות לאזור ולקטגוריה.",
    type: "database-pack", audienceIds: ["field-sales-professional", "sales-manager", "organization"], groupId: "tools-data", availability: "coming-soon",
    pricing: { model: "fixed", currency: "ILS", amountMinor: 2000 }, fulfillment: { modes: ["database-access"] },
    primaryCta: { label: "בקרוב", action: "coming-soon", priority: 10 }, featureFlags: futureFlags(), priorities: priority(10), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_territory_tools", code: "territory-business-tools", slug: "territory-business-tools", title: "כלי שטח וטריטוריה", shortDescription: "כלים עתידיים לתכנון וניהול עבודת שטח.",
    type: "interactive-tool", audienceIds: ["field-sales-professional", "sales-manager", "organization"], groupId: "tools-data", availability: "coming-soon",
    pricing: { model: "not-defined" }, fulfillment: { modes: ["digital-tool-access"] }, primaryCta: { label: "בקרוב", action: "coming-soon", priority: 20 },
    featureFlags: futureFlags(), priorities: priority(20), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_matching", code: "matching", slug: "matching", title: "Matching", shortDescription: "יכולת התאמה עתידית במערכת Asphalt.",
    type: "digital-service", audienceIds: ["candidate-job-seeker", "employer", "sales-manager"], groupId: "tools-data", availability: "coming-soon",
    pricing: { model: "not-defined" }, fulfillment: { modes: ["digital-tool-access"] }, primaryCta: { label: "בקרוב", action: "coming-soon", priority: 30 },
    featureFlags: futureFlags(), priorities: priority(30), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_blog_articles", code: "blog-articles", slug: "blog-articles", title: "מאמרים", shortDescription: "ידע מקצועי מהשטח.",
    type: "content", audienceIds: ["professional-reader", "field-sales-professional", "sales-manager", "employer"], groupId: "knowledge-field", availability: "active",
    pricing: { model: "free" }, fulfillment: { modes: ["informational-content"] }, primaryCta: { label: "לקריאה", action: "read", destination: "/blog/", priority: 10 }, route: "/blog/",
    featureFlags: activeFlags(true), priorities: priority(10), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
  {
    id: "product_book_lecture", code: "book-lecture", slug: "book-lecture", title: "ספר והרצאה", shortDescription: "מוצרי ידע עתידיים המבוססים על ניסיון מהשטח.",
    type: "knowledge-product", audienceIds: ["professional-reader", "field-sales-professional", "sales-manager", "organization"], groupId: "knowledge-field", availability: "coming-soon",
    pricing: { model: "not-defined" }, fulfillment: { modes: ["informational-content", "scheduled-meeting"] }, primaryCta: { label: "בקרוב", action: "coming-soon", priority: 20 },
    featureFlags: futureFlags(), priorities: priority(20), createdAt: CATALOG_TIMESTAMP, updatedAt: CATALOG_TIMESTAMP,
  },
] as const;
