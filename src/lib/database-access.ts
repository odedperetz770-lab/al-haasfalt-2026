import type { D1Database } from "@cloudflare/workers-types";

export const DATABASE_GRANT_COOKIE = "asphalt_db_grant";
export const DATABASE_ACCESS_DAYS = 30;
export const DATABASE_GRANT_REGIONS = ["north", "center", "sharon", "south", "jerusalem"] as const;
export type DatabaseGrantRegion = (typeof DATABASE_GRANT_REGIONS)[number];

/** Territory labels + colors — one source for the /database catalog, category pages and admin. */
export const DATABASE_TERRITORIES: ReadonlyArray<{ id: DatabaseGrantRegion; label: string; color: string; tint: string }> = [
  { id: "north", label: "צפון וחיפה", color: "#4A5730", tint: "#EEF1E4" },
  { id: "center", label: "גוש דן והמרכז", color: "#5c4433", tint: "#f1eae2" },
  { id: "sharon", label: "השרון", color: "#8A7453", tint: "#F3EBDD" },
  { id: "south", label: "דרום והנגב", color: "#632C22", tint: "#F7E9E1" },
  { id: "jerusalem", label: "ירושלים והסביבה", color: "#4A2119", tint: "#EFE3DC" },
];

/**
 * Sharon is a sales territory, not a crawler region: stored rows keep region
 * "center", and these cities are re-labelled "sharon" at query time.
 */
export const SHARON_CITIES: readonly string[] = [
  "נתניה", "רעננה", "הרצליה", "כפר סבא", "הוד השרון", "רמת השרון", "אבן יהודה", "קדימה", "קדימה צורן",
  "קדימה-צורן", "צורן", "תל מונד", "פרדסיה", "כפר יונה", "טירה", "טייבה", "קלנסווה", "ג'לג'וליה",
  "אליכין", "עמק חפר", "בת חפר", "כוכב יאיר", "צור יגאל", "בני ציון", "שפיים", "געש", "רשפון", "יקום", "כ\"ס",
];

const SHARON_CITY_SET: ReadonlySet<string> = new Set(SHARON_CITIES);

/** True when the city is sold as part of "השרון" (exact name after trimming). */
export function isSharonCity(city: string | null | undefined): boolean {
  return SHARON_CITY_SET.has(String(city ?? "").trim());
}

/** Stored territory labels seen in the data (ids, Hebrew labels, crawler "shfela") -> sales territory id. */
const TERRITORY_ALIASES: Readonly<Record<string, DatabaseGrantRegion>> = {
  north: "north", "צפון": "north", "צפון וחיפה": "north", "חיפה והקריות": "north",
  center: "center", shfela: "center", "מרכז": "center", "גוש דן והמרכז": "center",
  sharon: "sharon", "שרון": "sharon", "השרון": "sharon",
  south: "south", "דרום": "south", "דרום והנגב": "south",
  jerusalem: "jerusalem", "ירושלים": "jerusalem", "ירושלים והסביבה": "jerusalem",
};

/** A stored territory label as a sales territory id, or null when it is not a known label. */
export function normalizeTerritory(raw: string | null | undefined): DatabaseGrantRegion | null {
  return TERRITORY_ALIASES[String(raw ?? "").trim()] ?? null;
}

/**
 * A row's sales territory: one source for every place that filters or labels a business.
 * The city decides first (a Sharon city is always "sharon", whatever the row stored), then
 * `cityRegion` (the crawler's city -> region lookup, when the caller has it), then the stored label.
 * 19.12.2026: the /database/ "השרון" filter showed Kfar Saba / Hod HaSharon / Herzliya rows that the
 * locked cards still labelled "גוש דן והמרכז" from the stored value.
 */
export function salesTerritory(
  city: string | null | undefined,
  stored: string | null | undefined,
  cityRegion?: (city: string) => string | null | undefined,
): DatabaseGrantRegion | null {
  if (isSharonCity(city)) return "sharon";
  const byCity = cityRegion && String(city ?? "").trim() ? normalizeTerritory(cityRegion(String(city).trim())) : null;
  return byCity ?? normalizeTerritory(stored);
}

/**
 * SQL expression for a row's sales territory (uses bound-free literals from SHARON_CITIES).
 * Same rule as salesTerritory(): a Sharon city is "sharon" whatever region the row stored.
 * The crawler region "shfela" is sold as part of "center" (Oded's decision, 31.10.2026).
 */
export const EFFECTIVE_REGION_SQL = `CASE WHEN TRIM(city) IN (${SHARON_CITIES.map(
  (c) => `'${c.replace(/'/g, "''")}'`,
).join(", ")}) THEN 'sharon' WHEN region = 'shfela' THEN 'center' ELSE region END`;

export interface DatabaseAccessGrant {
  id: string;
  token: string;
  region: DatabaseGrantRegion;
  expires_at: string;
  /** The category bought; null or "all" (older grants) = every category in the territory; a comma list for employer orders. */
  category?: string | null;
}

export type DatabaseBillingType = "agent_paypal" | "employer_net30";

export interface DatabaseSubscriptionRow {
  id: string;
  service_request_id: string | null;
  activated_at: string | null;
  region: string;
  billing_type: string | null;
  company_name: string | null;
  customer_email: string | null;
  paypal_order_id: string | null;
  created_at: string;
  expires_at: string;
}

/** Whole days left before a grant locks (0 once expired). */
export function daysLeft(expiresAtIso: string, nowMs = Date.now()): number {
  const ms = Date.parse(expiresAtIso) - nowMs;
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.ceil(ms / (24 * 60 * 60 * 1000));
}

/** Israeli company / dealer number (ח.פ. / ע.מ.) — 9 digits with the standard check digit. */
export function isValidIsraeliBusinessId(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 5 || digits.length > 9) return false;
  const padded = digits.padStart(9, "0");
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let n = Number(padded[i]) * ((i % 2) + 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0;
}

export function isDatabaseGrantRegion(value: string): value is DatabaseGrantRegion {
  return (DATABASE_GRANT_REGIONS as readonly string[]).includes(value);
}

/** Category value for "every category in the territory" (an explicit choice, not an empty field). */
export const DATABASE_ALL_CATEGORIES = "all";

export const DATABASE_PURCHASE_MISSING_MESSAGE = "נא לבחור אזור וקטגוריה כדי להמשיך";

/**
 * Which purchase fields are still empty. Both a territory and one category must be chosen
 * before checkout opens. The product is one category in one territory (Oded 14.11): "all" is no
 * longer sold, though older grants with "all" or no category keep their whole territory.
 */
export function databasePurchaseMissing(sel: { region?: string | null; category?: string | null }): Array<"region" | "category"> {
  const missing: Array<"region" | "category"> = [];
  if (!isDatabaseGrantRegion((sel.region ?? "").trim())) missing.push("region");
  const category = (sel.category ?? "").trim();
  if (!/^[a-z0-9_]{2,40}$/.test(category) || category === DATABASE_ALL_CATEGORIES) missing.push("category");
  return missing;
}

/** Active records by category, then sales territory (the /api/database/territory-counts shape). */
export type TerritoryCounts = Record<string, Record<string, number>>;

/** The dentists card and purchase option also cover dental implants. */
export function databaseCategoryKeys(category: string): string[] {
  return category === "dentists" ? ["dentists", "dental_implants"] : [category];
}

/**
 * Records a buyer gets in one territory for the chosen category ("all" sums
 * every category), so the count can be shown before the 5 ₪ purchase.
 */
export function territoryRecordCount(counts: TerritoryCounts, category: string, region: string): number {
  const keys = category === DATABASE_ALL_CATEGORIES ? Object.keys(counts) : databaseCategoryKeys(category);
  return keys.reduce((sum, key) => sum + (Number(counts[key]?.[region]) || 0), 0);
}

/** Waze navigation: to the exact point when coordinates are known (OSM), else a search by address, name and city. */
export function wazeNavigateUrl(parts: { name?: string; city?: string; address?: string; lat?: number | null; lon?: number | null }): string | null {
  if (Number.isFinite(parts.lat) && Number.isFinite(parts.lon) && parts.lat && parts.lon) {
    return `https://waze.com/ul?ll=${parts.lat},${parts.lon}&navigate=yes`;
  }
  const q = [parts.address, parts.name, parts.city].map((s) => (s ?? "").trim()).filter(Boolean).join(" ");
  if (!q) return null;
  return `https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes`;
}

export function parseDatabaseGrantTokens(cookieHeader: string | null | undefined): string[] {
  if (!cookieHeader) return [];
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${DATABASE_GRANT_COOKIE}=`)) continue;
    const raw = decodeURIComponent(trimmed.slice(DATABASE_GRANT_COOKIE.length + 1));
    return raw.split("|").map((t) => t.trim()).filter((t) => t.length >= 16).slice(0, 8);
  }
  return [];
}

export function databaseGrantCookieHeader(existingCookieHeader: string | null | undefined, token: string): string {
  const tokens = [...new Set([...parseDatabaseGrantTokens(existingCookieHeader), token])].slice(-8);
  const maxAge = DATABASE_ACCESS_DAYS * 24 * 60 * 60;
  return `${DATABASE_GRANT_COOKIE}=${encodeURIComponent(tokens.join("|"))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

/** Columns added after the table first shipped (migration 0034) — added at runtime if missing. */
const GRANT_EXTRA_COLUMNS: Array<[string, string]> = [
  ["billing_type", "TEXT NOT NULL DEFAULT 'agent_paypal'"],
  ["customer_email", "TEXT"],
  ["company_name", "TEXT"],
  ["service_request_id", "TEXT"],
  ["activated_at", "TEXT"],
  ["expiry_reminder_sent_at", "TEXT"],
  // Business category the buyer chose (agent) or categories per region (employer), for the record and emails.
  ["category", "TEXT"],
];
let grantColumnsChecked = false;

export async function ensureDatabaseAccessGrantsTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS database_access_grants (
        id TEXT PRIMARY KEY,
        token TEXT NOT NULL UNIQUE,
        region TEXT NOT NULL,
        paypal_order_id TEXT,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        billing_type TEXT NOT NULL DEFAULT 'agent_paypal',
        customer_email TEXT,
        company_name TEXT,
        service_request_id TEXT,
        activated_at TEXT,
        expiry_reminder_sent_at TEXT,
        category TEXT
      )`,
    )
    .run();
  if (grantColumnsChecked) return;
  const { results } = await db.prepare(`PRAGMA table_info(database_access_grants)`).all<{ name: string }>();
  const existing = new Set((results ?? []).map((c) => c.name));
  for (const [name, type] of GRANT_EXTRA_COLUMNS) {
    if (!existing.has(name)) {
      await db.prepare(`ALTER TABLE database_access_grants ADD COLUMN ${name} ${type}`).run();
    }
  }
  grantColumnsChecked = true;
}

export async function createDatabaseAccessGrant(
  db: D1Database,
  args: {
    region: DatabaseGrantRegion;
    paypalOrderId?: string | null;
    billingType?: DatabaseBillingType;
    customerEmail?: string | null;
    companyName?: string | null;
    serviceRequestId?: string | null;
    /** Employer (Net+30) grants are created pending and opened by an admin. */
    pendingApproval?: boolean;
    /** Category id(s) the buyer chose, e.g. "ceramics_sanitary" or "a,b". Access itself is per region. */
    category?: string | null;
  },
): Promise<{ token: string; expiresAt: string; region: DatabaseGrantRegion }> {
  await ensureDatabaseAccessGrantsTable(db);
  const id = crypto.randomUUID();
  const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  const now = new Date();
  const expires = new Date(now.getTime() + DATABASE_ACCESS_DAYS * 24 * 60 * 60 * 1000);
  const expiresAt = expires.toISOString();
  await db
    .prepare(
      `INSERT INTO database_access_grants
         (id, token, region, paypal_order_id, created_at, expires_at, billing_type, customer_email, company_name, service_request_id, activated_at, category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      token,
      args.region,
      args.paypalOrderId ?? null,
      now.toISOString(),
      expiresAt,
      args.billingType ?? "agent_paypal",
      args.customerEmail ?? null,
      args.companyName ?? null,
      args.serviceRequestId ?? null,
      args.pendingApproval ? null : now.toISOString(),
      args.category ?? null,
    )
    .run();
  return { token, expiresAt, region: args.region };
}

export async function listActiveDatabaseGrants(
  db: D1Database,
  tokens: string[],
): Promise<DatabaseAccessGrant[]> {
  if (tokens.length === 0) return [];
  await ensureDatabaseAccessGrantsTable(db);
  const now = new Date().toISOString();
  const grants: DatabaseAccessGrant[] = [];
  for (const token of tokens) {
    const row = await db
      .prepare(
        `SELECT id, token, region, expires_at, category FROM database_access_grants
         WHERE token = ? AND expires_at > ?
           AND (billing_type != 'employer_net30' OR activated_at IS NOT NULL) LIMIT 1`,
      )
      .bind(token, now)
      .first<DatabaseAccessGrant>();
    if (row && isDatabaseGrantRegion(row.region)) grants.push(row);
  }
  return grants;
}

/** Whether one grant covers a listing's category (see DatabaseAccessGrant.category). */
export function grantCoversCategory(grantCategory: string | null | undefined, listingCategory: string): boolean {
  const raw = (grantCategory ?? "").trim();
  if (!raw || raw === DATABASE_ALL_CATEGORIES) return true;
  return raw
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .some((c) => c === listingCategory || databaseCategoryKeys(c).includes(listingCategory));
}

/** A grant covers a listing only in its territory and, when a category is given, only for the category bought. */
export function grantCoversRegion(grants: DatabaseAccessGrant[], region: string, category?: string): boolean {
  return grants.some((g) => g.region === region && (category === undefined || grantCoversCategory(g.category, category)));
}

/** Every grant (active and expired) for the admin subscriptions table, newest first. */
export async function listDatabaseSubscriptions(db: D1Database, limit = 200): Promise<DatabaseSubscriptionRow[]> {
  await ensureDatabaseAccessGrantsTable(db);
  const { results } = await db
    .prepare(
      `SELECT id, service_request_id, activated_at, region, billing_type, company_name, customer_email, paypal_order_id, created_at, expires_at
       FROM database_access_grants ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all<DatabaseSubscriptionRow>();
  return results ?? [];
}

/** Days before expiry that the "your access is about to lock" email goes out. */
export const DATABASE_EXPIRY_REMINDER_DAYS = 3;

/**
 * Grants whose access locks within DATABASE_EXPIRY_REMINDER_DAYS and that have
 * not been reminded yet. Pending employer (Net+30) grants are excluded the same
 * way listActiveDatabaseGrants excludes them - nothing was opened, so there is
 * nothing to warn about expiring. A grant with no stored email cannot be
 * reminded at all, so it is filtered out here rather than failing in the sweep.
 */
export async function listGrantsNeedingExpiryReminder(
  db: D1Database,
  nowMs = Date.now(),
): Promise<DatabaseSubscriptionRow[]> {
  await ensureDatabaseAccessGrantsTable(db);
  const now = new Date(nowMs).toISOString();
  const cutoff = new Date(nowMs + DATABASE_EXPIRY_REMINDER_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await db
    .prepare(
      `SELECT id, service_request_id, activated_at, region, billing_type, company_name, customer_email, paypal_order_id, created_at, expires_at
         FROM database_access_grants
        WHERE expires_at > ? AND expires_at <= ?
          AND expiry_reminder_sent_at IS NULL
          AND customer_email IS NOT NULL AND TRIM(customer_email) != ''
          AND (billing_type != 'employer_net30' OR activated_at IS NOT NULL)
        ORDER BY expires_at ASC`,
    )
    .bind(now, cutoff)
    .all<DatabaseSubscriptionRow>();
  return results ?? [];
}

/** Stamps a grant so its expiry reminder is never sent twice. */
export async function markGrantExpiryReminderSent(db: D1Database, id: string, nowMs = Date.now()): Promise<void> {
  await db
    .prepare(`UPDATE database_access_grants SET expiry_reminder_sent_at = ? WHERE id = ?`)
    .bind(new Date(nowMs).toISOString(), id)
    .run();
}

/** Opens every pending employer grant of one order for exactly 30 days from now. Returns how many opened. */
/** Day-35 Net+30 lock: ends every still-open grant tied to an unpaid employer order. */
export async function lockDatabaseGrantsForServiceRequest(db: D1Database, serviceRequestId: string): Promise<number> {
  await ensureDatabaseAccessGrantsTable(db);
  const now = new Date().toISOString();
  const result = await db
    .prepare(`UPDATE database_access_grants SET expires_at = ? WHERE service_request_id = ? AND expires_at > ?`)
    .bind(now, serviceRequestId, now)
    .run();
  return result.meta?.changes ?? 0;
}

export async function activateEmployerDatabaseOrder(
  db: D1Database,
  serviceRequestId: string,
): Promise<{ activated: number; expiresAt: string; regions: string[] }> {
  await ensureDatabaseAccessGrantsTable(db);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + DATABASE_ACCESS_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await db
    .prepare(
      `SELECT region FROM database_access_grants
       WHERE service_request_id = ? AND billing_type = 'employer_net30' AND activated_at IS NULL`,
    )
    .bind(serviceRequestId)
    .all<{ region: string }>();
  const regions = (results ?? []).map((r) => r.region);
  if (regions.length === 0) return { activated: 0, expiresAt, regions };
  await db
    .prepare(
      `UPDATE database_access_grants SET activated_at = ?, expires_at = ?
       WHERE service_request_id = ? AND billing_type = 'employer_net30' AND activated_at IS NULL`,
    )
    .bind(now.toISOString(), expiresAt, serviceRequestId)
    .run();
  return { activated: regions.length, expiresAt, regions };
}
