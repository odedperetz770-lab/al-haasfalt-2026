// 4. Driver shield: ticket upload -> wizard -> request created -> payment. Police track on mobile, municipal track on desktop.
import { readFileSync } from "node:fs";
import { BASE, r2Size } from "./harness.mjs";
import { badInput, call, row, center, fillSel, tick, sideEffects, finish } from "./svc-common.mjs";

export const P = { name: "משה ביטון", phone: "054-2345678", email: "moshe.biton.e2e@example.com" };

export const driverShield = {
  id: "driver-shield",
  async run(s, rec, fx) {
    const p = s.page;
    const track = s.vpName === "mobile" ? "police" : "municipal";
    rec.track = track;
    await s.goto("/services/driver-shield/?oded=1");
    await p.locator(`[data-track="${track}"]`).first().click();
    await p.locator("#upload-section").waitFor({ state: "visible" });
    rec.steps.push("opened /services/driver-shield/, chose the " + track + " track");
    const next = async () => { const b = p.locator("#driver-shield-form .fw-next:visible").first(); await center(b); await b.click(); await p.waitForTimeout(300); };
    const pick = async (sel, index) => { const l = p.locator(`${sel}`).first(); if (await l.count()) await l.selectOption({ index }, { force: true }).catch(() => {}); };

    // step 1: details
    const F = (n) => `#driver-shield-form [name="${n}"]`;
    await fillSel(p, F("name"), P.name); await fillSel(p, F("phone"), P.phone); await fillSel(p, F("email"), P.email);
    await fillSel(p, F("vehiclePlate"), "12345678");
    await fillSel(p, F("employerName"), "אלפא הפצה בע\"מ");
    await next();
    // step 2: the ticket + evidence
    await p.setInputFiles("#ticketFile", (fx.ticketImage || fx.ticketPdf));
    await p.setInputFiles("#evidencePhotos", [fx.photoPng]);
    await p.setInputFiles("#evidenceDocs", [fx.pdfPath]);
    await p.waitForTimeout(1500);
    rec.steps.push("uploaded ticket PDF + photo + document");
    await next();
    // step 3: the offence
    if (track === "police") {
      await pick("#ticketTypeHintPolice", 1); await pick("#policeNoticeKind", 1); await pick("#requestTypePolice", 1); await pick("#demeritPointsHint", 2);
    } else {
      const q = p.locator('#driver-shield-form [data-track-fieldset="municipal"] [data-searchable-choice] input[type="search"]').first();
      await center(q); await q.fill("תל אביב");
      const opt = p.locator('#driver-shield-form [data-track-fieldset="municipal"] [data-searchable-choice] button[data-value]:visible').first();
      await opt.click();
      await pick("#ticketTypeHintMunicipal", 1); await pick("#requestTypeMunicipal", 1); await pick("#incidentContext", 1);
      await p.locator('#driver-shield-form [name="paidViaApp"]').check({ force: true }).catch(() => {});
      await p.locator('#driver-shield-form [name="validPermit"]').check({ force: true }).catch(() => {});
    }
    await fillSel(p, F("fineAmountHint"), "500");
    if (!fx.realAi) await fillSel(p, F("ticketNumberHint"), "987654321"); // real-AI mode: the number must come from reading the ticket image
    await fillSel(p, F("ticketDateTimeHint"), "12.3.2026 08:40");
    await next();
    // step 4: summary + consent + submit
    await p.locator("#driver-self-help-ack").waitFor({ state: "visible" });
    // The licence-years field shows only for a warning request (police fieldset #driver-warning-fieldset).
    if (track === "police" && await p.locator(F("driverLicenseYears")).isVisible()) await fillSel(p, F("driverLicenseYears"), "12 שנים, ללא פסילות ב-5 השנים האחרונות");
    await fillSel(p, '#driver-shield-form [name="notes"]', "קיבלתי את הדוח בזמן פריקת סחורה אצל לקוח. השלט במקום לא היה ברור ולא היה מסומן איסור חניה בצבע אדום-לבן. צירפתי תמונות מהמקום.");
    await p.locator("#driver-self-help-ack").waitFor({ state: "visible" });
    const summary = await p.locator("[data-wizard-summary]").first().innerText();
    if (!summary.includes(P.name)) rec.problems.push("wizard summary does not show the customer's name: " + summary.replace(/\s+/g, " ").slice(0, 300));
    await tick(p, "#driver-self-help-ack");
    // The separate privacy box was merged into SelfHelpAck; tick it only if a page version still has it.
    if (await p.locator("#driver-privacy").count()) await tick(p, "#driver-privacy");
    await center(p.locator("#driver-submit-btn"));
    await p.locator("#driver-submit-btn").click();
    await p.waitForFunction(() => !!document.querySelector('[data-payment-gate="driver-shield"].is-unlocked') || document.getElementById("driver-status")?.classList.contains("bg-red-50"), null, { timeout: 45000 });
    if (!(await p.locator('[data-payment-gate="driver-shield"].is-unlocked').count())) throw new Error("submit rejected: " + (await p.locator("#driver-status").innerText()).slice(0, 160));
    const reqId = await p.evaluate(() => sessionStorage.getItem("driver-shield-service-request-id"));
    rec.reqId = reqId;
    rec.steps.push("request created");
    const pay = await s.payViaBypass("driver-shield");
    rec.steps.push("paid via test-bypass: " + pay.slice(0, 60));
    await p.waitForTimeout(500);
    const chk = await s.finalChecks('[data-payment-gate="driver-shield"]');
    finish(rec, chk, await s.shot("driver-shield"));

    const sr = row("SELECT id, service_type, status, json_extract(payload_json,'$.aiJob.kind') AS ai_job FROM service_requests WHERE id='" + reqId + "'")[0] || {};
    sideEffects(rec, "D1 service_requests", sr);
    const key = row("SELECT json_extract(payload_json,'$.aiJob.storageKey') AS k FROM service_requests WHERE id='" + reqId + "'")[0]?.k;
    const size = key ? r2Size(key) : -1;
    sideEffects(rec, "R2 CV_FILES ticket object", { key, bytes: size });
    if (sr.status !== "PAID") rec.problems.push("service_requests.status is " + sr.status + ", expected PAID");
    if (sr.ai_job !== "driver_shield") rec.problems.push("deferred driver_shield job not queued");
    if (!(size > 500)) rec.problems.push("ticket file not found in local R2 (key " + key + ", size " + size + ")");
    rec.envLimited.push("Post-payment ticket reading + appeal letter drafting (finishDriverShieldJob needs ANTHROPIC_API_KEY + cron); the letter PDF/Word needs BROWSER");
  },
  async api(fx) {
    const checks = [];
    await badInput(checks, "submit-driver-shield empty JSON", "/api/submit-driver-shield", { json: {} });
    await badInput(checks, "submit-driver-shield no body", "/api/submit-driver-shield", { raw: "" });
    await badInput(checks, "submit-driver-shield garbage", "/api/submit-driver-shield", { raw: "{oops" });
    await badInput(checks, "submit-driver-shield no file", "/api/submit-driver-shield", { json: { name: P.name, phone: P.phone, email: P.email, appealTrack: "police", selfHelpAck: true } });
    await badInput(checks, "driver-shield/ocr-preview empty JSON", "/api/driver-shield/ocr-preview", { json: {} }, { allow: [400, 404, 415, 422, 429] });
    await badInput(checks, "driver-shield/ocr-preview empty multipart", "/api/driver-shield/ocr-preview", { form: new FormData() }, { allow: [400, 404, 415, 422, 429] });
    return { checks };
  },
};
