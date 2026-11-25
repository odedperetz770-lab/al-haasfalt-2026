import type { AudienceId, ProductGroupId } from "./models";

export interface NavigationItem {
  id: string;
  label: string;
  destination: string;
  order: number;
  enabled: boolean;
}

export const PRIMARY_NAVIGATION: readonly NavigationItem[] = [
  { id: "home", label: "בית", destination: "/", order: 10, enabled: true },
  { id: "services-products", label: "שירותים ומוצרים", destination: "/services/", order: 20, enabled: true },
  { id: "tools-data", label: "כלים ונתונים", destination: "/tools", order: 30, enabled: false },
  { id: "employers", label: "מעסיקים", destination: "/services/#employers", order: 40, enabled: true },
  { id: "knowledge", label: "ידע", destination: "/blog/", order: 50, enabled: true },
  { id: "about", label: "אודות", destination: "/about/", order: 60, enabled: true },
  { id: "contact", label: "יצירת קשר", destination: "/contact/", order: 70, enabled: true },
] as const;

export const UTILITY_NAVIGATION: readonly NavigationItem[] = [
  { id: "privacy", label: "פרטיות", destination: "/privacy/", order: 10, enabled: true },
  { id: "terms", label: "תנאי שימוש", destination: "/terms/", order: 20, enabled: true },
  { id: "accessibility", label: "נגישות", destination: "/accessibility/", order: 30, enabled: true },
  { id: "confidentiality", label: "סודיות", destination: "/confidentiality", order: 40, enabled: true },
] as const;

export interface ProminentPlatformCta {
  id: string;
  label: string;
  destination: string;
  groupId: ProductGroupId;
  audienceIds: AudienceId[];
  emphasis: "primary" | "secondary" | "tertiary";
  priority: number;
  enabled: boolean;
}

export const PROMINENT_PLATFORM_CTAS: readonly ProminentPlatformCta[] = [
  { id: "field-sales-services", label: "שירותים לאנשי מכירות שטח", destination: "/services/", groupId: "field-sales-career", audienceIds: ["field-sales-professional", "candidate-job-seeker"], emphasis: "primary", priority: 10, enabled: true },
  { id: "employer-services", label: "פתרונות למעסיקים", destination: "/services/#employers", groupId: "employers-managers", audienceIds: ["employer", "sales-manager", "organization"], emphasis: "secondary", priority: 20, enabled: true },
  { id: "tools-and-data", label: "כלים ונתונים", destination: "/tools", groupId: "tools-data", audienceIds: ["field-sales-professional", "sales-manager", "organization"], emphasis: "tertiary", priority: 30, enabled: false },
] as const;
