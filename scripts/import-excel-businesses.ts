/**
 * Imports businesses from Oded's Excel lists into the B2B database (local_businesses).
 * One run reads every source below, merges duplicates within and across the lists,
 * skips businesses already in the live database, and writes a preview + SQL. Nothing
 * reaches the database until the same command is run again with --apply.
 *
 * Sources (columns are found by header text, never by position):
 *   1. WMS shipment-forecast exports (<folder>/*.xlsx, header "חברה"):
 *      only חברה = "אבני סלע" rows with a שם סוכן; agents עודד פרץ / משה טויטו / שלומי דהאן
 *      -> ceramics_sanitary, every other agent -> work_tools. Driver names/phones are ignored.
 *   2. Aviad's ERP customer list (<folder>/EXPORT 2/*אביעד*.xlsx, header "מס. לקוח"):
 *      active customers only, with phone, address and website.
 *   3. Weekly route workbook (<folder>/EXPORT 2/*שבועיים*.xlsx): one sheet per day with
 *      כרטיס / כתובת / הערות columns; the city is read from the start of the address.
 *   4. Accounting export (BGate, any other xlsx in EXPORT 2 with שם / עיר / טלפון / ח.פ headers): customer rows.
 *   Sources 2-4: the category comes from each row (classifyOwnerListRow: Aviad's "תחום עיסוק",
 *   the card notes, the name), never from the file (31.10.2026: whole files went to cnc_machining /
 *   work_tools). A row with no clear category is listed for review and not inserted.
 *   The territory comes from resolveCityRegion (official localities list) before any other hint.
 *   Duplicates: same company number (lists only, never stored), same phone, or same name in the same city.
 *   Never imported: contact person names, agent notes, emails, credit terms, ID / company numbers.
 *
 * Usage (from the repo root):
 *   node --experimental-strip-types --no-warnings --import 'data:text/javascript,import{register}from"node:module";register("file:///C:/Users/USER/al-haasfalt-dark-tones/scripts/test-resolve-hook.mjs");' scripts/import-excel-businesses.ts "E:/HASFALT/EXCEL EXPORT"
 *     -> writes import-preview.csv and import.sql into that folder, changes nothing.
 *   ... same command with --apply -> runs import.sql against the live D1 database.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import JSZip from "jszip";
import { fuzzyBusinessSimilarity, FUZZY_DUPLICATE_THRESHOLD } from "../src/lib/business-database/deduplication.ts";
import { normalizeBusinessName, normalizeLocation } from "../src/lib/business-database/normalization.ts";
import { classifyOwnerListRow } from "../src/lib/business-database/owner-list-category.ts";
import { resolveCityRegion } from "../src/lib/business-database/territory-resolver.ts";
import { fileURLToPath } from "node:url";
import { MATCH_CATEGORIES } from "../src/lib/field-dictionary.ts";

const COMPANY = "אבני סלע";
const CERAMIC_AGENTS = new Set(["עודד פרץ", "משה טויטו", "משה טוויטו", "שלומי דהאן"]);
/** All 16 categories: rows are no longer limited to the three a file used to stand for. */
export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(MATCH_CATEGORIES);
const DB_NAME = "al-haasfalt-services";
/** Towns the live database had no business in yet (checked 2026-10-10). */
const EXTRA_REGIONS: Record<string, string> = {
  "חרב לאת": "center", "נהרייה": "north", "נהריה": "north", "אבטין": "north", "איבטין": "north", "בית קשת": "north", "בקה אל גרביה": "north",
  "גבעת ישעיהו": "jerusalem", "דבורייה": "north", "טללים": "south", "כפר חסידים א": "north", "כפר חסידים": "north", "כפר עציון": "jerusalem",
  "מודיעין עילית": "shfela", "מחניים": "north", "מיתרים": "south", "נעלה": "shfela", "שבלי - אום אל-גנם": "north",
  "שילה": "jerusalem", "שער בנימין": "jerusalem", "תקוע": "jerusalem",
  "בית ג'אן": "north", "טורען": "north", "שיבלי": "north", "ג'וליס": "north", "ג'ת": "north", "כסרא סמיע": "north", "טובא זנגריה": "north",
  "מזרעה": "north", "בית רימון": "north", "גוש חלב": "north", "זלפה": "north", "מרחביה": "north", "ברטעה": "north", "גבעת יואב": "north",
  "גילון": "north", "חוסן": "north", "כפר כורזים": "north", "מולדת": "north", "מוסמוס": "north", "ערה": "north", "בר לב": "north",
  "מגן שאול": "north", "תרדיון": "north", "ציפורית": "north", "כברי": "north", "עין חרוד": "north", "מעיליא": "north", "קדמת גליל": "north",
  "ארבל": "north", "ארז": "south", "גבת": "north", "יזרעאל": "north", "כפר הנשיא": "north", "מצר": "north", "רעים": "south", "שדה נחמיה": "north",
  "קיסריה": "north", "גבעת אולגה": "center", "בית אריה": "center", "נורדיה": "center", "לבון": "north", "מצליח": "shfela", "נצר סירני": "shfela",
};
/** Spellings in the lists -> the city name the database already uses. */
const CITY_ALIASES: Record<string, string> = {
  "אום אל פאחם": "אום אל-פחם", "אום אל פחם": "אום אל-פחם", "באקה אלגרביה": "באקה אל-גרבייה", "באקה אל גרבייה": "באקה אל-גרבייה",
  "עפולה עלית": "עפולה", "מיגדל העמק": "מגדל העמק", "ק.שמונה": "קריית שמונה", "קרית שמונה": "קריית שמונה", "נצרת עילית": "נוף הגליל",
  "נצרת -עילית": "נוף הגליל", "קרית ביאליק": "קריית ביאליק", "קרית אריה": "פתח תקווה", "קרית אריה פ\"ת": "פתח תקווה", "פ\"ת": "פתח תקווה", "פארק רחובות": "רחובות",
  "ליד שדרות": "שדרות", "טירה במשולש": "טירה", "ג'ת במשולש": "ג'ת", "עין חרוד מאוחד": "עין חרוד",
};

type Row = string[];
interface Sheet { name: string; rows: Row[] }
export interface Candidate {
  /** null: the row names no clear category -> review, not inserted. */
  name: string; city: string; category: string | null; source: string;
  address?: string; phone?: string; website?: string; tag?: string;
  /** Row evidence for the category: Aviad's "תחום עיסוק", the route card notes. Never written. */
  field?: string; notes?: string; categoryReason?: string;
  /** ח.פ / ע.מ — for matching only. Never written: for a sole trader it is a personal ID. */
  companyId?: string;
}
interface Existing { id: string; business_name: string; city: string | null; region: string | null; category: string | null; phone_norm: string | null; phone: string | null }

/** A list row that never became a candidate, and why (for the "not in the database" report). */
export interface SkippedRow { source: string; name: string; city: string; reason: string }

/** Category from the row itself (see classifyOwnerListRow). */
function rowCategory(c: Omit<Candidate, "category">): Candidate {
  const hit = classifyOwnerListRow({ name: c.name, field: c.field, notes: c.notes });
  return { ...c, category: hit?.category ?? null, categoryReason: hit?.reason };
}

/** 04-6405041 / +972-4-6405041 -> 046405041; too short or a shared switchboard-like value -> "". */
export function phoneKey(p: string | null | undefined): string {
  let d = (p ?? "").replace(/\D/g, "");
  if (d.startsWith("972")) d = "0" + d.slice(3);
  return /^0\d{8,9}$/.test(d) ? d : "";
}

const unescapeXml = (t: string) =>
  t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Every sheet of an .xlsx as rows of trimmed strings. */
export async function readWorkbook(file: string): Promise<Sheet[]> {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const ssFile = zip.file("xl/sharedStrings.xml");
  const ssXml = ssFile ? await ssFile.async("string") : "";
  const shared = [...ssXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    unescapeXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join("")),
  );
  const wb = await zip.file("xl/workbook.xml")!.async("string");
  const rels = await zip.file("xl/_rels/workbook.xml.rels")!.async("string");
  const sheets: Sheet[] = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*?name="([^"]+)"[^>]*?r:id="([^"]+)"/g)) {
    const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((x) => x[0]).find((x) => x.includes(`Id="${m[2]}"`));
    const target = rel?.match(/Target="([^"]+)"/)?.[1];
    if (!target) continue;
    const entry = zip.file("xl/" + target.replace(/^\/?xl\//, ""));
    if (!entry) continue;
    const xml = await entry.async("string");
    const rows: Row[] = [];
    for (const rm of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const row: string[] = [];
      for (const cm of rm[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const col = cm[1].split("").reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
        const attrs = cm[2] ?? "";
        const inner = cm[3] ?? "";
        const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        let val = "";
        if (/t="s"/.test(attrs) && v != null) val = shared[Number(v)] ?? "";
        else if (/t="inlineStr"/.test(attrs)) val = unescapeXml([...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(""));
        else if (v != null) val = unescapeXml(v);
        row[col] = val;
      }
      rows.push(Array.from(row, (x) => (x ?? "").trim()));
    }
    sheets.push({ name: unescapeXml(m[1]), rows });
  }
  return sheets;
}

/** Division suffixes on one customer's accounts ("…בע"מ- קרמיקה", "…-חומרי בנין") name the same business. */
function baseName(name: string): string {
  return name.replace(/\s*-\s*(קרמיקה|חומרי בני[י]?ן|אינסטלציה|פ)\s*$/u, "").replace(/\s+/g, " ").trim();
}

// Words every shop in these trades carries: they make "חומרי בניין X" look like "חומרי בניין Y".
const GENERIC = /(חומרי|חמרי|בני[י]?ן|בנין|קרמיקה|סרמיק|סיראמיק|אינסטלציה|סניטריה|מרכז|הבני[י]?ה|הבית|מחסן|מחסני|כלבו|כל בו|סיטונאות|שיווק|ושיווק|יבוא|ושווק|ברזל|ובניין|לבנין|לבניין|טמבור|טכני[ת]?|אספקה|עיבוד|שבבי|מתכת|הנדסה|טכנולוגי(?:ה|ות)|תעשיות|בע["״']?מ|בעמ|ובניו|\(\d{4}\))/gu;
function distinctive(name: string): string {
  return normalizeBusinessName(name).replace(GENERIC, " ").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
}
/** Same business: near-identical full name AND near-identical distinctive part. */
export function sameBusiness(a: string, b: string): boolean {
  if (fuzzyBusinessSimilarity({ name: a }, { name: b }) < FUZZY_DUPLICATE_THRESHOLD) return false;
  const da = distinctive(a), db = distinctive(b);
  if (!da && !db) return true;
  if (!da || !db) return false; // "חומרי בניין" alone says nothing about which shop
  return fuzzyBusinessSimilarity({ name: da }, { name: db }) >= 0.9 || da.includes(db) || db.includes(da);
}

export const sameCity = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && normalizeLocation(a) === normalizeLocation(b);

/**
 * "באר שבע , עמק שרה" -> "באר שבע", "אזה"ת חולון" -> "חולון", "מושב נורדיה" -> "נורדיה",
 * "א.ת. חדש שלומי" -> "שלומי", "נצרת -עילית ת.ד. 824" -> "נוף הגליל". "תל אביב -יפו" stays.
 */
export function cleanCity(raw: string): string {
  let c = raw.split(",")[0].replace(/\s+/g, " ").trim();
  c = c.replace(/ת\.ד\.?\s*\d+/g, "").trim();
  c = c.replace(/^(אזה["״']+ת|אזור תעשי[י]?ה|איזור תעשי[י]?ה|א\.?\s?ת\.?|א\.\s?תעשיה|פארק תעשיות|מושב|קיבוץ|קבוץ)\s+/u, "");
  c = c.replace(/^(הדרומי|הצפוני|צפוני|דרומי|ישן|חדש)\s+/u, "").replace(/\s+(הדרומי|הצפוני|צפוני|דרומי|ישן|חדש)$/u, "");
  c = c.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return CITY_ALIASES[c] ?? c;
}
const cleanPhone = (p: string) => (/^0\d[\d-]{6,12}$/.test(p.replace(/\s/g, "")) ? p.replace(/\s/g, "") : "");

// ---------- source 1: WMS exports ----------
export async function fromWms(folder: string, log: string[], skipped: SkippedRow[] = []): Promise<Candidate[]> {
  const byCode = new Map<string, { name: string; city: string; agents: Set<string> }>();
  const files = fs.readdirSync(folder).filter((n) => n.toLowerCase().endsWith(".xlsx") && !n.startsWith("~$"));
  let kept = 0;
  for (const f of files) {
    const rows = (await readWorkbook(path.join(folder, f)))[0]?.rows ?? [];
    const head = rows[0] ?? [];
    const ix = (h: string) => head.indexOf(h);
    const [cCompany, cCode, cName, cAgent, cCity] = [ix("חברה"), ix("קוד לקוח"), ix("שם לקוח"), ix("שם סוכן"), ix("עיר")];
    if (cCompany < 0) continue;
    if (cAgent < 0) { log.push(`WMS ${f}: no "שם סוכן" column, not used`); continue; }
    for (const r of rows.slice(1)) {
      if (!r[cName]) continue;
      if (r[cCompany] !== COMPANY || !r[cAgent]) {
        skipped.push({ source: "WMS", name: r[cName], city: r[cCity] ?? "", reason: r[cCompany] !== COMPANY ? `חברה: ${r[cCompany] || "ריק"}` : "בלי שם סוכן" });
        continue;
      }
      kept++;
      const code = r[cCode] || `${r[cName]}|${r[cCity]}`;
      const c = byCode.get(code) ?? { name: r[cName], city: r[cCity], agents: new Set<string>() };
      c.agents.add(r[cAgent]);
      byCode.set(code, c);
    }
  }
  log.push(`WMS: ${kept} rows of ${COMPANY} with an agent, ${byCode.size} customer codes`);
  return [...byCode.values()].map((c) => ({
    name: baseName(c.name),
    city: cleanCity(c.city),
    category: [...c.agents].some((a) => CERAMIC_AGENTS.has(a)) ? "ceramics_sanitary" : "work_tools",
    source: "אבני סלע",
    tag: [...c.agents].join(" / "),
  }));
}

// ---------- source 2: Aviad's ERP list (CNC) ----------
export async function fromAviad(folder: string, log: string[], skipped: SkippedRow[] = []): Promise<Candidate[]> {
  const dir = path.join(folder, "EXPORT 2");
  if (!fs.existsSync(dir)) return [];
  const out: Candidate[] = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.includes("אביעד") && n.toLowerCase().endsWith(".xlsx") && !n.startsWith("~$"))) {
    const rows = (await readWorkbook(path.join(dir, f)))[0]?.rows ?? [];
    const head = rows[0] ?? [];
    const ix = (h: string) => head.indexOf(h);
    const c = { name: ix("שם לקוח"), status: ix("סטטוס"), inactive: ix("לא פעיל"), phone: ix("טלפון"), city: ix("עיר"), address: ix("כתובת"), web: ix("Web Site"), companyId: ix("מס' חברה"), field: ix("תחום עיסוק") };
    let nSkipped = 0;
    for (const r of rows.slice(1)) {
      const name = r[c.name];
      if (!name || /דוגמא|דוגמה/.test(name)) continue;
      if (r[c.status] !== "פעיל" || r[c.inactive] === "Y") {
        nSkipped++;
        skipped.push({ source: "אביעד", name, city: r[c.city] ?? "", reason: `סטטוס: ${r[c.status] || "ריק"}` });
        continue;
      }
      const city = cleanCity(r[c.city] ?? "");
      if (!city) { nSkipped++; skipped.push({ source: "אביעד", name, city: "", reason: "בלי עיר" }); continue; }
      const web = (r[c.web] ?? "").trim();
      out.push(rowCategory({
        name: name.replace(/\s+/g, " ").trim(), city, source: "אביעד",
        phone: cleanPhone(r[c.phone] ?? ""), address: (r[c.address] ?? "").trim(),
        website: /^https?:\/\//i.test(web) || /^www\./i.test(web) ? web : "",
        companyId: (r[c.companyId] ?? "").replace(/\D/g, ""),
        field: c.field >= 0 ? (r[c.field] ?? "").trim() : "",
      }));
    }
    log.push(`Aviad ${f}: ${out.length} active customers with a city, ${nSkipped} inactive / no city skipped`);
  }
  return out;
}

// ---------- source 3: weekly route workbook ----------
export async function fromWeekly(folder: string, knownCities: string[], log: string[], skipped: SkippedRow[] = []): Promise<Candidate[]> {
  const dir = path.join(folder, "EXPORT 2");
  if (!fs.existsSync(dir)) return [];
  const out: Candidate[] = [];
  const cityList = [...new Set([...knownCities, ...Object.keys(EXTRA_REGIONS)])].sort((a, b) => b.length - a.length);
  const norm = (s: string) => normalizeLocation(s).replace(/יי/g, "י").replace(/וו/g, "ו");
  for (const f of fs.readdirSync(dir).filter((n) => n.includes("שבועיים") && n.toLowerCase().endsWith(".xlsx") && !n.startsWith("~$"))) {
    let noCity = 0;
    for (const sheet of await readWorkbook(path.join(dir, f))) {
      const headIdx = sheet.rows.findIndex((r) => r.includes("כרטיס") && r.includes("כתובת"));
      if (headIdx < 0) continue;
      // The day header ("יום א", "טמרה, כאבול, …") lists the towns of that route: a good first guess for the city.
      const dayTowns = (sheet.rows[0]?.[1] ?? "").split(",").map((t) => t.replace(/\(.*?\)/g, "").trim()).filter(Boolean);
      const head = sheet.rows[headIdx];
      const cName = head.indexOf("כרטיס"), cAddr = head.indexOf("כתובת"), cNotes = head.indexOf("הערות"), cAgentNotes = head.indexOf("הערות סוכן");
      for (const r of sheet.rows.slice(headIdx + 1)) {
        const name = (r[cName] ?? "").replace(/\s+/g, " ").trim();
        const addr = (r[cAddr] ?? "").replace(/\s+/g, " ").trim();
        if (!name || name.length < 3) continue;
        const a = norm(addr);
        const city =
          [...dayTowns, ...cityList].find((t) => t && a.startsWith(norm(t))) ??
          [...dayTowns, ...cityList].find((t) => t && t.length >= 3 && a.includes(norm(t))) ?? "";
        if (!city) { noCity++; skipped.push({ source: `שבועי/${sheet.name}`, name, city: "", reason: "עיר לא זוהתה בכתובת" }); continue; }
        const notes = [cNotes, cAgentNotes].filter((i) => i >= 0).map((i) => r[i] ?? "").join(" ").trim();
        out.push(rowCategory({ name, city: cleanCity(city), source: "שבועי", address: addr, notes, tag: sheet.name }));
      }
    }
    log.push(`Weekly ${f}: ${out.length} rows with a recognised city, ${noCity} without a city skipped`);
  }
  return out;
}

// ---------- source 4: accounting export (BGate) ----------
export async function fromAccounting(folder: string, log: string[], skipped: SkippedRow[] = []): Promise<Candidate[]> {
  const dir = path.join(folder, "EXPORT 2");
  if (!fs.existsSync(dir)) return [];
  const out: Candidate[] = [];
  const files = fs.readdirSync(dir).filter((n) => n.toLowerCase().endsWith(".xlsx") && !n.startsWith("~$") && !n.includes("אביעד") && !n.includes("שבועיים"));
  for (const f of files) {
    for (const sheet of await readWorkbook(path.join(dir, f))) {
      const head = sheet.rows[0] ?? [];
      const ix = (h: string) => head.indexOf(h);
      const c = { section: ix("שם סעיף מאזני"), name: ix("שם"), address: ix("כתובת"), city: ix("עיר"), phone: ix("טלפון"), companyId: ix("ח.פ") };
      if (c.name < 0 || c.city < 0) continue;
      let nSkipped = 0, n = 0;
      for (const r of sheet.rows.slice(1)) {
        const name = (r[c.name] ?? "").replace(/\s+/g, " ").trim();
        if (!name) continue;
        if (c.section >= 0 && r[c.section] && !r[c.section].includes("לקוחות")) { // suppliers etc.
          nSkipped++; skipped.push({ source: "הנהלת חשבונות", name, city: r[c.city] ?? "", reason: `סעיף: ${r[c.section]}` }); continue;
        }
        const city = cleanCity(r[c.city] ?? "");
        if (!city) { nSkipped++; skipped.push({ source: "הנהלת חשבונות", name, city: "", reason: "בלי עיר" }); continue; }
        n++;
        // No trade column in this export: the name is the only evidence.
        out.push(rowCategory({
          name, city, source: "הנהלת חשבונות",
          address: (r[c.address] ?? "").trim(), phone: cleanPhone(r[c.phone] ?? ""),
          companyId: (r[c.companyId] ?? "").replace(/\D/g, ""),
        }));
      }
      log.push(`Accounting ${f} / ${sheet.name}: ${n} customers with a city, ${nSkipped} skipped`);
    }
  }
  return out;
}

function fetchExisting(): Existing[] {
  const out = execFileSync(
    "npx",
    ["wrangler", "d1", "execute", DB_NAME, "--remote", "--json", "--command", `"SELECT id, business_name, city, region, category, phone_norm, phone FROM local_businesses"`],
    { encoding: "utf8", shell: true, maxBuffer: 64 * 1024 * 1024 },
  );
  return (JSON.parse(out.slice(out.indexOf("[")))[0]?.results ?? []) as Existing[];
}

const sql = (v: string | null | undefined) => (v == null || v === "" ? "''" : `'${v.replace(/'/g, "''")}'`);
const csvCell = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;

async function main() {
  const folder = process.argv.find((a, i) => i > 1 && !a.startsWith("--")) ?? "E:/HASFALT/EXCEL EXPORT";
  const sqlFile = path.join(folder, "import.sql");
  if (process.argv.includes("--apply")) {
    if (!fs.existsSync(sqlFile)) throw new Error("No import.sql yet: run without --apply first and check the preview.");
    execFileSync("npx", ["wrangler", "d1", "execute", DB_NAME, "--remote", "--file", `"${sqlFile}"`], { stdio: "inherit", shell: true });
    console.log("Applied", sqlFile);
    return;
  }

  const log: string[] = [];
  const existing = fetchExisting();
  const knownCities = [...new Set(existing.map((e) => e.city).filter((c): c is string => !!c))];
  const candidates = [
    ...(await fromWms(folder, log)),
    ...(await fromAviad(folder, log)),
    ...(await fromWeekly(folder, knownCities, log)),
    ...(await fromAccounting(folder, log)),
  ];

  // Merge duplicates within and across lists: same category, same city, same business. Keep the richest details.
  const merged: Candidate[] = [];
  let mergedAway = 0;
  for (const c of candidates) {
    const twin = merged.find((m) =>
      (!!c.companyId && c.companyId.length >= 8 && m.companyId === c.companyId) ||
      (!!phoneKey(c.phone) && phoneKey(m.phone) === phoneKey(c.phone)) ||
      (m.category === c.category && sameCity(m.city, c.city) && sameBusiness(c.name, m.name)));
    if (twin) {
      twin.phone ||= c.phone; twin.address ||= c.address; twin.website ||= c.website; twin.companyId ||= c.companyId;
      if (!twin.source.includes(c.source)) twin.source += ` + ${c.source}`;
      mergedAway++;
      continue;
    }
    merged.push({ ...c });
  }

  const regionVotes = new Map<string, Map<string, number>>();
  for (const e of existing) {
    if (!e.city || !e.region) continue;
    const key = normalizeLocation(e.city);
    const votes = regionVotes.get(key) ?? new Map<string, number>();
    votes.set(e.region, (votes.get(e.region) ?? 0) + 1);
    regionVotes.set(key, votes);
  }
  // Official localities first: votes from rows already in the database repeated their mistakes (31.10.2026).
  const regionFor = (city: string) => {
    const resolved = resolveCityRegion(city);
    if (resolved) return resolved.region;
    const votes = regionVotes.get(normalizeLocation(city));
    return votes ? [...votes].sort((a, b) => b[1] - a[1])[0][0] : EXTRA_REGIONS[city] ?? null;
  };

  const preview = [["סטטוס", "שם העסק", "עיר", "אזור", "קטגוריה", "לפי", "טלפון", "כתובת", "מקור", "סוכנים", "כבר במאגר בשם"].map(csvCell).join(",")];
  const inserts: string[] = [];
  const counts: Record<string, number> = { new: 0, inDb: 0, noRegion: 0, noCategory: 0 };
  const perCat: Record<string, number> = {};
  for (const m of merged.sort((a, b) => (a.category ?? "").localeCompare(b.category ?? "") || a.city.localeCompare(b.city, "he"))) {
    // In the database already: same city and same business, in this category or another one.
    const pk = phoneKey(m.phone);
    const hit =
      (pk ? existing.find((e) => phoneKey(e.phone_norm || e.phone) === pk) : undefined) ??
      existing.find((e) => sameCity(e.city, m.city) && sameBusiness(m.name, e.business_name));
    const region = regionFor(m.city);
    let status: string;
    if (hit) { status = hit.category === m.category ? "כבר במאגר — דילוג" : `כבר במאגר (${CATEGORY_LABEL[hit.category ?? ""] ?? hit.category}) — דילוג`; counts.inDb++; }
    else if (!m.category) { status = "קטגוריה לא ברורה — לבדיקה"; counts.noCategory++; }
    else if (!region) { status = "אזור לא ידוע — לבדיקה"; counts.noRegion++; }
    else {
      status = "חדש — ייכנס";
      counts.new++;
      perCat[m.category] = (perCat[m.category] ?? 0) + 1;
      inserts.push(
        `INSERT INTO local_businesses (id, business_name, city, region, category, phone, address, website, source_type, quality_score, is_verified, is_active) VALUES (${sql(crypto.randomUUID())}, ${sql(m.name)}, ${sql(m.city)}, ${sql(region)}, ${sql(m.category)}, ${sql(m.phone)}, ${sql(m.address)}, ${sql(m.website)}, 'excel_import', 0.8, 0, 1) ON CONFLICT(business_name, city, category) DO NOTHING;`,
      );
    }
    preview.push([status, m.name, m.city, region ?? "", m.category ? CATEGORY_LABEL[m.category] ?? m.category : "", m.categoryReason ?? "", m.phone ?? "", m.address ?? "", m.source, m.tag ?? "", hit?.business_name ?? ""].map(csvCell).join(","));
  }

  fs.writeFileSync(path.join(folder, "import-preview.csv"), "\uFEFF" + preview.join("\r\n"), "utf8");
  fs.writeFileSync(sqlFile, inserts.join("\n") + "\n", "utf8");
  console.log(log.join("\n"));
  console.log(JSON.stringify({
    candidates: candidates.length, mergedAway, businesses: merged.length,
    alreadyInDatabase: counts.inDb, categoryUnclear: counts.noCategory, regionUnknown: counts.noRegion, willInsert: counts.new,
    willInsertByCategory: Object.fromEntries(Object.entries(perCat).map(([k, v]) => [CATEGORY_LABEL[k], v])),
  }, null, 2));
  console.log(`Preview: ${path.join(folder, "import-preview.csv")}  SQL: ${sqlFile}  (nothing written to the database)`);
}

// Run only as a command: scripts/reclassify_owner_lists.ts imports the parsers above.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
