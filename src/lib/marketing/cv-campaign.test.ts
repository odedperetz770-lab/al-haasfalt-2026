import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  CV_DRAFTS, CV_SERVICES, buildEnvelope, campaignLink, itemIdFor, measure, mockMakeAdapter, newStore, runCvCampaign,
  type Adapter, type Asset, type Store, type Variant,
} from "./cv-campaign.ts";
import { checkCampaignText } from "./campaign-brief.ts";
import { assetFromFile, fileDeliveredLog, fileStore } from "./cv-campaign-store.ts";

// What is proven here is proven against the MOCK adapter and a LOCAL file store only.
// Any real network call during these tests is a failure.
const realFetch = globalThis.fetch;
const outbound: string[] = [];
globalThis.fetch = (async (input: unknown) => {
  outbound.push(String(typeof input === "string" ? input : (input as Request).url));
  throw new Error("BLOCKED: real network call during the simulation");
}) as typeof fetch;

const NOW = "2026-11-20T10:00:00.000Z";
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "cv-campaign-"));
const PUB = "https://al-haasfalt.com/marketing/cv";
fs.writeFileSync(path.join(TMP, "cv-card-1080x1350.png"), "image-bytes-v1");
fs.writeFileSync(path.join(TMP, "cv-reel-1080x1920.mp4"), "video-bytes-v1");
const IMG = assetFromFile(path.join(TMP, "cv-card-1080x1350.png"), "image", 1080, 1350, PUB);
const VID = assetFromFile(path.join(TMP, "cv-reel-1080x1920.mp4"), "video", 1080, 1920, PUB, 15);
const ASSETS: Record<Variant, Asset> = { upgrade: IMG, scratch: IMG, tailored: VID };
const assetFor = (v: Variant) => ASSETS[v];
const HOST = () => new Map([[IMG.publicUrl!, IMG.sha256!], [VID.publicUrl!, VID.sha256!]]);
const ids = CV_DRAFTS.map((d) => itemIdFor(d.service, d.variant, d.text, "facebook_page"));
const [UP, SC, TA] = ids;
const approve = (...xs: string[]) => Object.fromEntries(xs.map((x) => [x, "approved" as const]));

test("service input: approved prices, real links, what is not proven", () => {
  const by = Object.fromEntries(CV_SERVICES.map((s) => [s.id, s]));
  assert.equal(by.cv_polish.priceIls, 49);
  assert.equal(by.cv_custom.priceIls, 49);
  assert.equal(by.cv_executive.priceIls, 54);
  for (const s of CV_SERVICES) {
    assert.match(s.url, /^https:\/\/al-haasfalt\.com\/services\/[a-z-]+\/$/);
    assert.ok(s.notProven.length > 0);
  }
});

test("three different drafts (upgrade, scratch, tailored), each passes the site's Facebook text rules", () => {
  assert.deepEqual(CV_DRAFTS.map((d) => d.variant), ["upgrade", "scratch", "tailored"]);
  assert.equal(new Set(CV_DRAFTS.map((d) => d.text)).size, 3);
  for (const d of CV_DRAFTS) {
    const s = CV_SERVICES.find((x) => x.id === d.service)!;
    assert.deepEqual(checkCampaignText(d.text + campaignLink(s.url, "cv-test-00000000"), { url: s.url, facts: s.facts }), [], d.variant);
    assert.doesNotMatch(d.text, /עבודה מובטחת|מבטיחים|ראיון מובטח|שכר|100%|מושלם|₪/);
  }
});

test("stable ids; the link carries the id for measurement and for the destination's duplicate check", () => {
  assert.equal(UP, itemIdFor(CV_DRAFTS[0].service, "upgrade", CV_DRAFTS[0].text, "facebook_page"));
  assert.notEqual(UP, SC);
  const link = new URL(campaignLink("https://al-haasfalt.com/services/cv/", UP));
  assert.equal(link.searchParams.get("utm_content"), UP);
});

// ---------- media ----------
test("media: the chosen IMAGE reaches the adapter as payload.image_url, pinned by sha256", async () => {
  const m = mockMakeAdapter({ mediaHost: HOST() });
  await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: m.adapter, assetFor, approvals: approve(UP) });
  assert.equal(m.received.length, 1);
  const e = m.received[0];
  assert.equal(e.item_id, UP);
  assert.equal(e.payload.image_url, IMG.publicUrl);
  assert.match(e.payload.image_url!, /^https:\/\/al-haasfalt\.com\/marketing\/cv\/cv-card-1080x1350\.png\?v=[0-9a-f]{12}$/);
  assert.deepEqual({ ...e.media }, { type: "image", url: IMG.publicUrl, sha256: IMG.sha256, width: 1080, height: 1350 });
  assert.deepEqual(Object.keys(e.payload).sort(), ["image_url", "link", "message", "slot", "test"], "existing MakePayload shape unchanged");
  assert.equal(e.payload.test, true);
});

test("media: the VIDEO contract: image_url null, media {type video, url, sha256, 1080x1920, 15 s}", async () => {
  const m = mockMakeAdapter({ mediaHost: HOST() });
  await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: m.adapter, assetFor, approvals: approve(TA) });
  const e = m.received[0];
  assert.equal(e.payload.image_url, null);
  assert.deepEqual({ ...e.media }, { type: "video", url: VID.publicUrl, sha256: VID.sha256, width: 1080, height: 1920, durationSec: 15 });
});

test("media: no asset → failed; not hosted → asset_unavailable; host serves another file → asset_unavailable, one try only", async () => {
  const noAsset = mockMakeAdapter({ mediaHost: HOST() });
  const r1 = await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: noAsset.adapter, assetFor: () => null, approvals: approve(UP) });
  assert.equal(r1.items.find((i) => i.id === UP)!.state, "failed");
  assert.equal(noAsset.received.length, 0);

  const m2 = mockMakeAdapter({ mediaHost: HOST() });
  const r2 = await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: m2.adapter, assetFor: () => ({ ...IMG, publicUrl: null }), approvals: approve(UP) });
  const i2 = r2.items.find((i) => i.id === UP)!;
  assert.equal(i2.state, "asset_unavailable");
  assert.equal(i2.attempts, 0);
  assert.equal(m2.received.length, 0);

  const m3 = mockMakeAdapter({ mediaHost: new Map([[IMG.publicUrl!, "0".repeat(64)]]) });
  const r3 = await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: m3.adapter, assetFor, approvals: approve(UP) });
  const i3 = r3.items.find((i) => i.id === UP)!;
  assert.equal(i3.state, "asset_unavailable");
  assert.equal(i3.attempts, 1, "no retries for unavailable media");
  assert.equal(m3.received.length, 0);
  assert.notEqual(r3.outcome, "delivered_simulated");
});

test("buildEnvelope never fills image_url for a video, and refuses an asset without checksum", () => {
  const link = campaignLink(CV_SERVICES[0].url, UP);
  const base = { id: UP, channel: "facebook_page" as const, service: "cv_polish" as const, variant: "upgrade" as const, text: CV_DRAFTS[0].text + link, link, approval: "approved" as const, state: "queued" as const, problems: [] as string[], attempts: 0, log: [] as string[] };
  const v = buildEnvelope({ ...base, asset: VID });
  assert.ok(!("error" in v) && v.payload.image_url === null && v.media.type === "video");
  assert.deepEqual(buildEnvelope({ ...base, asset: { ...IMG, sha256: null } }), { error: "asset has no approved checksum" });
});

// ---------- gate, queue, retries ----------
test("nothing approved: nothing reaches the adapter", async () => {
  const m = mockMakeAdapter({ mediaHost: HOST() });
  const r = await runCvCampaign({ trigger: "schedule", now: NOW, store: newStore(), adapter: m.adapter, assetFor });
  assert.equal(r.outcome, "nothing_approved");
  assert.ok(r.items.every((i) => i.state === "held_for_approval"));
  assert.equal(m.received.length, 0);
});

test("re-run does not queue or deliver a second copy", async () => {
  const store = newStore();
  const m = mockMakeAdapter({ mediaHost: HOST() });
  await runCvCampaign({ trigger: "schedule", now: NOW, store, adapter: m.adapter, assetFor, approvals: approve(...ids) });
  await runCvCampaign({ trigger: "schedule", now: "2026-11-21T10:00:00.000Z", store, adapter: m.adapter, assetFor, approvals: approve(...ids) });
  assert.equal(store.all().length, 3);
  assert.equal(m.received.length, 3);
});

test("temporary failure (HTTP 503 answered): retried, delivered once", async () => {
  const m = mockMakeAdapter({ mediaHost: HOST(), failTimes: 2 });
  const r = await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: m.adapter, assetFor, approvals: approve(SC) });
  const it = r.items.find((i) => i.id === SC)!;
  assert.equal(it.state, "delivered_simulated");
  assert.equal(it.attempts, 3);
  assert.equal(m.received.length, 1);
});

test("answer lost after the post: 'unconfirmed' at once (no blind retry); next run looks it up → delivered, one post", async () => {
  const store = newStore();
  const m = mockMakeAdapter({ mediaHost: HOST(), lostAckTimes: 1 });
  const r1 = await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: m.adapter, assetFor, approvals: approve(UP) });
  const i1 = r1.items.find((i) => i.id === UP)!;
  assert.equal(i1.state, "unconfirmed");
  assert.equal(i1.attempts, 1, "no second send after an unknown result");
  const r2 = await runCvCampaign({ trigger: "schedule", now: "2026-11-21T10:00:00.000Z", store, adapter: m.adapter, assetFor, approvals: approve(UP) });
  assert.equal(r2.items.find((i) => i.id === UP)!.state, "delivered_simulated");
  assert.equal(m.received.length, 1);
});

test("post created but the id record failed: unconfirmed; lookup finds the post → delivered, never posted twice", async () => {
  const store = newStore();
  const m = mockMakeAdapter({ mediaHost: HOST(), recordFailTimes: 1 });
  const r1 = await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: m.adapter, assetFor, approvals: approve(TA) });
  assert.equal(r1.items.find((i) => i.id === TA)!.state, "unconfirmed");
  await runCvCampaign({ trigger: "schedule", now: "2026-11-21T10:00:00.000Z", store, adapter: m.adapter, assetFor, approvals: approve(TA) });
  assert.equal(store.get(TA)!.state, "delivered_simulated");
  assert.equal(m.received.length, 1);
});

test("unknown stays unknown: when the lookup cannot tell, the item stays unconfirmed and is NOT sent again", async () => {
  const store = newStore();
  await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: mockMakeAdapter({ mediaHost: HOST(), lostAckTimes: 1 }).adapter, assetFor, approvals: approve(UP) });
  const m2 = mockMakeAdapter({ mediaHost: HOST(), lookupUnknown: true });
  const r = await runCvCampaign({ trigger: "schedule", now: "2026-11-21T10:00:00.000Z", store, adapter: m2.adapter, assetFor, approvals: approve(UP) });
  const it = r.items.find((i) => i.id === UP)!;
  assert.equal(it.state, "unconfirmed");
  assert.equal(m2.received.length, 0);
  assert.match(it.log.at(-1)!, /needs a manual check; not sent again/);
});

test("confirmed absent: an unconfirmed item is sent once after the lookup says the post does not exist", async () => {
  const store = newStore();
  await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: mockMakeAdapter({ mediaHost: HOST() }).adapter, assetFor });
  const it = store.get(SC)!;
  it.state = "unconfirmed";
  store.put(it);
  const m2 = mockMakeAdapter({ mediaHost: HOST() }); // empty destination → not_found
  await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: m2.adapter, assetFor, approvals: approve(SC) });
  assert.equal(store.get(SC)!.state, "delivered_simulated");
  assert.equal(m2.received.length, 1);
});

test("a run that died mid-delivery leaves 'delivering'; the next run treats it as unknown and does not send it", async () => {
  const store = newStore();
  await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: mockMakeAdapter({ mediaHost: HOST() }).adapter, assetFor });
  const dead = store.get(UP)!;
  dead.approval = "approved";
  dead.state = "delivering";
  store.put(dead);
  const m = mockMakeAdapter({ mediaHost: HOST(), lookupUnknown: true });
  await runCvCampaign({ trigger: "schedule", now: "2026-11-21T10:00:00.000Z", store, adapter: m.adapter, assetFor, drafts: CV_DRAFTS.filter((d) => d.variant !== "upgrade") });
  assert.equal(store.get(UP)!.state, "unconfirmed");
  assert.equal(m.received.length, 0);
});

test("permanent failure (503 every time): failed, never shown as published", async () => {
  const m = mockMakeAdapter({ mediaHost: HOST(), failTimes: 99 });
  const r = await runCvCampaign({ trigger: "manual", now: NOW, store: newStore(), adapter: m.adapter, assetFor, approvals: approve(UP) });
  assert.equal(r.items.find((i) => i.id === UP)!.state, "failed");
  assert.equal(r.outcome, "failed");
  assert.equal(m.received.length, 0);
});

test("a draft that breaks a rule is stopped before the queue can send it", async () => {
  const bad = [{ variant: "upgrade" as const, service: "cv_polish" as const, text: "רק 49 ₪! התקשרו 050-1234567\n" }];
  const m = mockMakeAdapter({ mediaHost: HOST() });
  const store = newStore();
  const id = (await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: m.adapter, assetFor, drafts: bad })).items[0].id;
  const r = await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: m.adapter, assetFor, drafts: bad, approvals: approve(id) });
  assert.equal(r.items[0].state, "rejected_check");
  assert.ok(r.items[0].problems.includes("contains a price"));
  assert.ok(r.items[0].problems.includes("contains a phone number"));
  assert.equal(m.received.length, 0);
});

test("in-memory lock: a second run while one holds the lock does nothing", async () => {
  const store = newStore();
  assert.equal(store.lock("other-run"), true);
  const m = mockMakeAdapter({ mediaHost: HOST() });
  const r = await runCvCampaign({ trigger: "schedule", now: NOW, store, adapter: m.adapter, assetFor, approvals: approve(...ids) });
  assert.equal(r.outcome, "skipped_locked");
  assert.equal(m.received.length, 0);
  store.unlock("other-run");
});

// ---------- durability across processes (local file store) ----------
const CHILD = fileURLToPath(new URL("./cv-campaign.child.ts", import.meta.url));
const runChild = (storeFile: string, logFile: string, approvals: Record<string, string>, now: string, lookupMode = "real") =>
  new Promise<{ code: number; out: string; err: string }>((resolve) => {
    const p = spawn(process.execPath, [...process.execArgv, CHILD, storeFile, logFile, JSON.stringify(approvals), JSON.stringify(ASSETS), now, lookupMode], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => resolve({ code: code ?? -1, out, err }));
  });

test("restart: state saved by one process is read by a new process; nothing is posted twice", async () => {
  const dir = fs.mkdtempSync(path.join(TMP, "restart-"));
  const storeFile = path.join(dir, "queue.json"), logFile = path.join(dir, "destination.jsonl");
  const a = await runChild(storeFile, logFile, approve(UP, TA), NOW);
  assert.equal(a.code, 0, a.err);
  assert.equal(fileDeliveredLog(logFile).count(), 2);
  const b = await runChild(storeFile, logFile, approve(UP, TA, SC), "2026-11-21T10:00:00.000Z");
  assert.equal(b.code, 0, b.err);
  assert.equal(fileDeliveredLog(logFile).count(), 3, "only the newly approved item is added");
  const saved = fileStore(storeFile);
  assert.equal(saved.get(UP)!.state, "delivered_simulated");
  assert.equal(saved.all().length, 3);
  assert.equal(fs.existsSync(`${storeFile}.lock`), false, "lock released");
});

test("two runs at the same time (two processes): the lock lets one work; each item posted exactly once", async () => {
  const dir = fs.mkdtempSync(path.join(TMP, "race-"));
  const storeFile = path.join(dir, "queue.json"), logFile = path.join(dir, "destination.jsonl");
  const res = await Promise.all([runChild(storeFile, logFile, approve(...ids), NOW), runChild(storeFile, logFile, approve(...ids), NOW)]);
  for (const r of res) assert.equal(r.code, 0, r.err);
  const outcomes = res.map((r) => JSON.parse(r.out).outcome);
  const posted = fileDeliveredLog(logFile).all();
  assert.equal(new Set(posted).size, posted.length, "no item posted twice");
  assert.equal(posted.length, 3);
  assert.ok(outcomes.includes("delivered_simulated"), JSON.stringify(outcomes));
  assert.ok(outcomes.every((o) => o === "delivered_simulated" || o === "skipped_locked"), JSON.stringify(outcomes));
});

test("a lock left by a dead run is not stolen: the run is refused until a person clears it", async () => {
  const dir = fs.mkdtempSync(path.join(TMP, "stale-"));
  const storeFile = path.join(dir, "queue.json"), logFile = path.join(dir, "destination.jsonl");
  fs.writeFileSync(`${storeFile}.lock`, JSON.stringify({ owner: "run-dead", pid: 0, at: "2026-11-19T00:00:00.000Z" }));
  const r = await runChild(storeFile, logFile, approve(...ids), NOW);
  assert.equal(JSON.parse(r.out).outcome, "skipped_locked");
  assert.equal(fileDeliveredLog(logFile).count(), 0);
});

// ---------- regression (20.11): "delivering" left over, SAME draft in the next run's list ----------
// Counts the calls themselves, not only what the duplicate-refusing mock ends up holding.
function counting(inner: Adapter, forced?: "found" | "unknown" | "not_found") {
  const calls = { lookup: 0, deliver: 0 };
  const adapter: Adapter = {
    deliver: (e) => { calls.deliver++; return inner.deliver(e); },
    lookup: (id) => { calls.lookup++; return forced ? Promise.resolve(forced) : inner.lookup(id); },
  };
  return { calls, adapter };
}
async function leaveDelivering(store: Store) {
  await runCvCampaign({ trigger: "manual", now: NOW, store, adapter: mockMakeAdapter({ mediaHost: HOST() }).adapter, assetFor });
  const it = store.get(UP)!;
  it.approval = "approved";
  it.state = "delivering"; // as left by a run that stopped mid-send
  store.put(it);
}
const NEXT = "2026-11-21T10:00:00.000Z";

for (const [forced, expDeliver, expState] of [["found", 0, "delivered_simulated"], ["unknown", 0, "unconfirmed"], ["not_found", 1, "delivered_simulated"]] as const) {
  test(`same draft, existing approval, left "delivering", lookup=${forced}: lookup 1, deliver ${expDeliver}, ${expState}`, async () => {
    const store = newStore();
    await leaveDelivering(store);
    const { calls, adapter } = counting(mockMakeAdapter({ mediaHost: HOST() }).adapter, forced);
    await runCvCampaign({ trigger: "schedule", now: NEXT, store, adapter, assetFor, approvals: approve(UP) }); // full CV_DRAFTS: the same draft is in the list
    assert.deepEqual(calls, { lookup: 1, deliver: expDeliver });
    assert.equal(store.get(UP)!.state, expState);
    if (forced === "unknown") assert.match(store.get(UP)!.log.at(-1)!, /needs a manual check; not sent again/);
  });
}

test(`file store + new process: left "delivering" → unknown: no send; then confirmed absent: exactly one send; then nothing`, async () => {
  const dir = fs.mkdtempSync(path.join(TMP, "regress-"));
  const storeFile = path.join(dir, "queue.json"), logFile = path.join(dir, "destination.jsonl");
  await leaveDelivering(fileStore(storeFile));
  assert.equal(fileStore(storeFile).get(UP)!.state, "delivering");

  const r1 = await runChild(storeFile, logFile, approve(UP), NEXT, "unknown");
  assert.equal(r1.code, 0, r1.err);
  assert.deepEqual(JSON.parse(r1.out).calls, { lookup: 1, deliver: 0 });
  assert.equal(fileStore(storeFile).get(UP)!.state, "unconfirmed");
  assert.equal(fileDeliveredLog(logFile).count(), 0);

  const r2 = await runChild(storeFile, logFile, approve(UP), "2026-11-22T10:00:00.000Z", "not_found");
  assert.equal(r2.code, 0, r2.err);
  assert.deepEqual(JSON.parse(r2.out).calls, { lookup: 1, deliver: 1 });
  assert.equal(fileStore(storeFile).get(UP)!.state, "delivered_simulated");
  assert.equal(fileDeliveredLog(logFile).count(), 1);

  const r3 = await runChild(storeFile, logFile, approve(UP), "2026-11-23T10:00:00.000Z");
  assert.deepEqual(JSON.parse(r3.out).calls, { lookup: 0, deliver: 0 });
  assert.equal(fileDeliveredLog(logFile).count(), 1);
});

test("measurement: clicks, browser 'PAID' and verified purchases stay separate; marked simulated", () => {
  const res = measure(UP, [
    { type: "PAGE_VIEW", utm_content: UP }, { type: "PAGE_VIEW", utm_content: UP }, { type: "FORM_STARTED", utm_content: UP },
    { type: "PAID", utm_content: UP }, { type: "PAGE_VIEW", utm_content: "other" },
  ], [{ verified: false, serviceId: "cv_polish", utm_content: UP }, { verified: true, serviceId: "cv_polish", utm_content: UP }]);
  assert.equal(res.simulated, true);
  assert.equal(res.landings, 2);
  assert.equal(res.browserReportedPaid, 1);
  assert.equal(res.verifiedPurchases, 1);
});

test("no real network call happened in any test", () => {
  assert.deepEqual(outbound, []);
  globalThis.fetch = realFetch;
});
