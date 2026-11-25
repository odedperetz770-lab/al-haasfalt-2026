/**
 * Company lookup by name or number (ח.פ) from the Companies Registrar open
 * dataset on data.gov.il (ica_companies, ~730k rows, open licence). Fills the
 * other side's official name, number and registered address in claims and
 * letters, and warns when the company is struck off or in liquidation.
 */

export const COMPANIES_RESOURCE_ID = "f004176c-b85f-4542-8901-7b3176f9a054";
const DATASTORE = "https://data.gov.il/api/3/action/datastore_search";

export interface CompanyResult {
  number: string;
  name: string;
  nameEn: string;
  type: string;
  status: string;
  active: boolean;
  /** Registrar marks companies that did not pay fees / file reports. */
  violator: boolean;
  address: string;
}

/** The registrar writes the ״ of בע״מ as "~". */
export function cleanName(s: unknown): string {
  return String(s ?? "").replace(/~/g, "״").replace(/\s+/g, " ").trim();
}

export function companyAddress(r: Record<string, unknown>): string {
  const street = [cleanName(r["שם רחוב"]), cleanName(r["מספר בית"])].filter(Boolean).join(" ");
  const pob = cleanName(r["ת.ד."]);
  const parts = [street, pob ? `ת.ד. ${pob}` : "", cleanName(r["שם עיר"])].filter(Boolean);
  const zip = r["מיקוד"] ? String(r["מיקוד"]) : "";
  return parts.join(", ") + (zip && parts.length ? ` ${zip}` : "");
}

export function normalizeCompany(r: Record<string, unknown>): CompanyResult {
  const status = cleanName(r["סטטוס חברה"]);
  return {
    number: String(r["מספר חברה"] ?? ""),
    name: cleanName(r["שם חברה"]),
    nameEn: cleanName(r["שם באנגלית"]),
    type: cleanName(r["סוג תאגיד"]),
    status: status + (cleanName(r["תת סטטוס"]) ? ` — ${cleanName(r["תת סטטוס"])}` : ""),
    active: status === "פעילה",
    violator: cleanName(r["מפרה"]) === "מפרה",
    address: companyAddress(r),
  };
}

/** A 9-digit number is looked up exactly; anything else is a name search. */
export function parseCompanyQuery(q: string): { number: string } | { text: string } | null {
  const t = (q || "").trim();
  const digits = t.replace(/[\s-]/g, "");
  if (/^\d{9}$/.test(digits)) return { number: digits };
  const text = t.replace(/בע["״'~]?מ/g, "").replace(/[^֐-׿a-zA-Z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return text.length >= 2 ? { text } : null;
}

/** Name matches first (the dataset's full-text search also matches the "אצל" field), active before inactive. */
export function rankCompanies(rows: CompanyResult[], text: string): CompanyResult[] {
  const words = text.split(" ").filter(Boolean);
  const score = (c: CompanyResult) =>
    (words.every((w) => c.name.includes(w) || c.nameEn.toLowerCase().includes(w.toLowerCase())) ? 4 : 0) +
    (c.name.startsWith(words[0] ?? "") ? 2 : 0) +
    (c.active ? 3 : 0);
  return [...rows].sort((a, b) => score(b) - score(a) || a.name.length - b.name.length);
}

export function companiesUrl(query: { number: string } | { text: string }, limit: number): string {
  const u = new URL(DATASTORE);
  u.searchParams.set("resource_id", COMPANIES_RESOURCE_ID);
  u.searchParams.set("limit", String(limit));
  if ("number" in query) u.searchParams.set("filters", JSON.stringify({ "מספר חברה": Number(query.number) }));
  else u.searchParams.set("q", query.text);
  return u.toString();
}

export async function searchCompanies(q: string, limit = 8): Promise<CompanyResult[]> {
  const query = parseCompanyQuery(q);
  if (!query) return [];
  const res = await fetch(companiesUrl(query, "number" in query ? 1 : 40), {
    headers: { "User-Agent": "al-haasfalt.com company lookup", Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    // Registrar data changes slowly; a day of edge caching spares data.gov.il.
    cf: { cacheTtl: 86400, cacheEverything: true },
  } as RequestInit);
  if (!res.ok) throw new Error(`data.gov.il HTTP ${res.status}`);
  const data = (await res.json()) as { result?: { records?: Array<Record<string, unknown>> } };
  const rows = (data.result?.records ?? []).map(normalizeCompany);
  return ("text" in query ? rankCompanies(rows, query.text) : rows).slice(0, limit);
}
