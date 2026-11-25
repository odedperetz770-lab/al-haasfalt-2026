const DIACRITICS = /[\u0591-\u05c7\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g;
const NON_NAME_CHARACTERS = /[^\p{L}\p{N}]+/gu;
const LEGAL_SUFFIXES = /(?:\b(?:ltd|limited|inc|llc|corp|company|co)\b|בע\s*מ|ע\s*מ|חברה\s*בע\s*מ|ذ\s*م\s*م|ش\s*م\s*م)/giu;

export function normalizeBusinessName(value: string): string {
  const words = value.normalize("NFKC").toLocaleLowerCase().replace(DIACRITICS, "").replace(/[׳״'"`]/g, " ").replace(LEGAL_SUFFIXES, " ").replace(NON_NAME_CHARACTERS, " ").trim().split(/\s+/).filter(Boolean);
  return words.filter((word, index) => word !== words[index - 1]).join(" ");
}

export type IsraeliPhoneKind = "mobile" | "landline" | "unknown";
export interface NormalizedPhone { original: string; canonical: string; international?: string; kind: IsraeliPhoneKind; valid: boolean }

export function normalizeIsraeliPhone(value: string): NormalizedPhone {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00972")) digits = digits.slice(2);
  if (digits.startsWith("972")) digits = `0${digits.slice(3)}`;
  const mobile = /^05\d{8}$/.test(digits);
  const landline = /^0(?:[23489])\d{7}$/.test(digits);
  return { original: value, canonical: digits, international: mobile || landline ? `+972${digits.slice(1)}` : undefined, kind: mobile ? "mobile" : landline ? "landline" : "unknown", valid: mobile || landline };
}

export function normalizePhone(value: string): string {
  return normalizeIsraeliPhone(value).canonical;
}

export function normalizeDomain(value: string): string {
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(candidate).hostname.toLocaleLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  } catch {
    return "";
  }
}

export function normalizeUrl(value: string): string {
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    url.protocol = "https:";
    url.hostname = url.hostname.toLocaleLowerCase().replace(/^www\./, "");
    url.hash = "";
    url.search = "";
    url.pathname = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
    return url.toString().replace(/\/$/, "");
  } catch { return ""; }
}

export const normalizeSocialUrl = normalizeUrl;

export function normalizeLocation(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase().replace(DIACRITICS, "").replace(NON_NAME_CHARACTERS, " ").trim().replace(/\s+/g, " ");
}
