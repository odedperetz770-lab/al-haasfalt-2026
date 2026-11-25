/**
 * Server-side rules that decide WHAT is being paid for, so the browser cannot pick a
 * cheaper product, a different quantity or an image it did not order (19.11.2026).
 * The amount itself always comes from the catalog (service-prices.ts), never from the client.
 */
import { DATABASE_ALL_CATEGORIES } from "./database-access.ts";

/** Price-list version written into every new order's custom_id (position 6). */
export const PRICE_LIST_VERSION = "p20261119";

/*
 * Orders created before this price list carry no version. They are NOT assumed to have any price:
 * capture checks a stored quote (checkout-quotes.ts) or sends the order to manual review.
 */

/**
 * Multi-category purchase in the B2B database (35 ₪ per category). OFF until Oded decides the
 * time unit (today: DATABASE_ACCESS_DAYS = 30 days from activation, not a calendar month and
 * not renewing). While off, exactly one category is sold, as before.
 */
export const DATABASE_MULTI_CATEGORY_LIVE = false;

/** Upper bound so the list fits PayPal's custom_id (127 chars). */
export const DATABASE_MAX_CATEGORIES = 6;

/** "כל מסמך ומסמך" price id for a doc_document request, from what was ordered (stored server-side). */
export function docPriceIdForPayload(payload: Record<string, unknown> | null | undefined): string {
  const kind = String(payload?.docKind ?? "");
  if (kind === "article") {
    const values = (payload?.values ?? {}) as Record<string, unknown>;
    // sanitizeArticleInput (documents-articles.ts) stores exactly "image" or "none" at creation.
    return values.withImage === "image" ? "doc_article_image" : "doc_article";
  }
  if (kind === "proofread") return "doc_proofread";
  return "doc_document";
}

export type CategoryParse = { ok: true; categories: string[] } | { ok: false; error: string };

/**
 * The categories a database buyer chose: comma list, each a known category id, no "all",
 * no duplicates. More than one only while DATABASE_MULTI_CATEGORY_LIVE.
 */
export function parseDatabaseCategories(raw: unknown, known: ReadonlySet<string>, multiLive = DATABASE_MULTI_CATEGORY_LIVE): CategoryParse {
  const text = typeof raw === "string" ? raw : "";
  const parts = text.split(",").map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return { ok: false, error: "נא לבחור קטגוריה." };
  const seen = new Set<string>();
  for (const p of parts) {
    if (!/^[a-z0-9_]{2,40}$/.test(p) || p === DATABASE_ALL_CATEGORIES || !known.has(p)) return { ok: false, error: "קטגוריה לא מוכרת." };
    seen.add(p);
  }
  const categories = [...seen];
  if (categories.length > 1 && !multiLive) return { ok: false, error: "בחירה של כמה קטגוריות עדיין לא פתוחה. בחרו קטגוריה אחת." };
  if (categories.length > DATABASE_MAX_CATEGORIES) return { ok: false, error: `אפשר לבחור עד ${DATABASE_MAX_CATEGORIES} קטגוריות בהזמנה אחת.` };
  return { ok: true, categories };
}
