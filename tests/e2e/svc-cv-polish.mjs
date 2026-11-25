// 2. CV upgrade / polish: /services/cv/ (the old /services/cv-polish/ address redirects here).
import { readFileSync } from "node:fs";
import { BASE } from "./harness.mjs";
import { badInput, row, center, fillSel, tick, sideEffects, finish } from "./svc-common.mjs";

const JOBS = [
  ["אלפא כלי עבודה בע\"מ", "סוכנת מכירות שטח", "2019", "היום", "כלי עבודה", "אלפא תעשיות", "ניהול תיק של 120 לקוחות B2B באזור המרכז והשרון, ביקורי שטח, הצעות מחיר וסגירת עסקאות.", "פתיחת 25 נקודות מכירה חדשות, עמידה ביעד חודשי ב-11 מתוך 12 חודשים, גידול של 18% במחזור התיק."],
  ["בטא חומרי בניין", "נציגת מכירות", "2016", "2019", "חומרי בניין", "בטא", "ניהול קו לקוחות קבלנים, גבייה ושירות לקוחות.", "שימור 90% מהלקוחות לאורך שלוש שנים."],
];

export const cvPolish = {
  id: "cv-polish",
  async run(s, rec, fx) {
    const p = s.page;
    // The old address must keep working (301 to /services/cv/ with the query).
    const redirect = await fetch(BASE + "/services/cv-polish/?x=1", { redirect: "manual" });
    if (redirect.status !== 301 || !/\/services\/cv\//.test(redirect.headers.get("location") || "")) rec.problems.push("/services/cv-polish/ does not 301 to /services/cv/ (status " + redirect.status + ")");
    else if (!/\?x=1/.test(redirect.headers.get("location") || "")) (rec.notes = rec.notes || []).push("KNOWN: /services/cv-polish/?x=1 -> 301 /services/cv/ drops the query string (static build: Astro.url.search is empty at build time), so ?track= / ?mode= links through the old address lose their parameter");
    await s.goto("/services/cv/?oded=1");
    rec.steps.push("opened /services/cv/");
    const usePdf = s.vpName === "mobile" && !fx.realAi; // PDF upload path on mobile, DOCX on desktop
    await p.setInputFiles("#cvp-file", usePdf ? fx.pdfPath : fx.docxPath);
    await p.waitForTimeout(2500);
    rec.steps.push("uploaded " + (usePdf ? "PDF" : "DOCX") + " fixture");
    const parsed = await p.locator("#cvp-parse-status").innerText().catch(() => "");
    if (parsed) rec.steps.push("parse status: " + parsed.slice(0, 80));
    const nameV = await p.locator("#cvp-name").inputValue();
    if (!usePdf && !nameV.includes("דנה")) rec.problems.push("DOCX parse did not prefill the name from the file (got '" + nameV + "')");
    await p.locator('[data-track-card="field_agent"]').click();
    await fillSel(p, "#cvp-name", fx.person.name);
    await fillSel(p, "#cvp-phone", fx.person.phone);
    await fillSel(p, "#cvp-email", fx.person.email);
    await fillSel(p, "#cvp-city", "ראשון לציון");
    await fillSel(p, "#cvp-role", "סוכנת מכירות שטח B2B");
    await p.locator("#cvp-area").selectOption("שרון והמרכז");
    await center(p.locator('[data-step-next="1"]'));
    await p.locator('[data-step-next="1"]').click();
    rec.steps.push("step 1 done (file, contact, role, area)");

    await p.locator('[data-step-panel="2"]').waitFor({ state: "visible" });
    while ((await p.locator("[data-work-row]").count()) < 2) await p.locator("#cvp-add-work").click();
    const rows = p.locator("[data-work-row]");
    for (let i = 0; i < JOBS.length; i++) {
      const r = rows.nth(i), j = JOBS[i];
      const set = async (n, v) => { const l = r.locator("[name=" + n + "]"); await center(l); await l.fill(v); };
      await set("whWorkplace", j[0]); await set("whRoleTitle", j[1]); await set("whFromYear", j[2]); await set("whToYear", j[3]);
      await set("whIndustry", j[4]); await set("whCompany", j[5]); await set("whRoleDescription", j[6]); await set("whAchievements", j[7]);
    }
    await p.locator("#cvp-domain-taxonomy").selectOption({ index: 3 });
    await p.locator("#cvp-experience").selectOption("יותר מ-5 שנים");
    await fillSel(p, "#cvp-portfolio", "120 לקוחות B2B");
    await fillSel(p, "#cvp-new-accounts", "6–8 לקוחות חדשים");
    await fillSel(p, "#cvp-target", "115% באופן עקבי");
    await p.locator("#cvp-debt").selectOption("yes");
    await p.locator("#cvp-edu-degree").selectOption({ index: 1 });
    await fillSel(p, "#cvp-edu-inst", "המכללה למינהל");
    await fillSel(p, "#cvp-edu-years", "2014–2016");
    await center(p.locator('[data-step-next="2"]'));
    await p.locator('[data-step-next="2"]').click();
    rec.steps.push("step 2 done (2 jobs, KPIs, education)");

    await p.locator('[data-step-panel="3"]').waitFor({ state: "visible" });
    const langBox = p.locator('[data-step-panel="3"] input[type=checkbox]:not(#cvp-consent):not(#cvp-cover-on)').first();
    await center(langBox); await langBox.check({ force: true });
    await p.locator('[data-step-panel="3"] select').first().selectOption({ index: 3 }).catch(() => {});
    await fillSel(p, "#cvp-mil-detail", "חיל הלוגיסטיקה, תפקיד מש\"ק");
    await p.locator('input[name="militaryService"]').first().check({ force: true });
    await fillSel(p, "#cvp-standout", "יחסי אנוש מצוינים, עבודה עצמאית בשטח, יכולת סגירה מול קבלנים ורשתות.");
    await fillSel(p, "#cvp-achievements", "הובלתי פרויקט מחירון חדש שהעלה את הרווחיות ב-6%.");
    await fillSel(p, "#cvp-free-text", "זמינה להתחיל בתוך חודש, מעדיפה עבודה באזור המרכז.");
    await p.locator("#cvp-cover-on").check({ force: true });
    await fillSel(p, "#cvp-cover-notes", "מכתב לחברת כלי עבודה, דגש על ניסיון בפתיחת לקוחות חדשים.");
    await tick(p, "#cvp-consent");
    await center(p.locator("#cvp-submit"));
    await p.locator("#cvp-submit").click();
    await p.waitForFunction(() => !!document.querySelector("[data-payment-gate].is-unlocked") || /שגיא|השתבש|חסר/.test(document.getElementById("cvp-form-status")?.textContent || ""), null, { timeout: 30000 });
    const ferr = await p.locator("#cvp-form-status").innerText().catch(() => "");
    if (!(await p.locator("[data-payment-gate].is-unlocked").count())) throw new Error("submit not accepted: " + ferr.slice(0, 150));
    rec.steps.push("submitted (" + ferr.slice(0, 60) + ")");
    const reqId = await p.evaluate(() => sessionStorage.getItem("cv-polish-service-request-id"));
    rec.reqId = reqId;
    const pay = await s.payViaBypass("cv-polish");
    rec.steps.push("paid via test-bypass: " + pay.slice(0, 60));
    await p.waitForTimeout(500);
    const chk = await s.finalChecks("#cv-polish-payment-step");
    finish(rec, chk, await s.shot("cv-polish"));

    const sr = row("SELECT id, service_type, status, json_extract(payload_json,'$.aiJob.kind') AS ai_job FROM service_requests WHERE id='" + reqId + "'")[0] || {};
    sideEffects(rec, "D1 service_requests", sr);
    const files = row("SELECT original_filename, mime_type, file_size, uploaded_by FROM cv_files WHERE service_request_id='" + reqId + "'");
    sideEffects(rec, "D1 cv_files (R2 upload)", { rows: files.length, first: files[0] });
    if (sr.status !== "PAID") rec.problems.push("service_requests.status is " + sr.status + ", expected PAID");
    if (!files.length) rec.problems.push("uploaded CV was not recorded in cv_files/R2");
    else if (!(files[0].file_size > 500)) rec.problems.push("stored CV file looks empty: " + files[0].file_size);
    rec.envLimited.push("Post-payment AI rewrite, ATS report and PDF/Word delivery (finishCvPolishJob needs ANTHROPIC_API_KEY + the cron trigger; PDF needs the BROWSER binding)");
  },
  async api(fx) {
    const checks = [];
    await badInput(checks, "submit-cv-polish empty multipart", "/api/submit-cv-polish", { form: new FormData() });
    await badInput(checks, "submit-cv-polish JSON body (wrong content type)", "/api/submit-cv-polish", { json: {} });
    await badInput(checks, "submit-cv-polish no body", "/api/submit-cv-polish", { raw: "" });
    const f1 = new FormData(); f1.set("name", "דנה"); f1.set("email", "a@b.co"); f1.set("phone", "0523456781"); f1.set("consent", "on"); f1.set("consentVersion", "v1");
    f1.set("cvFile", new Blob(["hello"], { type: "text/plain" }), "cv.txt");
    await badInput(checks, "submit-cv-polish wrong file type", "/api/submit-cv-polish", { form: f1 });
    const f2 = new FormData(); f2.set("name", "דנה"); f2.set("email", "a@b.co"); f2.set("phone", "0523456781");
    f2.set("cvFile", new Blob([readFileSync(fx.docxPath)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), "cv.docx");
    await badInput(checks, "submit-cv-polish no consent", "/api/submit-cv-polish", { form: f2 });
    return { checks };
  },
};
