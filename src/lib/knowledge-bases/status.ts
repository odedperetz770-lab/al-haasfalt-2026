import {
  filterCareerKnowledgeSources,
  getKnowledgePack,
  isCareerKnowledgeService,
  parseServiceQuery,
  SERVICE_KNOWLEDGE_PACKS,
  type KnowledgeSource,
  type ServiceKnowledgeId,
  type ServiceKnowledgePack,
} from "./packs";

export type SourceKind = "local" | "d1" | "http_ping";

/** IN_SYSTEM = we actually hold it. SITE_UP = homepage/API answered HTTP. Never call ping CONNECTED. */
export type SourceHealth = {
  source_name: string;
  source_url: string;
  kind: SourceKind;
  status: "IN_SYSTEM" | "SITE_UP" | "SITE_DOWN";
};

export type SourcesStatusPayload = {
  ok: true;
  service: ServiceKnowledgeId | "all";
  status: "ONLINE" | "DEGRADED" | "OFFLINE";
  led_state: "green" | "yellow" | "red";
  led_text: string;
  sources_used: SourceHealth[];
  d1: "CONNECTED" | "OFFLINE";
  d1_latency_ms?: number;
  d1_business_count?: number;
  google_gmail: "CONNECTED" | "OFFLINE";
  google_calendar: "CONNECTED" | "OFFLINE";
};

/** Unknown/missing ?service= must never dump Knesset/courts onto career pages. */
const DEFAULT_SOURCES: KnowledgeSource[] = [];

const PING_CACHE_MS = 5 * 60 * 1000;
const pingCache = new Map<string, { ok: boolean; at: number }>();

async function pingCached(url: string, ping: (url: string) => Promise<boolean>): Promise<boolean> {
  const hit = pingCache.get(url);
  if (hit && Date.now() - hit.at < PING_CACHE_MS) return hit.ok;
  const ok = await ping(url);
  pingCache.set(url, { ok, at: Date.now() });
  return ok;
}

export async function assembleSourcesStatus(args: {
  serviceParam: string | null;
  d1Connected: boolean;
  ping: (url: string) => Promise<boolean>;
  d1BusinessCount?: number;
  d1LatencyMs?: number;
  googleGmailConnected?: boolean;
  googleCalendarConnected?: boolean;
}): Promise<SourcesStatusPayload> {
  const service = parseServiceQuery(args.serviceParam);
  const pack: ServiceKnowledgePack | null = getKnowledgePack(service);
  const toPing = pack ? pack.sources : DEFAULT_SOURCES;
  const d1Status: "CONNECTED" | "OFFLINE" = args.d1Connected ? "CONNECTED" : "OFFLINE";

  const checkedExternal: SourceHealth[] = await Promise.all(
    toPing.map(async (source) => {
      const mode = source.health ?? "ping";
      if (mode === "local") {
        return {
          source_name: source.source_name,
          source_url: source.source_url,
          kind: "local" as const,
          status: "IN_SYSTEM" as const,
        };
      }
      if (mode === "d1") {
        return {
          source_name: source.source_name,
          source_url: source.source_url,
          kind: "d1" as const,
          status: args.d1Connected ? "IN_SYSTEM" as const : "SITE_DOWN" as const,
        };
      }
      const up = await pingCached(source.source_url, args.ping);
      return {
        source_name: source.source_name,
        source_url: source.source_url,
        kind: "http_ping" as const,
        status: up ? "SITE_UP" as const : "SITE_DOWN" as const,
      };
    }),
  );

  const attachD1 =
    !isCareerKnowledgeService(service) &&
    service !== "site-chrome" &&
    (!service || service === "database");
  const d1Label =
    typeof args.d1BusinessCount === "number"
      ? `מאגר Cloudflare D1 (${args.d1BusinessCount.toLocaleString("he-IL")} עסקים ב-local_businesses)`
      : "מאגר Cloudflare D1";
  const sources_used: SourceHealth[] = filterCareerKnowledgeSources(service, [...checkedExternal]);
  if (attachD1) {
    sources_used.push({
      source_name: d1Label,
      source_url: "https://al-haasfalt.com/database",
      kind: "d1",
      status: args.d1Connected ? "IN_SYSTEM" : "SITE_DOWN",
    });
  }

  const inSystem = sources_used.filter((s) => s.kind === "local" || s.kind === "d1");
  const pings = sources_used.filter((s) => s.kind === "http_ping");
  const inSystemDown = inSystem.some((s) => s.status !== "IN_SYSTEM");
  const pingsUp = pings.filter((s) => s.status === "SITE_UP").length;
  const allPingsDown = pings.length > 0 && pingsUp === 0;
  const d1Slow = typeof args.d1LatencyMs === "number" && args.d1LatencyMs >= 500;

  let led_state: "green" | "yellow" | "red" = "yellow";
  if (inSystem.length > 0) {
    if (inSystemDown || (attachD1 && !args.d1Connected)) led_state = "red";
    else if (d1Slow || (pings.length > 0 && pingsUp < pings.length)) led_state = "yellow";
    else led_state = "green";
  } else if (pings.length === 0) {
    led_state = "red";
  } else if (allPingsDown) {
    led_state = "red";
  } else {
    // Public homepages answered. That is not a Nevo/O*NET subscription.
    led_state = "yellow";
  }

  const led_text = pack
    ? (led_state === "green" ? pack.ledConnected : led_state === "yellow" ? pack.ledConnecting : pack.ledFallback)
    : (led_state === "green"
      ? "רכיבים שמורים במערכת זמינים"
      : led_state === "red"
        ? "אין תגובה מהמקורות שנבדקו"
        : "אתרים ציבוריים עונים. אין מנוי למאגר מסחרי.");

  return {
    ok: true,
    service: service ?? "all",
    status: led_state === "green" ? "ONLINE" : led_state === "red" ? "OFFLINE" : "DEGRADED",
    led_state,
    led_text,
    sources_used,
    d1: d1Status,
    d1_latency_ms: args.d1LatencyMs,
    d1_business_count: args.d1BusinessCount,
    google_gmail: args.googleGmailConnected ? "CONNECTED" : "OFFLINE",
    google_calendar: args.googleCalendarConnected ? "CONNECTED" : "OFFLINE",
  };
}

export { SERVICE_KNOWLEDGE_PACKS };
