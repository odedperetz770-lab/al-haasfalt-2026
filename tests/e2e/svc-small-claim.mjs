// 3. Small claims: the 5-step wizard (free, deterministic, on-screen draft) + the filing form (evidence upload, payment).
import { readFileSync } from "node:fs";
import { BASE } from "./harness.mjs";
import { hebrewChecks, pdfText } from "./lib.mjs";
import { badInput, call, row, center, fillSel, tick, sideEffects, finish } from "./svc-common.mjs";

export const P = { name: "יוסי אברהם", id: "123456782", address: "רחוב הרצל 25, תל אביב - יפו, 6578125", phone: "052-3456781", email: "yossi.avraham.e2e@example.com" };
export const D = { name: "אלפא שיפוצים בע\"מ", id: "515000000", address: "רחוב הסדנאות 7, חולון", phone: "03-5551234", email: "office.alpha.e2e@example.com" };
export const STORY = "ביום 01/06/2026 התקשרתי בהסכם עם הנתבעת לשיפוץ מטבח בדירתי בתל אביב תמורת 18,000 ₪. שילמתי מקדמה בסך 8,500 ₪ בהעברה בנקאית. הנתבעת לא התייצבה לעבודה בתאריך שנקבע, ולאחר שתי תזכורות בכתב ושיחות טלפון נוספות לא החלה בביצוע. ביום 20/06/2026 שלחתי דרישה בכתב להחזר המקדמה, ועד היום לא התקבלה כל תשובה.";
export const DAMAGES = "החזר המקדמה ששולמה: 8,500 ₪\nהוצאות משפט ואגרה לפי החלטת בית המשפט";

export const smallClaim = {
  id: "small-claim",
  async run(s, rec, fx) {
    const p = s.page;
    await s.goto("/services/small-claim-filing/?oded=1");
    rec.steps.push("opened /services/small-claim-filing/");
    const next = async () => { const b = p.locator("#sc-wizard-form .sc-next-btn:visible").first(); await center(b); await b.click(); await p.waitForTimeout(250); };
    // step 1
    await fillSel(p, "#sc-p-name", P.name); await fillSel(p, "#sc-p-id", P.id); await fillSel(p, "#sc-p-address", P.address);
    await fillSel(p, "#sc-p-phone", P.phone); await fillSel(p, "#sc-p-email", P.email);
    await next();
    // step 2
    await p.locator("#sc-step-2").waitFor({ state: "visible" });
    await fillSel(p, "#sc-d-name", D.name); await fillSel(p, "#sc-d-id", D.id); await fillSel(p, "#sc-d-address", D.address);
    await fillSel(p, "#sc-d-phone", D.phone); await fillSel(p, "#sc-d-email", D.email); await fillSel(p, "#sc-court-city", "תל אביב - יפו");
    await next();
    // step 3
    await p.locator("#sc-step-3").waitFor({ state: "visible" });
    await fillSel(p, "#sc-incident-date", "01/06/2026");
    const chip = p.locator(".sc-topic-chip:visible").first();
    if (await chip.count()) { await center(chip); await chip.click(); }
    await fillSel(p, "#sc-story", STORY);
    await next();
    // step 4
    await p.locator("#sc-step-4").waitFor({ state: "visible" });
    await fillSel(p, "#sc-amount", "8500");
    await fillSel(p, "#sc-damages-breakdown", DAMAGES);
    const fee = await p.locator("#sc-live-fee-val").innerText().catch(() => "");
    rec.steps.push("step 4: amount 8,500, live fee shown: " + fee);
    await next();
    // step 5: review + declaration + submit
    await p.locator("#sc-step-5").waitFor({ state: "visible" });
    const summary = await p.locator("#sc-claim-review-summary").innerText();
    for (const w of [P.name, D.name]) if (!summary.includes(w)) rec.problems.push("review summary is missing '" + w + "'");
    await tick(p, "#sc-declaration-checkbox");
    const sub = p.locator("#sc-submit-claim-btn");
    await center(sub);
    await sub.click();
    await p.locator("#sc-result-pane").waitFor({ state: "visible", timeout: 30000 });
    rec.steps.push("wizard produced the on-screen claim draft (/api/services/small-claim/process)");
    await p.waitForTimeout(500);
    const docText = await p.locator("#sc-document-preview").innerText();
    rec.draftTextLength = docText.length;
    const issues = hebrewChecks(docText, [P.name, D.name, "תביעה", "8,500"]);
    for (const i of issues) rec.problems.push("draft text: " + i);
    // Before payment the wizard shows a partial preview by design (the full draft comes after payment).
    if (docText.length < 150) rec.problems.push("draft preview is suspiciously short (" + docText.length + " chars)");
    const chkWizard = await s.finalChecks("#sc-result-pane");
    finish(rec, chkWizard, await s.shot("small-claim"));

    // The PDF button: real PDF when the BROWSER binding exists, otherwise a clear Hebrew message (never a silent failure).
    const pdfBtn = p.locator("#sc-download-pdf-btn");
    if (!(await pdfBtn.isVisible().catch(() => false))) {
      rec.steps.push("no free draft PDF before payment (by design: the full document is delivered after payment)");
    } else {
    await center(pdfBtn);
    const dlPromise = p.waitForEvent("download", { timeout: 15000 }).catch(() => null);
    await pdfBtn.click();
    const dl = await dlPromise;
    if (dl) {
      const path = require_path(rec, s, dl);
      const buf = readFileSync(await path);
      const r = await pdfText(buf);
      rec.files.push({ name: dl.suggestedFilename(), type: "pdf", size: buf.length, pages: r.pages, textIssues: hebrewChecks(r.text, [P.name], { perWord: true }) });
      if (buf.length < 2048) rec.problems.push("PDF is under 2 KB");
      for (const i of hebrewChecks(r.text, [P.name], { perWord: true })) rec.problems.push("PDF text: " + i);
    } else {
      const st = (await p.locator("#sc-pdf-status").innerText().catch(() => "")).trim();
      if (!st) rec.problems.push("PDF button: no download and no status message");
      else rec.envLimited.push("Draft PDF (/api/documents/draft-pdf -> cvHtmlToPdf) needs the Cloudflare BROWSER binding, which wrangler --local lacks; the UI answered: '" + st.slice(0, 90) + "'");
    }
    }

    // ---- filing form (step 2 of the page): evidence + contact -> payment ----
    // The customer moves on with "לקבלת המסמך המלא" (#sc-get-full-btn), which opens step 2.
    const getFull = p.locator("#sc-get-full-btn");
    if (await getFull.isVisible().catch(() => false)) { await center(getFull); await getFull.click(); await p.waitForTimeout(600); }
    await p.locator("#sc-transcript").waitFor({ state: "visible", timeout: 10000 }).catch(() => rec.problems.push("'לקבלת המסמך המלא' did not open the filing step"));
    const carried = await p.locator("#sc-carried").isVisible().catch(() => false);
    rec.steps.push("filing form: wizard data carried over = " + carried);
    const vis = async (id) => p.locator(id).first().isVisible().catch(() => false);
    const fillIfShown = async (id, v) => { if (await vis(id)) await fillSel(p, id, v); else rec.steps.push("(" + id + " is carried over from the wizard, not shown)"); };
    await fillIfShown("#sc-name", P.name); await fillIfShown("#sc-phone", P.phone); await fillIfShown("#sc-email", P.email);
    await fillIfShown("#sc-amount-final", "8500");
    const city = async (id, v) => { const l = p.locator(id + "-q").first(); await center(l); await l.fill(v); await l.press("Tab").catch(() => {}); const hv = await p.locator(id).inputValue(); if (!hv) { rec.problems.push("city field " + id + " kept an empty value after typing " + v + " (custom value not accepted on blur)"); } };
    if (await vis("#sc-my-city-q")) await city("#sc-my-city", "תל אביב - יפו");
    if (await vis("#sc-opp-city-q")) await city("#sc-opp-city", "חולון");
    await fillIfShown("#sc-opp-name", D.name);
    await fillIfShown("#sc-free-text", STORY);
    await p.setInputFiles("#sc-files-docs", [fx.docxPath, fx.pdfPath]);
    await p.setInputFiles("#sc-files-images", [fx.photoPng]);
    await fillSel(p, "#sc-transcript", "יוסי: שלום, מתי תגיעו להתחיל בעבודה? נציג: נחזור אליך מחר. (לא חזרו עד היום)".repeat(1));
    await fillSel(p, "#sc-links", "https://example.com/receipt/12345");
    const venue = p.locator("#sc-court-venue-basis");
    if (await venue.count() && await venue.isVisible()) await venue.selectOption({ index: 1 }).catch(() => {});
    if (await p.locator("#sc-privacy").count()) await tick(p, "#sc-privacy"); // merged into SelfHelpAck on the Hebrew page
    await tick(p, "#sc-self-help-ack");
    await center(p.locator("#sc-submit-btn"));
    await p.locator("#sc-submit-btn").click();
    await p.waitForFunction(() => !!document.querySelector('[data-payment-gate="small-claim-filing"].is-unlocked') || /חסר|שגיא|יש לאשר|נא/.test(document.getElementById("sc-status")?.textContent || ""), null, { timeout: 40000 });
    if (!(await p.locator('[data-payment-gate="small-claim-filing"].is-unlocked').count())) throw new Error("filing form not accepted: " + (await p.locator("#sc-status").innerText()).slice(0, 150));
    const reqId = await p.evaluate(() => sessionStorage.getItem("small-claim-filing-service-request-id"));
    rec.reqId = reqId;
    rec.steps.push("filing form accepted, request created");
    const pay = await s.payViaBypass("small-claim-filing");
    rec.steps.push("paid via test-bypass: " + pay.slice(0, 60));
    await p.waitForTimeout(500);
    const chk = await s.finalChecks('[data-payment-gate="small-claim-filing"]');
    for (const x of chk.problems) rec.problems.push("payment screen: " + x);
    await s.shot("small-claim-payment");

    const sr = row("SELECT id, service_type, status, json_extract(payload_json,'$.aiJob.kind') AS ai_job FROM service_requests WHERE id='" + reqId + "'")[0] || {};
    sideEffects(rec, "D1 service_requests", sr);
    const files = row("SELECT original_filename, mime_type, file_size FROM cv_files WHERE service_request_id='" + reqId + "'");
    sideEffects(rec, "D1 cv_files (R2 uploads)", { rows: files.length, names: files.map((f) => f.original_filename) });
    if (sr.status !== "PAID") rec.problems.push("service_requests.status is " + sr.status + ", expected PAID");
    if (files.length < 3) rec.problems.push("expected 3 evidence files stored (docx, pdf, image), got " + files.length);
    rec.envLimited.push("Post-payment drafting + Word/PDF + exhibits book by email (finishSmallClaimsJob needs ANTHROPIC_API_KEY + cron; PDF needs BROWSER)");
  },
  async api(fx) {
    const checks = [];
    await badInput(checks, "small-claim/process empty JSON", "/api/services/small-claim/process", { json: {} });
    await badInput(checks, "small-claim/process no body", "/api/services/small-claim/process", { raw: "" });
    await badInput(checks, "small-claim/process role only (missing parties)", "/api/services/small-claim/process", { json: { role: "plaintiff" } });
    await badInput(checks, "small-claim/process over the ceiling", "/api/services/small-claim/process", {
      json: { role: "plaintiff", court_city: "תל אביב - יפו", plaintiff: { name: P.name, id_number: P.id, address: P.address, phone: P.phone }, defendant: { name: D.name, address: D.address }, claim_amount_ils: 9999999, factual_chronology: [{ date: "01/01/2026", event: STORY }], requested_remedies: [DAMAGES] },
    });
    // success contract
    const ok = await call("/api/services/small-claim/process", { json: { role: "plaintiff", court_city: "תל אביב - יפו", plaintiff: { name: P.name, id_number: P.id, address: P.address, phone: P.phone, email: P.email }, defendant: { name: D.name, id_number: D.id, address: D.address, phone: D.phone }, claim_amount_ils: 8500, factual_chronology: [{ date: "01/06/2026", event: STORY }], requested_remedies: [DAMAGES] } });
    checks.push({ name: "small-claim/process success returns JSON {ok, document_html}", ok: ok.status === 200 && ok.data?.ok === true && typeof ok.data.document_html === "string" && ok.data.document_html.includes(P.name), status: ok.status, ms: ok.ms, detail: ok.text.slice(0, 120) });
    await badInput(checks, "small-claim/generate empty JSON", "/api/services/small-claim/generate", { json: {} });
    await badInput(checks, "submit-small-claim-filing empty multipart", "/api/submit-small-claim-filing", { form: new FormData() });
    await badInput(checks, "submit-small-claim-filing no body", "/api/submit-small-claim-filing", { raw: "" });
    await badInput(checks, "draft-pdf empty JSON", "/api/documents/draft-pdf", { json: {} });
    return { checks };
  },
};

function require_path(rec, s, dl) {
  return (async () => {
    const path = new URL("./artifacts/dl-" + s.vpName + "-" + Date.now() + "-" + dl.suggestedFilename().replace(/[^\w.\-]/g, "_"), import.meta.url);
    const f = (await import("node:url")).fileURLToPath(path);
    await dl.saveAs(f);
    return f;
  })();
}
