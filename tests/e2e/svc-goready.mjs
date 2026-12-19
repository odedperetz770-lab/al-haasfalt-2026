// 5. GoReady: (a) /goready/ evidence upload -> payment; (b) /services/legal-tech/goready/ analyzer -> paid evidence report (HTML download).
import { readFileSync } from "node:fs";
import { BASE } from "./harness.mjs";
import { hebrewChecks, makeWav, BAD_TEXT } from "./lib.mjs";
import { badInput, call, row, center, fillSel, tick, sideEffects, finish } from "./svc-common.mjs";

export const P = { name: "רונית שמעוני", phone: "050-7654321", email: "ronit.shimoni.e2e@example.com" };
export const CONTRACT = "הסכם הפצה ועמלות בין אלפא הפצה בע\"מ לבין רונית שמעוני. סעיף 4: הסוכנת תהיה זכאית לעמלה בשיעור של 8% מכל מכירה שנסגרה באזור המרכז. סעיף 5: העמלה תשולם עד ה-10 בכל חודש עבור החודש שקדם לו. סעיף 7: ההסכם יעמוד בתוקף שנה מיום החתימה.";
export const ACTUALS = "דוח מכירות ינואר 2026: סך מכירות באזור המרכז 100,000 ₪. עמלה ששולמה בפועל: 5,000 ₪ (5%). דוח מכירות פברואר 2026: סך מכירות 80,000 ₪, עמלה ששולמה: 4,000 ₪ (5%). התשלום לחודש ינואר התקבל ב-25 בפברואר.";
export const STORY = "עבדתי כסוכנת הפצה בחברה במשך שנתיים. מאז ינואר מקטינים לי את העמלה מ-8% ל-5% ללא הסכמה בכתב, ומאחרים בתשלום. מצורפים ההסכם, דוחות המכירות והתכתבות בוואטסאפ.";

export const goready = {
  id: "goready",
  async run(s, rec, fx) {
    const p = s.page;
    // ---------- (a) /goready/ ----------
    await s.goto("/goready/?oded=1");
    rec.steps.push("opened /goready/");
    await fillSel(p, "#goready-name", P.name); await fillSel(p, "#goready-phone", P.phone); await fillSel(p, "#goready-email", P.email);
    await p.locator("#goready-legal-domain").selectOption("עבודה");
    await fillSel(p, "#goready-free-text", STORY);
    await p.setInputFiles("#files-docs", [fx.docxPath, fx.pdfPath]);
    await p.setInputFiles("#files-images", [fx.photoPng]);
    await p.setInputFiles("#files-audio", [makeWav()]);
    await fillSel(p, "#goready-transcript", "רונית: אמרתם לי שהעמלה היא 8%. מנהל: נבדוק את זה ונחזור אליך. (לא חזרו)");
    await fillSel(p, "#goready-links", "https://example.com/sales-report-jan-2026");
    await tick(p, "#goready-privacy");
    await center(p.locator("#goready-submit-btn"));
    await p.locator("#goready-submit-btn").click();
    await p.waitForFunction(() => !!document.querySelector('[data-payment-gate="goready"].is-unlocked') || /✗/.test(document.getElementById("processing-logs")?.textContent || ""), null, { timeout: 45000 });
    if (!(await p.locator('[data-payment-gate="goready"].is-unlocked').count())) throw new Error("goready upload rejected: " + (await p.locator("#processing-logs").innerText()).slice(0, 150));
    const reqId = await p.evaluate(() => sessionStorage.getItem("goready-service-request-id"));
    rec.reqId = reqId;
    rec.steps.push("evidence upload accepted, request created");
    const pay = await s.payViaBypass("goready");
    rec.steps.push("paid via test-bypass: " + pay.slice(0, 60));
    await p.waitForTimeout(500);
    const chkA = await s.finalChecks('[data-payment-gate="goready"]');
    for (const x of chkA.problems) rec.problems.push("goready payment screen: " + x);
    await s.shot("goready-upload");
    const sr = row("SELECT id, service_type, status, json_extract(payload_json,'$.aiJob.kind') AS ai_job FROM service_requests WHERE id='" + reqId + "'")[0] || {};
    sideEffects(rec, "D1 service_requests", sr);
    const files = row("SELECT original_filename, file_size FROM cv_files WHERE service_request_id='" + reqId + "'");
    sideEffects(rec, "D1 cv_files (R2 uploads)", { rows: files.length, names: files.map((f) => f.original_filename) });
    if (sr.status !== "PAID") rec.problems.push("service_requests.status is " + sr.status + ", expected PAID");
    if (files.length < 4) rec.problems.push("expected 4 uploaded files stored (docx, pdf, image, audio), got " + files.length);
    rec.envLimited.push("/goready/ post-payment AI analysis + report email (finishGoReadyJob needs ANTHROPIC_API_KEY + cron)");

    // ---------- (b) analyzer + paid compile-report ----------
    // /services/legal-tech/goready/ now 301s to /goready/; the analyzer lives in the portal's GoReady tab.
    await s.goto("/services/legal-tech/?oded=1");
    await p.locator("#tab-btn-goready").click();
    await p.locator("#gr-dispute-type").waitFor({ state: "visible", timeout: 10000 });
    rec.steps.push("opened /services/legal-tech/ → GoReady tab (analyzer)");
    await p.locator("#gr-dispute-type").selectOption("agent_distribution");
    await fillSel(p, "#gr-claimant-name", P.name);
    await fillSel(p, "#gr-respondent-name", "אלפא הפצה בע\"מ");
    await fillSel(p, "#gr-contract-text", CONTRACT);
    await fillSel(p, "#gr-actuals-text", ACTUALS);
    await p.setInputFiles("#gr-contract-file", fx.docxPath);
    await p.setInputFiles("#gr-actuals-file", fx.pdfPath);
    await center(p.locator("#gr-analyze-btn"));
    await p.locator("#gr-analyze-btn").click();
    await p.waitForFunction(() => !document.getElementById("gr-results-section")?.classList.contains("hidden") || /לא זמין כרגע/.test(document.getElementById("gr-form-feedback")?.textContent || ""), null, { timeout: 150000 });
    if (/לא זמין כרגע/.test(await p.locator("#gr-form-feedback").innerText().catch(() => ""))) {
      rec.envLimited.push("GoReady analyzer needs ANTHROPIC_API_KEY; without it the page stays on the form with a clear message (checked)");
      finish(rec, await s.finalChecks("#gr-analyze-form"), await s.shot("goready"));
      return;
    }
    const cards = await p.locator("#gr-arguments-container input[type=checkbox]").count();
    rec.steps.push("analysis done: " + cards + " argument card(s), total gap " + (await p.locator("#gr-total-potential-gap").innerText()));
    if (!cards) {
      // Without an Anthropic key the analyzer answers "needs manual review" (modelUsed: none). The customer must see that message.
      const res = await p.locator("#gr-results-section").innerText();
      if (/בדיקה ידנית/.test(res)) { rec.envLimited.push("GoReady analyzer needs ANTHROPIC_API_KEY; without it the page shows the manual-review message (checked)"); finish(rec, await s.finalChecks("#gr-results-section"), await s.shot("goready")); return; }
      rec.problems.push("analyzer returned no argument cards and no manual-review message");
    }
    for (let i = 0; i < cards; i++) { const c = p.locator("#gr-arguments-container input[type=checkbox]").nth(i); if (!(await c.isChecked())) await c.check({ force: true }).catch(() => {}); }
    const resText = await p.locator("#gr-results-section").innerText();
    for (const [src, flags] of BAD_TEXT.map((r) => [r.source, r.flags])) { const m = resText.match(new RegExp(src, flags)); if (m) rec.problems.push("analyzer results contain bad text: " + m[0]); }
    const chkB = await s.finalChecks("#gr-results-section");
    for (const x of chkB.problems) rec.problems.push("analyzer results: " + x);
    // compile needs payment first: the button sends the visitor to the payment box
    await center(p.locator("#gr-compile-report-btn"));
    await p.locator("#gr-compile-report-btn").click();
    await p.waitForTimeout(800);
    await s.settle();
    const payB = await s.payViaBypass(null, '.service-payment-card[data-service-id="goready"]');
    rec.steps.push("analyzer payment via test-bypass: " + payB.slice(0, 50));
    await center(p.locator("#gr-compile-report-btn"));
    await p.locator("#gr-compile-report-btn").click();
    await p.locator("#gr-report-container").waitFor({ state: "visible", timeout: 30000 });
    await p.waitForTimeout(400);
    const prev = await p.locator("#gr-report-preview-box").innerText();
    rec.reportTextLength = prev.length;
    for (const i of hebrewChecks(prev, [P.name, "אלפא הפצה"])) rec.problems.push("report text: " + i);
    if (prev.length < 300) rec.problems.push("report preview is suspiciously short (" + prev.length + " chars)");
    const chk = await s.finalChecks("#gr-report-container");
    finish(rec, chk, await s.shot("goready"));
    // the file the customer gets: HTML download (client-side Blob)
    const dlPromise = p.waitForEvent("download", { timeout: 15000 }).catch(() => null);
    await center(p.locator("#gr-download-btn"));
    await p.locator("#gr-download-btn").click();
    const dl = await dlPromise;
    if (!dl) rec.problems.push("download button produced no file");
    else {
      const { fileURLToPath } = await import("node:url");
      const out = fileURLToPath(new URL("./artifacts/goready-report-" + s.vpName + ".html", import.meta.url));
      await dl.saveAs(out);
      const html = readFileSync(out, "utf8");
      const text = html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
      const issues = hebrewChecks(text, [P.name]);
      rec.files.push({ name: dl.suggestedFilename(), type: "html", size: Buffer.byteLength(html), textIssues: issues });
      if (Buffer.byteLength(html) < 2048) rec.problems.push("report HTML under 2 KB");
      for (const i of issues) rec.problems.push("downloaded report: " + i);
      if (!/dir=["']rtl["']|direction:\s*rtl/i.test(html)) rec.problems.push("downloaded report HTML is not marked RTL");
      if (/\b(undefined|NaN|\[object Object\])\b/.test(text)) rec.problems.push("downloaded report contains undefined/NaN/[object Object]");
    }
    rec.envLimited.push("The report 'PDF' is the browser print dialog (window.print) of the HTML report; not automatable in headless Chromium, the HTML download is verified instead");
  },
  async api(fx) {
    const checks = [];
    await badInput(checks, "goready/analyze empty JSON", "/api/goready/analyze", { json: {} });
    await badInput(checks, "goready/analyze no body", "/api/goready/analyze", { raw: "" }, { allow: [400, 422, 500] });
    await badInput(checks, "goready/compile-report without payment", "/api/goready/compile-report", { json: {} });
    await badInput(checks, "goready/compile-report bad paymentRef", "/api/goready/compile-report", { json: { paymentRef: "nope", selectedDiscrepancyIds: [], allDiscrepancies: [] } });
    await badInput(checks, "submit-goready empty multipart", "/api/submit-goready", { form: new FormData() });
    await badInput(checks, "submit-goready no body", "/api/submit-goready", { raw: "" });
    await badInput(checks, "goready/upload-document no files", "/api/goready/upload-document", { form: new FormData() });
    const ok = await call("/api/goready/analyze", { json: { contractText: CONTRACT, actualsData: ACTUALS, disputeType: "agent_distribution" } });
    checks.push({ name: "goready/analyze success returns JSON {ok, discrepancies}", ok: ok.status === 200 && ok.data?.ok === true && Array.isArray(ok.data.discrepancies), status: ok.status, ms: ok.ms, detail: ok.text.slice(0, 120) });
    return { checks };
  },
};
