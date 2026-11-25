import type { AudienceDefinition, ProductGroup } from "./models";

export const AUDIENCES: readonly AudienceDefinition[] = [
  { id: "field-sales-professional", label: "איש/אשת מכירות שטח", description: "אנשי מכירות שטח פעילים." },
  { id: "candidate-job-seeker", label: "מועמד/ת", description: "מועמדים ומחפשי עבודה במכירות שטח." },
  { id: "employer", label: "מעסיק", description: "מעסיקים המגייסים אנשי מכירות שטח." },
  { id: "sales-manager", label: "מנהל/ת מכירות", description: "מנהלים המפתחים צוותי מכירות." },
  { id: "organization", label: "ארגון", description: "ארגונים הזקוקים לייעוץ או תשתית מכירות." },
  { id: "professional-reader", label: "קורא/ת מקצועי/ת", description: "קהל תוכן וידע מקצועי." },
] as const;

export const PRODUCT_GROUPS: readonly ProductGroup[] = [
  {
    id: "field-sales-career",
    label: "קריירה במכירות שטח",
    description: "שירותים למועמדים ולאנשי מכירות שטח.",
    order: 10,
    enabled: true,
    featuredProductCodes: ["cv-polish", "interview-prep"],
  },
  {
    id: "employers-managers",
    label: "מעסיקים ומנהלים",
    description: "אבחון, ליווי וייעוץ לארגונים ומנהלי מכירות.",
    order: 20,
    enabled: true,
    featuredProductCodes: ["candidate-final-assessment", "organizational-consulting"],
  },
  {
    id: "tools-data",
    label: "כלים ונתונים",
    description: "מאגרי עסקים וכלים דיגיטליים לעבודת שטח.",
    order: 30,
    enabled: true,
    featuredProductCodes: ["business-database-packs"],
  },
  {
    id: "knowledge-field",
    label: "ידע מהשטח",
    description: "מאמרים ומוצרי ידע מקצועיים.",
    order: 40,
    enabled: true,
    featuredProductCodes: ["blog-articles"],
  },
] as const;
