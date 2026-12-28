import type { D1Database } from "@cloudflare/workers-types";
import { PRICE_LIST_EFFECTIVE, PRICES } from "../config/prices";

/**
 * The 5 ₪ trial flat price is retired (Oded, 19.11.2026). Neither the LAUNCH_TEST_PRICE_ILS
 * env var nor the admin flat switch (price_settings) can bring it back while this is true;
 * every service is charged its own price. The env var and the stored switch can be removed
 * later (session-2 package, "future steps"), but nothing depends on removing them.
 */
export const FLAT_PRICE_RETIRED = true;

/** Default list prices (ILS, VAT included). Admin overrides live in D1. */
export interface PricedService {
  serviceId: string;
  labelHe: string;
  amountIls: number;
  /** While a flat price is on, this service is charged the flat price (false = keeps its own price). */
  followsFlat?: boolean;
}

/** Where the flat price comes from: admin switch (D1) wins over the LAUNCH_TEST_PRICE_ILS env var. */
export interface FlatPriceState {
  amount: number | null;
  source: "admin" | "env" | "none";
}

export const DEFAULT_SERVICE_PRICES: readonly PricedService[] = [
  { serviceId: "cv_polish", labelHe: "קורות חיים למכירות שטח", amountIls: PRICES.cv_polish },
  { serviceId: "cv_executive", labelHe: "קורות חיים לבכירים", amountIls: PRICES.cv_executive },
  { serviceId: "cv_custom", labelHe: "קורות חיים מותאמים למשרה", amountIls: PRICES.cv_custom },
  { serviceId: "cv_custom_bilingual", labelHe: "קורות חיים מותאמים למשרה — עברית + English", amountIls: PRICES.cv_custom_bilingual },
  { serviceId: "cv_interview_pack", labelHe: "ערכת הכנה לראיון + הודעת פנייה למגייס", amountIls: PRICES.cv_interview_pack },
  { serviceId: "interview_prep", labelHe: "הכנה לראיון", amountIls: PRICES.interview_prep },
  { serviceId: "right_timing", labelHe: "בצומת החלטות", amountIls: PRICES.right_timing },
  { serviceId: "before_you_sign", labelHe: "לפני שחותמים", amountIls: PRICES.before_you_sign },
  { serviceId: "candidate_screening", labelHe: "סינון מועמדים (למועמד)", amountIls: PRICES.candidate_screening },
  { serviceId: "database_access", labelHe: "מאגר B2B לאזור", amountIls: PRICES.database_access },
  { serviceId: "match_candidate", labelHe: "MATCH — מחפש עבודה", amountIls: PRICES.match_candidate },
  { serviceId: "match_employer", labelHe: "MATCH — מעסיק (חשבונית)", amountIls: PRICES.match_employer },
  { serviceId: "driver_shield", labelHe: "מגן נהג", amountIls: PRICES.driver_shield },
  { serviceId: "goready", labelHe: "מגיעים מוכנים", amountIls: PRICES.goready },
  { serviceId: "small_claim_filing", labelHe: "הגשת תביעה קטנה", amountIls: PRICES.small_claim_filing },
  { serviceId: "statement_of_defense", labelHe: "כתב הגנה בתביעה קטנה", amountIls: PRICES.statement_of_defense },
  { serviceId: "demand_letter_response", labelHe: "מענה למכתב התראה", amountIls: PRICES.demand_letter_response },
  { serviceId: "employer_claim", labelHe: "תביעה נגד מעסיק", amountIls: PRICES.employer_claim },
  { serviceId: "worsened_terms", labelHe: "הרעת תנאים — מכתב דרישה", amountIls: PRICES.worsened_terms },
  { serviceId: "deposit_recovery", labelHe: "השבת פיקדון — מכתב דרישה", amountIls: PRICES.deposit_recovery },
  { serviceId: "deal_cancellation", labelHe: "ביטול עסקה — הודעת ביטול ודרישת החזר", amountIls: PRICES.deal_cancellation },
  { serviceId: "legal_tech_case", labelHe: "מחולל מסמכים דיגיטלי — עריכת מסמך", amountIls: PRICES.legal_tech_case },
  { serviceId: "doc_document", labelHe: "כל מכתב ומכתב", amountIls: PRICES.doc_document },
  { serviceId: "doc_agreement", labelHe: "כל הסכם והסכם", amountIls: PRICES.doc_agreement },
  { serviceId: "doc_article", labelHe: "מאמר לבלוג (בסיסי, בלי תמונה)", amountIls: PRICES.doc_article },
  { serviceId: "doc_article_image", labelHe: "מאמר לבלוג (בסיסי, עם תמונה)", amountIls: PRICES.doc_article_image },
  { serviceId: "doc_article_short", labelHe: "מאמר לבלוג (בסיסי)", amountIls: PRICES.doc_article_short },
  { serviceId: "doc_article_short_image", labelHe: "מאמר לבלוג (בסיסי + תמונה)", amountIls: PRICES.doc_article_short_image },
  { serviceId: "doc_article_medium", labelHe: "מאמר לבלוג (ארוך יותר)", amountIls: PRICES.doc_article_medium },
  { serviceId: "doc_article_medium_image", labelHe: "מאמר לבלוג (ארוך יותר + תמונה)", amountIls: PRICES.doc_article_medium_image },
  { serviceId: "doc_article_long", labelHe: "מאמר לבלוג (הכי ארוך)", amountIls: PRICES.doc_article_long },
  { serviceId: "doc_article_long_image", labelHe: "מאמר לבלוג (הכי ארוך + תמונה)", amountIls: PRICES.doc_article_long_image },
  { serviceId: "doc_proofread", labelHe: "הגהה", amountIls: PRICES.doc_proofread },
  { serviceId: "evidence_transcript", labelHe: "תמליל הקלטה כנספח", amountIls: PRICES.evidence_transcript },
  { serviceId: "flight_compensation", labelHe: "פיצוי טיסה (חוק שירותי תעופה)", amountIls: PRICES.flight_compensation },
  { serviceId: "labor_wage_demand", labelHe: "דרישת תשלום שכר מולן וניכויים", amountIls: PRICES.labor_wage_demand },
  { serviceId: "labor_hearing_notice", labelHe: "זימון לשימוע", amountIls: PRICES.labor_hearing_notice },
  { serviceId: "labor_resignation_standard", labelHe: "הודעת התפטרות", amountIls: PRICES.labor_resignation_standard },
  { serviceId: "labor_resignation_special", labelHe: "התפטרות בנסיבות מיוחדות", amountIls: PRICES.labor_resignation_special },
  { serviceId: "labor_resignation_section_11a", labelHe: "התפטרות בדין מפוטר (סעיף 11(א))", amountIls: PRICES.labor_resignation_section_11a },
  { serviceId: "labor_terms_of_employment", labelHe: "הודעה לעובד על תנאי עבודה", amountIls: PRICES.labor_terms_of_employment },
  { serviceId: "contract_check", labelHe: "בדיקת חוזה", amountIls: PRICES.contract_check },
  { serviceId: "whatsapp_assistant", labelHe: "עוזר השטח בווטסאפ (מנוי חודשי)", amountIls: PRICES.whatsapp_assistant },
];

/** If D1 still holds previous list prices, use the current defaults. */
function migrateStaleStoredAmount(serviceId: string, stored: number, fallback: number): number {
  if (serviceId === "cv_polish" && stored === 99) return fallback;
  if (serviceId === "match_candidate" && stored === 15) return fallback;
  if (serviceId === "match_employer" && stored === 25) return fallback;
  if (serviceId === "candidate_screening" && stored === 399) return fallback;
  return stored;
}

export function defaultAmountIls(serviceId: string): number | null {
  return DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === serviceId)?.amountIls ?? null;
}

export function serviceLabelHe(serviceId: string): string | null {
  return DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === serviceId)?.labelHe ?? null;
}

export function formatIls(amount: number): string {
  const rounded = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `${rounded} ₪`;
}

export async function ensureServicePricesTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS service_prices (
        service_id TEXT PRIMARY KEY,
        amount_ils REAL NOT NULL,
        label_he TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
    )
    .run();
  // Added later: existing tables get the column once; the error on a second run is expected.
  await db.prepare(`ALTER TABLE service_prices ADD COLUMN follow_flat INTEGER NOT NULL DEFAULT 1`).run().catch(() => null);
  await db
    .prepare(`CREATE TABLE IF NOT EXISTS price_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`)
    .run();
}

/**
 * Flat price in force now. The admin switch (/admin/prices) decides when it was ever used;
 * until then the LAUNCH_TEST_PRICE_ILS env var does, as before.
 */
export async function getFlatPrice(db: D1Database, env: { LAUNCH_TEST_PRICE_ILS?: string }): Promise<FlatPriceState> {
  if (FLAT_PRICE_RETIRED) return { amount: null, source: "none" };
  await ensureServicePricesTable(db);
  const { results } = await db
    .prepare(`SELECT key, value FROM price_settings WHERE key IN ('flat_mode', 'flat_amount')`)
    .all<{ key: string; value: string }>();
  const map = new Map((results ?? []).map((r) => [r.key, r.value]));
  const mode = map.get("flat_mode");
  if (mode === "off") return { amount: null, source: "admin" };
  if (mode === "on") {
    const amount = Number(map.get("flat_amount"));
    if (Number.isFinite(amount) && amount >= 1 && amount <= 20000) return { amount, source: "admin" };
  }
  const envAmount = launchTestPriceIls(env);
  return envAmount == null ? { amount: null, source: "none" } : { amount: envAmount, source: "env" };
}

export async function setFlatPrice(db: D1Database, on: boolean, amount: number): Promise<void> {
  if (on && FLAT_PRICE_RETIRED) throw new Error("מחיר אחיד בוטל (19.11.2026). כל שירות נגבה לפי המחיר שלו.");
  if (on && (!Number.isFinite(amount) || amount < 1 || amount > 20000)) throw new Error("מחיר אחיד לא תקין (1–20,000 ₪)");
  await ensureServicePricesTable(db);
  const now = new Date().toISOString();
  const put = (key: string, value: string) =>
    db
      .prepare(`INSERT INTO price_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
      .bind(key, value, now)
      .run();
  await put("flat_mode", on ? "on" : "off");
  if (on) await put("flat_amount", String(amount));
}

/**
 * LAUNCH_TEST_PRICE_ILS on the Worker (e.g. "5") charges every catalog
 * service that flat amount, VAT included: checkout, /api/prices (every
 * live price on the pages) and Net+30 employer orders alike.
 * Unset or invalid = real list prices. Remove the var to end the test.
 */
export function launchTestPriceIls(env: { LAUNCH_TEST_PRICE_ILS?: string }): number | null {
  if (FLAT_PRICE_RETIRED) return null;
  const raw = typeof env.LAUNCH_TEST_PRICE_ILS === "string" ? env.LAUNCH_TEST_PRICE_ILS.trim() : "";
  if (!raw) return null;
  const amount = Number(raw);
  return Number.isFinite(amount) && amount >= 1 && amount <= 20000 ? amount : null;
}

/** Prices as charged: with a flat price on, every service that follows it gets the flat amount. */
export async function listServicePrices(db: D1Database, testPriceIls: number | null = null): Promise<PricedService[]> {
  const list = await listStoredServicePrices(db);
  return testPriceIls == null ? list : list.map((s) => (s.followsFlat === false ? s : { ...s, amountIls: testPriceIls }));
}

/** The list prices stored in admin, without any flat price applied. */
export async function listListPrices(db: D1Database): Promise<PricedService[]> {
  return listStoredServicePrices(db);
}

async function listStoredServicePrices(db: D1Database): Promise<PricedService[]> {
  await ensureServicePricesTable(db);
  const { results } = await db
    .prepare(`SELECT service_id AS serviceId, amount_ils AS amountIls, label_he AS labelHe, follow_flat AS followFlat, updated_at AS updatedAt FROM service_prices`)
    .all<{ serviceId: string; amountIls: number; labelHe: string; followFlat: number | null; updatedAt: string | null }>();
  // An admin override saved before the current price list (PRICE_LIST_EFFECTIVE) is stale: the new
  // list wins. Overrides saved after it still win over the code (admin keeps the last word).
  const fresh = (results ?? []).filter((r) => (r.updatedAt ?? "") >= PRICE_LIST_EFFECTIVE);
  const byId = new Map(fresh.map((r) => [r.serviceId, r]));
  return DEFAULT_SERVICE_PRICES.map((def) => {
    const row = byId.get(def.serviceId);
    if (!row) return { ...def, followsFlat: true };
    const amount = Number(row.amountIls);
    return {
      serviceId: def.serviceId,
      labelHe: row.labelHe || def.labelHe,
      followsFlat: row.followFlat !== 0,
      amountIls:
        Number.isFinite(amount) && amount > 0
          ? migrateStaleStoredAmount(def.serviceId, amount, def.amountIls)
          : def.amountIls,
    };
  });
}

export async function getServicePriceIls(
  db: D1Database,
  serviceId: string,
  testPriceIls: number | null = null,
): Promise<number | null> {
  const all = await listServicePrices(db, testPriceIls);
  return all.find((s) => s.serviceId === serviceId)?.amountIls ?? defaultAmountIls(serviceId);
}

export async function upsertServicePrice(db: D1Database, serviceId: string, amountIls: number, followsFlat = true): Promise<void> {
  const def = DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === serviceId);
  if (!def) throw new Error("unknown service");
  if (!Number.isFinite(amountIls) || amountIls < 1 || amountIls > 20000) {
    throw new Error("invalid amount");
  }
  await ensureServicePricesTable(db);
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO service_prices (service_id, amount_ils, label_he, updated_at, follow_flat)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(service_id) DO UPDATE SET amount_ils = excluded.amount_ils, updated_at = excluded.updated_at, follow_flat = excluded.follow_flat`,
    )
    .bind(serviceId, amountIls, def.labelHe, now, followsFlat ? 1 : 0)
    .run();
}
