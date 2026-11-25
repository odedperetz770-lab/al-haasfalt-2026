// Writes tests/e2e/REPORT.md (English) from the run results.
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** Findings that came out of the runs (kept here so the report always lists them). */
export const FINDINGS = [
  { id: "F1", severity: "BUG (fixed)", where: "src/components/ServicePaymentBox.astro", text: "After a verified test-bypass / 100% coupon payment the click handler referenced an undeclared variable (freeButton). The server had already recorded the payment, but the catch branch showed 'could not verify' and the success screen never appeared." },
  { id: "F2", severity: "NOTE", where: "/services/cv-polish/", text: "The 301 to /services/cv/ drops the query string (static build, Astro.url.search is empty at build time), so ?track= / ?mode= links through the old address lose their parameter." },
  { id: "F3", severity: "NIT", where: "SmallClaimWizard.astro (PDF button)", text: "When the PDF service is unavailable the message repeats the print-button suggestion twice (server text + client suffix). Wording belongs to Oded, left unchanged." },
  { id: "F4", severity: "ENV", where: "worker", text: "No post-payment deliverable can be produced locally: every core service queues a deferred AI job (runDeferredAiJobs) that needs ANTHROPIC_API_KEY and the cron trigger; DOC_AI_FIXTURE only covers the documents flows. Designed PDFs also need the BROWSER binding." },
];

export function writeReport(results, meta, file = "REPORT.md", mode = "DOC_AI_FIXTURE=1") {
  const L = [];
  const date = meta.date.slice(0, 10);
  L.push(`# E2E report: five core services (${date})`, "", `Local Worker ${meta.base} (wrangler dev --local, ${mode}, local D1/R2). Never run against production.`, "");
  L.push("## Result table", "", "| Service | Viewport | Result | Final screen | Files | API checks | Slowest request |", "|---|---|---|---|---|---|---|");
  for (const r of results) {
    const api = r.api?.checks || [];
    const apiOk = api.filter((c) => c.ok).length;
    const slow = [...(r.timings || [])].sort((a, b) => b.ms - a.ms)[0];
    const files = (r.files || []).length ? `${r.files.length} (${[...new Set(r.files.map((f) => f.type))].join("/")})` : "0";
    L.push(`| ${r.service} | ${r.viewport} | ${r.status}${r.problems.length ? " (" + r.problems.length + " problems)" : ""} | ${r.finalScreen ? "`" + r.finalScreen.split(/[\\/]/).pop() + "`" : "-"} | ${files} | ${api.length ? apiOk + "/" + api.length : "-"} | ${slow ? slow.ms + " ms " + slow.url : "-"} |`);
  }
  L.push("", "## Per service detail", "");
  for (const r of results) {
    L.push(`### ${r.service} / ${r.viewport}: ${r.status}`, "");
    if (r.steps?.length) { L.push("Steps:"); r.steps.forEach((x) => L.push(`- ${x}`)); L.push(""); }
    if (r.files?.length) {
      L.push("Files:");
      r.files.forEach((f) => L.push(`- ${f.name}: ${f.type}, ${f.size} B${f.pages ? ", " + f.pages + " page(s)" : ""}, text check ${f.textIssues?.length ? "FAILED " + f.textIssues.join("; ") : "ok"}`));
      L.push("");
    }
    if (r.sideEffects?.length) { L.push("Side effects (local D1/R2):"); r.sideEffects.forEach((x) => { const { label, ...rest } = x; L.push(`- ${label}: ${JSON.stringify(rest)}`); }); L.push(""); }
    const bad = (r.api?.checks || []).filter((c) => !c.ok);
    if (r.api?.checks?.length) L.push(`API contract checks: ${r.api.checks.length - bad.length}/${r.api.checks.length} ok` + (bad.length ? "; failing: " + bad.map((c) => `${c.name} (${c.detail})`).join("; ") : ""), "");
    if (r.envLimited?.length) { L.push("ENV-LIMITED:"); r.envLimited.forEach((x) => L.push(`- ${x}`)); L.push(""); }
    if (r.notes?.length) { L.push("Notes:"); r.notes.forEach((x) => L.push(`- ${x}`)); L.push(""); }
    if (r.problems?.length) { L.push("Problems:"); r.problems.forEach((x) => L.push(`- ${x}`)); L.push(""); }
    if (r.consoleNoise?.length) L.push(`Ignored console noise (third party / sandbox): ${r.consoleNoise.length} message(s).`, "");
  }
  L.push("## Bugs and findings", "");
  FINDINGS.forEach((f) => L.push(`- ${f.id} [${f.severity}] ${f.where}: ${f.text}`));
  L.push("", "## Re-run", "", "```", "npm run build   # only if source changed", "node tests/e2e/setup-local-db.mjs --fresh   # optional fresh local D1 (stop wrangler first)", "npm run e2e:core", "```", "");
  writeFileSync(join(here, file), L.join("\n"));
}
