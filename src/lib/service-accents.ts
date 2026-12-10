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
    accentTint: "#FBF8F1",
    accentBorder: "#EDE1C5",
  },
  "statement-of-defense": {
    id: "statement-of-defense",
    labelHe: "כתב הגנה",
    accent: "#1D4ED8",
    accentStrong: "#1E40AF",
    accentTint: "#EEF2FF",
    accentBorder: "#BFDBFE",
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
    accent: "#0369A1",
    accentStrong: "#075985",
    accentTint: "#F0F9FF",
    accentBorder: "#BAE6FD",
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
    accent: "#9E4237",
    accentStrong: "#7F332A",
    accentTint: "#FBF5F4",
    accentBorder: "#EED7D3",
  },
  goready: {
    id: "goready",
    labelHe: "מגיעים מוכנים (הכנה לדיון)",
    accent: "#2C6B4F",
    accentStrong: "#21533D",
    accentTint: "#F3F8F5",
    accentBorder: "#D2E5DA",
  },
  cv: {
    id: "cv",
    labelHe: "קורות חיים",
    accent: "#2B5B84",
    accentStrong: "#1F4668",
    accentTint: "#F4F7FB",
    accentBorder: "#D9E4F2",
  },
  "right-timing": {
    id: "right-timing",
    labelHe: "הזמן הנכון",
    accent: "#4F4388",
    accentStrong: "#3D336B",
    accentTint: "#F6F5FB",
    accentBorder: "#DDD8F0",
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
    accent: "#1E40AF",
    accentStrong: "#1E3A8A",
    accentTint: "#EFF6FF",
    accentBorder: "#BFDBFE",
  },
  documents: {
    id: "documents",
    labelHe: "כל מסמך ומסמך (תבניות, הגהה ומאמרים)",
    accent: "#BE123C",
    accentStrong: "#9F1239",
    accentTint: "#FFF1F2",
    accentBorder: "#FECDD3",
  },
  database: {
    id: "database",
    labelHe: "מאגר עסקים B2B ו-MATCH",
    accent: "#1E6B64",
    accentStrong: "#16524C",
    accentTint: "#F2F9F8",
    accentBorder: "#CFE7E3",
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
