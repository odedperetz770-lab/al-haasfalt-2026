/**
 * Israeli Companies Registry lookup (רשם החברות, open data on data.gov.il, CKAN datastore).
 * Used by the new-client field form: type a ח.פ., get the registered name, address and status.
 * Fails silently: no answer within the timeout = the agent just types the details by hand.
 */

export const REGISTRY_RESOURCE_ID = "f004176c-b85f-4542-8901-7b3176f9a054";
export const REGISTRY_SOURCE_URL = "https://data.gov.il/dataset/ica_companies";

/** Israeli ID / company number check digit (same algorithm for both). */
export function hasValidIsraeliCheckDigit(raw: string): boolean {
  const d = String(raw ?? "").replace(/\D/g, "");
  if (d.length < 5 || d.length > 9) return false;
  const s = d.padStart(9, "0");
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let n = Number(s[i]) * ((i % 2) + 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0;
}

/** A registered company / partnership number: 9 digits starting with 5, valid check digit. */
export function isCompanyNumber(raw: string): boolean {
  const d = String(raw ?? "").replace(/\D/g, "");
  return /^5\d{8}$/.test(d) && hasValidIsraeliCheckDigit(d);
}

export interface CompanyInfo {
  number: string;
  name: string;
  nameEn: string;
  type: string;
  status: string;
  active: boolean;
  /** Plain-language note for the agent when something needs a second look. */
  warning: string | null;
  address: string;
  city: string;
  lastAnnualReport: number | null;
}

const txt = (v: unknown) => (v == null ? "" : String(v).trim());

/** The registry writes a Hebrew double quote as "~" (בע~מ). */
const fixQuotes = (s: string) => s.replace(/~/g, '"');

export function parseRegistryRecord(r: Record<string, unknown>): CompanyInfo {
  const status = txt(r["סטטוס חברה"]);
  const sub = txt(r["תת סטטוס"]);
  const violator = txt(r["מפרה"]);
  const active = status === "פעילה";
  const street = [txt(r["שם רחוב"]), txt(r["מספר בית"])].filter(Boolean).join(" ");
  const city = txt(r["שם עיר"]);
  const notes: string[] = [];
  if (!active && status) notes.push(`סטטוס ברשם: ${status}${sub ? ` (${sub})` : ""}`);
  if (violator === "מפרה") notes.push("מסומנת ברשם כחברה מפרה (למשל אגרה שנתית שלא שולמה)");
  const last = r["שנה אחרונה של דוח שנתי (שהוגש)"];
  return {
    number: txt(r["מספר חברה"]),
    name: fixQuotes(txt(r["שם חברה"])),
    nameEn: txt(r["שם באנגלית"]),
    type: txt(r["סוג תאגיד"]),
    status,
    active,
    warning: notes.length ? notes.join(" · ") : null,
    address: [street, city].filter(Boolean).join(", "),
    city,
    lastAnnualReport: typeof last === "number" ? last : null,
  };
}

export function registryQueryUrl(number: string): string {
  const filters = encodeURIComponent(JSON.stringify({ "מספר חברה": Number(number) }));
  return `https://data.gov.il/api/3/action/datastore_search?resource_id=${REGISTRY_RESOURCE_ID}&filters=${filters}&limit=1`;
}

export async function lookupCompany(number: string, fetchImpl: typeof fetch = fetch, timeoutMs = 3000): Promise<CompanyInfo | null> {
  const d = String(number ?? "").replace(/\D/g, "");
  if (!isCompanyNumber(d)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(registryQueryUrl(d), { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const j = (await res.json()) as { success?: boolean; result?: { records?: Array<Record<string, unknown>> } };
    const rec = j?.success ? j.result?.records?.[0] : undefined;
    return rec ? parseRegistryRecord(rec) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
