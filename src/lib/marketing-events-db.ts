// D1 access + validation for the marketing_events table (Phase 3A.2 -
// Marketing Event Ingestion). Deliberately separate from event-log.ts and
// cv-polish-db.ts - this table has no FK to service_requests/customers and
// must never accumulate PII. Every field accepted here is strictly
// allow-listed; anything else present on an incoming event object (a name,
// email, phone, free-form text, or any other field) is simply never read,
// so it can never reach D1 regardless of what a client sends.

// FORM_STEP / PAID measure where clients drop off in a service flow (path carries "#step-N"); still no PII.
export const VALID_EVENT_TYPES = ["PAGE_VIEW", "SERVICE_VIEW", "FORM_STARTED", "FORM_STEP", "PAID"] as const;
export type MarketingEventType = (typeof VALID_EVENT_TYPES)[number];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Same truncation length used client-side in marketing-attribution.ts -
// duplicated rather than shared across the client/server boundary (matches
// this project's existing convention, e.g. MAX_FILE_BYTES-style constants
// already exist independently on both sides of the CV Polish/Interview Prep
// forms). Server-side truncation here is authoritative; client-side
// truncation is never trusted.
const MAX_FIELD_LEN = 200;

// Batch-protection limits, independent of the existing form rate limiter
// (see isMarketingRateLimited() in worker.ts). Conservative for an
// analytics-only endpoint: MAX_EVENTS_PER_BATCH matches the client's own
// buffer cap (MAX_BUFFERED_EVENTS in marketing-attribution.ts), and
// MAX_BODY_BYTES comfortably covers 50 small JSON event objects with
// headroom, while still bounding a crafted oversized request.
export const MAX_EVENTS_PER_BATCH = 50;
export const MAX_BODY_BYTES = 50_000;

export interface ValidatedMarketingEvent {
  visitor_id: string;
  session_id: string;
  event_type: MarketingEventType;
  path: string;
  service: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  referrer: string | null;
  created_at: string;
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && !Number.isNaN(Date.parse(value));
}

/** Strips control characters (incl. CR/LF) and truncates - same convention as sanitizeHeaderField() in worker.ts, reapplied independently here since client-side truncation is never trusted. Returns null for anything that isn't a non-empty string. */
function cleanRequired(value: unknown, maxLen = MAX_FIELD_LEN): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\r\n\x00-\x1f]/g, "").trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

/** Same cleaning as cleanRequired(), but an absent/invalid value becomes null rather than a rejection - used for the optional UTM/referrer/service fields. */
function cleanOptional(value: unknown, maxLen = MAX_FIELD_LEN): string | null {
  if (value == null) return null;
  return cleanRequired(value, maxLen);
}

/**
 * Validates one raw event object against a strict allow-list of exactly the
 * fields the marketing_events schema has - visitor_id, session_id,
 * event_type, path, service, utm_source, utm_medium, utm_campaign,
 * utm_content, utm_term, referrer, created_at. Only these keys are ever
 * read from the input; nothing else on the object is inspected, copied, or
 * stored, so a client sending extra fields (name, email, phone, CV text,
 * anything) has no way to get them into D1. Returns null - never a
 * partially-filled record - for anything that fails validation, so the
 * caller can drop it rather than insert malformed/arbitrary data.
 */
export function validateMarketingEvent(raw: unknown): ValidatedMarketingEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  if (!isUuid(r.visitorId)) return null;
  if (!isUuid(r.sessionId)) return null;
  if (typeof r.eventType !== "string" || !(VALID_EVENT_TYPES as readonly string[]).includes(r.eventType)) return null;
  const path = cleanRequired(r.path);
  if (!path) return null;
  if (!isValidTimestamp(r.createdAt)) return null;

  return {
    visitor_id: r.visitorId as string,
    session_id: r.sessionId as string,
    event_type: r.eventType as MarketingEventType,
    path,
    service: cleanOptional(r.service),
    utm_source: cleanOptional(r.utmSource),
    utm_medium: cleanOptional(r.utmMedium),
    utm_campaign: cleanOptional(r.utmCampaign),
    utm_content: cleanOptional(r.utmContent),
    utm_term: cleanOptional(r.utmTerm),
    referrer: cleanOptional(r.referrer),
    created_at: r.createdAt as string,
  };
}

/** Parameterized batch insert into marketing_events (migration 0004) - no existing table is touched. Runs as a single D1 batch (implicit transaction); callers should only pass already-validated events. */
export async function insertMarketingEvents(db: D1Database, events: ValidatedMarketingEvent[]): Promise<number> {
  if (events.length === 0) return 0;
  const statements = events.map((e) =>
    db
      .prepare(
        `INSERT INTO marketing_events (id, visitor_id, session_id, event_type, path, service, utm_source, utm_medium, utm_campaign, utm_content, utm_term, referrer, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        e.visitor_id,
        e.session_id,
        e.event_type,
        e.path,
        e.service,
        e.utm_source,
        e.utm_medium,
        e.utm_campaign,
        e.utm_content,
        e.utm_term,
        e.referrer,
        e.created_at,
      ),
  );
  await db.batch(statements);
  return events.length;
}
