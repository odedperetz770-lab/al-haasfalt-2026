/**
 * CV marketing route, LOCAL and SIMULATED (session 4, 20.11.2026). Nothing here posts, sends or charges.
 *
 * One path end to end:  trigger → service choice → draft → asset → queue → approval gate →
 * destination adapter (Make payload, mock transport) → measurement (simulated).
 *
 * Built on what already exists, not a second system:
 * - drafts must pass checkCampaignText() (campaign-brief.ts): no price, no contact details, no "משפטי",
 *   no number that is not in the service facts, link included. Oded's rule: no prices in Facebook posts.
 * - the destination payload is buildMakePayload() (make-publisher.ts) with test: true; sendToMake() gets
 *   an injected transport, so no request leaves the machine.
 * - measurement uses the site's own first-party events (marketing-events-db.ts: PAGE_VIEW … PAID, with UTM)
 *   and keeps "click" apart from "verified purchase" (server payment record), never one for the other.
 *
 * Every item has a stable id (hash of service + variant + text + channel). The queue refuses a second copy of
 * the same id; the destination is planned to claim the id durably before posting (Make Data store); a result that
 * is not known is settled by a lookup, never by sending again. An item that is not approved never reaches the adapter.
 * Media: the chosen image goes in image_url; a video goes in media (see Envelope). A missing/unhosted asset is not a delivery.
 */
import { checkCampaignText, type CampaignService } from "./campaign-brief.ts";
import { buildMakePayload, sendToMake, type MakePayload } from "./make-publisher.ts";
import { PRICES } from "../../config/prices.ts";

export const SITE = "https://al-haasfalt.com";

export interface ServiceInput {
  id: "cv_polish" | "cv_custom" | "cv_executive";
  name: string;
  url: string;
  /** Approved catalogue price (config/prices.ts). Shown on the page before payment; NOT in Facebook posts. */
  priceIls: number;
  /** What the customer actually receives, from the site and the delivery code. */
  delivers: string[];
  /** Said plainly: what has not been proven yet in the live version. */
  notProven: string[];
  /** The approved share text (data/share-cards.ts) + route description: the only facts a post may use. */
  facts: string;
}

const NOT_PROVEN = [
  "מסלול לקוח בתשלום אמיתי בגרסה הנוכחית (bf1f0905 ואילך) לא הורץ: לא הזמנה, לא חיוב, לא ספק AI אמיתי.",
  "קבלת PDF ו-Word אצל לקוח בחי לא נבדקה; ההפקה נבדקה מקומית עם ספק מדומה בלבד.",
  "איכות הניסוח והתרגום של ספק אמיתי לא נמדדה.",
];

export const CV_SERVICES: readonly ServiceInput[] = [
  {
    id: "cv_polish",
    name: "שדרוג קורות חיים",
    url: `${SITE}/services/cv/`,
    priceIls: PRICES.cv_polish,
    delivers: ["קובץ PDF מעוצב", "קובץ Word לעריכה", "ניסוח מחדש מהמסמך הקיים, בלי להמציא הישגים"],
    notProven: NOT_PROVEN,
    facts: "מחפשים עבודה במכירות? השירות הזה משדרג קורות חיים לאנשי שטח. מעלים קובץ קורות חיים קיים (PDF או Word), בוחרים מיקוד ומקבלים ניסוח מחדש מותאם ל־ATS.",
  },
  {
    id: "cv_custom",
    name: "קורות חיים חדשים מאפס או מותאמים למשרה",
    url: `${SITE}/services/cv-custom/`,
    priceIls: PRICES.cv_custom,
    delivers: ["PDF מעוצב", "גרסת ATS", "קובץ Word"],
    notProven: NOT_PROVEN,
    facts: "מצאתי שירות שבונה קורות חיים מאפס או מתאים אותם למשרה — PDF מעוצב, גרסת ATS ו-Word. ללא צורך בקובץ קודם — מזינים שלב אחר שלב רקע מקצועי והישגים לבניית מסמך מסודר.",
  },
  {
    id: "cv_executive",
    name: "קורות חיים לבכירים",
    url: `${SITE}/services/executive-resume/`,
    priceIls: PRICES.cv_executive,
    delivers: ["קורות חיים למנהלי מכירות ובכירים, מנוסחים לפי הישגים"],
    notProven: NOT_PROVEN,
    facts: "קורות חיים למנהלי מכירות ובכירים, מנוסחים לפי הישגים. מנהלי מכירות ומנהלי אזור.",
  },
];

export type Variant = "upgrade" | "scratch" | "tailored";

// TODO: תוכן ממתין לאישור עודד: שלושת נוסחי הפוסטים. טיוטות בלבד, לא לפרסום.
export const CV_DRAFTS: ReadonlyArray<{ variant: Variant; service: ServiceInput["id"]; text: string }> = [
  {
    variant: "upgrade",
    service: "cv_polish",
    text:
      "יש לכם קורות חיים, אבל הם לא מספרים מה אתם עושים בשטח?\n" +
      "מעלים את הקובץ הקיים (PDF או Word), בוחרים מיקוד ומקבלים ניסוח מחדש מותאם ל־ATS, קובץ PDF מעוצב וקובץ Word לעריכה.\n" +
      "הניסוח נשען רק על מה שכתוב אצלכם. לא ממציאים הישגים.\n",
  },
  {
    variant: "scratch",
    service: "cv_custom",
    text:
      "אין קובץ קודם? אפשר להתחיל מאפס.\n" +
      "מזינים שלב אחר שלב רקע מקצועי והישגים, ומקבלים מסמך מסודר: PDF מעוצב, גרסת ATS ו-Word.\n" +
      "רואים תצוגה מקדימה לפני שמחליטים.\n",
  },
  {
    variant: "tailored",
    service: "cv_custom",
    text:
      "יש משרה שאתם רוצים במיוחד?\n" +
      "קורות חיים שמותאמים למשרה הזאת: מסדרים את הניסיון שלכם לפי מה שהמשרה מבקשת, בלי להוסיף דברים שלא עשיתם.\n" +
      "בסוף מקבלים PDF מעוצב, גרסת ATS ו-Word.\n",
  },
];

/** Same link everywhere a post goes, with first-party UTM tags (the site already records utm_* on PAGE_VIEW). */
export function campaignLink(url: string, itemId: string, source = "facebook"): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", "cv-2026-11");
  u.searchParams.set("utm_content", itemId);
  return u.toString();
}

/** Stable id: same service + variant + text + channel → same id, so a re-run cannot create a second item. */
export function itemIdFor(service: string, variant: string, text: string, channel: string): string {
  let h = 2166136261 >>> 0; // FNV-1a 32
  for (const ch of `${service}|${variant}|${channel}|${text}`) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `cv-${variant}-${h.toString(16).padStart(8, "0")}`;
}

/**
 * Item states.
 * - "unconfirmed": the last try ended without an answer (network, or the post was made but the confirmation /
 *   the id record failed). It is NOT failed and NOT published, and it is NEVER sent again automatically:
 *   the next run first asks the destination whether a post with this id exists (adapter.lookup). Found → delivered;
 *   confirmed absent → queued again; still unknown → stays unconfirmed for a manual check.
 * - "asset_unavailable": the chosen image/video is missing, not hosted, or not the file that was approved.
 */
export type ItemState =
  | "queued" | "held_for_approval" | "rejected_check" | "delivering"
  | "delivered_simulated" | "unconfirmed" | "asset_unavailable" | "failed";

/**
 * The media of a post. publicUrl is where the destination would fetch it (Facebook needs a public https URL);
 * sha256 pins the exact approved file. In this simulation nothing is uploaded: publicUrl is the PLANNED address.
 */
export interface Asset {
  kind: "image" | "video";
  file: string;
  sha256: string | null;
  publicUrl: string | null;
  width: number;
  height: number;
  durationSec?: number;
}

/**
 * What leaves the site for one item. payload is exactly the existing MakePayload (make-publisher.ts).
 * - image: payload.image_url = asset.publicUrl (the existing scenario uploads it as the post photo).
 * - video: payload.image_url = null and media = {type:"video", url, sha256, width, height, durationSec}; a CV
 *   scenario route sends it to Facebook Pages "Upload a Video" (Make docs: no digits in that module's description).
 * item_id travels too, and in the link (utm_content), so the destination can refuse a second post with the same id.
 */
export interface Envelope {
  item_id: string;
  payload: MakePayload;
  media: { type: "image" | "video"; url: string; sha256: string; width: number; height: number; durationSec?: number };
}

export interface QueueItem {
  id: string;
  channel: "facebook_page";
  service: ServiceInput["id"];
  variant: Variant;
  text: string;
  link: string;
  asset: Asset | null;
  approval: "pending" | "approved" | "rejected";
  state: ItemState;
  problems: string[];
  attempts: number;
  log: string[];
}

/**
 * Where items live. The in-memory store is only for unit tests; it proves nothing about restarts or two runs at
 * once. The file store (cv-campaign-store.ts) writes atomically and takes an exclusive lock per run.
 */
export interface Store {
  get(id: string): QueueItem | undefined;
  put(item: QueueItem): void;
  all(): QueueItem[];
  /** Exclusive run lock. false = another run holds it. */
  lock(owner: string): boolean;
  unlock(owner: string): void;
}

export function newStore(): Store {
  const items = new Map<string, QueueItem>();
  let holder: string | null = null;
  return {
    get: (id) => items.get(id),
    put: (item) => { items.set(item.id, JSON.parse(JSON.stringify(item))); },
    all: () => [...items.values()],
    lock: (owner) => (holder && holder !== owner ? false : ((holder = owner), true)),
    unlock: (owner) => { if (holder === owner) holder = null; },
  };
}

/** Destination adapter. */
export interface Adapter {
  /** uncertain: no answer came back, so the post may exist. permanent: do not retry (e.g. media unavailable). */
  deliver(envelope: Envelope): Promise<{ ok: boolean; error?: string; uncertain?: boolean; permanent?: boolean }>;
  /** Does a post with this item id exist at the destination? "unknown" when that cannot be found out. */
  lookup(itemId: string): Promise<"found" | "not_found" | "unknown">;
}

/**
 * Mock Make adapter (simulation only; no network). It behaves like the planned scenario:
 * 1. media must be reachable at its URL with the approved sha256 (mediaHost = what a public host would serve),
 * 2. a durable "claim" by item id before posting refuses a second post with the same id,
 * 3. failure modes: temporary 503, answer lost after the post, post made but the id record failed.
 * deliveredLog can be a shared file so several processes see one destination.
 */
export function mockMakeAdapter(opts: {
  failTimes?: number;
  lostAckTimes?: number;
  recordFailTimes?: number;
  lookupUnknown?: boolean;
  mediaHost?: Map<string, string>; // url -> sha256 that the host would serve
  deliveredLog?: { has(id: string): boolean; add(id: string, payload: unknown): void; count(): number };
} = {}) {
  const mem = new Map<string, unknown>();
  const log = opts.deliveredLog ?? { has: (id: string) => mem.has(id), add: (id: string, p: unknown) => { mem.set(id, p); }, count: () => mem.size };
  const received: Envelope[] = [];
  const unrecorded = new Set<string>(); // posts made whose id record failed (the destination has them, the store does not know)
  let failLeft = opts.failTimes ?? 0;
  let lostAckLeft = opts.lostAckTimes ?? 0;
  let recordFailLeft = opts.recordFailTimes ?? 0;
  const env = { MAKE_WEBHOOK_URL: "https://hook.eu1.make.com/mock-local-only" }; // never contacted: transport below
  const adapter: Adapter = {
    async deliver(envelope) {
      if (!envelope.payload.test) return { ok: false, error: "refused: simulation accepts test payloads only", permanent: true };
      const host = opts.mediaHost;
      if (!host || host.get(envelope.media.url) !== envelope.media.sha256) {
        return { ok: false, error: `media unavailable at ${envelope.media.url}`, permanent: true };
      }
      const transport = (async () => {
        if (failLeft > 0) { failLeft--; return new Response("temporary", { status: 503 }); }
        if (log.has(envelope.item_id) || unrecorded.has(envelope.item_id)) return new Response(JSON.stringify({ duplicate: true }), { status: 200 });
        received.push(envelope);
        if (recordFailLeft > 0) { recordFailLeft--; unrecorded.add(envelope.item_id); throw new TypeError("post created, id record failed"); }
        log.add(envelope.item_id, envelope.payload);
        if (lostAckLeft > 0) { lostAckLeft--; throw new TypeError("network: response lost after delivery"); }
        return new Response(JSON.stringify({ accepted: true }), { status: 200 });
      }) as unknown as typeof fetch;
      const r = await sendToMake(env, envelope.payload, transport);
      return r.ok ? { ok: true } : { ok: false, error: r.error, uncertain: r.status === 0 };
    },
    async lookup(itemId) {
      if (opts.lookupUnknown) return "unknown";
      return log.has(itemId) || unrecorded.has(itemId) ? "found" : "not_found";
    },
  };
  return { adapter, received, log, unrecorded };
}

export interface RunOptions {
  trigger: "schedule" | "manual";
  now: string; // ISO
  store: Store;
  adapter: Adapter;
  /** Approvals by item id (Oded's decision). Missing = pending. */
  approvals?: Record<string, "approved" | "rejected">;
  assetFor: (variant: Variant) => Asset | null;
  maxAttempts?: number;
  drafts?: typeof CV_DRAFTS;
}

export interface RunResult {
  runId: string;
  trigger: string;
  outcome: "delivered_simulated" | "nothing_approved" | "partial" | "failed" | "skipped_locked";
  items: QueueItem[];
}

export function buildEnvelope(item: QueueItem): Envelope | { error: string } {
  const a = item.asset;
  if (!a) return { error: "no asset" };
  if (!a.publicUrl) return { error: "asset not hosted (no public URL)" };
  if (!a.sha256) return { error: "asset has no approved checksum" };
  const imageUrl = a.kind === "image" ? a.publicUrl : null;
  const payload = buildMakePayload({ postText: item.text, articleUrl: item.link, slot: "noon" }, imageUrl, true);
  return {
    item_id: item.id,
    payload,
    media: { type: a.kind, url: a.publicUrl, sha256: a.sha256, width: a.width, height: a.height, ...(a.durationSec ? { durationSec: a.durationSec } : {}) },
  };
}

export async function runCvCampaign(o: RunOptions): Promise<RunResult> {
  const runId = `run-${o.now.replace(/\D/g, "").slice(0, 14)}`;
  if (!o.store.lock(runId)) return { runId, trigger: o.trigger, outcome: "skipped_locked", items: [] };
  try {
    const maxAttempts = o.maxAttempts ?? 3;
    const touched: QueueItem[] = [];
    for (const d of o.drafts ?? CV_DRAFTS) {
      const service = CV_SERVICES.find((s) => s.id === d.service)!;
      const id = itemIdFor(service.id, d.variant, d.text, "facebook_page");
      let item = o.store.get(id);
      if (!item) {
        const link = campaignLink(service.url, id);
        const text = d.text + link;
        const campaignService: CampaignService = { title: service.name, url: service.url, facts: service.facts };
        const problems = checkCampaignText(text, campaignService);
        item = {
          id, channel: "facebook_page", service: service.id, variant: d.variant, text, link,
          asset: o.assetFor(d.variant), approval: "pending",
          state: problems.length ? "rejected_check" : "queued", problems, attempts: 0,
          log: [`${o.now} ${runId} queued (${problems.length ? "check failed" : "check ok"})`],
        };
      } else {
        item.log.push(`${o.now} ${runId} already in queue: not added again`);
      }
      if (o.approvals?.[id]) item.approval = o.approvals[id];
      o.store.put(item);
      touched.push(item);
    }

    for (const item of touched) {
      // "delivering" on disk at the START of a run can only be left by a run that stopped mid-send: the post may
      // exist. It becomes "unconfirmed" before any decision, so the lookup below runs and nothing is sent blindly,
      // also when the same draft is in this run's list (20.11.2026 fix).
      if (item.state === "delivering") {
        item.state = "unconfirmed";
        item.log.push(`${o.now} ${runId} found "delivering" from an interrupted run → unconfirmed`);
        o.store.put(item);
      }
      if (item.state === "rejected_check" || item.state === "delivered_simulated") continue;
      if (item.approval !== "approved") {
        item.state = "held_for_approval";
        item.log.push(`${o.now} ${runId} not approved (${item.approval}): never sent`);
        o.store.put(item);
        continue;
      }
      // An unknown result is settled by asking, never by sending again.
      if (item.state === "unconfirmed") {
        const found = await o.adapter.lookup(item.id);
        if (found === "found") {
          item.state = "delivered_simulated";
          item.log.push(`${o.now} ${runId} lookup: the post exists at the destination → delivered (not sent again)`);
          o.store.put(item);
          continue;
        }
        if (found === "unknown") {
          item.log.push(`${o.now} ${runId} lookup: unknown → stays unconfirmed, needs a manual check; not sent again`);
          o.store.put(item);
          continue;
        }
        item.log.push(`${o.now} ${runId} lookup: confirmed absent → may be sent`);
      }
      const env = buildEnvelope(item);
      if ("error" in env) {
        item.state = item.asset ? "asset_unavailable" : "failed";
        if (!item.problems.includes(env.error)) item.problems.push(env.error);
        item.log.push(`${o.now} ${runId} ${env.error}: not sent`);
        o.store.put(item);
        continue;
      }
      item.state = "delivering";
      o.store.put(item); // a crash from here on leaves "delivering" on disk, which the next run treats as unknown
      let uncertain = false;
      for (let tries = 0; tries < maxAttempts; tries++) {
        item.attempts++;
        let r: { ok: boolean; error?: string; uncertain?: boolean; permanent?: boolean };
        try { r = await o.adapter.deliver(env); } catch (e) { r = { ok: false, error: e instanceof Error ? e.message : String(e), uncertain: true }; }
        if (r.ok) {
          item.state = "delivered_simulated";
          item.log.push(`${o.now} ${runId} attempt ${item.attempts}: delivered to the MOCK adapter (simulation, not a post)`);
          break;
        }
        item.log.push(`${o.now} ${runId} attempt ${item.attempts}: ${r.error}${r.uncertain ? " (no answer: may have been delivered)" : ""}`);
        if (r.permanent) {
          item.state = "asset_unavailable";
          if (r.error && !item.problems.includes(r.error)) item.problems.push(r.error);
          uncertain = false;
          break;
        }
        // After a try without an answer, do not try again blindly: the post may already exist.
        if (r.uncertain) { uncertain = true; break; }
      }
      if (item.state === "delivering") item.state = uncertain ? "unconfirmed" : "failed";
      o.store.put(item);
    }

    // Items left "delivering" by a run that died: treat as unknown on the next run.
    for (const item of o.store.all()) {
      if (item.state === "delivering" && !touched.includes(item)) {
        item.state = "unconfirmed";
        item.log.push(`${o.now} ${runId} found "delivering" from an interrupted run → unconfirmed`);
        o.store.put(item);
      }
    }

    const approved = touched.filter((i) => i.approval === "approved");
    const outcome: RunResult["outcome"] = !approved.length
      ? "nothing_approved"
      : approved.every((i) => i.state === "delivered_simulated")
        ? "delivered_simulated"
        : approved.some((i) => i.state === "delivered_simulated") ? "partial" : "failed";
    return { runId, trigger: o.trigger, outcome, items: touched.map((i) => o.store.get(i.id)!) };
  } finally {
    o.store.unlock(runId);
  }
}

/**
 * Measurement, simulated: counts from first-party events (by utm_content = item id) and from server payment
 * records. A click is never counted as a purchase; a browser "PAID" event is never counted as verified.
 */
export interface SimEvent { type: "PAGE_VIEW" | "SERVICE_VIEW" | "FORM_STARTED" | "PAID"; utm_content: string | null }
export interface SimPayment { verified: boolean; serviceId: string; utm_content: string | null }
export function measure(itemId: string, events: SimEvent[], payments: SimPayment[]) {
  const ev = events.filter((e) => e.utm_content === itemId);
  return {
    simulated: true as const,
    itemId,
    landings: ev.filter((e) => e.type === "PAGE_VIEW").length,
    formStarts: ev.filter((e) => e.type === "FORM_STARTED").length,
    browserReportedPaid: ev.filter((e) => e.type === "PAID").length,
    verifiedPurchases: payments.filter((p) => p.verified && p.utm_content === itemId).length,
    note: "נתוני הדמיה. לא דוח ביצועים. רכישה מאומתת נספרת רק מרשומת תשלום בשרת.",
  };
}
