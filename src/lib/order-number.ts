import type { D1Database } from "@cloudflare/workers-types";

/**
 * Customer-facing order number: "AS-" + 6 random digits (e.g. AS-482915).
 * Random, not sequential, so it reveals nothing about volume. Unique through a
 * partial unique index on service_requests.order_no / lt_cases.order_no
 * (added directly in D1 on 1.10.2026). The long internal id never changes and
 * stays internal.
 */
export function generateOrderNo(): string {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return `AS-${100000 + (n[0] % 900000)}`;
}

export function isOrderNo(value: string): boolean {
  return /^AS-\d{6}$/.test(value);
}

type Table = "service_requests" | "lt_cases";

/** Returns the row's order number, assigning one (collision-safe) if it has none. */
export async function ensureOrderNo(db: D1Database, id: string, table: Table = "service_requests"): Promise<string | null> {
  try {
    const row = await db.prepare(`SELECT order_no FROM ${table} WHERE id = ?`).bind(id).first<{ order_no: string | null }>();
    if (!row) return null;
    if (row.order_no) return row.order_no;
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateOrderNo();
      try {
        const res = await db.prepare(`UPDATE ${table} SET order_no = ? WHERE id = ? AND order_no IS NULL`).bind(candidate, id).run();
        if ((res.meta?.changes ?? 0) > 0) return candidate;
        // Someone else assigned it meanwhile: read theirs.
        const again = await db.prepare(`SELECT order_no FROM ${table} WHERE id = ?`).bind(id).first<{ order_no: string | null }>();
        if (again?.order_no) return again.order_no;
      } catch (e) {
        if (!/UNIQUE/i.test(String(e))) throw e; // collision: try another number
      }
    }
  } catch (e) {
    console.warn("[order-no] could not assign", table, id, e);
  }
  return null;
}
