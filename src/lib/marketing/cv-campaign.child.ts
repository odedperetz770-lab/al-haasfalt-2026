// Child process for the durability tests in cv-campaign.test.ts (not a test file itself).
// argv: storeFile deliveredLogFile approvalsJson assetsJson now [lookupMode]
// lookupMode: "real" (default: the mock destination answers) or a forced "found" | "unknown" | "not_found".
// Prints the outcome, the item states and how many times lookup() and deliver() were called.
import { mockMakeAdapter, runCvCampaign, type Adapter, type Asset, type Variant } from "./cv-campaign.ts";
import { fileDeliveredLog, fileStore } from "./cv-campaign-store.ts";

const [storeFile, logFile, approvalsJson, assetsJson, now, lookupMode = "real"] = process.argv.slice(2);
const assets = JSON.parse(assetsJson) as Record<Variant, Asset>;
const host = new Map(Object.values(assets).map((a) => [a.publicUrl!, a.sha256!] as const));
globalThis.fetch = (async () => { throw new Error("BLOCKED: no network in the simulation"); }) as typeof fetch;
const store = fileStore(storeFile);
const { adapter: inner } = mockMakeAdapter({ mediaHost: host, deliveredLog: fileDeliveredLog(logFile) });
const calls = { lookup: 0, deliver: 0 };
const adapter: Adapter = {
  deliver: (e) => { calls.deliver++; return inner.deliver(e); },
  lookup: (id) => { calls.lookup++; return lookupMode === "real" ? inner.lookup(id) : Promise.resolve(lookupMode as "found" | "unknown" | "not_found"); },
};
const r = await runCvCampaign({ trigger: "schedule", now, store, adapter, assetFor: (v) => assets[v], approvals: JSON.parse(approvalsJson) });
process.stdout.write(JSON.stringify({ outcome: r.outcome, states: r.items.map((i) => [i.id, i.state]), calls }));
