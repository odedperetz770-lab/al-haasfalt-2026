/**
 * The labor letters are built in the browser, so after payment the browser hands the letter over and it is emailed to
 * the buyer as a Word file (Oded, 28.12.2026: whoever pays gets the document by email). Nothing is kept on the server.
 * A paid order of the same service is required, and one order can send at most MAX_SENDS emails.
 */
import { paymentServiceId } from "./goready-payment.ts";

export const LABOR_LETTER_SERVICES = ["labor_wage_demand", "labor_resignation_standard", "labor_resignation_special", "labor_resignation_section_11a"] as const;
export const MAX_SENDS = 3;
const MAX_HTML = 60_000;
const MIN_TEXT = 80;
const WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const TAGS = new Set(["h1", "h2", "h3", "h4", "p", "div", "span", "br", "ul", "ol", "li", "strong", "b", "em", "i", "u", "table", "thead", "tbody", "tr", "th", "td", "hr"]);

/** Plain structure only: no attribute, link, script, style or image from the browser reaches an email. */
export function cleanLetterHtml(html: string): string {
  return html
    .slice(0, MAX_HTML)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg|iframe|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|[<>]/g, (m, slash: string | undefined, tag: string | undefined) =>
      tag ? (TAGS.has(tag.toLowerCase()) ? `<${slash}${tag.toLowerCase()}>` : "") : m === "<" ? "&lt;" : "&gt;")
    .trim();
}
export const letterTextLength = (clean: string): number => clean.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().length;

export interface LaborPaymentRow { status: string | null; raw_event_json: string | null; created_at: string | null }

/** null = may be sent, otherwise why not. */
export function laborLetterRefusal(row: LaborPaymentRow | null, serviceId: string, clean: string, now = Date.now()): string | null {
  if (!(LABOR_LETTER_SERVICES as readonly string[]).includes(serviceId)) return "השירות לא נמצא.";
  if (!row || row.status !== "COMPLETED" || paymentServiceId(row) !== serviceId) return "לא נמצא תשלום למכתב הזה.";
  const paid = Date.parse(row.created_at ?? "");
  if (!Number.isFinite(paid) || now - paid > WINDOW_MS) return "עבר זמן רב מהתשלום. כתבו לנו בטופס יצירת הקשר ונשלח שוב.";
  if (letterTextLength(clean) < MIN_TEXT) return "המכתב ריק. מלאו את הפרטים בטופס ואז שלחו.";
  return null;
}

export const validEmail = (v: unknown): string => (typeof v === "string" && v.length <= 120 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v.trim()) ? v.trim().toLowerCase() : "");
export const maskEmail = (v: string): string => v.replace(/^(.{1,2})[^@]*/, "$1***");

/** Word opens HTML with a .doc name; the first character marks it as UTF-8. */
export function wordDocument(title: string, bodyHtml: string): string {
  return `\ufeff<!doctype html><html lang="he" dir="rtl" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${title}</title>
<style>@page{size:A4;margin:2cm}body{direction:rtl;font-family:Arial,"David",sans-serif;font-size:12pt;line-height:1.6;color:#111}h2{font-size:16pt;margin:0 0 8pt}h4{font-size:12pt;margin:12pt 0 4pt}p{margin:0 0 8pt}</style></head>
<body>${title ? `<h2>${title}</h2>` : ""}${bodyHtml}</body></html>`;
}
