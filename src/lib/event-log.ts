// Generic, service-agnostic event log - Phase 1A Reliability Core. Not
// scoped to cv_polish or any single service; see migrations/0003_event_log.sql.
// Deliberately minimal: enough to answer "what happened, when, on which
// request/service, triggered by whom" for the handlers wired in this phase.
// Logging is always best-effort - a write failure here must never break the
// actual business operation it's describing, so it's swallowed internally.

export type ActorType = "client" | "admin" | "system";

export interface EventLogRow {
  id: string;
  request_id: string | null;
  customer_id: string | null;
  service_type: string | null;
  event_type: string;
  actor_type: ActorType;
  actor_id: string | null;
  metadata_json: string | null;
  created_at: string;
}

export async function logEvent(
  db: D1Database,
  args: {
    requestId?: string | null;
    customerId?: string | null;
    serviceType?: string | null;
    eventType: string;
    actorType: ActorType;
    actorId?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO event_log (id, request_id, customer_id, service_type, event_type, actor_type, actor_id, metadata_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        args.requestId ?? null,
        args.customerId ?? null,
        args.serviceType ?? null,
        args.eventType,
        args.actorType,
        args.actorId ?? null,
        args.metadata ? JSON.stringify(args.metadata) : null,
        new Date().toISOString(),
      )
      .run();
  } catch (e) {
    // Event logging is instrumentation, not core functionality - it must
    // never be the reason a real request fails.
    console.error("event_log write failed", args.eventType, e);
  }
}

export async function listEventsForRequest(db: D1Database, requestId: string, limit = 40): Promise<EventLogRow[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, request_id, customer_id, service_type, event_type, actor_type, actor_id, metadata_json, created_at
         FROM event_log WHERE request_id = ? ORDER BY created_at DESC LIMIT ?`,
      )
      .bind(requestId, limit)
      .all<EventLogRow>();
    return results ?? [];
  } catch (e) {
    console.error("event_log list failed", requestId, e);
    return [];
  }
}
