/**
 * Single source of truth for per-service accent tokens (--service-accent).
 * Every accent hue is AA-compliant (>= 5.0:1 vs #FFFFFF), avoids all banned neon/purple/amber
 * colors, and serves strictly as an identifying accent (borders, icons, step badges, eyebrows)
 * while body and secondary text remain crisp dark slate (#0B1220 / #1E293B).
 */

export type ServiceAccentId =
  | "small-claim"
  | "statement-of-defense"
  | "demand-letter"
  | "flight-compensation"
  | "before-you-sign"
  | "driver-shield"
  | "goready"
  | "cv"
  | "right-timing"
  | "interview-prep"
  | "labor"
  | "consumer"
  | "documents"
  | "database"
  | "lectures"
  | "tools";

export interface ServiceAccent {
  id: ServiceAccentId;
  labelHe: string;
  accent: string;
  accentStrong: string;
  accentTint: string;
  accentBorder: string;
}

export const SERVICE_ACCENTS: Record<ServiceAccentId, ServiceAccent> = {
  "small-claim": {
    id: "small-claim",
    labelHe: "תביעה קטנה",
    accent: "#8F641D",
    accentStrong: "#734F16",
    accentTint: "#FBF7EF",
    accentBorder: "#EDE0C4",
  },
  "statement-of-defense": {
    id: "statement-of-defense",
    labelHe: "כתב הגנה",
    accent: "#333C20",
    accentStrong: "#2B331B",
    accentTint: "#F3F4EC",
    accentBorder: "#D5D9C2",
  },
  "demand-letter": {
    id: "demand-letter",
    labelHe: "מכתב התראה ומענה",
    accent: "#881337",
    accentStrong: "#6B0F2B",
    accentTint: "#FDF2F4",
    accentBorder: "#F5C2CE",
  },
  "flight-compensation": {
    id: "flight-compensation",
    labelHe: "פיצויי טיסה",
    accent: "#4A5830",
    accentStrong: "#3F4A28",
    accentTint: "#F3F4EC",
    accentBorder: "#D5D9C2",
  },
  "before-you-sign": {
    id: "before-you-sign",
    labelHe: "בדיקת חוזה / לפני שחותמים",
    accent: "#155E75",
    accentStrong: "#164E63",
    accentTint: "#ECFEFF",
    accentBorder: "#A5F3FC",
  },
  "driver-shield": {
    id: "driver-shield",
    labelHe: "מגן נהג וערעורי דוחות",
    accent: "#A14237",
    accentStrong: "#7F332A",
    accentTint: "#FBF4F3",
    accentBorder: "#EED6D2",
  },
  goready: {
    id: "goready",
    labelHe: "מגיעים מוכנים (הכנה לדיון)",
    accent: "#2B6B4E",
    accentStrong: "#21533D",
    accentTint: "#F2F8F4",
    accentBorder: "#D1E6D9",
  },
  cv: {
    id: "cv",
    labelHe: "קורות חיים",
    accent: "#2C5E8A",
    accentStrong: "#1F4668",
    accentTint: "#F3F7FB",
    accentBorder: "#E1EAF4",
  },
  "right-timing": {
    id: "right-timing",
    labelHe: "בצומת החלטות",
    accent: "#4E438A",
    accentStrong: "#3D336B",
    accentTint: "#F5F4FB",
    accentBorder: "#DFDCF2",
  },
  "interview-prep": {
    id: "interview-prep",
    labelHe: "הכנה לראיון",
    accent: "#065F46",
    accentStrong: "#064E3B",
    accentTint: "#ECFDF5",
    accentBorder: "#A7F3D0",
  },
  labor: {
    id: "labor",
    labelHe: "זכויות עובדים ופנייה למעסיק",
    accent: "#7C2D12",
    accentStrong: "#5E210D",
    accentTint: "#FDF4EF",
    accentBorder: "#ECC7B3",
  },
  consumer: {
    id: "consumer",
    labelHe: "צרכנות (ספאם ואיחור טכנאי)",
    accent: "#2B331B",
    accentStrong: "#2B331B",
    accentTint: "#EFF6FF",
    accentBorder: "#D5D9C2",
  },
  documents: {
    id: "documents",
    labelHe: "כל מסמך ומסמך (תבניות, הגהה ומאמרים)",
    accent: "#6B5344",
    accentStrong: "#523F33",
    accentTint: "#F8F5F3",
    accentBorder: "#E6DDD6",
  },
  database: {
    id: "database",
    labelHe: "מאגר עסקים B2B ו-MATCH",
    accent: "#1E6F68",
    accentStrong: "#16524C",
    accentTint: "#F1F9F7",
    accentBorder: "#D1E9E4",
  },
  lectures: {
    id: "lectures",
    labelHe: "הרצאות, הדרכות וייעוץ",
    accent: "#334155",
    accentStrong: "#1E293B",
    accentTint: "#F1F5F9",
    accentBorder: "#CBD5E1",
  },
  tools: {
    id: "tools",
    labelHe: "כלים ומחשבונים פתוחים",
    accent: "#9F1239",
    accentStrong: "#881337",
    accentTint: "#FFF1F2",
    accentBorder: "#FECDD3",
  },
};

export function serviceAccentInlineStyle(id: ServiceAccentId): string {
  const s = SERVICE_ACCENTS[id];
  return `--service-accent:${s.accent};--service-accent-strong:${s.accentStrong};--service-accent-tint:${s.accentTint};--service-accent-border:${s.accentBorder};`;
}

export function resolveServiceAccent(pathname: string): ServiceAccent | null {
  const normalized = (pathname || "/").toLowerCase().replace(/^\/ar(?=\/|$)/, "") || "/";
  const clean = normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized;

  if (
    clean === "/" ||
    clean === "/services" ||
    clean === "/about" ||
    clean === "/contact" ||
    clean === "/how-it-works" ||
    clean === "/faq" ||
    clean === "/ask" ||
    clean === "/privacy" ||
    clean === "/terms" ||
    clean === "/accessibility" ||
    /^\/blog(\/|$)/.test(clean)
  ) {
    return null;
  }

  if (/statement-of-defense|small-claims-defense/.test(clean)) {
    return SERVICE_ACCENTS["statement-of-defense"];
  }
  if (/demand-letter-response|demand-letters|deposit-recovery|deal-cancellation/.test(clean)) {
    return SERVICE_ACCENTS["demand-letter"];
  }
  if (/flight-compensation|consumer\/aviation/.test(clean)) {
    return SERVICE_ACCENTS["flight-compensation"];
  }
  if (/before-you-sign|contract-|\/services\/rent/.test(clean)) {
    return SERVICE_ACCENTS["before-you-sign"];
  }
  if (/driver-shield|driver-nomination|driver-report|traffic-report-conversion|fine-transfer|report-transfer|\/appeal/.test(clean)) {
    return SERVICE_ACCENTS["driver-shield"];
  }
  if (/goready/.test(clean)) {
    return SERVICE_ACCENTS.goready;
  }
  if (/right-timing|timing-analysis/.test(clean)) {
    return SERVICE_ACCENTS["right-timing"];
  }
  if (/interview-prep|interview-questions/.test(clean)) {
    return SERVICE_ACCENTS["interview-prep"];
  }
  if (/\/cv\b|cv-polish|cv-custom|cv-senior|executive-resume|resume-builder/.test(clean)) {
    return SERVICE_ACCENTS.cv;
  }
  if (/\/labor\b|employer-claim|labor-claim|worsened-terms|tviat-maavid/.test(clean)) {
    return SERVICE_ACCENTS.labor;
  }
  if (/consumer\/(spam|technician)/.test(clean)) {
    return SERVICE_ACCENTS.consumer;
  }
  if (/small-claim-filing|small-claims/.test(clean)) {
    return SERVICE_ACCENTS["small-claim"];
  }
  if (/\/documents\b|\/templates\b|\/submission-guides\b/.test(clean)) {
    return SERVICE_ACCENTS.documents;
  }
  if (/\/database\b|\/match|candidate-|\/screening|\/onboarding|\/circles|\/circle\b|\/b2b/.test(clean)) {
    return SERVICE_ACCENTS.database;
  }
  if (/\/lectures|\/trainings|\/course|\/consulting/.test(clean)) {
    return SERVICE_ACCENTS.lectures;
  }
  if (/\/tools\b|field-agent-calculator|evidence-transcript/.test(clean)) {
    return SERVICE_ACCENTS.tools;
  }
  if (/^\/services\/legal-tech/.test(clean)) {
    return SERVICE_ACCENTS["small-claim"];
  }

  return null;
}
