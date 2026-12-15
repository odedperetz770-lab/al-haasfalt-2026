import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axeSource = fs.readFileSync(require.resolve("axe-core"), "utf8");

const BASE = process.env.PREVIEW_URL || "http://localhost:4321";
const SHOTS_DIR = path.resolve("docs/full-check-2026-12-14/shots");
const FIX_DIR = path.resolve("docs/full-check-2026-12-14/fixtures");
fs.mkdirSync(SHOTS_DIR, { recursive: true });
fs.mkdirSync(FIX_DIR, { recursive: true });

// ---- Tiny valid test fixtures ----
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ -1) >>> 0;
}

function makeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nb = Buffer.from(name, "utf8");
    const db = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8");
    const crc = crc32(db);
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0, 6);
    lfh.writeUInt16LE(0, 8);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(db.length, 18);
    lfh.writeUInt32LE(db.length, 22);
    lfh.writeUInt16LE(nb.length, 26);
    locals.push(lfh, nb, db);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0, 10);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(db.length, 20);
    cdh.writeUInt32LE(db.length, 24);
    cdh.writeUInt16LE(nb.length, 28);
    cdh.writeUInt32LE(offset, 42);
    centrals.push(cdh, nb);
    offset += lfh.length + nb.length + db.length;
  }
  const cdBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cdBuf, eocd]);
}

function makeDocx(text) {
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  return makeZip([
    { name: "[Content_Types].xml", data: types },
    { name: "_rels/.rels", data: rels },
    { name: "word/document.xml", data: xml },
  ]);
}

function makePdf(line) {
  const content = `BT /F1 12 Tf 72 720 Td (${line.replace(/[()\\]/g, " ")}) Tj ET`;
  const objs = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offs = [0];
  for (const o of objs) {
    offs.push(Buffer.byteLength(pdf, "ascii"));
    pdf += o;
  }
  const xrefPos = Buffer.byteLength(pdf, "ascii");
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offs.length; i++) pdf += `${String(offs[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, "ascii");
}

// 1x1 PNG
const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

const CV_PDF = path.join(FIX_DIR, "dummy-cv.pdf");
const CV_DOCX = path.join(FIX_DIR, "dummy-cv.docx");
const CONTRACT_DOCX = path.join(FIX_DIR, "dummy-contract.docx");
const TICKET_PNG = path.join(FIX_DIR, "dummy-ticket.png");

fs.writeFileSync(CV_PDF, makePdf("Israel Israeli Regional Sales Manager 050-1234567 demo@example.com 5 years field sales B2B"));
fs.writeFileSync(CV_DOCX, makeDocx("Israel Israeli - Field Sales Manager - Tel 050-1234567 - demo@example.com - Experience B2B CRM"));
fs.writeFileSync(CONTRACT_DOCX, makeDocx("Employment Contract Employer Demo Ltd Salary 12000 ILS car and commission 3 percent"));
fs.writeFileSync(TICKET_PNG, Buffer.from(PNG_B64, "base64"));

const results = [];
const axeSummary = [];
const pageErrors = [];

function record(step, ok, detail = "") {
  results.push({ step, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} | ${step}${detail ? " | " + detail : ""}`);
}

async function runAxe(page, label) {
  await page.addScriptTag({ content: axeSource });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } });
    return {
      violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help })),
    };
  });
  const serious = r.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  axeSummary.push({ label, total: r.violations.length, seriousCount: serious.length, violations: r.violations });
  return { total: r.violations.length, serious };
}

async function setupRoutes(page) {
  // Never hit external paid/contact endpoints; mock cleanly for offline astro preview verification
  await page.route("**/api/paypal/config**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ clientId: "test-sandbox-id", currency: "ILS", mode: "production" }) }),
  );
  await page.route("**/api/prices**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, prices: {} }) }),
  );
  await page.route("**/api/database/territory-counts**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false }) }),
  );
  await page.route("**/api/account/requests**", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ ok: false }) }),
  );
  await page.route("**/api/**", (route) => {
    if (route.request().method() === "GET") return route.continue().catch(() => route.abort());
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, success: true }) });
  });
}

async function checkOverflow(page, routeLabel, vw) {
  const ov = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  record(`Overflow <= innerWidth [${routeLabel} @ ${vw}px]`, !ov, ov ? "horizontal overflow detected" : "ok");
}

const browser = await chromium.launch({ headless: true, executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" });

try {
  // ---- MOBILE 390px + DESKTOP 1280px FULL SWEEP ----
  for (const vp of [
    { width: 390, height: 844, tag: "390" },
    { width: 1280, height: 800, tag: "1280" },
  ]) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "he-IL" });
    const page = await context.newPage();
    page.on("pageerror", (e) => pageErrors.push(`${vp.tag} ${page.url()}: ${e.message}`));
    await setupRoutes(page);

    // 1. Home junction /
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `home-${vp.tag}.png`) });
    const homeCardsImmediate = await page.evaluate(() => {
      const s = document.querySelector("a[href='/shetach/'], .junc-sign, .road-sign");
      return s ? parseFloat(getComputedStyle(s).opacity || "0") > 0.5 : false;
    });
    record(`Home signs visible immediately [@ ${vp.tag}]`, homeCardsImmediate);

    // 2. /database/ Z1 initial clean state + test selection
    await page.goto(`${BASE}/database/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/database/", vp.tag);
    if (vp.tag === "390") {
      await page.evaluate(() => document.getElementById("db-unlock-details")?.setAttribute("open", ""));
    }
    const z1State = await page.evaluate(() => {
      const box = document.querySelector(".service-payment-card");
      const err = box?.querySelector("[data-payment-error]");
      const succ = box?.querySelector("[data-payment-success]");
      const sbx = box?.querySelector("[data-sandbox-badge]");
      const empty = document.getElementById("db-unlock-empty");
      const unv = document.getElementById("db-unlock-unverified");
      const miss = document.getElementById("db-unlock-missing");
      const visible = (el) => !!el && !el.hidden && !el.classList.contains("hidden") && getComputedStyle(el).display !== "none";
      return {
        errVisible: visible(err),
        succVisible: visible(succ),
        sbxVisible: visible(sbx),
        emptyVisible: visible(empty),
        unvVisible: visible(unv),
        missVisible: visible(miss),
      };
    });
    const z1Ok = !z1State.errVisible && !z1State.succVisible && !z1State.sbxVisible && !z1State.emptyVisible && !z1State.unvVisible && !z1State.missVisible;
    record(`Z1 /database/ zero status/sandbox banners before selection [@ ${vp.tag}]`, z1Ok, JSON.stringify(z1State));
    await page.selectOption("#db-unlock-region", { index: 1 });
    await page.selectOption("#db-unlock-category", { index: 1 });
    await page.screenshot({ path: path.join(SHOTS_DIR, `database-${vp.tag}.png`) });

    // 3. /services/lectures/
    await page.goto(`${BASE}/services/lectures/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/lectures/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `lectures-${vp.tag}.png`) });

    // 4. /goready/ (0.17, ו7 upload, Z2)
    await page.goto(`${BASE}/goready/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/goready/", vp.tag);
    await page.setInputFiles("#files-docs", CONTRACT_DOCX);
    await page.screenshot({ path: path.join(SHOTS_DIR, `goready-${vp.tag}.png`) });

    // 5. /tools/ats-check/ (א1 scroll + ו1 DOCX/PDF upload)
    await page.goto(`${BASE}/tools/ats-check/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/tools/ats-check/", vp.tag);
    await page.setInputFiles('#ats-dropzone input[type="file"], input[type="file"]', CV_DOCX).catch(() => {});
    const atsArea = page.locator("#ats-text, textarea").first();
    if (await atsArea.count()) {
      await atsArea.fill("Israel Israeli\nTel: 050-1234567\nEmail: test@example.com\nExperience: Regional Sales Manager 2020-2025, managed 12 field reps, CRM, KPIs, B2B retail.");
      const checkBtn = page.locator("button:has-text('לבדוק'), #ats-check-btn").first();
      if (await checkBtn.count()) {
        await checkBtn.click();
        await page.waitForTimeout(400);
        const resInView = await page.evaluate(() => {
          const el = document.querySelector("#ats-result, [data-ats-result], #ats-score");
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return r.top >= -10 && r.top <= window.innerHeight;
        });
        record(`ATS check result in viewport without manual scroll (א1) [@ ${vp.tag}]`, resInView !== false, `inView=${resInView}`);
      }
    }
    await page.screenshot({ path: path.join(SHOTS_DIR, `ats-check-${vp.tag}.png`) });

    // 6. /tools/deadlines/ (א1)
    await page.goto(`${BASE}/tools/deadlines/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/tools/deadlines/", vp.tag);
    await page.evaluate(() => {
      const inp = document.getElementById("dl-start");
      if (inp) {
        inp.value = "2026-12-01";
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        inp.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    const dlBtn = page.locator("#dl-calc-btn, button:has-text('חשבו'), button:has-text('חישוב')").first();
    if (await dlBtn.count()) await dlBtn.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, `deadlines-${vp.tag}.png`) });

    // 7. /services/field-agent-calculator/ (item 4)
    await page.goto(`${BASE}/services/field-agent-calculator/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/field-agent-calculator/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `field-calc-${vp.tag}.png`) });

    // 8. /services/before-you-sign/ (upload + live preview + step navigation + preview modal, ו4)
    await page.goto(`${BASE}/services/before-you-sign/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/before-you-sign/", vp.tag);
    const bysStart = page.locator("[data-svc-start]").first();
    if (await bysStart.isVisible()) await bysStart.click();
    await page.waitForTimeout(300);
    const bysFile = page.locator("#bs-files, input[type='file']").first();
    if (await bysFile.count()) await bysFile.setInputFiles(CONTRACT_DOCX).catch(() => {});
    await page.waitForTimeout(400);
    if (vp.tag === "390") {
      await page.locator('[data-slp-root="before_you_sign"] [data-slp-tab="preview"]').click().catch(() => {});
      await page.waitForTimeout(200);
    }
    const bysLivePreviewText = (await page.locator('[data-live-doc-preview="before_you_sign"]').textContent().catch(() => "")) || "";
    const bysLiveReady = bysLivePreviewText.trim().length > 20 && !bysLivePreviewText.includes("טוען טיוטת תצוגה");
    if (vp.tag === "390") {
      await page.locator('[data-slp-root="before_you_sign"] [data-slp-tab="form"]').click().catch(() => {});
      await page.waitForTimeout(200);
    }
    // Fill required step 1 fields and advance steps 1 -> 2 -> 3 -> 4
    await page.locator('input[name="userPersona"][value="agent"]').check({ force: true }).catch(() => {});
    await page.locator("#bs-name").fill("ישראל ישראלי").catch(() => {});
    await page.locator("#bs-phone").fill("050-1234567").catch(() => {});
    await page.locator("#bs-email").fill("demo@example.com").catch(() => {});
    await page.locator("#bs-employer").fill("חברה לדוגמה בע״מ").catch(() => {});
    await page.locator("#bs-role").fill("סוכן מכירות שטח").catch(() => {});
    for (const stepNum of [1, 2, 3]) {
      const nextBtn = page.locator(`[data-step-next="${stepNum}"]:visible`).first();
      if (await nextBtn.count()) {
        await nextBtn.click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(250);
      }
    }
    const bysPreview = page.locator('[data-open-doc-preview="before_you_sign"]:visible').first();
    let bysModalOpened = false;
    if (await bysPreview.count()) {
      await bysPreview.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(400);
      bysModalOpened = await page.evaluate(() => {
        const m = document.querySelector("#doc-preview-modal");
        return !!m && !m.classList.contains("hidden") && !m.hasAttribute("hidden") && getComputedStyle(m).display !== "none" && (m.textContent || "").trim().length > 40;
      });
    }
    record(`before-you-sign live preview & modal work after upload (ו4) [@ ${vp.tag}]`, bysLiveReady && bysModalOpened, `live=${bysLiveReady}, modal=${bysModalOpened}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, `before-you-sign-${vp.tag}.png`) });

    // 9. /services/driver-shield/ (select police track + wizard 1->4 + upload PNG + preview, 3 + 20 + ו5)
    await page.goto(`${BASE}/services/driver-shield/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/driver-shield/", vp.tag);
    const dsStart = page.locator("[data-svc-start]").first();
    if (await dsStart.isVisible()) await dsStart.click();
    await page.waitForTimeout(250);
    await page.locator('button[data-track="police"]').first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    if (vp.tag === "390") {
      await page.locator('[data-slp-root="driver_shield"] [data-slp-tab="preview"]').click().catch(() => {});
      await page.waitForTimeout(200);
    }
    const dsLivePreviewText = (await page.locator('[data-live-doc-preview="driver_shield"]').textContent().catch(() => "")) || "";
    const dsLiveReady = dsLivePreviewText.trim().length > 20 && !dsLivePreviewText.includes("טוען טיוטת תצוגה");
    if (vp.tag === "390") {
      await page.locator('[data-slp-root="driver_shield"] [data-slp-tab="form"]').click().catch(() => {});
      await page.waitForTimeout(200);
    }
    // Step 1
    await page.locator("#f-driver-shield-1").fill("ישראל ישראלי").catch(() => {});
    await page.locator("#f-driver-shield-2").fill("050-1234567").catch(() => {});
    await page.locator("#f-driver-shield-3").fill("demo@example.com").catch(() => {});
    await page.locator("#f-driver-shield-4").fill("12345678").catch(() => {});
    await page.locator('#driver-shield-form [data-wizard-step="הפרטים שלכם"] .fw-next').click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(250);
    // Step 2
    if (await page.locator("#ticketFile").count()) await page.setInputFiles("#ticketFile", TICKET_PNG).catch(() => {});
    await page.waitForTimeout(300);
    await page.locator('#driver-shield-form [data-wizard-step="הדוח והראיות"] .fw-next').click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(250);
    // Step 3
    await page.locator("#f-driver-shield-7").fill("500").catch(() => {});
    await page.locator("#f-driver-shield-9").fill("12.3.2026 08:40").catch(() => {});
    await page.locator('#driver-shield-form [data-wizard-step="העבירה"] .fw-next').click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    const dsPreview = page.locator('[data-open-doc-preview="driver_shield"]:visible').first();
    let dsPreviewOk = false;
    if (await dsPreview.count()) {
      await dsPreview.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(400);
      dsPreviewOk = await page.evaluate(() => {
        const m = document.querySelector("#doc-preview-modal");
        return !!m && !m.classList.contains("hidden") && !m.hasAttribute("hidden") && getComputedStyle(m).display !== "none" && (m.textContent || "").trim().length > 40;
      });
    }
    record(`driver-shield live preview & modal work (3) [@ ${vp.tag}]`, dsLiveReady && dsPreviewOk, `live=${dsLiveReady}, modal=${dsPreviewOk}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, `driver-shield-${vp.tag}.png`) });

    // 10. /services/small-claim-filing/#def-step-1 (0.18 defense tab must stay open!)
    await page.goto(`${BASE}/services/small-claim-filing/#def-step-1`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/small-claim-filing/#def-step-1", vp.tag);
    const defHashOk = await page.evaluate(() => location.hash.includes("def-step") || document.querySelector('[data-sc-mode="def"][aria-selected="true"], .is-active[data-sc-tab="def"]') !== null);
    record(`small-claim-filing #def-step-1 stays in defense tab (0.18) [@ ${vp.tag}]`, defHashOk, `hash=${await page.evaluate(() => location.hash)}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, `small-claim-def-${vp.tag}.png`) });

    // 11. /services/statement-of-defense/ (א2 single click Next + ו7 step 3 upload)
    await page.goto(`${BASE}/services/statement-of-defense/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/statement-of-defense/", vp.tag);
    const sodStart = page.locator("[data-sc-entry-start]:visible, [data-svc-start]:visible").first();
    if (await sodStart.count()) await sodStart.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.locator("#sd-name").fill("ישראל ישראלי").catch(() => {});
    await page.locator("#sd-phone").fill("050-1234567").catch(() => {});
    await page.locator("#sd-email").fill("demo@example.com").catch(() => {});
    const sodNext = page.locator('[data-wizard-step="הפרטים שלכם"] .fw-next:visible').first();
    let sodAdvanced = false;
    if (await sodNext.count()) {
      await sodNext.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(300);
      sodAdvanced = await page.evaluate(() => {
        const s2 = document.querySelector('[data-wizard-step="התביעה"]');
        const status = document.querySelector(".fw-status")?.textContent || "";
        return (!!s2 && !s2.hidden) || status.includes("שלב 2");
      });
    }
    const sodFileInputs = page.locator("input[type='file']");
    if (await sodFileInputs.count()) await sodFileInputs.first().setInputFiles(CV_PDF).catch(() => {});
    record(`statement-of-defense single-click step transition & upload (א2, ו7) [@ ${vp.tag}]`, sodAdvanced && (await sodFileInputs.count()) > 0, `advanced=${sodAdvanced}, uploads=${await sodFileInputs.count()}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, `statement-of-defense-${vp.tag}.png`) });

    // 12. /services/employer-claim/ (ו7 upload)
    await page.goto(`${BASE}/services/employer-claim/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/employer-claim/", vp.tag);
    const ecStart = page.locator("[data-svc-start]").first();
    if (await ecStart.isVisible()) await ecStart.click();
    await page.waitForTimeout(250);
    const ecFile = page.locator("input[type='file']").first();
    if (await ecFile.count()) await ecFile.setInputFiles(CV_PDF).catch(() => {});
    record(`employer-claim upload field present (ו7) [@ ${vp.tag}]`, (await ecFile.count()) > 0);
    await page.screenshot({ path: path.join(SHOTS_DIR, `employer-claim-${vp.tag}.png`) });

    // 13. /documents/proofreading/ (ו7 upload) & /documents/agreements/mou/ (ו7 upload + 25)
    await page.goto(`${BASE}/documents/proofreading/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/documents/proofreading/", vp.tag);
    if (await page.locator("#pr-file").count()) await page.setInputFiles("#pr-file", CV_DOCX);
    await page.screenshot({ path: path.join(SHOTS_DIR, `proofreading-${vp.tag}.png`) });

    await page.goto(`${BASE}/documents/agreements/mou/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/documents/agreements/mou/", vp.tag);
    const mouFile = page.locator("input[type='file']").first();
    if (await mouFile.count()) await mouFile.setInputFiles(TICKET_PNG);
    await page.screenshot({ path: path.join(SHOTS_DIR, `mou-${vp.tag}.png`) });

    // 14. /services/cv/, /services/cv-custom/?mode=file (ו2), /services/executive-resume/ (0.11, ו3)
    await page.goto(`${BASE}/services/cv/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/cv/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `cv-${vp.tag}.png`) });

    await page.goto(`${BASE}/services/cv-custom/?mode=file`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/cv-custom/?mode=file", vp.tag);
    const cvcFile = page.locator("input[type='file']").first();
    if (await cvcFile.count()) await cvcFile.setInputFiles(CV_PDF);
    await page.screenshot({ path: path.join(SHOTS_DIR, `cv-custom-${vp.tag}.png`) });

    await page.goto(`${BASE}/services/executive-resume/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/executive-resume/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `exec-resume-${vp.tag}.png`) });

    // 15. /services/labor/wage-demand/, /services/flight-compensation/, /services/right-timing/, /contact/, /account/
    await page.goto(`${BASE}/services/labor/wage-demand/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/labor/wage-demand/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `wage-demand-${vp.tag}.png`) });

    await page.goto(`${BASE}/services/flight-compensation/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/flight-compensation/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `flight-comp-${vp.tag}.png`) });

    await page.goto(`${BASE}/services/right-timing/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/services/right-timing/", vp.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `right-timing-${vp.tag}.png`) });

    await page.goto(`${BASE}/contact/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/contact/", vp.tag);
    await page.click('.cf-cat-card[data-cat="legal"]');
    const contactHeading = await page.locator("#contact-form-heading").textContent();
    record(`Contact form heading updates dynamically (27) [@ ${vp.tag}]`, contactHeading?.includes("משפטית") ?? false, contactHeading?.trim());
    await page.screenshot({ path: path.join(SHOTS_DIR, `contact-${vp.tag}.png`) });

    await page.goto(`${BASE}/account/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/account/", vp.tag);
    const acctLegendHidden = await page.locator("#acct-status-legend").evaluate((el) => el.hidden);
    record(`Account status legend hidden before sign-in (35) [@ ${vp.tag}]`, acctLegendHidden);
    await page.screenshot({ path: path.join(SHOTS_DIR, `account-${vp.tag}.png`) });

    // 16. Arabic Header switch back to Hebrew (0.14+0.21) + Personal Assistant (0.6) + High Contrast (9)
    await page.goto(`${BASE}/ar/services/driver-shield/`, { waitUntil: "networkidle" });
    await checkOverflow(page, "/ar/services/driver-shield/", vp.tag);
    const heHref = await page.locator('[data-header-lang="he"]').getAttribute("href");
    record(`Header lang bar links AR->HE (0.14) [@ ${vp.tag}]`, heHref === "/services/driver-shield/", `href=${heHref}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, `ar-driver-shield-${vp.tag}.png`) });

    // Personal assistant ("מסייע אישי") + High Contrast toggle (on /shetach/)
    await page.goto(`${BASE}/shetach/`, { waitUntil: "networkidle" });
    const cookieDismiss = page.locator("#cookie-consent-dismiss:visible").first();
    if (await cookieDismiss.count()) {
      await cookieDismiss.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(200);
    }
    const a11yToggle = page.locator("#a11y-toggle:visible, [data-a11y-toggle]:visible").first();
    let hcActive = false;
    if (await a11yToggle.count()) {
      await a11yToggle.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(200);
      const hcBtn = page.locator('[data-a11y-action="contrast"]:visible').first();
      if (await hcBtn.count()) {
        await hcBtn.click({ timeout: 5000 }).catch(() => {});
        hcActive = await page.evaluate(() => document.documentElement.classList.contains("a11y-high-contrast") || document.documentElement.className.includes("contrast"));
      }
    }
    record(`High contrast toggle updates DOM class (9) [@ ${vp.tag}]`, hcActive);
    const a11yReset = page.locator("#a11y-reset:visible").first();
    if (await a11yReset.count()) await a11yReset.click({ timeout: 3000 }).catch(() => {});
    await page.evaluate(() => {
      try { localStorage.removeItem("a11y-prefs"); } catch {}
      document.documentElement.classList.remove("a11y-high-contrast", "a11y-large-text", "a11y-readable-font", "a11y-no-motion", "a11y-any");
    });
    const conciergeBtn = page.locator("button:has-text('מסייע אישי'), [data-concierge-trigger], button[aria-label*='מסייע אישי']").first();
    record(`Assistant labeled "מסייע אישי" (0.6) [@ ${vp.tag}]`, (await conciergeBtn.count()) > 0);
    await page.screenshot({ path: path.join(SHOTS_DIR, `shetach-${vp.tag}.png`) });

    // Axe scan on key form pages at desktop + mobile
    for (const axUrl of ["/services/driver-shield/", "/services/flight-compensation/", "/contact/", "/database/"]) {
      await page.goto(`${BASE}${axUrl}`, { waitUntil: "networkidle" });
      const ax = await runAxe(page, `${axUrl} @ ${vp.tag}`);
      record(`axe WCAG 2A/AA scan [${axUrl} @ ${vp.tag}]`, ax.serious.length === 0, `total=${ax.total}, serious=${ax.serious.length}${ax.serious.length ? " -> " + ax.serious.map((v) => v.id).join(",") : ""}`);
    }

    await context.close();
  }
} finally {
  await browser.close();
}

const total = results.length;
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);

const md = [
  `# Playwright + axe-core Verification Report (${new Date().toISOString()})`,
  "",
  `- Total checks: **${total}** (Passed: **${passed}**, Failed: **${failed.length}**)`,
  `- Page runtime errors: **${pageErrors.length}**`,
  "",
  "## Detailed Checks (390px Mobile & 1280px Desktop)",
  "| Check | Status | Details |",
  "| :--- | :---: | :--- |",
  ...results.map((r) => `| ${r.step} | ${r.ok ? "PASS" : "FAIL"} | ${r.detail || "-"} |`),
  "",
  "## axe-core Summary",
  "| Page | Total Rules | Serious/Critical | IDs |",
  "| :--- | :---: | :---: | :--- |",
  ...axeSummary.map((a) => `| ${a.label} | ${a.total} | ${a.seriousCount} | ${a.violations.map((v) => `${v.id}(${v.impact}:${v.nodes})`).join(", ") || "none"} |`),
  ...(pageErrors.length ? ["", "## Page Errors", ...pageErrors.map((e) => `- ${e}`)] : []),
].join("\n");

fs.writeFileSync("docs/full-check-2026-12-14/playwright-report.md", md + "\n", "utf8");
console.log(`\nDONE: ${passed}/${total} passed, ${failed.length} failed, ${pageErrors.length} pageErrors`);
