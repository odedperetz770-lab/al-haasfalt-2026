import type { D1Database } from "@cloudflare/workers-types";
import {
  lookupPlaceByName,
  searchPlaces,
  buildSearchQueue,
  type GooglePlacesEnv,
  type SearchQueueFilters,
} from "./google-places-provider";
import { searchOverpass, osmSupportsCategory } from "./overpass-provider";
import { findBestDuplicate, fuzzyBusinessSimilarity, FUZZY_DUPLICATE_THRESHOLD, type MatchableBusiness } from "./deduplication";
import { verifyCompanyRegistration } from "./israeli-registry-provider";
import { localityHebrewName, type SettlementType } from "./locality";
import { groupDuplicates, normalizePhone } from "./dedup-groups";

export { groupDuplicates, normalizePhone };

export interface CrawlerRunResult {
  runId: string;
  timestamp: string;
  category: string;
  /** Category x locality searches actually run this time (Places + OSM). */
  scannedRecords: number;
  addedRecords: number;
  /** Existing rows a search matched again (empty fields filled, last_scraped_at refreshed). */
  updatedRecords: number;
  unchangedRecords: number;
  /** Candidates newly sent to business_duplicate_review this run. */
  duplicateReviewQueued?: number;
  /** Google Places calls this run was allowed / made (free-tier pacing). */
  placesAllowance?: number;
  placesCalls?: number;
  /** Machine-readable flags, e.g. "places_skipped_no_key". */
  warnings?: string[];
  statusMessage: string;
}

export interface CrawlerScanFilters extends SearchQueueFilters {
  category?: string;
}

const PLACES_SYNC_BATCH_SIZE = 50;
const OSM_SYNC_BATCH_SIZE = 8;
/** Google Places Text Search (with phone/website) is free up to ~1,000 calls a month. */
const DEFAULT_PLACES_MONTHLY_CAP = 900;
/** Daily fill run: Places calls per day while some category x region is still thin. */
const FILL_PLACES_PER_DAY = 25;
/** Part of the daily fill calls kept for the category that has gone longest without an update. */
const REFRESH_PLACES_PER_DAY = 5;
/** A category is refreshed once its newest row is at least this old. */
const REFRESH_AFTER_DAYS = 14;
/** Daily phone enrichment: Places lookups for existing rows with no phone (env PHONE_ENRICH_PER_DAY overrides). */
const DEFAULT_PHONE_ENRICH_PER_DAY = 20;
/** A category x region counts as "full" at this many active businesses. */
const DEFAULT_FILL_TARGET = 150;
/** Run-result flag when GOOGLE_PLACES_API_KEY is not configured. */
export const PLACES_SKIPPED_NO_KEY = "places_skipped_no_key";

export type CursorSource = "places" | "osm" | "fill-osm";

/**
 * Key of a source's row in business_sync_cursors. Every source has its own
 * cursor, and filtered (category / region / settlement type) manual runs get a
 * cursor of their own so repeated runs move forward instead of restarting.
 */
export function syncCursorKey(source: CursorSource, filters: SearchQueueFilters = {}): string {
  const cat = filters.categoryId && filters.categoryId !== "all" ? filters.categoryId : "*";
  return `${source}:${cat}|${filters.regionId || "*"}|${filters.settlementType || "*"}`;
}

/**
 * Places calls a run may make so the monthly free-tier budget lasts the whole
 * month. Expected remaining demand = daily fill runs left (none on Saturday -
 * the cron skips Shabbat) x FILL_PLACES_PER_DAY + Sunday scans left x
 * PLACES_SYNC_BATCH_SIZE. When that exceeds what is left, every run gets the
 * same share of its nominal size instead of the early runs draining the cap.
 */
export function placesRunAllowance(opts: { remaining: number; nominal: number; now?: Date }): number {
  const remaining = Math.max(0, Math.floor(opts.remaining));
  const nominal = Math.max(0, Math.floor(opts.nominal));
  if (remaining === 0 || nominal === 0) return 0;
  const now = opts.now ?? new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  let fillRuns = 0;
  let scanRuns = 0;
  for (let day = now.getUTCDate(); day <= lastDay; day++) {
    const weekday = new Date(Date.UTC(year, month, day)).getUTCDay();
    if (weekday !== 6) fillRuns++;
    if (weekday === 0) scanRuns++;
  }
  const demand = fillRuns * FILL_PLACES_PER_DAY + scanRuns * PLACES_SYNC_BATCH_SIZE;
  if (demand <= remaining) return Math.min(nominal, remaining);
  return Math.min(remaining, Math.max(1, Math.floor((nominal * remaining) / demand)));
}

export interface CrawlerEnv extends GooglePlacesEnv {
  PLACES_MONTHLY_CAP?: string;
  DATABASE_FILL_TARGET?: string;
  PHONE_ENRICH_PER_DAY?: string;
}

export interface DedupPassResult {
  groups: number;
  deactivated: number;
}

export interface FillRunResult {
  thinCells: number;
  scanned: number;
  added: number;
  updated?: number;
  duplicateReviewQueued?: number;
  placesAllowance?: number;
  placesCalls?: number;
  warnings?: string[];
  placesCallsLeftThisMonth: number;
  /** The stalest category refreshed this run, if one was due. */
  refreshedCategory?: string | null;
}

export type UpsertOutcome = "added" | "updated" | "review" | "skipped";

interface BatchTally {
  scanned: number;
  added: number;
  updated: number;
  duplicateReview: number;
  placesCalls: number;
}

const emptyTally = (): BatchTally => ({ scanned: 0, added: 0, updated: 0, duplicateReview: 0, placesCalls: 0 });

function countOutcome(t: BatchTally, outcome: UpsertOutcome): void {
  if (outcome === "added") t.added++;
  else if (outcome === "updated") t.updated++;
  else if (outcome === "review") t.duplicateReview++;
}

export class DatabaseCrawlerAgent {
  private d1: D1Database;
  private env?: CrawlerEnv;

  // Explicit fields (no parameter properties) so the unit tests can load this file with node --experimental-strip-types.
  constructor(d1: D1Database, env?: CrawlerEnv) {
    this.d1 = d1;
    this.env = env;
  }

  public async runScheduledScan(
    targetCategory: string = "all",
    extra: { regionId?: string; settlementType?: SettlementType } = {},
  ): Promise<CrawlerRunResult> {
    await this.ensureDedupSchema();
    const runId = `CRAWL-${Date.now()}`;
    const timestamp = new Date().toISOString();
    const warnings: string[] = [];

    const filters: SearchQueueFilters = {
      categoryId: targetCategory !== "all" ? targetCategory : undefined,
      regionId: extra.regionId,
      settlementType: extra.settlementType,
    };

    let places = emptyTally();
    let placesAllowance = 0;
    if (this.env?.GOOGLE_PLACES_API_KEY) {
      placesAllowance = placesRunAllowance({ remaining: await this.placesCallsLeft(), nominal: PLACES_SYNC_BATCH_SIZE });
      places = await this.runPlacesSyncBatch(filters, placesAllowance);
    } else {
      console.warn("[CrawlerAgent] GOOGLE_PLACES_API_KEY is not set - Google Places skipped this run (OpenStreetMap only).");
      warnings.push(PLACES_SKIPPED_NO_KEY);
    }
    const osm = await this.runOsmSyncBatch(filters);

    const scanned = places.scanned + osm.scanned;
    const added = places.added + osm.added;
    const updated = places.updated + osm.updated;
    const duplicateReview = places.duplicateReview + osm.duplicateReview;

    const parts = [
      `סריקה: ${scanned} חיפושי קטגוריה×יישוב (Google Places: ${places.scanned}, OpenStreetMap: ${osm.scanned}).`,
      `נוספו ${added} עסקים חדשים, ${updated} רשומות קיימות הושלמו/אומתו, ${duplicateReview} נשלחו לבדיקת כפילות ידנית.`,
    ];
    if (this.env?.GOOGLE_PLACES_API_KEY) {
      parts.push(`קריאות Google Places: ${places.placesCalls} מתוך מכסת ריצה ${placesAllowance}.`);
    } else {
      parts.push(`[${PLACES_SKIPPED_NO_KEY}] GOOGLE_PLACES_API_KEY לא מוגדר — Google Places דולג.`);
    }
    const statusMessage = parts.join(" ");

    try {
      await this.d1.prepare(`
        INSERT INTO notifications_log (
          id, recipient_email, notification_type, status, error_details, created_at
        ) VALUES (?, 'admin@al-haasfalt.com', 'CRAWLER_RUN', 'COMPLETED', ?, CURRENT_TIMESTAMP)
      `).bind(runId, statusMessage).run();
    } catch (e) {
      console.warn("[CrawlerAgent] Audit log entry skipped:", e);
    }

    return {
      runId,
      timestamp,
      category: targetCategory,
      scannedRecords: scanned,
      addedRecords: added,
      updatedRecords: updated,
      unchangedRecords: 0,
      duplicateReviewQueued: duplicateReview,
      placesAllowance,
      placesCalls: places.placesCalls,
      warnings,
      statusMessage,
    };
  }

  private async readCursor(key: string): Promise<number> {
    const row = await this.d1.prepare(
      `SELECT cursor_position FROM business_sync_cursors WHERE cursor_key = ?`,
    ).bind(key).first<{ cursor_position: number }>();
    if (row) return Number(row.cursor_position) || 0;
    if (key === syncCursorKey("places")) {
      // Carry over the single-row cursor from migration 0011 the first time.
      try {
        const legacy = await this.d1.prepare(
          `SELECT cursor_position FROM business_sync_cursor WHERE id = 1`,
        ).first<{ cursor_position: number }>();
        return Number(legacy?.cursor_position) || 0;
      } catch {
        return 0;
      }
    }
    return 0;
  }

  private async saveCursor(key: string, position: number, added: number, error: string | null): Promise<void> {
    try {
      await this.d1.prepare(`
        INSERT INTO business_sync_cursors (cursor_key, cursor_position, last_run_at, last_run_added, last_run_error)
        VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?)
        ON CONFLICT(cursor_key) DO UPDATE SET cursor_position = excluded.cursor_position,
          last_run_at = CURRENT_TIMESTAMP, last_run_added = excluded.last_run_added, last_run_error = excluded.last_run_error
      `).bind(key, position, added, error).run();
    } catch (e) {
      console.warn("[CrawlerAgent] Cursor update failed", key, e);
    }
  }

  private async runPlacesSyncBatch(filters: SearchQueueFilters, allowance: number): Promise<BatchTally> {
    const tally = emptyTally();
    if (!this.env?.GOOGLE_PLACES_API_KEY) return tally;
    const queue = buildSearchQueue(filters);
    if (queue.length === 0) return tally;

    const key = syncCursorKey("places", filters);
    let position = (await this.readCursor(key)) % queue.length;
    let lastError: string | null = null;
    const batch = Math.min(PLACES_SYNC_BATCH_SIZE, queue.length, allowance);

    for (let i = 0; i < batch; i++) {
      const entry = queue[position];
      if (!(await this.takePlacesCall())) {
        lastError = "monthly Places free-tier cap reached";
        await this.saveCursor(key, position, tally.added, lastError);
        break;
      }
      tally.placesCalls++;
      tally.scanned++;
      try {
        const results = await searchPlaces(this.env, entry.categoryId, entry.locality);
        for (const place of results) {
          countOutcome(tally, await this.upsertDiscovered({
            name: place.name,
            city: localityHebrewName(entry.locality),
            region: entry.locality.regionId,
            category: entry.categoryId,
            settlementType: entry.locality.settlementType,
            phone: place.internationalPhoneNumber,
            address: place.formattedAddress,
            website: place.websiteUri,
            sourceType: "GooglePlaces",
            runRegistry: true,
          }));
        }
      } catch (e: any) {
        lastError = e?.message || String(e);
        console.warn("[CrawlerAgent] Places sync entry failed", entry.categoryId, e);
      }
      position = (position + 1) % queue.length;
      // Saved after every search: a run cut off by Worker limits continues from here.
      await this.saveCursor(key, position, tally.added, lastError);
    }
    return tally;
  }

  private async runOsmSyncBatch(filters: SearchQueueFilters): Promise<BatchTally> {
    const tally = emptyTally();
    const queue = buildSearchQueue(filters).filter((e) => osmSupportsCategory(e.categoryId));
    if (queue.length === 0) return tally;

    const key = syncCursorKey("osm", filters);
    let position = (await this.readCursor(key)) % queue.length;
    let lastError: string | null = null;
    const batch = Math.min(OSM_SYNC_BATCH_SIZE, queue.length);

    for (let i = 0; i < batch; i++) {
      const entry = queue[position];
      tally.scanned++;
      try {
        const results = await searchOverpass(entry.categoryId, entry.locality);
        for (const place of results) {
          countOutcome(tally, await this.upsertDiscovered({
            name: place.name,
            city: localityHebrewName(entry.locality),
            region: entry.locality.regionId,
            category: entry.categoryId,
            settlementType: entry.locality.settlementType,
            phone: place.internationalPhoneNumber,
            address: place.formattedAddress,
            website: place.websiteUri,
            sourceType: "OpenStreetMap",
            runRegistry: false,
          }));
        }
      } catch (e: any) {
        lastError = e?.message || String(e);
        console.warn("[CrawlerAgent] Overpass sync failed", entry.categoryId, entry.locality.id, e);
      }
      position = (position + 1) % queue.length;
      await this.saveCursor(key, position, tally.added, lastError);
    }
    return tally;
  }

  /** company_id lives only here (SQLite has no ADD COLUMN IF NOT EXISTS); the review table mirrors migration 0047. */
  private async ensureDedupSchema(): Promise<void> {
    try {
      await this.d1.prepare(`ALTER TABLE local_businesses ADD COLUMN company_id TEXT`).run();
    } catch {
      /* column already exists */
    }
    await this.d1.prepare(`CREATE INDEX IF NOT EXISTS idx_local_businesses_company_id ON local_businesses (company_id)`).run();
    await this.d1.prepare(`
      CREATE TABLE IF NOT EXISTS business_duplicate_review (
        id TEXT PRIMARY KEY,
        candidate_name TEXT NOT NULL,
        candidate_city TEXT NOT NULL,
        region TEXT NOT NULL,
        category TEXT NOT NULL,
        candidate_json TEXT NOT NULL,
        matched_business_id TEXT NOT NULL,
        similarity REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING_DUPLICATE_REVIEW',
        created_at TEXT NOT NULL,
        UNIQUE (candidate_name, candidate_city, matched_business_id)
      )
    `).run();
    // Mirrors migration 0054: one cursor per source (and per filter for manual runs).
    await this.d1.prepare(`
      CREATE TABLE IF NOT EXISTS business_sync_cursors (
        cursor_key      TEXT PRIMARY KEY,
        cursor_position INTEGER NOT NULL DEFAULT 0,
        last_run_at     TIMESTAMP,
        last_run_added  INTEGER NOT NULL DEFAULT 0,
        last_run_error  TEXT
      )
    `).run();
  }

  /** Fills only fields that are empty on the existing row - never overwrites data already there. */
  private async fillEmptyFields(id: string, row: { phone?: string; address?: string; website?: string; companyId?: string }): Promise<void> {
    await this.d1.prepare(`
      UPDATE local_businesses SET
        phone = CASE WHEN COALESCE(phone, '') = '' THEN COALESCE(?, phone) ELSE phone END,
        phone_norm = CASE WHEN COALESCE(phone_norm, '') = '' THEN COALESCE(?, phone_norm) ELSE phone_norm END,
        address = CASE WHEN COALESCE(address, '') = '' THEN COALESCE(?, address) ELSE address END,
        website = CASE WHEN COALESCE(website, '') = '' THEN COALESCE(?, website) ELSE website END,
        company_id = CASE WHEN COALESCE(company_id, '') = '' THEN COALESCE(?, company_id) ELSE company_id END,
        last_scraped_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      row.phone || null,
      normalizePhone(row.phone) || null,
      row.address || null,
      row.website || null,
      row.companyId || null,
      id,
    ).run();
  }

  /**
   * Dedup ladder, before any insert. A business may sit in several
   * categories, but only once per category, so every match below is scoped
   * to the candidate's category:
   * 1. same ח.פ, same name+city, or same phone in this category -> fill empty fields, done.
   * 2. strong shared signal (mobile/domain/identifier) in category+region -> fill empty fields.
   * 3. fuzzy name+address >= 85% in category+region -> PENDING_DUPLICATE_REVIEW, not inserted.
   * 4. otherwise insert a row for this category; if the business is already known
   *    under another category, its contact details are copied onto the new row.
   */
  private async upsertDiscovered(row: {
    name: string;
    city: string;
    region: string;
    category: string;
    settlementType: string;
    phone?: string;
    address?: string;
    website?: string;
    companyId?: string;
    sourceType: string;
    runRegistry: boolean;
  }): Promise<UpsertOutcome> {
    const companyId = row.companyId?.replace(/\D/g, "") || undefined;
    const phoneNorm = normalizePhone(row.phone);

    const sameCategory = await this.d1.prepare(`
      SELECT id FROM local_businesses
      WHERE category = ?
        AND ((? IS NOT NULL AND company_id = ?)
          OR (business_name = ? AND city = ?)
          OR (? <> '' AND phone_norm = ?))
      LIMIT 1
    `).bind(row.category, companyId ?? null, companyId ?? null, row.name, row.city, phoneNorm, phoneNorm).first<{ id: string }>();
    if (sameCategory) {
      await this.fillEmptyFields(sameCategory.id, { ...row, companyId });
      return "updated";
    }

    const { results: candidateRows } = await this.d1.prepare(
      `SELECT id, business_name, phone, address, city, company_id FROM local_businesses WHERE category = ? AND region = ? LIMIT 500`,
    ).bind(row.category, row.region).all<{ id: string; business_name: string; phone: string; address: string; city: string; company_id: string | null }>();

    const candidate: MatchableBusiness = {
      id: "candidate",
      canonicalName: row.name,
      phone: row.phone ?? "",
      address: row.address ?? "",
      locality: row.city,
      website: row.website ?? "",
      companyIdentifier: companyId,
    };
    const existingAsMatchable: MatchableBusiness[] = (candidateRows ?? []).map((r) => ({
      id: r.id,
      canonicalName: r.business_name,
      phone: r.phone ?? "",
      address: r.address ?? "",
      locality: r.city,
      companyIdentifier: r.company_id ?? undefined,
    }));
    const bestMatch = findBestDuplicate(candidate, existingAsMatchable);

    if (bestMatch.outcome === "definite_duplicate" && bestMatch.matchedBusinessId) {
      await this.fillEmptyFields(bestMatch.matchedBusinessId, { ...row, companyId });
      return "updated";
    }

    let fuzzy: { id: string; score: number } | null = null;
    for (const r of candidateRows ?? []) {
      const score = fuzzyBusinessSimilarity({ name: row.name, address: row.address }, { name: r.business_name, address: r.address });
      if (score >= FUZZY_DUPLICATE_THRESHOLD && (!fuzzy || score > fuzzy.score)) fuzzy = { id: r.id, score };
    }
    if (fuzzy) {
      // Only a newly queued candidate counts; one already waiting for review is skipped.
      return (await this.queueDuplicateReview(row, fuzzy.id, fuzzy.score)) ? "review" : "skipped";
    }

    // Same business already listed under another category: reuse its details.
    const known = await this.d1.prepare(`
      SELECT phone, address, website, email, company_id, quality_score, is_verified FROM local_businesses
      WHERE (? IS NOT NULL AND company_id = ?)
         OR (business_name = ? AND city = ?)
         OR (? <> '' AND phone_norm = ?)
      ORDER BY quality_score DESC
      LIMIT 1
    `).bind(companyId ?? null, companyId ?? null, row.name, row.city, phoneNorm, phoneNorm)
      .first<{ phone: string | null; address: string | null; website: string | null; email: string | null; company_id: string | null; quality_score: number; is_verified: number }>();

    let qualityScore = known?.quality_score ?? (row.sourceType === "GooglePlaces" ? 0.9 : 0.75);
    if (!known && row.runRegistry) {
      try {
        const registryCheck = await verifyCompanyRegistration(row.name);
        if (registryCheck.found && registryCheck.active) qualityScore = 0.95;
      } catch (e) {
        console.warn("[CrawlerAgent] Registry cross-check failed", e);
      }
    }

    const phone = row.phone || known?.phone || "";
    const id = crypto.randomUUID();
    await this.d1.prepare(`
      INSERT INTO local_businesses (
        id, business_name, city, region, category, phone, phone_norm, address, website, email, settlement_type,
        source_type, quality_score, is_verified, company_id, last_scraped_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(business_name, city, category) DO UPDATE SET last_scraped_at = CURRENT_TIMESTAMP
    `).bind(
      id,
      row.name,
      row.city,
      row.region,
      row.category,
      phone,
      normalizePhone(phone) || null,
      row.address || known?.address || "",
      row.website || known?.website || "",
      known?.email ?? null,
      row.settlementType,
      row.sourceType,
      qualityScore,
      companyId ?? known?.company_id ?? null,
    ).run();
    return "added";
  }

  /** Counts one Places call against this month's free-tier budget; false once the cap is hit. */
  private async takePlacesCall(): Promise<boolean> {
    const cap = Number(this.env?.PLACES_MONTHLY_CAP) || DEFAULT_PLACES_MONTHLY_CAP;
    const month = new Date().toISOString().slice(0, 7);
    const row = await this.d1.prepare(`
      INSERT INTO places_usage (month, calls) VALUES (?, 1)
      ON CONFLICT(month) DO UPDATE SET calls = calls + 1 WHERE calls < ?
      RETURNING calls
    `).bind(month, cap).first<{ calls: number }>();
    return Boolean(row);
  }

  private async placesCallsLeft(): Promise<number> {
    const cap = Number(this.env?.PLACES_MONTHLY_CAP) || DEFAULT_PLACES_MONTHLY_CAP;
    const month = new Date().toISOString().slice(0, 7);
    const row = await this.d1.prepare(`SELECT calls FROM places_usage WHERE month = ?`).bind(month).first<{ calls: number }>();
    return Math.max(0, cap - (row?.calls ?? 0));
  }

  /**
   * The category whose newest row is oldest, when that is REFRESH_AFTER_DAYS or more.
   * The fill run looks only at thin cells, so a well-filled category (CNC, car parts)
   * otherwise waited months for the weekly rotation to reach it (27.12.2026).
   */
  private async stalestCategory(): Promise<string | null> {
    const row = await this.d1.prepare(`
      SELECT category, MAX(COALESCE(last_scraped_at, created_at)) AS newest FROM local_businesses
      WHERE COALESCE(is_active, 1) = 1 GROUP BY category
      HAVING newest < datetime('now', ?) ORDER BY newest ASC LIMIT 1
    `).bind(`-${REFRESH_AFTER_DAYS} days`).first<{ category: string }>();
    return row && buildSearchQueue({ categoryId: row.category }).length ? row.category : null;
  }

  /**
   * Fill agent (daily): works only on category x region cells that are still
   * below target, thinnest first. Google Places is used within the free-tier
   * budget; OpenStreetMap (free) always runs.
   */
  public async runFillBatch(): Promise<FillRunResult> {
    await this.ensureDedupSchema();
    const target = Number(this.env?.DATABASE_FILL_TARGET) || DEFAULT_FILL_TARGET;
    const warnings: string[] = [];
    const hasPlacesKey = Boolean(this.env?.GOOGLE_PLACES_API_KEY);
    if (!hasPlacesKey) {
      console.warn("[CrawlerAgent] GOOGLE_PLACES_API_KEY is not set - fill run uses OpenStreetMap only.");
      warnings.push(PLACES_SKIPPED_NO_KEY);
    }
    const tally = emptyTally();
    let placesAllowance = 0;
    let refreshedCategory: string | null = null;
    if (hasPlacesKey) {
      placesAllowance = placesRunAllowance({ remaining: await this.placesCallsLeft(), nominal: FILL_PLACES_PER_DAY });
      // Taken out of the same daily allowance, never on top of it.
      const refreshCalls = Math.min(REFRESH_PLACES_PER_DAY, Math.ceil(placesAllowance / 4));
      refreshedCategory = refreshCalls ? await this.stalestCategory() : null;
      if (refreshedCategory) {
        const r = await this.runPlacesSyncBatch({ categoryId: refreshedCategory }, refreshCalls);
        for (const k of Object.keys(tally) as (keyof BatchTally)[]) tally[k] += r[k];
      }
    }
    const { results: counts } = await this.d1.prepare(`
      SELECT category, region, COUNT(*) AS n FROM local_businesses
      WHERE COALESCE(is_active, 1) = 1 GROUP BY category, region
    `).all<{ category: string; region: string; n: number }>();
    const have = new Map((counts ?? []).map((c) => [`${c.category}|${c.region}`, c.n]));

    const fullQueue = buildSearchQueue({});
    const cellOf = (e: { categoryId: string; locality: { regionId: string } }) => `${e.categoryId}|${e.locality.regionId}`;
    const thin = fullQueue.filter((e) => (have.get(cellOf(e)) ?? 0) < target);
    const thinCells = new Set(thin.map(cellOf)).size;
    if (!thin.length) {
      return { thinCells: 0, scanned: tally.scanned, added: tally.added, updated: tally.updated, duplicateReviewQueued: tally.duplicateReview, placesAllowance, placesCalls: tally.placesCalls, warnings, placesCallsLeftThisMonth: await this.placesCallsLeft(), refreshedCategory };
    }

    // Thinnest cells first; a rotating cursor spreads work across localities.
    thin.sort((a, b) => (have.get(cellOf(a)) ?? 0) - (have.get(cellOf(b)) ?? 0));
    const cursorRow = await this.d1.prepare(`SELECT cursor_position FROM database_fill_cursor WHERE id = 1`).first<{ cursor_position: number }>();
    let position = cursorRow?.cursor_position ?? 0;

    const touched = new Map<string, number>();
    const record = (cell: string, outcome: UpsertOutcome) => {
      countOutcome(tally, outcome);
      if (outcome === "added") touched.set(cell, (touched.get(cell) ?? 0) + 1);
    };
    // Saved after every Places search too: if the run is cut off (Worker limits), the next one
    // continues from here instead of repeating the same localities.
    const saveCursor = () => this.d1.prepare(`
      INSERT INTO database_fill_cursor (id, cursor_position, last_run_at, last_run_added)
      VALUES (1, ?, CURRENT_TIMESTAMP, ?)
      ON CONFLICT(id) DO UPDATE SET cursor_position = excluded.cursor_position,
        last_run_at = CURRENT_TIMESTAMP, last_run_added = excluded.last_run_added
    `).bind(position % Math.max(1, thin.length), tally.added).run();

    if (hasPlacesKey) {
      for (let i = 0; i < Math.min(FILL_PLACES_PER_DAY, thin.length) && tally.placesCalls < placesAllowance; i++) {
        const entry = thin[position % thin.length];
        position++;
        if ((have.get(cellOf(entry)) ?? 0) + (touched.get(cellOf(entry)) ?? 0) >= target) continue;
        if (!(await this.takePlacesCall())) break;
        tally.placesCalls++;
        tally.scanned++;
        try {
          for (const place of await searchPlaces(this.env!, entry.categoryId, entry.locality)) {
            record(cellOf(entry), await this.upsertDiscovered({
              name: place.name,
              city: localityHebrewName(entry.locality),
              region: entry.locality.regionId,
              category: entry.categoryId,
              settlementType: entry.locality.settlementType,
              phone: place.internationalPhoneNumber,
              address: place.formattedAddress,
              website: place.websiteUri,
              sourceType: "GooglePlaces",
              runRegistry: true,
            }));
          }
        } catch (e) {
          console.warn("[CrawlerAgent] fill Places entry failed", entry.categoryId, e);
        }
        await saveCursor();
      }
    }

    // OpenStreetMap has its own cursor (business_sync_cursors), advanced and saved per search.
    const osmThin = thin.filter((e) => osmSupportsCategory(e.categoryId));
    if (osmThin.length) {
      const osmKey = syncCursorKey("fill-osm");
      let osmPosition = (await this.readCursor(osmKey)) % osmThin.length;
      let osmAdded = 0;
      let osmError: string | null = null;
      for (let i = 0; i < Math.min(OSM_SYNC_BATCH_SIZE, osmThin.length); i++) {
        const entry = osmThin[osmPosition];
        tally.scanned++;
        try {
          for (const place of await searchOverpass(entry.categoryId, entry.locality)) {
            const outcome = await this.upsertDiscovered({
              name: place.name,
              city: localityHebrewName(entry.locality),
              region: entry.locality.regionId,
              category: entry.categoryId,
              settlementType: entry.locality.settlementType,
              phone: place.internationalPhoneNumber,
              address: place.formattedAddress,
              website: place.websiteUri,
              sourceType: "OpenStreetMap",
              runRegistry: false,
            });
            if (outcome === "added") osmAdded++;
            record(cellOf(entry), outcome);
          }
        } catch (e: any) {
          osmError = e?.message || String(e);
          console.warn("[CrawlerAgent] fill Overpass entry failed", entry.categoryId, e);
        }
        osmPosition = (osmPosition + 1) % osmThin.length;
        await this.saveCursor(osmKey, osmPosition, osmAdded, osmError);
      }
    }

    await saveCursor();

    return {
      thinCells,
      scanned: tally.scanned,
      added: tally.added,
      updated: tally.updated,
      duplicateReviewQueued: tally.duplicateReview,
      placesAllowance,
      placesCalls: tally.placesCalls,
      warnings,
      placesCallsLeftThisMonth: await this.placesCallsLeft(),
      refreshedCategory,
    };
  }

  /**
   * Phone enrichment (daily, after the fill run): rows imported without a
   * phone (route lists, registries, OpenStreetMap) are looked up on Google
   * Places by name + city. A result is used only when its name matches at the
   * duplicate threshold and its address names the same city; only empty
   * fields are filled. Each row is tried once (phone_lookup_at).
   */
  public async runPhoneEnrichBatch(): Promise<{ checked: number; filled: number; placesCalls: number }> {
    const out = { checked: 0, filled: 0, placesCalls: 0 };
    if (!this.env?.GOOGLE_PLACES_API_KEY) return out;
    try {
      await this.d1.prepare(`ALTER TABLE local_businesses ADD COLUMN phone_lookup_at TEXT`).run();
    } catch {
      /* column already exists */
    }
    const perDay = Number(this.env?.PHONE_ENRICH_PER_DAY) || DEFAULT_PHONE_ENRICH_PER_DAY;
    const allowance = placesRunAllowance({ remaining: await this.placesCallsLeft(), nominal: perDay });
    if (!allowance) return out;
    const { results } = await this.d1.prepare(`
      SELECT id, business_name, city, address FROM local_businesses
      WHERE COALESCE(is_active, 1) = 1 AND COALESCE(phone, '') = '' AND phone_lookup_at IS NULL
        AND COALESCE(business_name, '') <> '' AND COALESCE(city, '') <> ''
      ORDER BY created_at ASC LIMIT ?
    `).bind(allowance).all<{ id: string; business_name: string; city: string; address: string | null }>();
    for (const row of results ?? []) {
      if (!(await this.takePlacesCall())) break;
      out.placesCalls++;
      out.checked++;
      let match: Awaited<ReturnType<typeof lookupPlaceByName>>[number] | undefined;
      try {
        const candidates = await lookupPlaceByName(this.env!, row.business_name, row.city);
        match = candidates.find(
          (c) =>
            Boolean(c.internationalPhoneNumber) &&
            (c.formattedAddress ?? "").includes(row.city) &&
            fuzzyBusinessSimilarity({ name: row.business_name }, { name: c.name }) >= FUZZY_DUPLICATE_THRESHOLD,
        );
      } catch (e) {
        console.warn("[CrawlerAgent] phone lookup failed", row.id, e);
      }
      if (match) {
        await this.d1.prepare(`
          UPDATE local_businesses SET
            phone = CASE WHEN COALESCE(phone, '') = '' THEN ? ELSE phone END,
            phone_norm = CASE WHEN COALESCE(phone_norm, '') = '' THEN ? ELSE phone_norm END,
            website = CASE WHEN COALESCE(website, '') = '' THEN ? ELSE website END,
            address = CASE WHEN COALESCE(address, '') = '' THEN ? ELSE address END,
            phone_lookup_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(match.internationalPhoneNumber, normalizePhone(match.internationalPhoneNumber) || null, match.websiteUri ?? null, match.formattedAddress ?? null, row.id).run();
        out.filled++;
      } else {
        await this.d1.prepare(`UPDATE local_businesses SET phone_lookup_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(row.id).run();
      }
    }
    return out;
  }

  /**
   * Weekly clean-up: inside each category, rows sharing a ח.פ or phone are one
   * business. Keeps the best row (verified, quality, most fields, oldest),
   * copies any details only the others had, and deactivates the rest
   * (is_active = 0, reversible). Rows in different categories are left alone.
   */
  public async runDedupPass(): Promise<DedupPassResult> {
    await this.ensureDedupSchema();
    await this.d1.prepare(`
      UPDATE local_businesses SET phone_norm = CASE
        WHEN REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '(', ''), ')', ''), '+', '') LIKE '972%'
          THEN '0' || SUBSTR(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '(', ''), ')', ''), '+', ''), 4)
        ELSE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '(', ''), ')', ''), '+', '')
      END
      WHERE COALESCE(phone, '') <> '' AND COALESCE(phone_norm, '') = ''
    `).run();

    const { results } = await this.d1.prepare(`
      SELECT id, category, company_id, phone_norm, is_verified, quality_score, created_at,
        (CASE WHEN COALESCE(phone, '') <> '' THEN 1 ELSE 0 END + CASE WHEN COALESCE(address, '') <> '' THEN 1 ELSE 0 END
         + CASE WHEN COALESCE(website, '') <> '' THEN 1 ELSE 0 END + CASE WHEN COALESCE(email, '') <> '' THEN 1 ELSE 0 END) AS filled
      FROM local_businesses
      WHERE COALESCE(is_active, 1) = 1
        AND (COALESCE(company_id, '') <> '' OR LENGTH(COALESCE(phone_norm, '')) >= 9)
    `).all<{ id: string; category: string; company_id: string | null; phone_norm: string | null; is_verified: number; quality_score: number; created_at: string; filled: number }>();

    const groups = groupDuplicates(results ?? []);
    let deactivated = 0;
    for (const group of groups) {
      const [keeper, ...rest] = group;
      for (const dup of rest) {
        await this.d1.batch([
          this.d1.prepare(`
            UPDATE local_businesses SET
              phone = CASE WHEN COALESCE(phone, '') = '' THEN (SELECT phone FROM local_businesses WHERE id = ?1) ELSE phone END,
              address = CASE WHEN COALESCE(address, '') = '' THEN (SELECT address FROM local_businesses WHERE id = ?1) ELSE address END,
              website = CASE WHEN COALESCE(website, '') = '' THEN (SELECT website FROM local_businesses WHERE id = ?1) ELSE website END,
              email = CASE WHEN COALESCE(email, '') = '' THEN (SELECT email FROM local_businesses WHERE id = ?1) ELSE email END,
              company_id = CASE WHEN COALESCE(company_id, '') = '' THEN (SELECT company_id FROM local_businesses WHERE id = ?1) ELSE company_id END
            WHERE id = ?2
          `).bind(dup.id, keeper.id),
          this.d1.prepare(`UPDATE local_businesses SET is_active = 0 WHERE id = ?`).bind(dup.id),
        ]);
        deactivated++;
      }
    }
    return { groups: groups.length, deactivated };
  }

  /**
   * Merges pending duplicate candidates in business_duplicate_review into their matched businesses.
   * Copies non-empty phone, address, website, email into the existing row and marks candidates as MERGED.
   */
  public async mergePendingDuplicates(): Promise<{ checked: number; merged: number }> {
    await this.ensureDedupSchema();
    const { results } = await this.d1.prepare(`
      SELECT id, candidate_name, candidate_city, matched_business_id, candidate_json
      FROM business_duplicate_review
      WHERE status = 'PENDING_DUPLICATE_REVIEW'
    `).all<{ id: string; candidate_name: string; candidate_city: string; matched_business_id: string; candidate_json: string }>();

    let merged = 0;
    for (const row of results ?? []) {
      try {
        const cand = JSON.parse(row.candidate_json || "{}");
        if (row.matched_business_id) {
          const phone = String(cand.phone || "").trim();
          const norm = phone ? normalizePhone(phone) : "";
          const address = String(cand.address || "").trim();
          const website = String(cand.website || "").trim();
          const email = String(cand.email || "").trim();

          await this.d1.prepare(`
            UPDATE local_businesses SET
              phone = CASE WHEN COALESCE(phone, '') = '' AND ?1 != '' THEN ?1 ELSE phone END,
              phone_norm = CASE WHEN COALESCE(phone_norm, '') = '' AND ?2 != '' THEN ?2 ELSE phone_norm END,
              address = CASE WHEN COALESCE(address, '') = '' AND ?3 != '' THEN ?3 ELSE address END,
              website = CASE WHEN COALESCE(website, '') = '' AND ?4 != '' THEN ?4 ELSE website END,
              email = CASE WHEN COALESCE(email, '') = '' AND ?5 != '' THEN ?5 ELSE email END
            WHERE id = ?6
          `).bind(phone, norm, address, website, email, row.matched_business_id).run();
        }
        await this.d1.prepare(`
          UPDATE business_duplicate_review SET status = 'MERGED', reviewed_at = CURRENT_TIMESTAMP WHERE id = ?
        `).bind(row.id).run();
        merged++;
      } catch (err) {
        console.warn("[CrawlerAgent] merge duplicate candidate failed:", row.id, err);
      }
    }
    return { checked: (results ?? []).length, merged };
  }

  private async queueDuplicateReview(
    row: { name: string; city: string; region: string; category: string; phone?: string; address?: string; website?: string; sourceType: string },
    matchedId: string,
    score: number,
  ): Promise<boolean> {
    const res = await this.d1.prepare(`
      INSERT INTO business_duplicate_review (
        id, candidate_name, candidate_city, region, category, candidate_json, matched_business_id, similarity, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_DUPLICATE_REVIEW', CURRENT_TIMESTAMP)
      ON CONFLICT(candidate_name, candidate_city, matched_business_id) DO NOTHING
    `).bind(
      crypto.randomUUID(),
      row.name,
      row.city,
      row.region,
      row.category,
      JSON.stringify(row),
      matchedId,
      Math.round(score * 1000) / 1000,
    ).run();
    return Number(res?.meta?.changes ?? 1) > 0;
  }

  public async getLatestRunStatus(): Promise<CrawlerRunResult> {
    try {
      const lastLog = await this.d1.prepare(`
        SELECT id, created_at, error_details FROM notifications_log
        WHERE notification_type = 'CRAWLER_RUN'
        ORDER BY created_at DESC LIMIT 1
      `).first<{ id: string; created_at: string; error_details: string }>();

      if (lastLog) {
        return {
          runId: lastLog.id,
          timestamp: lastLog.created_at,
          category: "all",
          scannedRecords: 0,
          addedRecords: 0,
          updatedRecords: 0,
          unchangedRecords: 0,
          statusMessage: lastLog.error_details || "בוצעה בדיקה: אין רשומות חדשות, הכל מעודכן.",
        };
      }
    } catch (e) {
      // Fallback
    }

    return {
      runId: "CRAWL-INIT",
      timestamp: new Date().toISOString(),
      category: "all",
      scannedRecords: 0,
      addedRecords: 0,
      updatedRecords: 0,
      unchangedRecords: 0,
      statusMessage: "בוצעה בדיקה: אין רשומות חדשות, הכל מעודכן.",
    };
  }
}

