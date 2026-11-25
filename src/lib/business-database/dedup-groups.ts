/** Pure helpers for category-scoped duplicate detection (used by DatabaseCrawlerAgent). */

/** Digits only, +972/972 -> 0. Same rule as migration 0052's phone_norm. */
export function normalizePhone(phone?: string | null): string {
  let d = (phone || "").replace(/\D/g, "");
  if (d.startsWith("972")) d = "0" + d.slice(3);
  return d.length >= 9 ? d : "";
}

export interface DedupRow {
  id: string;
  category: string;
  company_id: string | null;
  phone_norm: string | null;
  is_verified: number;
  quality_score: number;
  created_at: string;
  filled: number;
}

/**
 * Groups rows that are the same business inside one category (shared ח.פ or
 * phone, transitively). Each group comes back best row first.
 */
export function groupDuplicates(rows: DedupRow[]): DedupRow[][] {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(x, r);
    return r;
  };
  const union = (a: string, b: string) => parent.set(find(a), find(b));
  const firstByKey = new Map<string, string>();
  for (const row of rows) {
    parent.set(row.id, row.id);
    const keys = [
      row.company_id ? `c|${row.category}|${row.company_id}` : "",
      (row.phone_norm || "").length >= 9 ? `p|${row.category}|${row.phone_norm}` : "",
    ].filter(Boolean);
    for (const key of keys) {
      const seen = firstByKey.get(key);
      if (seen) union(row.id, seen);
      else firstByKey.set(key, row.id);
    }
  }
  const groups = new Map<string, DedupRow[]>();
  for (const row of rows) {
    const root = find(row.id);
    groups.set(root, [...(groups.get(root) ?? []), row]);
  }
  const better = (a: DedupRow, b: DedupRow) =>
    b.is_verified - a.is_verified ||
    b.quality_score - a.quality_score ||
    b.filled - a.filled ||
    String(a.created_at).localeCompare(String(b.created_at));
  return [...groups.values()].filter((g) => g.length > 1).map((g) => g.sort(better));
}
