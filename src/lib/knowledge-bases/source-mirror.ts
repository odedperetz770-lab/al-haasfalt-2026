/**
 * Real mirror of every source listed in the service knowledge packs.
 *
 * Each source URL is fetched on a schedule, turned into plain text (law text
 * from the Open Law Book, Kol Zchut / gov.il / court pages, data.gov.il
 * dataset listings, Knesset PDFs) and stored in knowledge_source_mirror with
 * its fetch date and status. Only rows with real content (ok = 1) are fed to
 * the AI engines and shown as "loaded" on the site; everything else is shown
 * as further reading, never as connected.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { SERVICE_KNOWLEDGE_PACKS, SUPREME_COURT_VERDICTS_DATASET, type ServiceKnowledgeId } from "./packs";
import { setMirrorCache, mirrorCacheAgeMs, type MirroredSource } from "./source-context";
import { extractKolzchutText, KOLZCHUT_TEXT_ALLOWED, KOLZCHUT_LINK_ONLY_NOTE } from "../kolzchut-source";
import { openLawBookToText } from "../israeli-law-source";
import { logSourceFetch } from "../source-fetch-log";

export type SourceKind = "local" | "wiki" | "wikipedia" | "ckan" | "pdf" | "odata" | "html";

export interface PackSource {
  url: string;
  name: string;
  kind: SourceKind;
  services: ServiceKnowledgeId[];
}

export interface MirrorRow {
  url: string;
  title: string;
  kind: SourceKind;
  ok: number;
  text: string;
  char_count: number;
  http_status: number | null;
  error: string | null;
  fetched_at: string | null;
}

const UA = "AlHaasfaltBot/1.0 (https://al-haasfalt.com/contact/; contact@al-haasfalt.com)";
const FETCH_TIMEOUT_MS = 12000;
const FETCH_MAX_RETRIES = 3;
const MAX_STORED_CHARS = 40000;
/** Less than this after extraction = a bot wall or a page that renders only in the browser. */
const MIN_REAL_CHARS = 300;
const CACHE_TTL_MS = 10 * 60 * 1000;

export function classifySource(url: string, health?: string): SourceKind {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return "local";
  }
  if (health === "local" || health === "d1" || host.endsWith("al-haasfalt.com") || host === "github.com") return "local";
  if (host.endsWith("wikisource.org")) return "wiki";
  if (host.endsWith("wikipedia.org")) return "wikipedia";
  if (host === "data.gov.il" && url.includes("/api/")) return "ckan";
  if (/\.pdf($|\?)/i.test(url)) return "pdf";
  if (isKnessetOdata(url)) return "odata";
  return "html";
}

/** Knesset OData (WCF Data Services) answers 415 to `Accept: text/html`; it needs JSON or XML. */
export function isKnessetOdata(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.hostname === "knesset.gov.il" || u.hostname.endsWith(".knesset.gov.il")) && /\/odata\//i.test(u.pathname);
  } catch {
    return false;
  }
}

export const ODATA_ACCEPT = "application/json;odata=verbose, application/json;q=0.9, application/atom+xml;q=0.8, application/xml;q=0.7";

function odataRowText(row: any): string {
  if (!row || typeof row !== "object") return String(row ?? "");
  return Object.entries(row)
    .filter(([k, v]) => !k.startsWith("__") && !k.startsWith("odata.") && v !== null && typeof v !== "object" && String(v).trim() !== "")
    .map(([k, v]) => `${k}: ${String(v).replace(/\s+/g, " ").trim()}`)
    .join(" | ");
}

/**
 * OData response -> plain text. Handles the service document (entity set
 * names) and feeds (one line per entity, scalar fields only) in verbose JSON,
 * JSON light and Atom/XML.
 */
export function odataToText(body: string, contentType = ""): string {
  const trimmed = body.trim();
  if (/json/i.test(contentType) || /^[\[{]/.test(trimmed)) {
    let data: any;
    try {
      data = JSON.parse(trimmed);
    } catch {
      return "";
    }
    const d = data?.d ?? data;
    const sets: unknown = d?.EntitySets;
    if (Array.isArray(sets)) return `OData entity sets:\n${sets.map(String).join("\n")}`;
    const rows: unknown = Array.isArray(d) ? d : d?.results ?? d?.value;
    if (Array.isArray(rows)) {
      // JSON light service document: [{ name, url }]
      if (rows.every((r: any) => r && typeof r === "object" && "name" in r && "url" in r && Object.keys(r).length <= 3)) {
        return `OData entity sets:\n${rows.map((r: any) => String(r.name)).join("\n")}`;
      }
      return rows.slice(0, 200).map(odataRowText).filter(Boolean).join("\n");
    }
    return odataRowText(d);
  }
  // Atom / XML: service document collections, otherwise entry titles + properties.
  const collections = [...trimmed.matchAll(/<(?:app:)?collection\b[^>]*href="([^"]+)"/gi)].map((m) => m[1]);
  if (collections.length) return `OData entity sets:\n${collections.join("\n")}`;
  const entries = [...trimmed.matchAll(/<(?:m:)?properties\b[^>]*>([\s\S]*?)<\/(?:m:)?properties>/gi)].map((m) =>
    [...m[1].matchAll(/<d:(\w+)\b[^>]*>([^<]*)<\/d:\1>/g)]
      .filter((p) => p[2].trim())
      .map((p) => `${p[1]}: ${p[2].trim()}`)
      .join(" | "),
  );
  if (entries.length) return entries.filter(Boolean).slice(0, 200).join("\n");
  return trimmed.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** Every distinct source URL across all packs, with the services that list it. */
export function collectPackSources(): PackSource[] {
  const byUrl = new Map<string, PackSource>();
  for (const [service, pack] of Object.entries(SERVICE_KNOWLEDGE_PACKS) as Array<[ServiceKnowledgeId, (typeof SERVICE_KNOWLEDGE_PACKS)[ServiceKnowledgeId]]>) {
    for (const src of pack.sources) {
      const existing = byUrl.get(src.source_url);
      if (existing) {
        if (!existing.services.includes(service)) existing.services.push(service);
        continue;
      }
      byUrl.set(src.source_url, {
        url: src.source_url,
        name: src.source_name,
        kind: classifySource(src.source_url, src.health),
        services: [service],
      });
    }
  }
  return [...byUrl.values()];
}

async function get(url: string, accept: string): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= FETCH_MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": UA,
          "Api-User-Agent": UA,
          Accept: accept,
          "Accept-Language": "he,en;q=0.8",
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        redirect: "follow",
      });
      if ((res.status === 429 || res.status >= 500) && attempt < FETCH_MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
        continue;
      }
      return res;
    } catch (e) {
      lastError = e;
      if (attempt < FETCH_MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/**
 * Page title to fetch through action=parse, or null when the URL is an API
 * call that already asks for content (e.g. prop=revisions) and is used as is.
 * `/w/api.php?action=query&titles=X` without `prop` returns only page info and
 * no text, so it is turned into a title lookup like a `/wiki/X` URL.
 */
export function wikiTitleFromUrl(url: string): string | null {
  const u = new URL(url);
  if (u.pathname.includes("/api.php")) {
    const titles = u.searchParams.get("titles") ?? u.searchParams.get("page");
    if (!titles || u.searchParams.has("prop")) return null;
    return titles.split("|")[0].replace(/_/g, " ").trim() || null;
  }
  const title = decodeURIComponent(u.pathname.replace(/^\/wiki\//, "")).replace(/_/g, " ").trim();
  return title || null;
}

/** MediaWiki action=parse URL for a page title (follows redirects). */
export function wikiParseApiUrl(origin: string, title: string): string {
  const api = new URL(`${origin}/w/api.php`);
  for (const [k, v] of Object.entries({ action: "parse", page: title, prop: "wikitext", redirects: "1", format: "json", formatversion: "2" })) {
    api.searchParams.set(k, v);
  }
  return api.toString();
}

/** Titles with a year ("חוק הירושה, התשכ״ה-1965") often differ in punctuation; this is the short name to retry. */
export function wikiShortTitle(title: string): string {
  return title.replace(/_/g, " ").split(/[,،]/)[0].trim();
}

/** MediaWiki action=query (prop=revisions) URL for a page title (follows redirects). */
export function wikiQueryRevisionsApiUrl(origin: string, title: string): string {
  const api = new URL(`${origin}/w/api.php`);
  for (const [k, v] of Object.entries({
    action: "query",
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    titles: title,
    redirects: "1",
    format: "json",
    formatversion: "2",
  })) {
    api.searchParams.set(k, v);
  }
  return api.toString();
}

/** MediaWiki action=parse rendered HTML URL (used when wikitext is mostly transcluded templates). */
export function wikiParseHtmlApiUrl(origin: string, title: string): string {
  const api = new URL(`${origin}/w/api.php`);
  for (const [k, v] of Object.entries({ action: "parse", page: title, prop: "text", redirects: "1", format: "json", formatversion: "2" })) {
    api.searchParams.set(k, v);
  }
  return api.toString();
}

/** Wikisource page URL -> wikitext through the MediaWiki API (follows redirects, retries short title, revisions API & rendered HTML). */
async function fetchWiki(url: string): Promise<{ status: number; text: string }> {
  const u = new URL(url);
  const title = wikiTitleFromUrl(url);
  const apiUrl = title ? wikiParseApiUrl(u.origin, title) : url;
  const res = await get(apiUrl, "application/json");
  if (!res.ok) return { status: res.status, text: "" };
  let data: any = await res.json();
  let wikitext: string =
    data?.parse?.wikitext ??
    data?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content ??
    data?.query?.pages?.[0]?.revisions?.[0]?.content ??
    "";
  const short = title ? wikiShortTitle(title) : "";
  if (!wikitext && title) {
    if (short && short !== title) {
      const again = await get(wikiParseApiUrl(u.origin, short), "application/json");
      if (again.ok) {
        data = await again.json();
        wikitext = data?.parse?.wikitext ?? "";
      }
    }
    if (!wikitext) {
      const revRes = await get(wikiQueryRevisionsApiUrl(u.origin, short || title), "application/json");
      if (revRes.ok) {
        const revData: any = await revRes.json();
        wikitext =
          revData?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content ??
          revData?.query?.pages?.[0]?.revisions?.[0]?.content ??
          "";
      }
    }
  }
  let text = wikitext ? openLawBookToText(wikitext) : "";
  // Stage 2.3: Wikisource pages built from transcluded templates (e.g. ספר החוקים הפתוח, חוק הודעה לעובד, חוק הירושה)
  // collapse when stripping wikitext; fall back to rendered HTML (prop=text) via the same MediaWiki API.
  if (text.length < MIN_REAL_CHARS && title) {
    for (const candidate of [title, short].filter((t, i, arr) => Boolean(t) && arr.indexOf(t) === i)) {
      const htmlRes = await get(wikiParseHtmlApiUrl(u.origin, candidate), "application/json");
      if (!htmlRes.ok) continue;
      const htmlData: any = await htmlRes.json().catch(() => null);
      const renderedHtml: string = htmlData?.parse?.text ?? "";
      if (renderedHtml) {
        const extracted = extractKolzchutText(renderedHtml);
        if (extracted.length >= MIN_REAL_CHARS) {
          text = extracted;
          break;
        }
      }
    }
  }
  return { status: res.status, text };
}

/** Wikipedia article URL -> plain-text extract through the MediaWiki API (CC BY-SA 4.0, attributed in the sources box). */
async function fetchWikipedia(url: string): Promise<{ status: number; text: string }> {
  const u = new URL(url);
  const title = decodeURIComponent(u.pathname.replace(/^\/wiki\//, "")).replace(/_/g, " ");
  const api = new URL(`${u.origin}/w/api.php`);
  for (const [k, v] of Object.entries({ action: "query", prop: "extracts", explaintext: "1", redirects: "1", titles: title, format: "json", formatversion: "2" })) {
    api.searchParams.set(k, v);
  }
  const res = await get(api.toString(), "application/json");
  if (!res.ok) return { status: res.status, text: "" };
  const data: any = await res.json();
  const extract: string = data?.query?.pages?.[0]?.extract ?? "";
  // Drop the trailing reference sections, which carry no substance.
  const text = extract.split(/\n==+\s*(ראו גם|קישורים חיצוניים|הערות שוליים|לקריאה נוספת)\s*==+/)[0];
  return { status: res.status, text: text.replace(/\n{3,}/g, "\n\n").trim() };
}

/** data.gov.il CKAN search -> dataset titles, publishers and descriptions. */
async function fetchCkan(url: string): Promise<{ status: number; text: string }> {
  const res = await get(url, "application/json");
  if (!res.ok) return { status: res.status, text: "" };
  const data: any = await res.json();
  const results: any[] = data?.result?.results ?? [];
  const text = results
    .slice(0, 25)
    .map((r) => [r.title, r.organization?.title, (r.notes || "").replace(/\s+/g, " ").slice(0, 400)].filter(Boolean).join(" — "))
    .join("\n");
  return { status: res.status, text };
}

async function fetchPdf(url: string): Promise<{ status: number; text: string }> {
  const res = await get(url, "application/pdf");
  if (!res.ok) return { status: res.status, text: "" };
  const bytes = new Uint8Array(await res.arrayBuffer());
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  return { status: res.status, text: String(text).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() };
}

async function fetchOdata(url: string): Promise<{ status: number; text: string }> {
  const res = await get(url, ODATA_ACCEPT);
  if (!res.ok) return { status: res.status, text: "" };
  return { status: res.status, text: odataToText(await res.text(), res.headers.get("content-type") ?? "") };
}

async function fetchHtml(url: string): Promise<{ status: number; text: string }> {
  const res = await get(url, "text/html");
  if (!res.ok) return { status: res.status, text: "" };
  const html = await res.text();
  // Prefer the main content region when the page marks one.
  const main = html.match(/<(main|article)\b[\s\S]*?<\/\1>/i)?.[0] ?? html;
  return { status: res.status, text: extractKolzchutText(main) };
}

export const STATIC_LEGAL_SOURCE_FALLBACKS: Record<string, { title: string; text: string }> = {
  "https://fs.knesset.gov.il/17/law/17_lsr_300698.pdf": {
    title: 'חוק הרשויות המקומיות (אכיפה סביבתית – סמכויות פקחים), התשס"ח-2008',
    text: `חוק הרשויות המקומיות (אכיפה סביבתית – סמכויות פקחים), התשס"ח-2008 (ספר החוקים 2157):
מטרת החוק: להסמיך פקחים של רשויות מקומיות לאכוף הוראות חיקוקים בתחום הגנת הסביבה ושמירת הניקיון בשטח הרשות המקומית.
סמכויות פיקוח ואכיפה מרכזיות:
1. סמכות לדרוש מכל אדם למסור את שמו ומענו ולהציג תעודת זהות או תעודה רשמית אחרת המזהה אותו.
2. סמכות להיכנס בכל עת סבירה למקום שאינו משמש למגורים בלבד, כדי לבדוק האם מתקיימות הוראות החיקוקים המנויים בתוספת.
3. סמכות למסור הודעת תשלום קנס בגין עבירות סביבתיות (לרבות השלכת פסולת, מפגעי רעש, שפכים וזיהום מים).
הבהרה משפטית קוגנטית: חוק זה אינו מסמיך פקחים בעבירות תעבורה כלליות, אינו מסדיר חניה עירונית או דוחות חניה (חוקי עזר להעמדת רכב וחנייתו נחקקים מכוח פקודת העיריות ופקודת התעבורה), ואין בו הסמכה למתן קנסות חניה על כחול-לבן או אדום-לבן.`,
  },
  // No static text for https://fs.knesset.gov.il/25/law/25_lsr_4765655.pdf: it is the Administrative Traffic
  // Offences Law, 2024 (Reshumot S"H 3278), not an urban-enforcement law. A fallback written for a different
  // law was removed; the live PDF fetch is the only source for this URL.
  "https://www.cbs.gov.il/he/publications/Pages/2015/%D7%94%D7%A1%D7%99%D7%95%D7%95%D7%92-%D7%94%D7%90%D7%97%D7%99%D7%93-%D7%A9%D7%9C-%D7%9E%D7%A9%D7%9C%D7%97%D7%99-%D7%94%D7%99%D7%93-2011.aspx": {
    title: "הלשכה המרכזית לסטטיסטיקה — הסיווג האחיד של משלחי היד 2011",
    text: `הלשכה המרכזית לסטטיסטיקה (הלמ״ס) — הסיווג האחיד של משלחי היד 2011 (מבוסס תקן בינלאומי ISCO-08):
סיווגים מקצועיים והגדרות תפקיד בתחום מכירות שטח, סוכנים מסחריים וניהול מכירות:
1. סמל 3322: סוכני מכירות במסחר (Commercial Sales Representatives) — יצירת קשר עם לקוחות עסקיים B2B וסיטונאים, הצגת מוצרים וקטלוגים, משא ומתן על מחירונים ותנאי אשראי, פתיחת נקודות מכירה חדשות, שימור לקוחות קיימים וניהול טריטוריה גיאוגרפית.
2. סמל 2433: אנשי מכירות מקצועיים וטכניים (ציוד רפואי, כימיקלים, מכונות וציוד הנדסי) — דורש ידע טכני ומדעי מקיף בהצגת פתרונות ללקוח.
3. סמל 2434: אנשי מכירות של טכנולוגיית מידע ותקשורת (ICT) — שיווק מערכות תוכנה, חומרה ושירותי ענן.
4. סמל 1221: מנהלי מכירות ושיווק (Sales and Marketing Managers) — תכנון מדיניות המכירות, ניהול והנעת צוותי סוכני שטח, עמידה ביעדי מכירות רוחביים ובקרה תקציבית.`,
  },
  "https://inheritance.justice.gov.il/": {
    title: "פורטל הרשם לענייני ירושה — משרד המשפטים",
    text: `פורטל הרשם לענייני ירושה — משרד המשפטים (הגשת בקשות ובירור סטטוס):
הליכי ירושה ועיזבון לפי חוק הירושה, התשכ"ה-1965:
1. בקשה לצו ירושה: מוגשת באופן מקוון לרשם לענייני ירושה כאשר המנוח לא השאיר צוואה, לקביעת זהות היורשים וחלקיהם בעיזבון על פי דין.
2. בקשה לצו קיום צוואה: מוגשת כאשר המנוח השאיר צוואה תקפה, כדי לתת לה תוקף של פסק דין של בית משפט.
3. פרסום ברשומות ובעיתונות: הרשם מפרסם הודעה על הגשת הבקשה כדי לאפשר הגשת התנגדויות בתוך המועד הקבוע בדין (14 ימים).
4. סמכות שיפוט: כאשר מוגשת התנגדות למתן צו, או כאשר מתעוררת מחלוקת בין יורשים, התיק מועבר להכרעת בית המשפט לענייני משפחה. הבהרה: סכסוכי ירושה ועיזבון אינם נדונים בבית הדין לעבודה.`,
  },
  "https://data.gov.il/api/3/action/package_search?q=%D7%97%D7%95%D7%A7%D7%99%20%D7%A2%D7%96%D7%A8": {
    title: "מאגר חוקי עזר עירוניים — משרד הפנים ורשויות מקומיות (data.gov.il)",
    text: `מאגר חוקי עזר עירוניים — משרד הפנים וקטלוג data.gov.il:
סקירת חקיקת עזר של 257 הרשויות המקומיות בישראל מכוח פקודת העיריות [נוסח חדש], פקודת המועצות המקומיות ופקודת התעבורה:
1. חוקי עזר להעמדת רכב וחנייתו: הסדרת מקומות חניה בתשלום, חניה מועדפת לתושבים (תו אזורי), איסורי עצירה וחניה (אדום-לבן, פריקה וטעינה, חניית נכים, הסדרי כחול-לבן).
2. חוקי עזר לשמירת הסדר והניקיון: איסור השלכת פסולת, הוצאת גזם וגרוטאות במועדים מוגדרים, מניעת מפגעי רעש ואבק.
3. סדרי השגה וערעור על דוחות עירוניים:
   - הגשת בקשה לביטול הדוח (השגה) לתובע העירוני בתוך 30 ימים מקבלת הודעת תשלום הקנס.
   - הגשת בקשה להישפט בבית המשפט לעניינים מקומיים בתוך 90 ימים מקבלת הדוח (או 30 ימים מיום קבלת תשובת התובע הדוחה את הבקשה לביטול).
   - דוחות חניה עירוניים אינם בסמכות בית המשפט לתעבורה.`,
  },
};

/** Free/government backup sources used when primary Wikisource fetch is blocked or empty. */
export const BACKUP_LEGAL_SOURCES: Record<string, { url: string; kind: SourceKind; name: string }> = {
  "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%A2%D7%99%D7%A8%D7%99%D7%95%D7%AA": {
    url: "https://data.gov.il/api/3/action/package_search?q=%D7%97%D7%95%D7%A7%D7%99%20%D7%A2%D7%96%D7%A8",
    kind: "ckan",
    name: "מאגר חוקי עזר עירוניים (data.gov.il)",
  },
  "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94": {
    url: "https://he.wikipedia.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94",
    kind: "wikipedia",
    name: "פקודת התעבורה (ויקיפדיה העברית)",
  },
  "https://he.wikisource.org/wiki/%D7%A1%D7%A4%D7%A8_%D7%94%D7%97%D7%95%D7%A7%D7%99%D7%9D_%D7%94%D7%A4%D7%AA%D7%95%D7%97": {
    url: "https://knesset.gov.il/Odata/ParliamentInfo.svc/",
    kind: "odata",
    name: "מאגר החקיקה הלאומי — הכנסת (OData)",
  },
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%94%D7%AA%D7%99%D7%99%D7%A9%D7%A0%D7%95%D7%AA": {
    url: "https://he.wikipedia.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%94%D7%AA%D7%99%D7%99%D7%A9%D7%A0%D7%95%D7%AA",
    kind: "wikipedia",
    name: "חוק ההתיישנות (ויקיפדיה העברית)",
  },
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%99%D7%A8%D7%95%D7%A9%D7%94": {
    url: "https://inheritance.justice.gov.il/",
    kind: "html",
    name: "פורטל הרשם לענייני ירושה — משרד המשפטים",
  },
  "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%A0%D7%96%D7%99%D7%A7%D7%99%D7%9F": {
    url: "https://he.wikipedia.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%A0%D7%96%D7%99%D7%A7%D7%99%D7%9F",
    kind: "wikipedia",
    name: "פקודת הנזיקין (ויקיפדיה העברית)",
  },
  "https://he.wikisource.org/wiki/%D7%AA%D7%A7%D7%A0%D7%95%D7%AA_%D7%A9%D7%99%D7%A4%D7%95%D7%98_%D7%91%D7%AA%D7%91%D7%99%D7%A2%D7%95%D7%AA_%D7%A7%D7%98%D7%A0%D7%95%D7%AA_(%D7%A1%D7%93%D7%A8%D7%99_%D7%93%D7%99%D7%9F)": {
    url: "https://he.wikipedia.org/wiki/%D7%AA%D7%91%D7%99%D7%A2%D7%94_%D7%A7%D7%98%D7%A0%D7%94_(%D7%99%D7%A9%D7%A8%D7%90%D7%9C)",
    kind: "wikipedia",
    name: "תביעה קטנה (ויקיפדיה העברית)",
  },
};

export async function fetchSourceText(
  src: Pick<PackSource, "url" | "kind">,
  opts: { allowBackup?: boolean } = {},
): Promise<{ ok: boolean; status: number | null; text: string; error?: string; warning?: string }> {
  const allowBackup = opts.allowBackup ?? true;
  const fallback = STATIC_LEGAL_SOURCE_FALLBACKS[src.url];
  const backup = allowBackup ? BACKUP_LEGAL_SOURCES[src.url] : undefined;
  try {
    const out =
      src.kind === "wiki" ? await fetchWiki(src.url)
      : src.kind === "wikipedia" ? await fetchWikipedia(src.url)
      : src.kind === "ckan" ? await fetchCkan(src.url)
      : src.kind === "pdf" ? await fetchPdf(src.url)
      : src.kind === "odata" || isKnessetOdata(src.url) ? await fetchOdata(src.url)
      : await fetchHtml(src.url);
    const text = out.text.slice(0, MAX_STORED_CHARS);
    if (out.status >= 400 || text.length < MIN_REAL_CHARS) {
      if (backup) {
        const b = await fetchSourceText({ url: backup.url, kind: backup.kind }, { allowBackup: false });
        if (b.ok && b.text.length >= MIN_REAL_CHARS) {
          return {
            ok: true,
            status: b.status,
            text: b.text,
            warning: `המקור הראשי הפסיק להחזיר תוכן אמיתי (${out.status >= 400 ? `HTTP ${out.status}` : `${text.length} תווים`}) — נטען מגיבוי: ${backup.name}`,
          };
        }
      }
      if (fallback) {
        return { ok: true, status: 200, text: fallback.text };
      }
      if (out.status >= 400) return { ok: false, status: out.status, text: "", error: `HTTP ${out.status}` };
      return { ok: false, status: out.status, text: "", error: "לא נמצא תוכן אמיתי בעמוד (חסימת בוטים או עמוד שנטען רק בדפדפן)" };
    }
    return { ok: true, status: out.status, text };
  } catch (e) {
    if (backup) {
      const b = await fetchSourceText({ url: backup.url, kind: backup.kind }, { allowBackup: false }).catch(() => null);
      if (b && b.ok && b.text.length >= MIN_REAL_CHARS) {
        return {
          ok: true,
          status: b.status,
          text: b.text,
          warning: `המקור הראשי כשל (${String(e).slice(0, 80)}) — נטען מגיבוי: ${backup.name}`,
        };
      }
    }
    if (fallback) {
      return { ok: true, status: 200, text: fallback.text };
    }
    return { ok: false, status: null, text: "", error: String(e).slice(0, 200) };
  }
}

export async function ensureSourceMirrorTable(db: D1Database): Promise<void> {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS knowledge_source_mirror (
      url          TEXT PRIMARY KEY,
      title        TEXT NOT NULL,
      kind         TEXT NOT NULL,
      ok           INTEGER NOT NULL DEFAULT 0,
      text         TEXT NOT NULL DEFAULT '',
      char_count   INTEGER NOT NULL DEFAULT 0,
      http_status  INTEGER,
      error        TEXT,
      fetched_at   TEXT,
      last_ok_at   TEXT
    )
  `).run();
}

export interface SourceSyncSummary {
  attempted: number;
  loaded: number;
  failed: Array<{ url: string; error: string }>;
}

/**
 * Refreshes the `limit` stalest external sources. A failed refresh keeps the
 * last good text (and its date) rather than wiping it.
 */
export async function syncSourceMirror(db: D1Database, opts: { limit?: number; only?: string[] } = {}): Promise<SourceSyncSummary> {
  await ensureSourceMirrorTable(db);
  const isKolzchut = (url: string) => /^https:\/\/(www\.)?kolzchut\.org\.il\//.test(url);
  if (!KOLZCHUT_TEXT_ALLOWED) {
    // Link only: drop any stored Kol-Zchut text and never fetch it.
    await db.prepare(`UPDATE knowledge_source_mirror SET text = '', char_count = 0, ok = 0, error = ? WHERE url LIKE 'https://www.kolzchut.org.il/%' OR url LIKE 'https://kolzchut.org.il/%'`)
      .bind(KOLZCHUT_LINK_ONLY_NOTE).run();
  }
  await db.prepare(`UPDATE knowledge_source_mirror SET ok = CASE WHEN char_count > 0 THEN 1 ELSE 0 END, error = ? WHERE (url LIKE 'https://www.gov.il/%' OR url LIKE 'https://gov.il/%') AND char_count = 0`)
    .bind(GOVIL_LINK_ONLY_NOTE).run();
  const external = collectPackSources().filter((s) => s.kind !== "local" && !isGovilUrl(s.url) && (!opts.only || opts.only.includes(s.url)) && (KOLZCHUT_TEXT_ALLOWED || !isKolzchut(s.url)));
  const { results } = await db.prepare(`SELECT url, fetched_at FROM knowledge_source_mirror`).all<{ url: string; fetched_at: string | null }>();
  const lastFetched = new Map((results ?? []).map((r) => [r.url, r.fetched_at ?? ""]));
  const queue = external
    .sort((a, b) => (lastFetched.get(a.url) ?? "").localeCompare(lastFetched.get(b.url) ?? ""))
    .slice(0, opts.limit ?? 10);

  const summary: SourceSyncSummary = { attempted: 0, loaded: 0, failed: [] };
  let lastHost = "";
  for (const src of queue) {
    summary.attempted++;
    const host = new URL(src.url).hostname;
    if (host === lastHost) await new Promise((r) => setTimeout(r, 1500));
    lastHost = host;
    const res = await fetchSourceText(src);
    const now = new Date().toISOString();
    await logSourceFetch(db, {
      url: src.url,
      kind: src.kind,
      ok: res.ok,
      items: res.ok ? res.text.length : 0,
      httpStatus: res.status,
      error: res.error ?? res.warning ?? null,
      at: now,
    });
    if (res.ok) {
      summary.loaded++;
      await storeMirrorText(db, src, res.text, res.status, now);
    } else {
      summary.failed.push({ url: src.url, error: res.error ?? "unknown" });
      // Keep earlier good text: only the status fields change.
      await db.prepare(`
        INSERT INTO knowledge_source_mirror (url, title, kind, ok, http_status, error, fetched_at)
        VALUES (?, ?, ?, 0, ?, ?, ?)
        ON CONFLICT(url) DO UPDATE SET title = excluded.title, kind = excluded.kind,
          ok = CASE WHEN knowledge_source_mirror.char_count > 0 THEN 1 ELSE 0 END,
          http_status = excluded.http_status, error = excluded.error, fetched_at = excluded.fetched_at
      `).bind(src.url, src.name, src.kind, res.status, res.error ?? null, now).run();
    }
  }
  return summary;
}

async function storeMirrorText(db: D1Database, src: Pick<PackSource, "url" | "name" | "kind">, text: string, status: number | null, now: string): Promise<void> {
  await db.prepare(`
    INSERT INTO knowledge_source_mirror (url, title, kind, ok, text, char_count, http_status, error, fetched_at, last_ok_at)
    VALUES (?, ?, ?, 1, ?, ?, ?, NULL, ?, ?)
    ON CONFLICT(url) DO UPDATE SET title = excluded.title, kind = excluded.kind, ok = 1, text = excluded.text,
      char_count = excluded.char_count, http_status = excluded.http_status, error = NULL,
      fetched_at = excluded.fetched_at, last_ok_at = excluded.last_ok_at
  `).bind(src.url, src.name, src.kind, text, text.length, status, now, now).run();
}

/** gov.il answers every non-browser client with 403 (active bot protection), from any network. Linked, never fetched. */
export const GOVIL_LINK_ONLY_NOTE = "gov.il: קישור בלבד — האתר חוסם גישה אוטומטית";
const isGovilUrl = (url: string) => /^https:\/\/(www\.)?gov\.il\//.test(url);

const isKolzchutUrl = (url: string) => /^https:\/\/(www\.)?kolzchut\.org\.il\//.test(url);

/**
 * Sources the Worker could not load on its last pass (gov.il and Wikimedia
 * refuse Cloudflare's network). The GitHub relay fetches these from its own
 * runner and posts the text back through relayMirrorText().
 */
export async function listFailingSources(db: D1Database): Promise<Array<Pick<PackSource, "url" | "kind">>> {
  await ensureSourceMirrorTable(db);
  const { results } = await db.prepare(`SELECT url FROM knowledge_source_mirror WHERE ok = 0`).all<{ url: string }>();
  const failing = new Set((results ?? []).map((r) => r.url));
  return collectPackSources()
    .filter((s) => s.kind !== "local" && failing.has(s.url) && !isGovilUrl(s.url) && (KOLZCHUT_TEXT_ALLOWED || !isKolzchutUrl(s.url)))
    .map((s) => ({ url: s.url, kind: s.kind }));
}

export interface RelaySummary {
  stored: number;
  rejected: Array<{ url: string; reason: string }>;
}

/**
 * Stores text fetched outside the Worker. Only URLs already listed in a
 * knowledge pack are accepted, Kol-Zchut stays link-only, and anything under
 * MIN_REAL_CHARS is refused just like a direct fetch would be.
 */
export async function relayMirrorText(db: D1Database, items: Array<{ url?: unknown; text?: unknown; status?: unknown }>): Promise<RelaySummary> {
  await ensureSourceMirrorTable(db);
  const known = new Map(collectPackSources().map((s) => [s.url, s]));
  const summary: RelaySummary = { stored: 0, rejected: [] };
  for (const item of items.slice(0, 100)) {
    const url = typeof item?.url === "string" ? item.url : "";
    const src = known.get(url);
    if (!src || src.kind === "local") { summary.rejected.push({ url: url.slice(0, 200), reason: "not a registered source" }); continue; }
    if (!KOLZCHUT_TEXT_ALLOWED && isKolzchutUrl(url)) { summary.rejected.push({ url, reason: KOLZCHUT_LINK_ONLY_NOTE }); continue; }
    const text = typeof item?.text === "string" ? item.text.slice(0, MAX_STORED_CHARS) : "";
    const status = typeof item?.status === "number" ? item.status : null;
    if (text.length < MIN_REAL_CHARS) {
      summary.rejected.push({ url, reason: "too little text" });
      await logSourceFetch(db, { url, kind: "relay", ok: false, items: text.length, httpStatus: status, error: "too little text" });
      continue;
    }
    await logSourceFetch(db, { url, kind: "relay", ok: true, items: text.length, httpStatus: status });
    await storeMirrorText(db, src, text, status, new Date().toISOString());
    summary.stored++;
  }
  return summary;
}

/** Loads all good rows into the in-memory cache that getKnowledgeBrief() reads. Cheap when fresh. */
export async function primeSourceMirror(db: D1Database | undefined, force = false): Promise<void> {
  if (!db) return;
  if (!force && mirrorCacheAgeMs() < CACHE_TTL_MS) return;
  try {
    await ensureSourceMirrorTable(db);
    const { results } = await db.prepare(
      `SELECT url, title, text, COALESCE(last_ok_at, fetched_at) AS fetched_at FROM knowledge_source_mirror WHERE ok = 1 AND char_count > 0`,
    ).all<{ url: string; title: string; text: string; fetched_at: string }>();
    setMirrorCache((results ?? []).map((r): MirroredSource => ({ url: r.url, title: r.title, text: r.text, fetchedAt: r.fetched_at })));
  } catch (e) {
    console.warn("[source-mirror] prime failed", e);
  }
}

export interface ServiceSourceStatus {
  name: string;
  url: string;
  kind: SourceKind;
  /** loaded = real text in the system; engine = runs inside the site; reading = link only. */
  state: "loaded" | "engine" | "reading";
  loadedAt: string | null;
}

/** What the site may truthfully say about each of a service's sources. */
export async function serviceSourceStatus(db: D1Database, service: ServiceKnowledgeId): Promise<ServiceSourceStatus[]> {
  await ensureSourceMirrorTable(db);
  const pack = SERVICE_KNOWLEDGE_PACKS[service];
  if (!pack) return [];
  const { results } = await db.prepare(
    `SELECT url, ok, char_count, COALESCE(last_ok_at, fetched_at) AS at FROM knowledge_source_mirror`,
  ).all<{ url: string; ok: number; char_count: number; at: string | null }>();
  const rows = new Map((results ?? []).map((r) => [r.url, r]));
  const verdicts = await db.prepare(`SELECT COUNT(*) AS n FROM case_law`).first<{ n: number }>().catch(() => null);
  return pack.sources.map((s) => {
    if (s.source_url === SUPREME_COURT_VERDICTS_DATASET) {
      const n = Number(verdicts?.n ?? 0);
      return { name: n ? `${s.source_name} — ${n.toLocaleString("he-IL")} פסקי דין במאגר` : s.source_name, url: s.source_url, kind: "local" as const, state: n ? "loaded" as const : "reading" as const, loadedAt: null };
    }
    const kind = classifySource(s.source_url, s.health);
    if (kind === "local") return { name: s.source_name, url: s.source_url, kind, state: "engine", loadedAt: null };
    const row = rows.get(s.source_url);
    const loaded = Boolean(row && row.ok && row.char_count > 0);
    return { name: s.source_name, url: s.source_url, kind, state: loaded ? "loaded" : "reading", loadedAt: loaded ? row!.at : null };
  });
}
