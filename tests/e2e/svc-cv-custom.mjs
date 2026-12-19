import { BASE } from "./harness.mjs";
import { call, badInput, row, center, fillSel, tick, sideEffects, finish } from "./svc-common.mjs";

// ---------- 1. CV from scratch ----------
export const cvCustom = {
  id: "cv-custom",
  async run(s, rec, fx) {
    const p = s.page;
    await s.goto("/services/cv-custom/?oded=1&mode=scratch");
    await p.locator("#lbl-mode-scratch").evaluate((l) => l.scrollIntoView({ block: "center" }));
    await p.locator("#lbl-mode-scratch input").check({ force: true });
    rec.steps.push("opened /services/cv-custom/, chose 'from scratch'");
    // photo
    await p.locator("label.cv-mini-opt", { hasText: "עם תמונה שלי" }).click();
    await p.setInputFiles("#cv-photo-input", fx.photoPng);
    await p.waitForFunction(() => /✓/.test(document.getElementById("cv-photo-status")?.textContent || ""), null, { timeout: 15000 });
    await tick(p, "#cv-photo-consent");
    rec.steps.push("uploaded photo + consent");
    // scratch answers
    await fillSel(p, "#sc-about", "איש מכירות שטח עם 7 שנות ניסיון בענף חומרי הבניין והכלים, מנוסה בפתיחת קווי לקוחות חדשים באזור המרכז והשרון ובעבודה מול קבלנים וחנויות.");
    // The scratch form is split into 3 panels (data-sc-panel); move on with the panel's own button.
    const scGo = async (n) => { const b = p.locator(`[data-sc-panel]:not([hidden]) [data-sc-go="${n}"]`).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.locator(`[data-sc-panel="${n}"]:not([hidden])`).waitFor({ timeout: 5000 }); };
    await scGo(2);
    await fillSel(p, "#sc-co-1", "אלפא כלי עבודה בע\"מ");
    await fillSel(p, "#sc-role-1", "סוכנת מכירות שטח");
    await fillSel(p, "#sc-from-1", "2019");
    await tick(p, "#sc-now-1");
    await fillSel(p, "#sc-done-1", "ניהול תיק של 120 לקוחות B2B באזור המרכז\nפתיחת 25 נקודות מכירה חדשות בשנה\nעמידה ביעד החודשי ב-11 מתוך 12 חודשים");
    await fillSel(p, "#sc-co-2", "בטא חומרי בניין");
    await fillSel(p, "#sc-role-2", "נציגת מכירות");
    await fillSel(p, "#sc-from-2", "2016");
    await fillSel(p, "#sc-to-2", "2019");
    await fillSel(p, "#sc-done-2", "ניהול קו לקוחות קבלנים וגבייה\nשירות לקוחות ותיאום אספקות");
    await p.locator("#sc-add-job").click();
    await fillSel(p, "#sc-co-3", "גמא תשתיות");
    await fillSel(p, "#sc-role-3", "מוקדנית מכירות");
    await fillSel(p, "#sc-from-3", "2014");
    await fillSel(p, "#sc-to-3", "2016");
    await fillSel(p, "#sc-done-3", "מכירות טלפוניות ללקוחות קיימים");
    await scGo(3);
    await fillSel(p, "#sc-edu-inst", "המכללה למינהל, ראשון לציון");
    await fillSel(p, "#sc-edu-deg", "תעודת הסמכה במכירות ושיווק");
    await fillSel(p, "#sc-edu-year", "2016");
    await fillSel(p, "#sc-service", "צה\"ל, חיל הלוגיסטיקה, 2012-2014");
    await fillSel(p, "#sc-license", "רישיון ב', רכב חברה זמין");
    await fillSel(p, "#sc-area", "מרכז והשרון");
    await fillSel(p, "#sc-skills", "CRM, Excel, משא ומתן, פתיחת לקוחות, סגירת עסקאות");
    await fillSel(p, "#sc-langs", "עברית (שפת אם), אנגלית (טובה)");
    rec.steps.push("filled scratch answers (3 jobs, education, service, skills)");
    // job ad
    await fillSel(p, "#cv-job-ad", "דרוש/ה סוכן/ת מכירות שטח לחברת כלי עבודה מובילה באזור המרכז. דרישות: ניסיון של 3 שנים לפחות במכירות B2B, היכרות עם CRM, רישיון נהיגה ורכב, יכולת עבודה מול יעדים חודשיים, ניסיון בפתיחת לקוחות חדשים. יתרון: היכרות עם שוק הבנייה והתשתיות.");
    await fillSel(p, "#cv-job-title", "סוכנת מכירות שטח");
    await fillSel(p, "#cv-company", "אלפא כלי עבודה");
    // contact
    await fillSel(p, "#cv-name", fx.person.name);
    await fillSel(p, "#cv-phone", fx.person.phone);
    await fillSel(p, "#cv-email", fx.person.email);
    await tick(p, "#cv-privacy");
    rec.steps.push("filled job ad + contact details + privacy");
    await p.locator("#cv-submit").click();
    await p.waitForFunction(() => /✓|לא|חסר|שגיא/.test(document.getElementById("cv-status")?.textContent || ""), null, { timeout: 20000 });
    const st = await p.locator("#cv-status").innerText();
    if (!/✓ הפרטים נקלטו/.test(st)) throw new Error("submit not accepted: " + st);
    rec.steps.push("submitted -> request created: " + st);
    const reqId = await p.evaluate(() => sessionStorage.getItem("cv-custom-service-request-id"));
    rec.reqId = reqId;
    const pay = await s.payViaBypass("cv-unified");
    rec.steps.push("paid via test-bypass: " + pay.slice(0, 60));
    await p.waitForTimeout(500);
    const chk = await s.finalChecks("#cv-payment-step");
    const shot = await s.shot("cv-custom");
    finish(rec, chk, shot);
    // side effects
    const sr = row(`SELECT id, service_type, status, json_extract(payload_json,'$.aiJob.kind') AS ai_job, json_extract(payload_json,'$.photoKey') AS photo FROM service_requests WHERE id='${reqId}'`)[0] || {};
    sideEffects(rec, "D1 service_requests", sr);
    if (sr.status !== "PAID") rec.problems.push(`service_requests.status is ${sr.status}, expected PAID after bypass`);
    if (sr.ai_job !== "cv_custom") rec.problems.push("deferred cv_custom job not queued");
    if (!sr.photo) rec.problems.push("photo not stored in R2 (payload.photoKey empty)");
    const pays = row(`SELECT status, item_name FROM payments WHERE service_request_id='${reqId}'`);
    sideEffects(rec, "D1 payments", { rows: pays.length, status: pays[0]?.status });
    if (!pays.length) rec.problems.push("no payments row recorded for the bypass");
    rec.envLimited.push("Post-payment AI tailoring + approval page + PDF/Word files (runDeferredAiJobs -> finishCvCustomJob needs ANTHROPIC_API_KEY (aiConfigured checks only the key; DOC_AI_FIXTURE does not cover it) and the cron trigger; PDF needs the BROWSER binding (cvHtmlToPdf))");
  },
  async api() {
    const checks = [];
    await badInput(checks, "submit-cv-custom empty JSON body", "/api/submit-cv-custom", { json: {} });
    await badInput(checks, "submit-cv-custom no body", "/api/submit-cv-custom", { raw: "" });
    await badInput(checks, "submit-cv-custom garbage body", "/api/submit-cv-custom", { raw: "not json {" });
    await badInput(checks, "submit-cv-custom no privacy", "/api/submit-cv-custom", { json: { name: "דנה", email: "a@b.co", phone: "0500000000", cvText: "x".repeat(300) } });
    await badInput(checks, "submit-cv-custom short text", "/api/submit-cv-custom", { json: { name: "דנה", email: "a@b.co", phone: "0500000000", cvText: "קצר", privacy: true } });
    await badInput(checks, "cv-custom decision bad token", "/api/cv-custom/decision", { json: { token: "bad", action: "approve" } });
    return { checks };
  },
};


