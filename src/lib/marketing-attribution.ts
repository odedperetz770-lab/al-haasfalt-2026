// Client-side visitor/session identification and first-party marketing
// attribution capture - Phase 3A.1, extended in Phase 3A.2 with server
// ingestion. Entirely separate from the operational event_log (see
// event-log.ts, untouched) and from any lead/customer identity - this
// stores only a random, meaningless token per visitor/session plus
// already-public URL data (UTM params, referrer). No name, email, phone,
// IP address, or fingerprinting of any kind.
//
// Events are captured into a small, capped local buffer and flushed to
// POST /api/marketing-events (see handleMarketingEvents() in worker.ts) at
// normal page-lifecycle points - see flushMarketingEvents() below. No
// third-party analytics dependency; nothing leaves the browser except this
// one first-party request.

const VISITOR_KEY = "ah-visitor-id";
const SESSION_KEY = "ah-session-id";
const FIRST_TOUCH_KEY = "ah-first-touch";
const LAST_TOUCH_KEY = "ah-last-touch";
const EVENTS_KEY = "ah-marketing-events";
const MAX_BUFFERED_EVENTS = 50;
const MAX_FIELD_LEN = 200;
const INGEST_ENDPOINT = "/api/marketing-events";
// Same key the cookie banner writes ("accepted" | "dismissed"). Kept as a literal so this module has no import side effects.
const CONSENT_KEY = "al-haasfalt-cookie-consent";

/** Internal marketing tracking runs only after the visitor pressed "accept" in the cookie banner. */
export function hasTrackingConsent(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}

/** Removes every tracking key. Called when the visitor has not consented (e.g. dismissed, or stale data from before the gate). */
export function clearMarketingStorage(): void {
  try {
    for (const k of [VISITOR_KEY, FIRST_TOUCH_KEY, LAST_TOUCH_KEY, EVENTS_KEY]) localStorage.removeItem(k);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* best-effort */
  }
}

export type MarketingEventType = "PAGE_VIEW" | "SERVICE_VIEW" | "FORM_STARTED" | "FORM_STEP" | "PAID";

export interface TouchAttribution {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  referrer: string | null;
  landingPath: string;
  capturedAt: string;
}

export interface MarketingEvent {
  visitorId: string;
  sessionId: string;
  eventType: MarketingEventType;
  path: string;
  service: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  referrer: string | null;
  createdAt: string;
}

function truncate(value: string | null): string | null {
  if (!value) return null;
  return value.slice(0, MAX_FIELD_LEN);
}

function randomToken(): string {
  return crypto.randomUUID();
}

/** Storage access is always best-effort - private browsing, disabled storage, or quota errors must never break the page. */
function safeGet(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // best-effort only - a visitor with storage disabled just doesn't get attribution
  }
}

/** Long-lived per-browser identifier - random, no PII. Persists across sessions via localStorage. */
export function getOrCreateVisitorId(): string {
  const existing = safeGet(localStorage, VISITOR_KEY);
  if (existing) return existing;
  const id = randomToken();
  safeSet(localStorage, VISITOR_KEY, id);
  return id;
}

/** Per-tab-session identifier - random, no PII. sessionStorage clears naturally on tab close, which is exactly "session" semantics without needing separate timestamp/expiry logic. */
export function getOrCreateSessionId(): string {
  const existing = safeGet(sessionStorage, SESSION_KEY);
  if (existing) return existing;
  const id = randomToken();
  safeSet(sessionStorage, SESSION_KEY, id);
  return id;
}

function parseUtmFromUrl(): Pick<TouchAttribution, "utmSource" | "utmMedium" | "utmCampaign" | "utmContent" | "utmTerm"> {
  const params = new URLSearchParams(location.search);
  return {
    utmSource: truncate(params.get("utm_source")),
    utmMedium: truncate(params.get("utm_medium")),
    utmCampaign: truncate(params.get("utm_campaign")),
    utmContent: truncate(params.get("utm_content")),
    utmTerm: truncate(params.get("utm_term")),
  };
}

function isExternalReferrer(): boolean {
  if (!document.referrer) return false;
  try {
    return new URL(document.referrer).origin !== location.origin;
  } catch {
    return false;
  }
}

function hasNewMarketingSignal(utm: ReturnType<typeof parseUtmFromUrl>): boolean {
  return !!(utm.utmSource || utm.utmMedium || utm.utmCampaign || utm.utmContent || utm.utmTerm) || isExternalReferrer();
}

function currentTouch(utm: ReturnType<typeof parseUtmFromUrl>): TouchAttribution {
  return {
    ...utm,
    referrer: truncate(isExternalReferrer() ? document.referrer : null),
    landingPath: truncate(location.pathname) ?? location.pathname,
    capturedAt: new Date().toISOString(),
  };
}

/**
 * Captures first-touch (write-once, ever) and last-touch (overwritten only
 * when a new marketing signal - a UTM param or an external referrer - is
 * actually present on this page load) attribution. Pure internal navigation
 * (no UTM, no external referrer) never overwrites either record, so the
 * original acquisition source survives however the visitor browses
 * afterward, as required.
 */
export function captureAttribution(): void {
  if (!hasTrackingConsent()) return;
  const utm = parseUtmFromUrl();
  const signalPresent = hasNewMarketingSignal(utm);

  if (!safeGet(localStorage, FIRST_TOUCH_KEY)) {
    safeSet(localStorage, FIRST_TOUCH_KEY, JSON.stringify(currentTouch(utm)));
  }
  if (signalPresent) {
    safeSet(localStorage, LAST_TOUCH_KEY, JSON.stringify(currentTouch(utm)));
  }
}

function getFirstTouch(): TouchAttribution | null {
  const raw = safeGet(localStorage, FIRST_TOUCH_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TouchAttribution;
  } catch {
    return null;
  }
}

function serviceFromPath(path: string): string | null {
  const match = path.match(/^\/services\/([a-z0-9-]+)/);
  return match ? match[1] : null;
}

/**
 * Records a marketing event into a small, capped local buffer - not yet sent
 * anywhere (see the file header comment). Every event is tagged with
 * first-touch attribution rather than the current page's raw UTM params, so
 * e.g. a FORM_STARTED event three pages into a visit still carries the
 * original acquisition source instead of showing up as "direct."
 */
export function recordMarketingEvent(eventType: MarketingEventType, pathSuffix = ""): void {
  if (!hasTrackingConsent()) return;
  const path = truncate(location.pathname + pathSuffix) ?? location.pathname;
  const firstTouch = getFirstTouch();
  const event: MarketingEvent = {
    visitorId: getOrCreateVisitorId(),
    sessionId: getOrCreateSessionId(),
    eventType,
    path,
    service: serviceFromPath(path),
    utmSource: firstTouch?.utmSource ?? null,
    utmMedium: firstTouch?.utmMedium ?? null,
    utmCampaign: firstTouch?.utmCampaign ?? null,
    utmContent: firstTouch?.utmContent ?? null,
    utmTerm: firstTouch?.utmTerm ?? null,
    referrer: firstTouch?.referrer ?? null,
    createdAt: new Date().toISOString(),
  };

  const raw = safeGet(localStorage, EVENTS_KEY);
  let buffer: MarketingEvent[] = [];
  if (raw) {
    try {
      buffer = JSON.parse(raw) as MarketingEvent[];
    } catch {
      buffer = [];
    }
  }
  buffer.push(event);
  if (buffer.length > MAX_BUFFERED_EVENTS) {
    buffer = buffer.slice(buffer.length - MAX_BUFFERED_EVENTS);
  }
  safeSet(localStorage, EVENTS_KEY, JSON.stringify(buffer));
}

function readBuffer(): MarketingEvent[] {
  const raw = safeGet(localStorage, EVENTS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as MarketingEvent[];
  } catch {
    // corrupt buffer - clear it rather than repeatedly failing to parse it
    safeSet(localStorage, EVENTS_KEY, "[]");
    return [];
  }
}

function clearBuffer(): void {
  safeSet(localStorage, EVENTS_KEY, "[]");
}

// Guards against two flushes racing (e.g. a visibilitychange and a page-load
// catch-up flush firing close together) - both would otherwise read the
// same buffer and could double-send or clear it out from under each other.
let flushInProgress = false;

/**
 * Flushes the buffered events to POST /api/marketing-events. Prefers
 * navigator.sendBeacon(), the only delivery method reliably guaranteed to
 * run during pagehide/unload without blocking navigation - its return value
 * only confirms the browser *queued* the request, not that the server
 * received or accepted it, so the buffer is cleared optimistically on that
 * path. This is an intentional, accepted tradeoff for non-critical
 * analytics data (matches event_log's own established best-effort
 * philosophy: instrumentation must never be the reason a real operation
 * fails or block the page). Falls back to fetch(..., {keepalive:true}) when
 * sendBeacon isn't available, clearing the buffer only once that fetch's
 * response confirms success - if it fails or the browser is offline, the
 * buffer is left intact and naturally retried on the next flush (no custom
 * retry loop or backoff).
 */
export function flushMarketingEvents(): void {
  if (flushInProgress) return;
  if (typeof localStorage === "undefined") return;
  if (!hasTrackingConsent()) return;

  const buffer = readBuffer();
  if (buffer.length === 0) return;

  flushInProgress = true;
  const payload = JSON.stringify({ events: buffer });

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([payload], { type: "application/json" });
    const queued = navigator.sendBeacon(INGEST_ENDPOINT, blob);
    if (queued) clearBuffer();
    flushInProgress = false;
    return;
  }

  fetch(INGEST_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  })
    .then((response) => {
      if (response.ok) clearBuffer();
    })
    .catch(() => {
      // network failure - buffer stays intact, retried on the next flush
    })
    .finally(() => {
      flushInProgress = false;
    });
}
