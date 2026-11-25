// D1 query helpers for "הזמן המתאים" (Right Timing). Same conventions as
// contract-generation-db.ts.

function nowIso(): string {
  return new Date().toISOString();
}

export interface RightTimingRequestRow {
  id: string;
  service_request_id: string;
  customer_id: string | null;
  customer_full_name: string;
  mother_full_name: string | null;
  gregorian_dob: string;
  hebrew_day: string | null;
  hebrew_month: string | null;
  hebrew_year: string | null;
  birth_time: string | null;
  birth_city_id: string | null;
  birth_lat: number | null;
  birth_lon: number | null;
  dilemma_context: string;
  contact_email: string | null;
  contact_phone: string;
  computed_output_json: string;
  status: "AWAITING_PAYMENT" | "PAID" | "DELIVERED";
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function createRightTimingRequest(
  db: D1Database,
  args: {
    serviceRequestId: string;
    customerId?: string | null;
    customerFullName: string;
    gregorianDob: string;
    birthTime: string;
    birthCityId: string;
    birthLat: number;
    birthLon: number;
    dilemmaContext: string;
    contactEmail?: string;
    contactPhone: string;
    computedOutputJson: string;
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      // mother_full_name is a legacy NOT NULL column from the Kabbalah-era
      // schema (migration 0016) - unused by the real astrology engine, but
      // still constrained, so it gets an empty string rather than a schema
      // rewrite (SQLite can't drop a NOT NULL constraint in place anyway).
      `INSERT INTO right_timing_requests (
        id, service_request_id, customer_id, customer_full_name, mother_full_name, gregorian_dob,
        birth_time, birth_city_id, birth_lat, birth_lon, dilemma_context, contact_email, contact_phone,
        computed_output_json, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', ?, ?)`,
    )
    .bind(
      id, args.serviceRequestId, args.customerId ?? null, args.customerFullName, args.gregorianDob,
      args.birthTime, args.birthCityId, args.birthLat, args.birthLon, args.dilemmaContext,
      args.contactEmail ?? null, args.contactPhone, args.computedOutputJson, ts, ts,
    )
    .run();
  return id;
}

export async function getRightTimingRequest(db: D1Database, id: string): Promise<RightTimingRequestRow | null> {
  const row = await db.prepare(`SELECT * FROM right_timing_requests WHERE id = ?`).bind(id).first<RightTimingRequestRow>();
  return row ?? null;
}

export async function getRightTimingByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<RightTimingRequestRow | null> {
  const row = await db
    .prepare(`SELECT * FROM right_timing_requests WHERE service_request_id = ?`)
    .bind(serviceRequestId)
    .first<RightTimingRequestRow>();
  return row ?? null;
}

export async function markRightTimingPaid(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE right_timing_requests SET status = 'PAID', paid_at = ?, updated_at = ? WHERE id = ?`).bind(nowIso(), nowIso(), id).run();
}

export async function markRightTimingDelivered(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE right_timing_requests SET status = 'DELIVERED', updated_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}
