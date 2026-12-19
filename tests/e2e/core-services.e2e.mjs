// End-to-end QA of the five core services against the LOCAL Worker (wrangler dev --local, port 8797).
// Usage: node tests/e2e/core-services.e2e.mjs [--only=cv-custom,cv-polish,small-claim,driver-shield,goready] [--vp=mobile|desktop]
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, Session, d1, BASE, ART } from "./harness.mjs";
import { makeCvFixtures, makeTicketPdf, makePhotoPng, hebrewChecks, pdfText, docxText } from "./lib.mjs";
import { services } from "./services.mjs";
import { writeReport, FINDINGS } from "./report.mjs";
import { realAi } from "./svc-real-ai.mjs";
import { neutralizeOldJobs, makeTicketImage } from "./real-ai.mjs";

const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || "").split("=")[1];
const only = arg("only")?.split(",");
const onlyVp = arg("vp")?.split(",");
// --real-ai: real Anthropic calls (costs money): mobile only (plus desktop for cv-custom), runs the deferred jobs and checks the real deliverables.
const REAL = process.argv.includes("--real-ai");

const results = [];
const bugs = [];

const fixtures = {
  person: {
    name: "דנה כהן-לוי",
    phone: "052-3456781",
    email: "dana.levi.e2e@example.com",
    cvLines: [
      "תקציר: סוכנת מכירות שטח עם 7 שנות ניסיון בתחום B2B, ניהול תיק לקוחות של 120 לקוחות פעילים באזור המרכז והשרון.",
      "ניסיון תעסוקתי:",
      "סוכנת מכירות שטח – אלפא כלי עבודה בע\"מ (2019 – 2024): פתיחת 25 נקודות מכירה חדשות, עמידה ביעד חודשי ב-11 מתוך 12 חודשים, גידול של 18% במחזור התיק.",
      "נציגת מכירות – בטא חומרי בניין (2016 – 2019): ניהול קו לקוחות קבלנים, גבייה ושירות לקוחות.",
      "השכלה: תעודת הסמכה במכירות ושיווק, המכללה למינהל, 2016.",
      "כישורים: CRM, Excel, משא ומתן, ניהול זמן, היכרות עם שוק הבנייה והתשתיות.",
      "שפות: עברית (שפת אם), אנגלית (טובה). רישיון נהיגה ב', רכב חברה.",
    ],
  },
};

async function main() {
  const { docxPath, pdfPath } = await makeCvFixtures(fixtures.person);
  fixtures.docxPath = docxPath;
  fixtures.pdfPath = pdfPath;
  fixtures.ticketPdf = await makeTicketPdf();
  fixtures.photoPng = await makePhotoPng("fixture-photo.png");
  fixtures.helpers = { hebrewChecks, pdfText, docxText };

  // CHROME=/path/to/chrome when the bundled Playwright browser is not installed (sandboxes, CI images).
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  if (REAL) {
    // Jobs queued by earlier (fixture) runs must not spend real AI calls.
    neutralizeOldJobs();
    fixtures.realAi = true;
    // A Hebrew ticket picture drawn with Chromium, for the vision model to read.
    fixtures.ticketImage = await makeTicketImage(browser, { authority: "משטרת ישראל - מרכז פניות נהגים", number: "987654321", plate: "12345678", date: "12.03.2026 08:40", place: "כביש 4, מחלף גלילות", offense: "נסיעה במהירות העולה על המותרת", fine: "500", points: "4", owner: "משה ביטון" });
  }
  for (const svc of services) {
    if (only && !only.includes(svc.id)) continue;
    if (REAL && !realAi[svc.id]) continue;
    // API contract checks once per service (no browser).
    const api = REAL ? { checks: [] } : await svc.api(fixtures).catch((e) => ({ checks: [{ name: "api harness", ok: false, detail: String(e) }] }));
    for (const vp of svc.once ? ["desktop"] : REAL ? (svc.id === "cv-custom" ? ["mobile", "desktop"] : ["mobile"]) : ["mobile", "desktop"]) {
      if (onlyVp && !onlyVp.includes(vp) && !svc.once) continue;
      const s = await new Session(browser, vp).open();
      if (REAL) s.prefix = "ai-";
      const rec = { service: svc.id, viewport: svc.once ? "n/a" : vp, status: "PASS", steps: [], files: [], problems: [], envLimited: [], timings: [], finalScreen: "" };
      const t0 = Date.now();
      try {
        await svc.run(s, rec, fixtures);
        if (REAL) { rec.envLimited = []; await realAi[svc.id](s, rec, fixtures); }
      } catch (e) {
        rec.status = "FAIL";
        rec.problems.push("flow aborted: " + String(e.message || e).split("\n")[0] + " @ " + ((String(e.stack).match(/(svc-[\w-]+\.mjs:\d+)/) || [])[1] || "?"));
        try { await s.shot(`${svc.id}-FAILED`); } catch {}
      }
      rec.ms = Date.now() - t0;
      rec.consoleErrors = s.consoleErrors;
      rec.consoleNoise = [...new Set(s.noise)].slice(0, 10);
      rec.timings = s.timings;
      for (const t of s.timings) if (t.ms > (REAL ? 60000 : 10000)) rec.problems.push(`slow request ${t.method} ${t.url} ${t.ms}ms`);
      for (const t of s.timings) {
        if (t.status < 500 || (t.status === 503 && /draft-pdf/.test(t.url))) continue;
        // Company lookup proxies the public company registry, which the sandbox cannot reach.
        if (t.status === 502 && /\/api\/company\/search/.test(t.url)) { if (!rec.envLimited.some((x) => x.includes("company/search"))) rec.envLimited.push("/api/company/search needs the external company registry (no network here)"); continue; }
        rec.problems.push(`HTTP ${t.status} from ${t.method} ${t.url}`);
      }
      if (s.consoleErrors.length) rec.problems.push(`${s.consoleErrors.length} console error(s): ${s.consoleErrors.slice(0, 3).join(" || ")}`);
      rec.api = api;
      if (rec.problems.length) rec.status = "FAIL";
      else if (rec.envLimited.length) rec.status = "PASS (with ENV-LIMITED parts)";
      results.push(rec);
      console.log(`[${rec.status}] ${svc.id} ${vp} (${rec.ms} ms)` + (rec.problems.length ? "\n   - " + rec.problems.join("\n   - ") : ""));
      await s.close();
    }
    const apiFail = api.checks.filter((c) => !c.ok);
    for (const f of apiFail) console.log(`   [API FAIL] ${svc.id}: ${f.name} -> ${f.detail}`);
  }
  await browser.close();
  const meta = { base: BASE, date: new Date().toISOString() };
  writeFileSync(join(ART, REAL ? "report-real-ai.json" : "report.json"), JSON.stringify({ ...meta, findings: FINDINGS, results }, null, 2));
  if (REAL) writeReport(results, meta, "REPORT-REAL-AI.md", "real Anthropic AI");
  else if (!only && !onlyVp) writeReport(results, meta);
  const failed = results.filter((r) => r.status === "FAIL" || r.api?.checks?.some((c) => !c.ok));
  console.log(`\n${results.length} runs, ${failed.length} with failures. Report: tests/e2e/artifacts/report.json`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
