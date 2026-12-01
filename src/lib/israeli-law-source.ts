
// Verbatim Israeli statute text from "ספר החוקים הפתוח" (the Open Law Book)
// on Hebrew Wikisource, via the public MediaWiki API.
//
// Why this source: the previous one (judgments.org.il WordPress API) started
// answering 403 to bots and the index never held a single law (verified
// 2026-09-24: israeli_law_index = 0 rows in production), so every "statute
// quote" silently fell back to nothing. The Open Law Book carries the
// consolidated, amended text of Israeli laws with structured section markup
// ({{ח:סעיף|11|...}}) and links to the official Reshumot/Knesset PDFs, and the
// Wikimedia API is free, stable and allows bots that send a descriptive
// User-Agent.
//
// Model: a curated catalog of the laws these services actually rely on is
// resolved to page ids in one batched request (syncLawIndex, weekly cron);
// full texts are fetched on demand, converted from wiki markup to plain text,
// and cached in D1 for 30 days. Any other law can still be found by exact
// title - findLaws() resolves unknown titles live and adds them to the index.

import { logSourceFetch } from "./source-fetch-log";

const WIKI_API = "https://he.wikisource.org/w/api.php";
const WIKI_PAGE = "https://he.wikisource.org/wiki/";
const LAW_UA = "AlHaasfaltBot/1.0 (https://al-haasfalt.com/contact/; contact@al-haasfalt.com)";
const FETCH_TIMEOUT_MS = 15000;
/** Keeps one cached law comfortably under D1's row size limit (Hebrew is 2 bytes/char). */
const MAX_TEXT_CHARS = 400_000;
// Law texts are refreshed every 4 days (legal refresh agent), so amendments reach the AI quickly.
const TEXT_TTL_MS = 4 * 24 * 60 * 60 * 1000;

/** Laws the services cite. Exact Open Law Book page titles (verified 2026-09-24). */
export const LAW_CATALOG: readonly string[] = [
  "חוק הגנת השכר",
  "חוק פיצויי פיטורים",
  "חוק הודעה מוקדמת לפיטורים ולהתפטרות",
  "חוק שעות עבודה ומנוחה",
  "חוק חופשה שנתית",
  "חוק דמי מחלה",
  "חוק שכר מינימום",
  "חוק עבודת נשים",
  "חוק שוויון ההזדמנויות בעבודה",
  "חוק הודעה לעובד ולמועמד לעבודה (תנאי עבודה והליכי מיון וקבלה לעבודה)",
  "חוק החוזים (חלק כללי)",
  "חוק עשיית עושר ולא במשפט",
  "חוק הגנת הצרכן",
  "חוק המכר",
  "חוק חוזה הביטוח",
  "חוק הגנת הפרטיות",
  "חוק פסיקת ריבית והצמדה",
  "חוק בתי המשפט",
  "תקנות שיפוט בתביעות קטנות (סדרי דין)",
  "פקודת התעבורה",
  "חוק סדר הדין הפלילי",
  "חוק הירושה",
  "פקודת הנזיקין",
  "חוק ההתיישנות",
  "חוק ההוצאה לפועל",
  "חוק השכירות והשאילה",
  "חוק החוזים (תרופות בשל הפרת חוזה)",
  "חוק המקרקעין",
  // Labor
  "חוק בית הדין לעבודה",
  "חוק הסכמים קיבוציים",
  "חוק למניעת הטרדה מינית",
  "חוק הגנה על עובדים (חשיפת עבירות ופגיעה בטוהר המידות או במינהל התקין)",
  "חוק העסקת עובדים על ידי קבלני כוח אדם",
  "חוק עבודת הנוער",
  "חוק הביטוח הלאומי",
  // Traffic and administrative enforcement
  "תקנות התעבורה",
  "חוק העבירות המינהליות",
  "חוק הפרות תעבורה מינהליות",
  "פקודת העיריות",
  // Consumer, contracts, evidence
  "חוק החוזים האחידים",
  "חוק כרטיסי חיוב",
  "חוק איסור לשון הרע",
  "חוק האזנת סתר",
  "פקודת הראיות",
  "חוק החתימה האלקטרונית",
  // Debts and insolvency
  "חוק חדלות פירעון ושיקום כלכלי",
  "תקנות ההוצאה לפועל",
  // Housing, family, inheritance
  "חוק הגנת הדייר",
  "חוק הכשרות המשפטית והאפוטרופסות",
  "חוק לתיקון דיני המשפחה (מזונות)",
  "חוק בית המשפט לענייני משפחה",
  // Rights of suspects, soldiers (general-rights answers only)
  "חוק העונשין",
  "חוק סדר הדין הפלילי (סמכויות אכיפה – מעצרים)",
  "חוק השיפוט הצבאי",
  "חוק שירות ביטחון",
  "חוק הסנגוריה הציבורית",
  "חוק הסיוע המשפטי",
];

export interface LawIndexRow {
  law_id: number;
  slug: string;
  title: string;
  indexed_at: string;
}

export interface LawTextRow {
  law_id: number;
  title: string;
  url: string;
  text: string;
  char_count: number;
  fetched_at: string;
}

let lawTablesChecked = false;

export async function ensureLawTables(db: D1Database): Promise<void> {
  if (lawTablesChecked) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS israeli_law_index (
        law_id INTEGER PRIMARY KEY,
        slug TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        indexed_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS israeli_law_texts (
        law_id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        text TEXT NOT NULL,
        char_count INTEGER NOT NULL,
        fetched_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS israeli_law_sync_state (
        id INTEGER PRIMARY KEY,
        next_page INTEGER NOT NULL DEFAULT 1,
        total_pages INTEGER,
        last_run_at TEXT,
        last_error TEXT
      )`,
    )
    .run();
  await db.prepare(`INSERT OR IGNORE INTO israeli_law_sync_state (id, next_page) VALUES (1, 1)`).run();
  lawTablesChecked = true;
}

async function wikiApi(params: Record<string, string>): Promise<any> {
  const url = new URL(WIKI_API);
  for (const [k, v] of Object.entries({ ...params, format: "json", formatversion: "2" })) url.searchParams.set(k, v);
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url.toString(), {
        headers: { "User-Agent": LAW_UA, "Api-User-Agent": LAW_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if ((res.status === 429 || res.status >= 500) && attempt < 3) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
        continue;
      }
      if (!res.ok) throw new Error(`Wikisource HTTP ${res.status}`);
      return res.json();
    } catch (e) {
      lastError = e;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 200 * attempt));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** Resolves page titles (following redirects) to {pageid, title}; missing pages are dropped. */
async function resolveTitles(titles: string[]): Promise<Array<{ pageid: number; title: string }>> {
  const out: Array<{ pageid: number; title: string }> = [];
  for (let i = 0; i < titles.length; i += 50) {
    const data = await wikiApi({ action: "query", titles: titles.slice(i, i + 50).join("|"), redirects: "1" });
    for (const p of data?.query?.pages ?? []) {
      if (p && !p.missing && typeof p.pageid === "number") out.push({ pageid: p.pageid, title: p.title });
    }
  }
  return out;
}

async function upsertIndex(db: D1Database, pages: Array<{ pageid: number; title: string }>): Promise<void> {
  const now = new Date().toISOString();
  for (const p of pages) {
    await db
      .prepare(
        `INSERT INTO israeli_law_index (law_id, slug, title, indexed_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(law_id) DO UPDATE SET slug = excluded.slug, title = excluded.title, indexed_at = excluded.indexed_at`,
      )
      .bind(p.pageid, p.title, p.title, now)
      .run();
  }
}

/**
 * Open Law Book wiki markup -> plain statute text. Sections become
 * "סעיף N. כותרת" on their own line so excerpts can be cut at section bounds.
 */
export function openLawBookToText(wikitext: string): string {
  let s = wikitext
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "");
  // Resolve templates innermost-first until none are left.
  for (let guard = 0; guard < 12 && /\{\{/.test(s); guard++) {
    const next = s.replace(/\{\{([^{}]*)\}\}/g, (_m, inner: string) => {
      const parts = inner.split("|").map((p) => p.trim());
      const name = parts[0];
      const args = parts.slice(1).filter((a) => !/^[^=]+=/.test(a) || /^\(/.test(a));
      switch (name) {
        case "ח:כותרת":
          return `${args[0] ?? ""}\n`;
        case "ח:סעיף":
          return `\n\nסעיף ${args[0] ?? ""}. ${args[1] ?? ""}\n`;
        case "ח:תת":
        case "ח:תתת":
        case "ח:תתתת":
          return `\n${args[0] ?? ""} `;
        case "ח:ת":
        case "ח:ת2":
          return "\n";
        case "ח:חיצוני":
        case "ח:פנימי":
          return args[1] ?? args[0] ?? "";
        case "ח:קטע":
        case "ח:קטע2":
        case "ח:קטע3":
          return `\n\n${args[1] ?? args[0] ?? ""}\n`;
        default:
          return "";
      }
    });
    if (next === s) break;
    s = next;
  }
  return s
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface LawIndexSyncSummary {
  pagesFetched: number;
  titlesStored: number;
  nextPage: number;
  totalPages: number | null;
  done: boolean;
  error?: string;
}

/**
 * Resolves the catalog to page ids (one batched API call) and expires cached
 * texts older than 30 days so amended laws are re-fetched. Weekly cron + the
 * admin "sync laws" button.
 */
export async function syncLawIndex(db: D1Database, _opts: { pages?: number } = {}): Promise<LawIndexSyncSummary> {
  await ensureLawTables(db);
  let error: string | undefined;
  let stored = 0;
  try {
    const pages = await resolveTitles([...LAW_CATALOG]);
    await upsertIndex(db, pages);
    stored = pages.length;
    const missing = LAW_CATALOG.length - pages.length;
    if (missing > 0) error = `${missing} catalog titles not found on Wikisource`;
    await db
      .prepare(`DELETE FROM israeli_law_texts WHERE fetched_at < ?`)
      .bind(new Date(Date.now() - TEXT_TTL_MS).toISOString())
      .run();
  } catch (e) {
    error = String(e).slice(0, 160);
  }
  await logSourceFetch(db, { url: WIKI_API, kind: "law_index", ok: stored > 0, items: stored, error: error ?? null });
  await db
    .prepare(`UPDATE israeli_law_sync_state SET next_page = 1, total_pages = 1, last_run_at = ?, last_error = ? WHERE id = 1`)
    .bind(new Date().toISOString(), error ?? null)
    .run();
  return { pagesFetched: 1, titlesStored: stored, nextPage: 1, totalPages: 1, done: !error || stored > 0, error };
}

/**
 * Makes sure the full text of every catalog law is held (fresh within the
 * 30-day TTL), a few per run so the cron stays short. Missing laws are
 * reported, not hidden.
 */
export async function prefetchCatalogLaws(db: D1Database, maxFetch = 8): Promise<{ held: number; catalog: number; fetched: string[]; failed: string[] }> {
  await ensureLawTables(db);
  if ((await lawIndexSize(db)) < LAW_CATALOG.length) await syncLawIndex(db);
  const cutoff = new Date(Date.now() - TEXT_TTL_MS).toISOString();
  const { results } = await db.prepare(`
    SELECT i.law_id, i.title FROM israeli_law_index i
    LEFT JOIN israeli_law_texts t ON t.law_id = i.law_id
    WHERE t.law_id IS NULL OR t.fetched_at < ?
    ORDER BY i.title LIMIT ?
  `).bind(cutoff, maxFetch).all<{ law_id: number; title: string }>();
  const fetched: string[] = [];
  const failed: string[] = [];
  for (const row of results ?? []) {
    const text = await getLawText(db, row.law_id);
    (text?.text ? fetched : failed).push(row.title);
  }
  const held = await db.prepare(`SELECT COUNT(*) AS n FROM israeli_law_texts WHERE char_count > 0`).first<{ n: number }>();
  return { held: Number(held?.n ?? 0), catalog: LAW_CATALOG.length, fetched, failed };
}

export async function lawIndexSize(db: D1Database): Promise<number> {
  await ensureLawTables(db);
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM israeli_law_index`).first<{ n: number }>();
  return Number(row?.n ?? 0);
}

export async function lawSyncState(
  db: D1Database,
): Promise<{ next_page: number; total_pages: number | null; last_run_at: string | null; last_error: string | null } | null> {
  await ensureLawTables(db);
  return db
    .prepare(`SELECT next_page, total_pages, last_run_at, last_error FROM israeli_law_sync_state WHERE id = 1`)
    .first();
}

/**
 * Title search over the local index; every term must appear in the title. If
 * nothing matches, the query is tried as an exact Open Law Book title and, when
 * it exists, added to the index - so a new law never needs a code change.
 */
export async function findLaws(db: D1Database, query: string, limit = 5): Promise<LawIndexRow[]> {
  await ensureLawTables(db);
  const terms = query
    .split(/\s+/)
    .map((t) => t.replace(/[()]/g, "").trim())
    .filter((t) => t.length >= 2)
    .slice(0, 6);
  if (terms.length === 0) return [];
  const search = async () => {
    const where = terms.map(() => `title LIKE ?`).join(" AND ");
    const { results } = await db
      .prepare(`SELECT law_id, slug, title, indexed_at FROM israeli_law_index WHERE ${where} ORDER BY LENGTH(title) ASC LIMIT ?`)
      .bind(...terms.map((t) => `%${t}%`), limit)
      .all<LawIndexRow>();
    return results ?? [];
  };
  const local = await search();
  if (local.length > 0) return local;
  try {
    const pages = await resolveTitles([query.trim()]);
    if (pages.length === 0) return [];
    await upsertIndex(db, pages);
    return await search();
  } catch {
    return [];
  }
}

/** Full text for one law, from the 30-day cache when held, otherwise fetched and cached. */
export async function getLawText(db: D1Database, lawId: number): Promise<LawTextRow | null> {
  await ensureLawTables(db);
  const cached = await db.prepare(`SELECT * FROM israeli_law_texts WHERE law_id = ?`).bind(lawId).first<LawTextRow>();
  if (cached?.text && Date.parse(cached.fetched_at) > Date.now() - TEXT_TTL_MS) return cached;

  try {
    const data = await wikiApi({ action: "parse", pageid: String(lawId), prop: "wikitext", redirects: "1" });
    const title: string = data?.parse?.title ?? "";
    const wikitext: string = data?.parse?.wikitext ?? "";
    const text = openLawBookToText(wikitext).slice(0, MAX_TEXT_CHARS);
    if (!title || !text) {
      await logSourceFetch(db, { url: `${WIKI_API}?pageid=${lawId}`, kind: "law", ok: false, items: 0, httpStatus: 200, error: "empty law text" });
      return cached ?? null;
    }
    const url = WIKI_PAGE + encodeURIComponent(title.replace(/ /g, "_"));
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO israeli_law_texts (law_id, title, url, text, char_count, fetched_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(law_id) DO UPDATE SET title = excluded.title, url = excluded.url, text = excluded.text,
           char_count = excluded.char_count, fetched_at = excluded.fetched_at`,
      )
      .bind(lawId, title, url, text, text.length, now)
      .run();
    await logSourceFetch(db, { url, kind: "law", ok: true, items: text.length, httpStatus: 200, at: now });
    return { law_id: lawId, title, url, text, char_count: text.length, fetched_at: now };
  } catch (e) {
    await logSourceFetch(db, { url: `${WIKI_API}?pageid=${lawId}`, kind: "law", ok: false, items: 0, error: String(e) });
    // A stale copy beats no copy when Wikisource is briefly unreachable.
    return cached ?? null;
  }
}

export interface StatuteExcerpt {
  title: string;
  url: string;
  /** Verbatim text, exactly as the source served it. */
  excerpt: string;
  /** True when a specific section was located, false for the opening text. */
  sectionMatched: boolean;
}

/** Cuts one section ("סעיף N. ...") up to the next section heading. */
export function extractSection(text: string, sectionNumber: string, maxChars: number): string | null {
  const escaped = sectionNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = text.match(new RegExp(`(^|\\n)סעיף ${escaped}\\. `));
  if (!m || m.index === undefined) return null;
  const start = m.index + (m[1] ? 1 : 0);
  const rest = text.slice(start + 1);
  const next = rest.search(/\nסעיף [0-9]+[א-ת]?\d*\. /);
  const end = next >= 0 ? start + 1 + next : text.length;
  return text.slice(start, Math.min(end, start + maxChars)).trim();
}

/**
 * Verbatim excerpt from a named law, optionally one section of it.
 *
 * Never paraphrases: callers quote what comes back as-is and attribute it to
 * `url`. Returns null rather than a guess when the law can't be found, so
 * nothing is presented as statute text without a real source behind it.
 */
export async function getStatuteExcerpt(
  db: D1Database,
  lawTitleQuery: string,
  opts: { sectionNumber?: string; maxChars?: number } = {},
): Promise<StatuteExcerpt | null> {
  const matches = await findLaws(db, lawTitleQuery, 1);
  if (matches.length === 0) return null;
  const law = await getLawText(db, matches[0].law_id);
  if (!law) return null;

  const maxChars = opts.maxChars ?? 1200;
  if (opts.sectionNumber) {
    const section = extractSection(law.text, opts.sectionNumber, maxChars);
    if (section) return { title: law.title, url: law.url, excerpt: section, sectionMatched: true };
  }
  return { title: law.title, url: law.url, excerpt: law.text.slice(0, maxChars).trim(), sectionMatched: false };
}

export interface StatuteRef {
  law: string;
  section?: string;
}

/** The sections each service rests on. Law titles match LAW_CATALOG. */
export const SERVICE_STATUTES: Record<string, StatuteRef[]> = {
  worsened_terms: [
    { law: "חוק פיצויי פיטורים", section: "11" },
    { law: "חוק הגנת השכר", section: "25" },
    { law: "חוק הודעה מוקדמת לפיטורים ולהתפטרות", section: "3" },
  ],
  deposit_recovery: [
    { law: "חוק עשיית עושר ולא במשפט", section: "1" },
    { law: "חוק החוזים (חלק כללי)", section: "39" },
  ],
  deal_cancellation: [
    { law: "חוק הגנת הצרכן", section: "14ג" },
    { law: "חוק החוזים (חלק כללי)", section: "39" },
  ],
  small_claim_filing: [{ law: "חוק בתי המשפט", section: "60" }],
  statement_of_defense: [{ law: "חוק בתי המשפט", section: "60" }],
  goready: [
    { law: "חוק פיצויי פיטורים", section: "1" },
    { law: "חוק הגנת השכר", section: "17" },
    { law: "חוק שעות עבודה ומנוחה", section: "16" },
  ],
  // GoReady by case domain, so an inheritance or torts case is not grounded in labor law.
  goready_inheritance: [
    { law: "חוק הירושה", section: "10" },
    { law: "חוק הירושה", section: "19" },
    { law: "חוק ההתיישנות", section: "5" },
  ],
  goready_torts: [
    { law: "פקודת הנזיקין", section: "35" },
    { law: "פקודת הנזיקין", section: "36" },
    { law: "חוק ההתיישנות", section: "5" },
  ],
  goready_civil: [
    { law: "חוק החוזים (חלק כללי)", section: "39" },
    { law: "חוק החוזים (תרופות בשל הפרת חוזה)", section: "2" },
    { law: "חוק ההתיישנות", section: "5" },
  ],
  employer_claim: [
    { law: "חוק פיצויי פיטורים", section: "1" },
    { law: "חוק הגנת השכר", section: "25" },
    { law: "חוק הגנת השכר", section: "17" },
  ],
  driver_shield: [
    { law: "חוק סדר הדין הפלילי", section: "229" },
    { law: "חוק סדר הדין הפלילי", section: "230" },
    { law: "פקודת התעבורה", section: "27ב" },
  ],
  "before-you-sign": [
    { law: "חוק הודעה לעובד ולמועמד לעבודה (תנאי עבודה והליכי מיון וקבלה לעבודה)", section: "1" },
    { law: "חוק הגנת השכר", section: "25" },
    { law: "חוק שעות עבודה ומנוחה", section: "16" },
  ],
};

/** Kept for callers that only need the law names. */
export const SERVICE_STATUTE_QUERIES: Record<string, string[]> = Object.fromEntries(
  Object.entries(SERVICE_STATUTES).map(([k, refs]) => [k, [...new Set(refs.map((r) => r.law))]]),
);

/** Verbatim section excerpts for a service, skipping anything the source doesn't have. */
export async function getStatutesForService(
  db: D1Database,
  service: string,
  opts: { maxLaws?: number; charsPerLaw?: number } = {},
): Promise<StatuteExcerpt[]> {
  const refs = (SERVICE_STATUTES[service] ?? []).slice(0, opts.maxLaws ?? 3);
  const out: StatuteExcerpt[] = [];
  for (const ref of refs) {
    const excerpt = await getStatuteExcerpt(db, ref.law, { sectionNumber: ref.section, maxChars: opts.charsPerLaw ?? 1200 });
    if (excerpt && (excerpt.sectionMatched || !ref.section)) out.push(excerpt);
  }
  return out;
}

/** Prompt block. The instruction line is part of the contract with the model. */
export function formatStatutesForPrompt(items: StatuteExcerpt[]): string {
  if (items.length === 0) return "";
  const body = items.map((i) => `=== ${i.title} (${i.url}) ===\n${i.excerpt}`).join("\n\n");
  return `להלן לשון חוק מדויקת שנשלפה מספר החוקים הפתוח (נוסח מעודכן, כולל תיקונים). מותר לצטט ממנה מילה במילה בלבד, תוך אזכור שם החוק ומספר הסעיף. אין להמציא סעיפים או פסיקה שאינם מופיעים כאן.\n\n${body}`;
}
