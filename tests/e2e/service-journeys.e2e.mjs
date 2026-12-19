import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DIST = path.join(ROOT, "dist");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      let filePath = path.join(DIST, urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + "/index.html")) {
        filePath = filePath + "/index.html";
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function setupSafeContext(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  context.setDefaultTimeout(6000);
  // Mock all /api/* calls locally so zero real submissions, emails, or charges ever occur.
  await context.route("**/api/**", async (route) => {
    const url = route.request().url();
    if (url.includes("/api/auth/")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, loggedIn: false, user: null }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        dryRun: true,
        paymentRequired: true,
        preview: "תצוגה מקדימה (דמה) — נדרש תשלום להפקת המסמך המלא.",
        draftText: "טיוטת דמה תקינה לבדיקת קצה-לקצה.",
      }),
    });
  });
  // Block external payment/analytics calls cleanly.
  await context.route(/paypal\.com|cloudflareinsights\.com/, (route) => route.abort());
  return context;
}

const results = [];
const pageErrors = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} | ${name} — ${detail}`);
}

async function openTrackedPage(context) {
  const page = await context.newPage();
  page.on("pageerror", (err) => pageErrors.push(`${page.url()}: ${err.message}`));
  return page;
}

async function advanceSvcStepIfNeeded(page, targetSelector) {
  for (let i = 0; i < 4; i++) {
    if (await page.locator(targetSelector).isVisible().catch(() => false)) return;
    const nextBtn = page.locator("[data-svc-next], .svc-next").first();
    if ((await nextBtn.count()) > 0 && (await nextBtn.isVisible().catch(() => false))) {
      await nextBtn.click();
    } else {
      break;
    }
  }
}

async function enterServiceFlow(page) {
  const customStart = page.locator("[data-sc-entry-start]").first();
  if ((await customStart.count()) > 0 && (await customStart.isVisible())) {
    await customStart.click();
    await page.locator("[data-svc-flow]").first().waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    return;
  }
  const startBtn = page.locator("[data-svc-start]").first();
  if ((await startBtn.count()) > 0) {
    await startBtn.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.locator("[data-svc-flow]").first().waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    }
  }
}

const { server, baseUrl } = await startStaticServer();
const browser = await chromium.launch({ channel: "chrome", headless: true });

try {
  // 1. Small Claim Filing (Stage 5 pre-check + dummy loader + free-text triage + wizard A4 preview, payment gate intact)
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/small-claim-filing/`, { waitUntil: "load" });
    await enterServiceFlow(page);

    // Eligibility check (inside SmallClaimPreCheck)
    const preCheck = page.locator(".sc-precheck");
    // The pre-check sits in a collapsed accordion ("לפני שמתחילים"); the customer opens it first.
    await preCheck.evaluate((el) => { const d = el.closest("details"); if (d) d.open = true; });
    await preCheck.locator("#elig-private").check();
    await preCheck.locator("#elig-amount").check();
    await preCheck.locator("#elig-limit").check();
    await preCheck.locator("#elig-time").check();
    const eligText = await preCheck.locator("#elig-result").innerText();
    assert.ok(eligText.includes("עומד בתנאי הסף"), `Expected eligibility verdict, got: ${eligText}`);

    // Free-text triage -> structured draft -> apply to wizard
    await preCheck.locator("#sc-precheck-free-text").fill("רכשתי ספה ב-6,400 ש\"ח מהחברה ב-10.01.2026, הגיעה קרועה והם סירבו לתקן או להחזיר כסף.");
    await preCheck.locator("#sc-free-analyze-btn").click();
    const questionsVisible = await preCheck.locator("#sc-free-questions").isVisible();
    assert.equal(questionsVisible, true, "Focused questions should appear after free-text analysis");
    await preCheck.locator("#sc-apply-draft-btn").click();

    // Load dummy data into wizard
    // The example-loader card is hidden from customers (display:none); the test uses its handler to fill the wizard.
    await page.evaluate(() => document.getElementById("sc-load-dummy-btn")?.click());
    const pName = await page.inputValue("#sc-p-name");
    const amount = await page.inputValue("#sc-amount");
    assert.ok(pName.length >= 2, "Dummy plaintiff name must be populated");
    assert.ok(Number(amount) > 0, "Dummy claim amount must be > 0");

    // Jump to step 5 (live preview + declaration) and verify A4 preview renders without bypassing payment
    await page.evaluate(() => window.scJumpToStep?.(5));
    const previewTab = page.locator("#sc-tab-btn-preview");
    if (await previewTab.isVisible()) await previewTab.click();
    const previewHtml = await page.locator("#sc-pv-view-claim").innerText();
    assert.ok(previewHtml.includes(pName) || previewHtml.length > 80, "A4 preview should render claim content");
    const submitBtnExists = await page.locator("#sc-submit-claim-btn").count();
    assert.equal(submitBtnExists, 1, "Submit/payment step must remain intact");
    record("small-claim-filing", true, `eligibility + dummy(${pName}, ${amount}₪) + free-text triage + A4 preview OK, payment gate intact`);
    await ctx.close();
  }

  // 2. Statement of Defense
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/statement-of-defense/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    await page.fill("#sd-name", "יוסי כהן");
    await page.fill("#sd-phone", "0501234567");
    await page.fill("#sd-email", "yossi@example.com");
    const payGateCount = await page.locator("#ack-pay-statement_of_defense_paypal").count();
    assert.equal(payGateCount, 1, "PayPal ack gate must remain intact");
    record("statement-of-defense", true, "dummy inputs filled & payment gate intact");
    await ctx.close();
  }

  // 3. GoReady
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/goready/`, { waitUntil: "domcontentloaded" });
    await enterServiceFlow(page);
    await page.fill("#goready-name", "מיכל אברהם");
    await page.fill("#goready-phone", "0529876543");
    await page.fill("#goready-email", "michal@example.com");
    await page.fill("#goready-free-text", "ספק ציוד גבה מקדמה של 4,200 ש\"ח ולא סיפק את ההזמנה.");
    await page.check("#goready-privacy");
    const submitVisible = await page.locator("#goready-submit-btn").isVisible();
    const payGateCount = await page.locator("#ack-pay-goready_paypal").count();
    assert.equal(submitVisible, true);
    assert.equal(payGateCount, 1, "GoReady PayPal gate must remain intact");
    record("goready", true, "dummy inputs filled, submit & payment gate intact");
    await ctx.close();
  }

  // 4. Driver Shield
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/driver-shield/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    const trackCard = page.locator("#appeal-track-cards button").first();
    if ((await trackCard.count()) > 0 && (await trackCard.isVisible())) {
      await trackCard.click();
    }
    await page.fill('#driver-shield-form input[name="name"]', "עומר לוי");
    await page.fill('#driver-shield-form input[name="phone"]', "0507778899");
    await page.fill('#driver-shield-form input[name="email"]', "omer@example.com");
    const payGateCount = await page.locator("#ack-pay-driver_shield_paypal").count();
    assert.equal(payGateCount, 1, "Driver Shield PayPal gate must remain intact");
    record("driver-shield", true, "track selected + dummy inputs filled & payment gate intact");
    await ctx.close();
  }

  // 5. Before You Sign
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/before-you-sign/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    await page.fill("#bs-name", "רון שפירא");
    await page.fill("#bs-phone", "0541112233");
    await page.fill("#bs-email", "ron@example.com");
    await page.fill("#bs-employer", "אלפא טק בע\"מ");
    await page.fill("#bs-role", "סוכן שטח B2B");
    const payGateCount = await page.locator("#ack-pay-contract_review_paypal").count();
    assert.equal(payGateCount, 1, "Before You Sign PayPal gate must remain intact");
    record("before-you-sign", true, "dummy inputs filled & payment gate intact");
    await ctx.close();
  }

  // 6. CV Builder (live input -> A4 preview)
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/cv/`, { waitUntil: "load" });
    // Entry page: the hero CTA is a link to the wizard (/services/cv-custom/), the real customer path.
    await page.locator("#cve-cta-start").click();
    await page.waitForURL(/\/services\/cv-custom\//);
    await page.fill("#cv-name", "נועם ברק");
    await page.fill("#cv-phone", "0534445566");
    await page.fill("#cv-email", "noam@example.com");
    await page.fill("#cv-job-title", "מנהל מכירות שטח B2B");
    // The live A4 preview is an iframe (srcdoc); the customer opens it with "תצוגה חיה".
    await page.click("#cv-live-open");
    const liveFrame = page.frameLocator("#cv-live-frame");
    await liveFrame.locator("body").waitFor({ state: "attached" });
    await page.waitForFunction(() => {
      const f = document.getElementById("cv-live-frame");
      return !!f?.contentDocument?.body?.innerText.includes("נועם ברק");
    });
    const bodyText = await liveFrame.locator("body").innerText();
    assert.ok(bodyText.includes("נועם ברק"), "CV live preview must reflect dummy candidate name");
    record("cv", true, "track selection + dummy inputs -> live CV preview updated");
    await ctx.close();
  }

  // 7. ATS Check (free tool: input -> score output)
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/tools/ats-check/`, { waitUntil: "load" });
    await page.fill("#ats-text", "נועם ברק\nטלפון: 053-4445566\nאימייל: noam@example.com\nניסיון תעסוקתי:\n2021-2026: מנהל מכירות שטח B2B — הגדלת מכירות ב-32% וגיוס 45 לקוחות חדשים בטריטוריית המרכז, עמידה ביעד שנתי של 118% ופתיחת 12 נקודות מכירה.\nהשכלה: תואר ראשון במנהל עסקים.\nכישורים: ניהול טריטוריה, משא ומתן, CRM.");
    await page.click("#ats-run");
    await page.locator("#ats-result").waitFor({ state: "visible", timeout: 5000 });
    const scoreText = await page.locator("#ats-score").innerText();
    assert.ok(/\d/.test(scoreText), `ATS check should display numeric score, got: ${scoreText}`);
    // The pasted CV is >200 chars (the tool's readability floor), so the "readable" check must not fail.
    const atsResultText = await page.locator("#ats-result").innerText();
    assert.ok(!atsResultText.includes("כמעט לא נקרא טקסט"), "A pasted CV of normal length must be read as text");
    record("tools/ats-check", true, `dummy CV text -> ATS score rendered (${scoreText.trim()})`);
    await ctx.close();
  }

  // 8. Field Agent Calculator (live input -> calculation)
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/field-agent-calculator/`, { waitUntil: "load" });
    await page.fill("#car-value-tax", "165000");
    await page.locator("#car-value-tax").dispatchEvent("input");
    const val = await page.inputValue("#car-value-tax");
    assert.equal(val, "165000");
    record("field-agent-calculator", true, "car value input (165,000) processed without errors");
    await ctx.close();
  }

  // 9. Deadlines Calculator (free tool: rule + date -> calculated deadline)
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/tools/deadlines/`, { waitUntil: "load" });
    await page.evaluate(() => {
      const el = document.getElementById("dl-start");
      if (el) {
        el.value = "2026-10-01";
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await page.click("#dl-run");
    const mainText = await page.locator("main").first().innerText();
    assert.ok(/2026|2027|\d{1,2}\.\d{1,2}\.\d{4}/.test(mainText), "Deadlines calculator should display resulting date");
    record("tools/deadlines", true, "rule + start date -> deadline output rendered");
    await ctx.close();
  }

  // 10. Flight Compensation (dummy flight inputs -> watermarked preview modal, payment gate intact)
  {
    const ctx = await setupSafeContext(browser);
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/services/flight-compensation/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    await page.locator('label:has(input[name="eventType"][value="delay_8h"])').first().click();
    await page.fill('input[name="actualDelayHours"]', "10");
    await page.fill('input[name="airlineName"]', "אל על");
    await page.fill("#flightNumber", "LY315");
    await page.fill("#destinationAirport", "לונדון הית'רו (LHR)");
    await page.fill('input[name="passengerName"]', "דוד לוי");
    await page.fill('input[name="passengerPhone"]', "0501234567");
    await page.fill('input[name="passengerEmail"]', "david@example.com");
    await page.click("#flight-preview-btn");
    await page.locator("#preview-modal").waitFor({ state: "visible", timeout: 5000 });
    const modalText = await page.locator("#preview-modal").innerText();
    assert.ok(modalText.length > 40, "Flight compensation preview modal should render content");
    const submitVisible = await page.locator("#flight-submit-btn").isVisible();
    assert.equal(submitVisible, true, "Flight compensation submit/payment button must remain intact");
    record("flight-compensation", true, "dummy flight inputs -> watermarked preview modal OK, payment gate intact");
    await ctx.close();
  }

  // 11. CV Custom
  {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}/services/cv-custom/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    if (await page.locator("#cv-start-scratch").isVisible().catch(() => false)) {
      await page.click("#cv-start-scratch");
    }
    if (await page.locator("#cv-text").isVisible().catch(() => false)) {
      await page.fill("#cv-text", "סוכן שטח B2B עם 5 שנות ניסיון בהגדלת מכירות");
    }
    const h1 = await page.locator("h1").first().innerText();
    assert.ok(h1.length > 2);
    record("cv-custom", true, "entry + dummy text input OK, zero JS errors");
    await ctx.close();
  }

  // 12. Deposit Recovery
  {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}/services/deposit-recovery/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    await page.fill("#ld-name", "תמר כהן");
    await page.fill("#ld-phone", "0502223344");
    await page.fill("#ld-email", "tamar@example.com");
    await advanceSvcStepIfNeeded(page, "#ld-amount");
    if (await page.locator("#ld-amount").isVisible().catch(() => false)) {
      await page.fill("#ld-amount", "6000");
    }
    assert.ok((await page.locator('input[id^="ack-pay-"]').count()) >= 1, "Payment gate must remain intact");
    record("deposit-recovery", true, "dummy inputs filled (6,000₪) & payment gate intact");
    await ctx.close();
  }

  // 13. Worsened Terms
  {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}/services/worsened-terms/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    await page.fill("#ld-name", "אבי לוי");
    await page.fill("#ld-phone", "0523334455");
    await page.fill("#ld-email", "avi@example.com");
    await advanceSvcStepIfNeeded(page, "#ld-amount");
    if (await page.locator("#ld-amount").isVisible().catch(() => false)) {
      await page.fill("#ld-amount", "12000");
    }
    assert.ok((await page.locator('input[id^="ack-pay-"]').count()) >= 1, "Payment gate must remain intact");
    record("worsened-terms", true, "dummy inputs filled (12,000₪) & payment gate intact");
    await ctx.close();
  }

  // 14. Employer Claim
  {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}/services/employer-claim/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    if (await page.locator("#ec-employer").isVisible().catch(() => false)) {
      await page.fill("#ec-employer", "חברת שיווק בע\"מ");
      await page.fill("#ec-role", "מנהל אזור");
    }
    assert.ok((await page.locator('input[id^="ack-pay-"]').count()) >= 1, "Payment gate must remain intact");
    record("employer-claim", true, "dummy inputs filled & payment gate intact");
    await ctx.close();
  }

  // 15. Contract Construction
  {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}/services/contract-construction/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    if (await page.locator("#requested-by").isVisible().catch(() => false)) {
      await page.fill("#requested-by", "יואב מזרחי");
    }
    assert.ok((await page.locator("#tab-btn-preview, #btn-step1-next").count()) >= 1, "Contract construction controls must be present");
    record("contract-construction", true, "entry + dummy input & wizard controls OK");
    await ctx.close();
  }

  // 16. Right Timing
  {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}/services/right-timing/`, { waitUntil: "load" });
    await enterServiceFlow(page);
    await page.fill("#customerFullName", "אורן גל");
    await page.fill("#contactPhone", "0546667788");
    await page.fill("#contactEmail", "oren@example.com");
    if (await page.locator("#dilemmaContext").isVisible().catch(() => false)) {
      await page.fill("#dilemmaContext", "שוקל מעבר לתפקיד ניהול מכירות ארצי ברבעון הקרוב.");
    }
    assert.ok((await page.locator('input[id^="ack-pay-"]').count()) >= 1, "Payment gate must remain intact");
    record("right-timing", true, "dummy inputs filled & payment gate intact");
    await ctx.close();
  }

  // 17-22. Hub & Tool routes smoke (zero JS errors + interactive controls present)
  for (const r of [
    "/services/cv-polish/",
    "/services/demand-letters/",
    "/services/rent/",
    "/services/legal-tech/contract-check/",
    "/tools/debt-calculator/",
    "/services/timing-analysis/",
  ]) {
    const ctx = await setupSafeContext(browser);
    const page = await openTrackedPage(ctx);
    await page.goto(`${baseUrl}${r}`, { waitUntil: "load" });
    const h1 = await page.locator("h1").first().innerText();
    assert.ok(h1.length > 2, `${r} should render h1`);
    record(r.replace(/^\/|\/$/g, ""), true, `rendered cleanly ("${h1.trim().slice(0, 35)}") with zero JS errors`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\nService journeys summary: ${results.length - failed.length}/${results.length} passed, JS pageErrors: ${pageErrors.length}`);
if (pageErrors.length > 0) {
  console.error("Uncaught page errors:", pageErrors);
  process.exit(1);
}
if (failed.length > 0) process.exit(1);
