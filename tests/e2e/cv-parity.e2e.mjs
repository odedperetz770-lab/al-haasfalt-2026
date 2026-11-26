// CV: the file that downloads must match the preview, in Hebrew and English (no payment, dummy data).
// Flow: open /services/cv-custom/ -> choose language -> start scratch -> fill form -> save (#cv-submit,
// intercepted locally without real payment/email) -> open full preview -> trigger payment:success ->
// click download/print ([data-cfp-print]) -> compare visible text of preview, downloaded print blob,
// server-rendered HTML/PDF (renderCvHtml) and Word (cvToDocx).
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, BASE, ART } from "./harness.mjs";
import { pdfText, docxText } from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ART, "cv-parity");
mkdirSync(OUT, { recursive: true });
const hook = pathToFileURL(join(root, "scripts/test-resolve-hook.mjs")).href;
const reg = `data:text/javascript,import{register}from"node:module";register(${JSON.stringify(hook)});`;

const CASES = {
  he: {
    chip: "he", about: "איש מכירות שטח עם 7 שנות ניסיון בענף חומרי הבניין והכלים, מנוסה בפתיחת קווי לקוחות חדשים באזור המרכז.",
    jobs: [["אלפא כלי עבודה בע\"מ", "סוכנת מכירות שטח", "2019", "", "ניהול תיק של 120 לקוחות B2B\nפתיחת 25 נקודות מכירה חדשות"], ["בטא חומרי בניין", "נציגת מכירות", "2016", "2019", "ניהול קו לקוחות קבלנים\nשירות לקוחות ותיאום אספקות"]],
    edu: ["המכללה למינהל", "תעודת הסמכה במכירות", "2016"], skills: "משא ומתן, פתיחת לקוחות, סגירת עסקאות", langs: "עברית (שפת אם), אנגלית (טובה)",
    name: "דנה כהן-לוי", job: "סוכנת מכירות שטח", co: "אלפא כלי עבודה",
    jobAd: "דרוש/ה סוכן/ת מכירות שטח לחברת כלי עבודה מובילה באזור המרכז. דרישות: ניסיון של 3 שנים לפחות במכירות B2B, היכרות עם CRM, רישיון נהיגה ורכב, יכולת עבודה מול יעדים חודשיים.",
  },
  en: {
    chip: "en", about: "Field sales agent with 7 years of B2B experience in tools and building materials, opening new accounts across central Israel.",
    jobs: [["Alpha Tools Ltd", "Field sales agent", "2019", "", "Managed a portfolio of 120 B2B accounts\nOpened 25 new points of sale"], ["Beta Building Materials", "Sales representative", "2016", "2019", "Managed a contractor account line\nCustomer service and supply coordination"]],
    edu: ["College of Management", "Sales and marketing certificate", "2016"], skills: "Negotiation, Account opening, Closing deals", langs: "Hebrew (native), English (good)",
    name: "Dana Cohen-Levi", job: "Field sales agent", co: "Alpha Tools",
    jobAd: "Seeking a B2B Field Sales Agent for a leading tools company in central Israel. Requirements: 3+ years of B2B field sales experience, CRM proficiency, driving license, proven track record meeting monthly targets.",
  },
};
const norm = (s) => s.replace(/[\u200e\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ").trim();
const problems = [];
const report = [];
const fail = (m) => { problems.push(m); console.log("  FAIL", m); };

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
for (const [lang, c] of Object.entries(CASES)) {
  console.log("== " + lang);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: lang === "he" ? "he-IL" : "en-US" });
  await ctx.addInitScript(() => {
    window.__capturedBlobs = [];
    const origCreate = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (obj) => {
      try { if (obj instanceof Blob) window.__capturedBlobs.push(obj); } catch {}
      return origCreate(obj);
    };
    window.open = () => null;
  });
  const p = await ctx.newPage();
  let savedBody = null;
  await p.route("**/api/submit-cv-custom", async (route) => {
    try { savedBody = JSON.parse(route.request().postData() || "{}"); } catch {}
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, requestId: "e2e-dummy-" + lang, serviceId: "cv_custom", message: "נשמר (בדיקה)" }) });
  });

  await p.goto(BASE + "/services/cv-custom/", { waitUntil: "load" });
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.locator("#cookie-consent-dismiss").click({ timeout: 1500 }).catch(() => {});
  await p.locator(`[data-start-lang="${c.chip}"]`).first().click();
  await p.locator("#cv-start-scratch").click();
  const fill = async (sel, v) => { await p.locator(sel).first().fill(v); };
  await fill("#sc-about", c.about);
  for (let i = 0; i < c.jobs.length; i++) {
    if (i === 2) await p.locator("#sc-add-job").click();
    const n = i + 1, [co, role, from, to, done] = c.jobs[i];
    await fill(`#sc-co-${n}`, co); await fill(`#sc-role-${n}`, role); await fill(`#sc-from-${n}`, from);
    if (to) await fill(`#sc-to-${n}`, to); else await p.locator(`#sc-now-${n}`).check({ force: true });
    await fill(`#sc-done-${n}`, done);
  }
  await fill("#sc-edu-inst", c.edu[0]); await fill("#sc-edu-deg", c.edu[1]); await fill("#sc-edu-year", c.edu[2]);
  await fill("#sc-skills", c.skills); await fill("#sc-langs", c.langs);
  await fill("#cv-job-ad", c.jobAd);
  await fill("#cv-job-title", c.job); await fill("#cv-company", c.co);
  await fill("#cv-name", c.name); await fill("#cv-phone", "052-3456781"); await fill("#cv-email", "dana.parity@example.com");
  await p.locator("#cv-privacy").check({ force: true });
  await p.waitForTimeout(800);

  // 1. Save (#cv-submit -> intercepted /api/submit-cv-custom)
  await p.locator("#cv-submit").click();
  await p.waitForFunction(() => !!sessionStorage.getItem("cv-custom-service-request-id"), null, { timeout: 10000 });
  if (!savedBody || savedBody.lang !== lang) fail(`${lang}: saved payload lang=${savedBody?.lang} expected ${lang}`);
  else console.log(`  ok save payload captured (lang=${savedBody.lang}, template=${savedBody.template})`);

  // 2. Open full preview, verify iframe srcdoc loaded, then close dialog
  await p.locator("[data-cfp-open]").first().click();
  await p.locator("[data-cfp-dialog][open]").waitFor({ state: "visible", timeout: 5000 });
  await p.waitForTimeout(500);
  const dialogFrameLen = await p.evaluate(() => document.querySelector("[data-cfp-frame]")?.srcdoc?.length || 0);
  if (dialogFrameLen < 1000) fail(`${lang}: dialog preview iframe empty`);
  await p.locator("[data-cfp-close]").first().click();
  await p.locator("[data-cfp-dialog][open]").waitFor({ state: "hidden", timeout: 5000 });

  // 3. Simulate payment:success -> click download/print button ([data-cfp-print])
  await p.evaluate(() => {
    window.dispatchEvent(new CustomEvent("payment:success", { detail: { serviceId: "cv_custom" } }));
  });
  await p.locator("[data-cfp-print]").waitFor({ state: "visible", timeout: 5000 });
  await p.locator("[data-cfp-print]").click();
  await p.waitForTimeout(300);

  const cap = await p.evaluate(async () => {
    const v = (id) => document.getElementById(id)?.value ?? "";
    const fields = { name: v("cv-name"), phone: v("cv-phone"), email: v("cv-email"), desiredRole: v("cv-job-title"), standoutQualities: v("sc-about") || v("cv-text"),
      cvCity: v("sc-city"), workArea: v("sc-area"), salesDomain: v("sc-skills"), languagesOther: v("sc-langs"), educationInstitution: v("sc-edu-inst"),
      educationDegree: v("sc-edu-deg"), educationYears: v("sc-edu-year"), service: v("sc-service"), underratedAchievements: v("sc-license") };
    const rows = [];
    for (let n = 1; n <= 10; n++) {
      const co = v(`sc-co-${n}`).trim(), role = v(`sc-role-${n}`).trim();
      if (co || role) rows.push({ workplace: co, company: co, roleTitle: role, fromYear: v(`sc-from-${n}`).trim(), toYear: document.getElementById(`sc-now-${n}`)?.checked ? "היום" : v(`sc-to-${n}`).trim(), industry: "", description: "", achievements: v(`sc-done-${n}`).trim() });
    }
    const fit = window.cvPreviewFit?.();
    const html = window.cvLivePreviewHtml?.("classic") || "";
    const dlHtml = window.__capturedBlobs?.length ? await window.__capturedBlobs[window.__capturedBlobs.length - 1].text() : "";
    return { fields, rows, fit, html, dlHtml };
  });
  if (cap.html.length < 1000) { fail(`${lang}: preview HTML missing`); await ctx.close(); continue; }
  if (cap.dlHtml.length < 1000) { fail(`${lang}: downloaded print HTML blob missing`); await ctx.close(); continue; }
  writeFileSync(join(OUT, `preview-${lang}.html`), cap.html);
  writeFileSync(join(OUT, `download-blob-${lang}.html`), cap.dlHtml);
  writeFileSync(join(OUT, `input-${lang}.json`), JSON.stringify({ ...cap, html: undefined, dlHtml: undefined, lang, jobTitle: c.job, company: c.co }));

  // 4. Server render path from the exact same values
  const gen = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--import", reg, join(root, "tests/e2e/cv-parity-build.ts"), join(OUT, `input-${lang}.json`), OUT, BASE], { cwd: root, encoding: "utf8" });
  if (gen.status !== 0) { fail(`${lang}: server build failed: ${(gen.stderr || gen.stdout).split("\n").slice(0, 3).join(" | ")}`); await ctx.close(); continue; }

  // 5. Compare visible text & direction across preview, downloaded print blob, server HTML/PDF and Word
  const textOf = async (file) => {
    const html = readFileSync(join(OUT, file), "utf8");
    await p.goto(BASE + "/robots.txt");
    await p.evaluate((h) => {
      window.print = () => {};
      document.open();
      document.write(h);
      document.close();
    }, html);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(500);
    return { text: norm(await p.evaluate(() => document.body.innerText)), dir: await p.evaluate(() => document.documentElement.dir || document.body.dir), pdf: await p.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true }) };
  };
  const prev = await textOf(`preview-${lang}.html`);
  const dlBlob = await textOf(`download-blob-${lang}.html`);
  const srv = await textOf(`server-${lang}.html`);
  const ats = await textOf(`server-${lang}-ats.html`);
  writeFileSync(join(OUT, `server-${lang}.pdf`), srv.pdf);
  writeFileSync(join(OUT, `server-${lang}-ats.pdf`), ats.pdf);
  for (const [tag, target] of [["server HTML", srv], ["downloaded print blob", dlBlob]]) {
    if (prev.text !== target.text) {
      const a = prev.text.split(" "), b = target.text.split(" "); let i = 0; while (i < a.length && a[i] === b[i]) i++;
      fail(`${lang}: ${tag} text differs from preview at word ${i}: preview "${a.slice(i, i + 6).join(" ")}" vs ${tag} "${b.slice(i, i + 6).join(" ")}"`);
    } else console.log(`  ok ${tag} text == preview text (${prev.text.length} chars)`);
    if (prev.dir !== target.dir) fail(`${lang}: ${tag} direction differs preview=${prev.dir} ${tag}=${target.dir}`);
  }

  // 6. Every typed fact reaches preview, downloaded print PDF, Word, server designed PDF and ATS PDF
  const facts = [c.name, c.job, ...c.jobs.flatMap((j) => [j[0], j[1], ...j[4].split("\n")]), c.edu[0], c.edu[1], ...c.skills.split(", "), ...c.langs.split(/ \(|\), |\)/).filter(Boolean).slice(0, 2)];
  const docx = norm((await docxText(readFileSync(join(OUT, `server-${lang}.docx`)))).text);
  const pdfD = await pdfText(srv.pdf), pdfA = await pdfText(ats.pdf), pdfDl = await pdfText(dlBlob.pdf);
  const words = (s) => s.split(/[\s\-"\u05F4,()]+/).filter((w) => w.length >= 3);
  for (const [label, text, per] of [["preview", prev.text, false], ["word", docx, false], ["download pdf", norm(pdfDl.text), true], ["designed pdf", norm(pdfD.text), true], ["ats pdf", norm(pdfA.text), true]]) {
    const hay = text.toLowerCase();
    const missing = facts.filter((f) => (per ? words(f) : [f]).some((w) => !hay.includes(norm(w).toLowerCase())));
    if (missing.length) fail(`${lang}: ${label} is missing ${missing.length}/${facts.length}: ${missing.slice(0, 4).join(" | ")}`);
    else console.log(`  ok ${label} has all ${facts.length} typed facts`);
  }
  if (pdfD.pages > 1) fail(`${lang}: designed PDF has ${pdfD.pages} pages for a 2-job CV`);
  report.push({ lang, previewChars: prev.text.length, docxChars: docx.length, designedPdfPages: pdfD.pages, atsPdfPages: pdfA.pages });
  await ctx.close();
}
await browser.close();
writeFileSync(join(OUT, "result.json"), JSON.stringify({ problems, report }, null, 1));
console.log(problems.length ? `\n${problems.length} problem(s)` : "\nCV parity: all checks passed");
process.exit(problems.length ? 1 : 0);
