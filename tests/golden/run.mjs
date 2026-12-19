// Runs tests/golden/cases.json against /api/qa/golden-run and writes tests/golden/out/results.json.
// Usage: GOLDEN_RUN_TOKEN=... node tests/golden/run.mjs [baseUrl] [caseId,...]
// Uses the real AI of the target site (costs a little); stores nothing on the site.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const base = (process.argv[2] || "https://al-haasfalt.com").replace(/\/$/, "");
const only = process.argv[3]?.split(",");
const token = process.env.GOLDEN_RUN_TOKEN || "";
if (!token) { console.error("GOLDEN_RUN_TOKEN is not set"); process.exit(2); }
const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")).filter((c) => !only || only.includes(c.id));
const results = [];
for (const c of cases) {
  const body = { service: c.service, freeText: c.freeText, facts: c.facts, legalDomain: c.legalDomain, files: c.files };
  const t0 = Date.now();
  let status = 0, json = null, err = "";
  try {
    const r = await fetch(base + "/api/qa/golden-run", { method: "POST", headers: { "Content-Type": "application/json", "x-golden-token": token }, body: JSON.stringify(body) });
    status = r.status;
    json = await r.json().catch(() => null);
  } catch (e) { err = String(e); }
  results.push({ id: c.id, service: c.service, kind: c.kind, status, wallMs: Date.now() - t0, err, response: json });
  console.log(c.id, status, Date.now() - t0, "ms", json?.ok === false ? json.error : "");
}
mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
writeFileSync(new URL("./out/results.json", import.meta.url), JSON.stringify(results, null, 1));
console.log("wrote tests/golden/out/results.json");
