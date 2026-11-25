// Real content from כל-זכות (kolzchut.org.il), for use inside service reports.
//
// Why fetch-and-mirror rather than an API: Kol-Zchut has no reachable public
// MediaWiki API (api.php answers 403/404 behind Cloudflare, checked
// 2026-09-18), but ordinary article pages return full HTML and their
// robots.txt explicitly allows the /he/ namespace for every bot with
// `Crawl-delay: 5`.
//
// That crawl-delay shapes the design: a weekly mirror fetches the curated page
// set with real spacing between requests, and per-request lookups read the
// mirror. A service may still pull one page live when it needs something the
// mirror does not hold - one page per report is a reader, not a crawl - and it
// falls back to the mirror on any failure.
//
// Honesty constraints:
//   - Kol-Zchut is a RIGHTS GUIDE, not statute text. Nothing here may be
//     presented as the wording of a law. Exact statutory language belongs to
//     ויקיטקסט / ספר החוקים הפתוח or operator-supplied verified text.
//   - The page license could not be confirmed from the page itself, so stored
//     text is for grounding and short attributed quotes with a link back -
//     never wholesale republication.

const KOLZCHUT_UA = "al-haasfalt.com bot (+https://al-haasfalt.com) - reads public rights pages for client reports";
const FETCH_TIMEOUT_MS = 8000;
/** robots.txt Crawl-delay: 5. Honoured between mirror-sync requests. */
const CRAWL_DELAY_MS = 5200;
const MAX_STORED_CHARS = 18000;

/**
 * Kol-Zchut's license allows non-commercial reuse only (to be confirmed with
 * them). This is a paid service, so until written permission arrives we link to
 * Kol-Zchut and never store or feed its text. Flip only with that permission.
 */
export const KOLZCHUT_TEXT_ALLOWED = false;
export const KOLZCHUT_LINK_ONLY_NOTE = "כל-זכות: קישור בלבד עד לאישור שימוש";

export interface KolzchutPageSpec {
  /** Stable key used by services and as the D1 primary key. */
  key: string;
  titleHe: string;
  url: string;
  /** Services that may quote this page. */
  services: string[];
}

/**
 * Curated set. Deliberately small: these are the pages the current services
 * actually reason about, so the mirror stays cheap and every stored page has
 * a caller.
 */
export const KOLZCHUT_PAGES: KolzchutPageSpec[] = [
  {
    key: "severance-pay",
    titleHe: "פיצויי פיטורים",
    url: "https://www.kolzchut.org.il/he/%D7%A4%D7%99%D7%A6%D7%95%D7%99%D7%99_%D7%A4%D7%99%D7%98%D7%95%D7%A8%D7%99%D7%9D",
    services: ["worsened_terms", "goready", "before-you-sign", "employer-claim"],
  },
  {
    key: "worsened-conditions-resignation",
    titleHe: "פיצויי פיטורים לעובד שהתפטר עקב הרעה מוחשית בתנאי העבודה",
    url: "https://www.kolzchut.org.il/he/%D7%A4%D7%99%D7%A6%D7%95%D7%99%D7%99_%D7%A4%D7%99%D7%98%D7%95%D7%A8%D7%99%D7%9D_%D7%9C%D7%A2%D7%95%D7%91%D7%93_%D7%A9%D7%94%D7%AA%D7%A4%D7%98%D7%A8_%D7%A2%D7%A7%D7%91_%D7%94%D7%A8%D7%A2%D7%94_%D7%9E%D7%95%D7%97%D7%A9%D7%99%D7%AA_%D7%91%D7%AA%D7%A0%D7%90%D7%99_%D7%94%D7%A2%D7%91%D7%95%D7%93%D7%94",
    services: ["worsened_terms", "before-you-sign"],
  },
  {
    key: "employee-rights",
    titleHe: "זכויות עובדים",
    url: "https://www.kolzchut.org.il/he/%D7%96%D7%9B%D7%95%D7%99%D7%95%D7%AA_%D7%A2%D7%95%D7%91%D7%93%D7%99%D7%9D",
    services: ["worsened_terms", "goready", "before-you-sign"],
  },
  {
    key: "wage-protection",
    titleHe: "פיצויי הלנת שכר",
    url: "https://www.kolzchut.org.il/he/%D7%A4%D7%99%D7%A6%D7%95%D7%99%D7%99_%D7%94%D7%9C%D7%A0%D7%AA_%D7%A9%D7%9B%D7%A8",
    services: ["worsened_terms", "goready"],
  },
  {
    key: "deal-cancellation-in-store",
    titleHe: "ביטול רכישה שנעשתה בבית העסק והחזרת המוצר",
    url: "https://www.kolzchut.org.il/he/%D7%91%D7%99%D7%98%D7%95%D7%9C_%D7%A8%D7%9B%D7%99%D7%A9%D7%94_%D7%A9%D7%A0%D7%A2%D7%A9%D7%AA%D7%94_%D7%91%D7%91%D7%99%D7%AA_%D7%94%D7%A2%D7%A1%D7%A7_%D7%95%D7%94%D7%97%D7%96%D7%A8%D7%AA_%D7%94%D7%9E%D7%95%D7%A6%D7%A8",
    services: ["deal_cancellation"],
  },
  {
    key: "deal-cancellation-doorstep",
    titleHe: "ביטול עסקה ברוכלות",
    url: "https://www.kolzchut.org.il/he/%D7%91%D7%99%D7%98%D7%95%D7%9C_%D7%A2%D7%A1%D7%A7%D7%94_%D7%91%D7%A8%D7%95%D7%9B%D7%9C%D7%95%D7%AA",
    services: ["deal_cancellation"],
  },
  {
    key: "small-claims",
    titleHe: "הגשת תביעה קטנה",
    url: "https://www.kolzchut.org.il/he/%D7%94%D7%92%D7%A9%D7%AA_%D7%AA%D7%91%D7%99%D7%A2%D7%94_%D7%A7%D7%98%D7%A0%D7%94",
    services: ["small_claim_filing", "statement_of_defense", "deposit_recovery", "deal_cancellation"],
  },
  {
    key: "police-complaint",
    titleHe: "בקשה להגשת תלונה במשטרה דרך האינטרנט",
    url: "https://www.kolzchut.org.il/he/%D7%91%D7%A7%D7%A9%D7%94_%D7%9C%D7%94%D7%92%D7%A9%D7%AA_%D7%AA%D7%9C%D7%95%D7%A0%D7%94_%D7%91%D7%9E%D7%A9%D7%98%D7%A8%D7%94_%D7%93%D7%A8%D7%9A_%D7%94%D7%90%D7%99%D7%A0%D7%98%D7%A8%D7%A0%D7%98",
    services: ["goready", "driver_shield"],
  },
];

/** Keys that existed in an earlier page list and must be dropped from the mirror. */
export const KOLZCHUT_RETIRED_KEYS = ["deal-cancellation"];

export function kolzchutPagesForService(service: string): KolzchutPageSpec[] {
  return KOLZCHUT_PAGES.filter((p) => p.services.includes(service));
}

export interface KolzchutMirrorRow {
  key: string;
  title_he: string;
  url: string;
  text: string;
  char_count: number;
  fetched_at: string;
  http_status: number | null;
  error: string | null;
}

let mirrorTableChecked = false;

export async function ensureKolzchutMirrorTable(db: D1Database): Promise<void> {
  if (mirrorTableChecked) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS kolzchut_pages (
        key TEXT PRIMARY KEY,
        title_he TEXT NOT NULL,
        url TEXT NOT NULL,
        text TEXT NOT NULL DEFAULT '',
        char_count INTEGER NOT NULL DEFAULT 0,
        fetched_at TEXT,
        http_status INTEGER,
        error TEXT
      )`,
    )
    .run();
  mirrorTableChecked = true;
}

/**
 * Pulls the readable article body out of a Kol-Zchut page.
 *
 * Intentionally crude and defensive rather than a full HTML parser: the goal
 * is grounding text, so losing some formatting is fine but leaking script or
 * nav chrome into a client-facing report is not.
 */
export function extractKolzchutText(html: string): string {
  let s = html;
  const bodyStart = s.search(/<div[^>]+(id|class)="[^"]*(mw-parser-output|mw-content-text)[^"]*"/i);
  if (bodyStart > -1) s = s.slice(bodyStart);
  s = s.replace(/<(script|style|noscript|svg|form|nav|footer|header)[\s\S]*?<\/\1>/gi, " ");
  s = s.replace(/<!--[\s\S]*?-->/g, " ");
  // Keep block boundaries as newlines so headings do not glue onto text.
  s = s.replace(/<\/(p|div|li|h[1-6]|tr|section)>/gi, "\n");
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/<[^>]+>/g, " ");
  s = s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
  s = s.replace(/[ \t ]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n");
  return s.trim();
}

export interface KolzchutFetchResult {
  ok: boolean;
  status: number | null;
  text: string;
  error?: string;
}

/** One page, live. Times out rather than holding a client request open. */
export async function fetchKolzchutPage(url: string): Promise<KolzchutFetchResult> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": KOLZCHUT_UA, Accept: "text/html" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, status: res.status, text: "", error: `HTTP ${res.status}` };
    const html = await res.text();
    const text = extractKolzchutText(html).slice(0, MAX_STORED_CHARS);
    if (text.length < 200) {
      // A 200 that yields almost no text means a bot challenge or a layout
      // change, not a real page - do not store it as content.
      return { ok: false, status: res.status, text: "", error: "תוכן קצר מדי (חסימת בוט או שינוי מבנה)" };
    }
    return { ok: true, status: res.status, text };
  } catch (e) {
    return { ok: false, status: null, text: "", error: String(e).slice(0, 160) };
  }
}

export async function getKolzchutMirrorRow(db: D1Database, key: string): Promise<KolzchutMirrorRow | null> {
  await ensureKolzchutMirrorTable(db);
  return db.prepare(`SELECT * FROM kolzchut_pages WHERE key = ?`).bind(key).first<KolzchutMirrorRow>();
}

export async function listKolzchutMirror(db: D1Database): Promise<KolzchutMirrorRow[]> {
  await ensureKolzchutMirrorTable(db);
  const { results } = await db.prepare(`SELECT * FROM kolzchut_pages ORDER BY key ASC`).all<KolzchutMirrorRow>();
  return results ?? [];
}

async function upsertMirrorRow(
  db: D1Database,
  spec: KolzchutPageSpec,
  result: KolzchutFetchResult,
): Promise<void> {
  await ensureKolzchutMirrorTable(db);
  if (result.ok) {
    await db
      .prepare(
        `INSERT INTO kolzchut_pages (key, title_he, url, text, char_count, fetched_at, http_status, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(key) DO UPDATE SET
           title_he = excluded.title_he, url = excluded.url, text = excluded.text,
           char_count = excluded.char_count, fetched_at = excluded.fetched_at,
           http_status = excluded.http_status, error = NULL`,
      )
      .bind(spec.key, spec.titleHe, spec.url, result.text, result.text.length, new Date().toISOString(), result.status)
      .run();
    return;
  }
  // A failed refresh must never wipe text we already hold - the stored copy is
  // what keeps reports working while the source is unreachable.
  await db
    .prepare(
      `INSERT INTO kolzchut_pages (key, title_he, url, text, char_count, fetched_at, http_status, error)
       VALUES (?, ?, ?, '', 0, NULL, ?, ?)
       ON CONFLICT(key) DO UPDATE SET http_status = excluded.http_status, error = excluded.error`,
    )
    .bind(spec.key, spec.titleHe, spec.url, result.status, result.error ?? "unknown")
    .run();
}

export interface KolzchutSyncSummary {
  attempted: number;
  stored: number;
  failed: number;
  details: Array<{ key: string; ok: boolean; chars: number; error?: string }>;
}

/**
 * Weekly mirror refresh. Spaces requests by the site's own Crawl-delay, so it
 * belongs on a cron and never inside a client request.
 */
export async function syncKolzchutMirror(
  db: D1Database,
  opts: { only?: string[] } = {},
): Promise<KolzchutSyncSummary> {
  const specs = opts.only?.length ? KOLZCHUT_PAGES.filter((p) => opts.only!.includes(p.key)) : KOLZCHUT_PAGES;
  const summary: KolzchutSyncSummary = { attempted: 0, stored: 0, failed: 0, details: [] };
  await ensureKolzchutMirrorTable(db);
  if (!KOLZCHUT_TEXT_ALLOWED) {
    await db.prepare(`UPDATE kolzchut_pages SET text = '', char_count = 0, error = ?`).bind(KOLZCHUT_LINK_ONLY_NOTE).run();
    return summary;
  }
  for (const dead of KOLZCHUT_RETIRED_KEYS) {
    await db.prepare(`DELETE FROM kolzchut_pages WHERE key = ?`).bind(dead).run();
  }
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    if (i > 0) await new Promise((r) => setTimeout(r, CRAWL_DELAY_MS));
    const result = await fetchKolzchutPage(spec.url);
    summary.attempted++;
    await upsertMirrorRow(db, spec, result);
    if (result.ok) {
      summary.stored++;
      summary.details.push({ key: spec.key, ok: true, chars: result.text.length });
    } else {
      summary.failed++;
      summary.details.push({ key: spec.key, ok: false, chars: 0, error: result.error });
    }
  }
  return summary;
}

export interface KolzchutGrounding {
  titleHe: string;
  url: string;
  text: string;
  /** "live" when fetched during this request, "mirror" when read from D1. */
  origin: "live" | "mirror";
  fetchedAt: string | null;
}

/**
 * Text for a report, per service.
 *
 * `live: true` tries the network first for freshness and falls back to the
 * mirror, which is what makes a report both current and robust. Capped so one
 * report never turns into a crawl.
 */
export async function getKolzchutGroundingForService(
  db: D1Database,
  service: string,
  opts: { live?: boolean; maxPages?: number } = {},
): Promise<KolzchutGrounding[]> {
  if (!KOLZCHUT_TEXT_ALLOWED) return [];
  const specs = kolzchutPagesForService(service).slice(0, opts.maxPages ?? 3);
  const out: KolzchutGrounding[] = [];
  for (const spec of specs) {
    if (opts.live) {
      const fresh = await fetchKolzchutPage(spec.url);
      if (fresh.ok) {
        out.push({ titleHe: spec.titleHe, url: spec.url, text: fresh.text, origin: "live", fetchedAt: new Date().toISOString() });
        continue;
      }
    }
    const row = await getKolzchutMirrorRow(db, spec.key);
    if (row && row.text) {
      out.push({ titleHe: row.title_he, url: row.url, text: row.text, origin: "mirror", fetchedAt: row.fetched_at });
    }
  }
  return out;
}

/** Compact block for an AI prompt, with the source labelled per excerpt. */
export function formatKolzchutGroundingForPrompt(items: KolzchutGrounding[], charsPerPage = 4000): string {
  if (items.length === 0) return "";
  return items
    .map(
      (i) =>
        `=== מקור: כל-זכות — ${i.titleHe} (${i.url}) ===\n${i.text.slice(0, charsPerPage)}`,
    )
    .join("\n\n");
}
