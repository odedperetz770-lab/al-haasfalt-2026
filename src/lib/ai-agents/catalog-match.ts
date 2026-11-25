/**
 * Pure matching for the site assistant. No data imports on purpose: the browser
 * widget bundles this file only, and receives the catalog as JSON from the page.
 */

export type Audience = "legal" | "agent" | "employer";

export interface CatalogEntry {
  category: string;
  audience: Audience;
  name: string;
  url: string;
  /** One plain sentence: why this service fits. Shown to the visitor. */
  why: string;
  keywords: string[];
}

export type TriageResult =
  | { kind: "match"; entry: CatalogEntry }
  | { kind: "clarify"; options: CatalogEntry[] }
  | { kind: "none" };

export const MAX_CLARIFY_OPTIONS = 4;

// TODO: תוכן ממתין לאישור עודד — the one clarifying question shown above the options.
export const CLARIFY_QUESTION = "כדי לכוון נכון: מה מהאפשרויות האלה הכי קרוב?";

export const norm = (s: string) =>
  (s || "")
    .toLowerCase()
    .replace(/[׳']/g, "'")
    .replace(/[״"]/g, '"')
    // "שכר דירה" is rent, not wages: rewrite it before any keyword sees "שכר".
    .replace(/שכר[\s-]*(ה)?דירה/g, "שכירות דירה")
    .trim();

const RESIDENTIAL = /שכירות|דירה|משכיר|שוכר|בעל(ת)? הבית|להשכיר|לשכור/;
const WORK = /עבודה|סוכן|מעסיק|עמלות|משכורת|שכר|העסקה|תלוש|פיטורים|פוטרתי/;
const EMPLOYMENT_CONTRACTS = new Set(["contracts", "employer_contract", "employee_contract", "contract_construction", "wages_labor"]);

/** What the text is about: a home rental, employment, both, or neither. */
export function contractIntent(text: string): { residential: boolean; work: boolean } {
  const t = norm(text);
  return { residential: RESIDENTIAL.test(t), work: WORK.test(t) };
}

/** True when this category cannot be right for the text (rental vs employment mix-ups). */
export function isExcluded(category: string, text: string): boolean {
  const { residential, work } = contractIntent(text);
  if (residential && !work && EMPLOYMENT_CONTRACTS.has(category)) return true;
  if (work && !residential && category === "residential_lease") return true;
  return false;
}

/**
 * Fixed answers that come before the catalog match (stage 4, 12.11).
 * TODO: תוכן ממתין לאישור עודד: the answer texts below (the command gave the intent and the target page only).
 * The price and the legal rule come from outside (FixedConfig), so this file stays free of data imports:
 * the server passes them from service-prices / legal-facts, the widget from a JSON block in the page.
 */
export interface FixedConfig {
  /** The current flat price of the CV service, in ILS. */
  cvPriceIls: number;
  /** legal-facts.json "small-claims-representation-s63" text, or null when it is not verified. */
  lawyerRuleText: string | null;
}

/** Used only when the caller passes no config: no price claim and no legal rule. */
const NO_CONFIG: FixedConfig = { cvPriceIls: 0, lawyerRuleText: null };

// Topics that have their own service even when a "payment" word appears (wages, a shop, a courier, a flight).
const OTHER_PAYMENT_TOPIC = /משכורת|שכר|פיצויים|עמלות|חבילה|שליח|משלוח|חנות|טכנאי|טיסה|קבלן|ביטוח|מוסך|משכיר|פיקדון|בעל הבית/;
// Words that tie the text to this site (a payment here, the file, the document, the email).
const SITE_CONTEXT = /באתר|האתר|הקובץ|המסמך|המייל|במייל|שלכם|אצלכם|מכם|התשלום|קורות החיים|שילמתי/;

const FIXED_ANSWERS: Array<{ id: string; test: (t: string) => boolean; audience: Audience; name: string; url: string; why: (c: FixedConfig) => string | null }> = [
  {
    // cv_price wording (delivery after approval, link by email) approved by Oded 14.11.2026.
    id: "cv_price",
    test: (t) => /קורות חיים|קו"ח|\bcv\b/.test(t) && /כמה|עולה|מחיר|איך מקבלים/.test(t),
    audience: "agent",
    name: "קורות חיים",
    url: "/services/cv/",
    why: (c) => (c.cvPriceIls > 0 ? `קורות חיים: ${c.cvPriceIls} ₪. אחרי בדיקה ואישור נשלח אליך מייל עם קישור להורדת הקובץ (PDF ו-Word), עד 2 ימי עסקים.` : null),
  },
  {
    // A representative of THIS site; "שירות לקוחות של בזק" or "לדבר עם המעסיק" are other topics.
    id: "representative",
    test: (t) => /(לדבר|מדברים|לשוחח|שיחה) עם נציג|^נציג|נציג (שלכם|אנושי|של האתר)|אדם אמיתי|לדבר איתכם|ליצור (איתכם )?קשר/.test(t),
    audience: "legal",
    name: "יצירת קשר",
    url: "/contact/",
    why: () => "אין מענה טלפוני. כותבים לנו בטופס יצירת קשר, והתשובה מגיעה במייל.",
  },
  {
    // A payment, refund or fault on this site: a site word, or a short text with no other topic.
    id: "payment_support",
    test: (t) =>
      /שילמתי|החזר|זיכוי|תקלה|לא קיבלתי|לא הגיע|לא עובד/.test(t) &&
      !OTHER_PAYMENT_TOPIC.test(t) &&
      (SITE_CONTEXT.test(t) || t.split(/\s+/).length <= 4),
    audience: "legal",
    name: "יצירת קשר: תמיכה",
    url: "/contact/?category=support",
    why: () => "כתבו לנו בטופס יצירת קשר, עם המייל ששימש לתשלום, ונבדוק.",
  },
  {
    // Narrow on purpose: "מכתב התראה מעורך דין" is a letter topic and goes to the catalog.
    id: "need_lawyer",
    test: (t) => /צריך (לי )?(עורך דין|עו"ד)|חייב (עורך דין|עו"ד)/.test(t),
    audience: "legal",
    name: "שאלות ותשובות",
    url: "/ask/",
    why: (c) =>
      c.lawyerRuleText
        ? "לא תמיד. בתביעה קטנה מייצגים את עצמכם, ועורך דין מייצג רק ברשות בית המשפט (סעיף 63(א) לחוק בתי המשפט). בעניין מורכב כדאי להתייעץ עם עורך דין. האתר לא נותן ייעוץ משפטי."
        : "לא תמיד. בעניין מורכב כדאי להתייעץ עם עורך דין. האתר לא נותן ייעוץ משפטי.",
  },
  {
    id: "legal_question",
    test: (t) =>
      (/^(האם|מה|מותר|מגיע לי)(\s|$)/.test(t) || t.endsWith("?")) && /חוק|זכאי|זכות|מותר|אסור|חובה|סעיף|פסיקה|מגיע לי/.test(t),
    audience: "legal",
    name: "שאלות ותשובות",
    url: "/ask/",
    why: () => "זו שאלה משפטית. כאן עונים מתוך החוק והפסיקה.",
  },
];

/** A fixed answer for the text, as a catalog entry, or null when none of the fixed rules fits. */
export function fixedAnswer(text: string, config: FixedConfig = NO_CONFIG): CatalogEntry | null {
  const t = norm(text);
  if (!t) return null;
  for (const f of FIXED_ANSWERS) {
    if (!f.test(t)) continue;
    const why = f.why(config);
    if (why) return { category: "fixed_" + f.id, audience: f.audience, name: f.name, url: f.url, why, keywords: [] };
  }
  return null;
}

/** Entries with at least one keyword hit, best first (ties keep catalog order). */
export function rankCatalog(
  text: string,
  audience: Audience | null | undefined,
  catalog: CatalogEntry[],
): Array<{ entry: CatalogEntry; score: number }> {
  const t = norm(text);
  const out: Array<{ entry: CatalogEntry; score: number }> = [];
  for (const entry of catalog) {
    if (isExcluded(entry.category, text)) continue;
    let score = 0;
    for (const kw of entry.keywords) {
      const nKw = norm(kw);
      if (t.includes(nKw)) score += nKw.length > 12 ? 7 : nKw.length > 8 ? 5 : nKw.length > 5 ? 3 : 2;
    }
    if (!score) continue;
    if (audience && entry.audience === audience) score += 2;
    out.push({ entry, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Best catalog entry by keyword hits; an audience hint breaks ties and filters. */
export function matchCatalog(text: string, audience: Audience | null | undefined, catalog: CatalogEntry[]): CatalogEntry | null {
  return rankCatalog(text, audience, catalog)[0]?.entry ?? null;
}

/** A vague word and the categories worth offering when nothing more specific matched. */
const GENERIC_SETS: Array<{ re: RegExp; categories: string[] }> = [
  { re: /חוזה|הסכם/, categories: ["contracts", "residential_lease", "doc_mou", "doc_nda", "employee_contract", "employer_contract"] },
  { re: /מכתב/, categories: ["demand_letter", "doc_termination", "doc_hearing", "doc_conditions"] },
  { re: /תביעה|בית משפט/, categories: ["small_claims", "statement_of_defense", "goready"] },
  { re: /מסמך|טופס/, categories: ["documents", "residential_lease", "doc_demand", "doc_proofread"] },
];

function genericOptions(text: string, audience: Audience | null | undefined, catalog: CatalogEntry[]): CatalogEntry[] {
  const t = norm(text);
  const lists: CatalogEntry[][] = [];
  for (const set of GENERIC_SETS) {
    if (!set.re.test(t)) continue;
    const list = set.categories
      .map((c) => catalog.find((e) => e.category === c))
      .filter((e): e is CatalogEntry => !!e && !isExcluded(e.category, text));
    if (audience) list.sort((a, b) => Number(b.audience === audience) - Number(a.audience === audience));
    if (list.length) lists.push(list);
  }
  // Round-robin across the matched sets so a mixed request ("מסמך או חוזה") shows both kinds.
  const out: CatalogEntry[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < MAX_CLARIFY_OPTIONS; i++) {
    let any = false;
    for (const list of lists) {
      const e = list[i];
      if (!e) continue;
      any = true;
      if (seen.has(e.url) || out.length >= MAX_CLARIFY_OPTIONS) continue;
      seen.add(e.url);
      out.push(e);
    }
    if (!any) break;
  }
  return out;
}

/**
 * One match, or a clarify list, or nothing. A fixed answer (see fixedAnswer) comes first.
 * - match: one URL holds the top score (rows that share a URL count as one).
 * - clarify: 2+ different URLs share the top score, or nothing matched but a generic word did.
 */
export function triage(
  text: string,
  audience: Audience | null | undefined,
  catalog: CatalogEntry[],
  fixedConfig?: FixedConfig,
): TriageResult {
  const fixed = fixedAnswer(text, fixedConfig);
  if (fixed) return { kind: "match", entry: fixed };
  const ranked = rankCatalog(text, audience, catalog);
  if (ranked.length) {
    const top = ranked[0].score;
    const urls = new Set<string>();
    const tied: CatalogEntry[] = [];
    for (const r of ranked) {
      if (r.score !== top) break;
      if (urls.has(r.entry.url)) continue;
      urls.add(r.entry.url);
      tied.push(r.entry);
    }
    if (tied.length >= 2) return { kind: "clarify", options: tied.slice(0, MAX_CLARIFY_OPTIONS) };
    return { kind: "match", entry: ranked[0].entry };
  }
  const options = genericOptions(text, audience, catalog);
  if (options.length >= 2) return { kind: "clarify", options };
  return { kind: "none" };
}
