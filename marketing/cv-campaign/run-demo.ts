// End-to-end SIMULATION of the CV route, written to a log. No network: fetch is replaced by a trap.
// trigger → service → drafts (site text check) → asset (real files, sha256, PLANNED public URL) → durable queue
// (local file store) → approval gate → envelope (existing MakePayload + media) → MOCK Make adapter
// (503, post-made-but-record-failed, lookup) → simulated measurement.
// Run: node --experimental-strip-types --import <test-resolve-hook> marketing/cv-campaign/run-demo.ts <outDir>
import fs from "node:fs";
import path from "node:path";
import { CV_SERVICES, measure, mockMakeAdapter, runCvCampaign, type Variant } from "../../src/lib/marketing/cv-campaign.ts";
import { assetFromFile, fileDeliveredLog, fileStore } from "../../src/lib/marketing/cv-campaign-store.ts";

const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const outbound: string[] = [];
globalThis.fetch = (async (u: unknown) => { outbound.push(String(u)); throw new Error("BLOCKED: no real network in the simulation"); }) as typeof fetch;

const lines: string[] = [];
const log = (s: string) => { lines.push(s); console.log(s); };
const PUB = "https://al-haasfalt.com/marketing/cv"; // PLANNED address: nothing is uploaded in this simulation
const IMG = assetFromFile(path.join(OUT, "cv-card-1080x1350.png"), "image", 1080, 1350, PUB);
const VID = assetFromFile(path.join(OUT, "cv-reel-1080x1920.mp4"), "video", 1080, 1920, PUB, 15);
const assets: Record<Variant, typeof IMG> = { upgrade: IMG, scratch: IMG, tailored: VID };
const host = new Map([[IMG.publicUrl!, IMG.sha256!], [VID.publicUrl!, VID.sha256!]]);
const work = fs.mkdtempSync(path.join(OUT, "sim-"));
const storeFile = path.join(work, "queue.json"), destFile = path.join(work, "destination.jsonl");
const dest = fileDeliveredLog(destFile);

log("== 1. service input (approved prices; posts carry no price by Oded's rule)");
for (const s of CV_SERVICES) log(`   ${s.id}: ${s.name} | ${s.url} | ${s.priceIls} ₪ | not proven: ${s.notProven.length} items`);
log("== 2. assets (real files; public URL is PLANNED, not uploaded)");
for (const a of [IMG, VID]) log(`   ${a.kind} ${path.basename(a.file)} ${a.width}x${a.height}${a.durationSec ? ` ${a.durationSec}s` : ""} sha256=${a.sha256!.slice(0, 16)}… → ${a.publicUrl}`);

log("\n== 3. run A (schedule), nothing approved yet, local file store");
const a = await runCvCampaign({ trigger: "schedule", now: "2026-11-22T10:00:00.000Z", store: fileStore(storeFile), adapter: mockMakeAdapter({ mediaHost: host, deliveredLog: dest }).adapter, assetFor: (v) => assets[v] });
log(`   outcome: ${a.outcome}`);
for (const i of a.items) log(`   ${i.id} [${i.variant}] media=${i.asset?.kind} check=${i.problems.length ? i.problems.join("; ") : "ok"} state=${i.state}`);
const [up, sc, ta] = a.items.map((i) => i.id);

log("\n== 4. run B (store re-opened from disk), 'upgrade' + 'tailored' approved;");
log("      destination: 503 twice, then one post is made but its id record fails");
const mB = mockMakeAdapter({ mediaHost: host, deliveredLog: dest, failTimes: 2, recordFailTimes: 1 });
const b = await runCvCampaign({ trigger: "manual", now: "2026-11-22T12:00:00.000Z", store: fileStore(storeFile), adapter: mB.adapter, assetFor: (v) => assets[v], approvals: { [up]: "approved", [ta]: "approved" } });
log(`   outcome: ${b.outcome}`);
for (const i of b.items) { log(`   ${i.id} [${i.variant}] approval=${i.approval} state=${i.state} attempts=${i.attempts}`); for (const l of i.log.slice(1)) log(`      ${l}`); }
for (const e of mB.received) log(`   adapter received ${e.item_id}: image_url=${e.payload.image_url ?? "null"} media=${e.media.type} ${e.media.url} test=${e.payload.test}`);

log("\n== 5. run C (store re-opened): unconfirmed items are looked up, NOT sent again");
const mC = mockMakeAdapter({ mediaHost: host, deliveredLog: dest });
for (const id of mB.unrecorded) mC.unrecorded.add(id); // the post exists at the destination even though its record failed
const c = await runCvCampaign({ trigger: "schedule", now: "2026-11-23T10:00:00.000Z", store: fileStore(storeFile), adapter: mC.adapter, assetFor: (v) => assets[v], approvals: { [up]: "approved", [ta]: "approved" } });
for (const i of c.items) log(`   ${i.id} [${i.variant}] state=${i.state}  last: ${i.log.at(-1)}`);
log(`   new sends in run C: ${mC.received.length}`);

log("\n== 6. missing media: image not hosted → asset_unavailable, nothing sent");
const unhosted = { ...IMG, publicUrl: null };
const mD = mockMakeAdapter({ mediaHost: host });
const d = await runCvCampaign({ trigger: "manual", now: "2026-11-23T11:00:00.000Z", store: fileStore(path.join(work, "queue-unhosted.json")), adapter: mD.adapter, assetFor: () => unhosted, approvals: { [sc]: "approved" } });
log(`   ${sc} state=${d.items.find((i) => i.id === sc)!.state}; sent=${mD.received.length}`);

log("\n== 7. measurement (SIMULATED numbers, not a report)");
log(`   ${JSON.stringify(measure(up, [{ type: "PAGE_VIEW", utm_content: up }, { type: "PAGE_VIEW", utm_content: up }, { type: "FORM_STARTED", utm_content: up }, { type: "PAID", utm_content: up }], [{ verified: true, serviceId: "cv_polish", utm_content: up }]))}`);

const distinct = new Set([...dest.all(), ...mB.unrecorded]);
log(`\n== mock destination: ${dest.count() + mB.unrecorded.size} post(s) for ${distinct.size} distinct item(s); real network calls: ${outbound.length}`);
fs.writeFileSync(path.join(OUT, "run-demo.log"), lines.join("\n") + "\n");
fs.writeFileSync(path.join(OUT, "make-envelope-example.json"), JSON.stringify({
  note: "SIMULATION. payload = existing MakePayload (make-publisher.ts), test: true. media is the transfer contract; for a video image_url stays null. URLs are PLANNED, nothing is uploaded.",
  image: mB.received.find((e) => e.media.type === "image") ?? null,
  video: mB.received.find((e) => e.media.type === "video") ?? null,
}, null, 2));
fs.rmSync(work, { recursive: true, force: true });
