import type { BusinessData } from "./database-builder";

/**
 * Rows for the public /database/ preview (filters + teaser cards). Only what those cards show:
 * no contact names, emails or notes; a phone only on the first three open preview rows.
 */
export function publicDatabaseRows(all: readonly BusinessData[]): Record<string, unknown>[] {
  return all.map((biz, idx) => {
    const row: Record<string, unknown> = {
      id: biz.id, name: biz.name, category: biz.category, subcategory: biz.subcategory,
      territory: biz.territory, city: biz.city,
    };
    if (biz.address) row.address = biz.address;
    if (biz.website) row.website = biz.website;
    if (idx < 3 && biz.phone) row.phone = biz.phone;
    return row;
  });
}
