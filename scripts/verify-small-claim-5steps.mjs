import { chromium } from "playwright-core";
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const PORT = 4174;
const DIST = join(process.cwd(), "dist");
const ARTIFACTS_DIR = "C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function startServer() {
  const server = http.createServer((req, res) => {
    let cleanPath = req.url.split("?")[0].split("#")[0];
    if (cleanPath.endsWith("/")) cleanPath += "index.html";
    let filePath = join(DIST, cleanPath);
    if (!existsSync(filePath) && existsSync(join(DIST, cleanPath, "index.html"))) {
      filePath = join(DIST, cleanPath, "index.html");
    }

    if (existsSync(filePath) && !filePath.endsWith("\\") && !filePath.endsWith("/")) {
      const ext = extname(filePath);
      const mime = MIME_TYPES[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": mime });
      res.end(readFileSync(filePath));
    } else {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not Found");
    }
  });

  return new Promise((resolve) => {
    server.listen(PORT, () => {
      console.log(`Preview server running at http://localhost:${PORT}`);
      resolve(server);
    });
  });
}

async function run() {
  const server = await startServer();
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true });
  } catch {
    browser = await chromium.launch({ channel: "msedge", headless: true });
  }

  try {
    // 1. Mobile Test (iPhone 12/13/14: 390x844)
    console.log("\n--- Testing Mobile Viewport (390x844) ---");
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(`http://localhost:${PORT}/services/small-claim-filing/#wizard`, { waitUntil: "networkidle" });

    // Verify step 1 is visible
    const step1Visible = await mobilePage.isVisible("#sc-step-1");
    console.log(`Step 1 visible: ${step1Visible}`);
    if (!step1Visible) throw new Error("Step 1 should be visible initially");

    // Verify mobile header shows step 1
    const mobileStepNum = await mobilePage.textContent("#sc-mobile-step-num");
    console.log(`Mobile step number badge: ${mobileStepNum}`);

    // Verify mobile bottom bar is suppressed/hidden
    const bottomBarDisplay = await mobilePage.evaluate(() => {
      const el = document.getElementById("mobile-bottom-bar");
      return el ? window.getComputedStyle(el).display : "none";
    });
    console.log(`Mobile bottom bar display (suppressed in wizard): ${bottomBarDisplay}`);

    // Test Validation on Step 1: click next without filling
    console.log("Testing validation on empty step 1...");
    await mobilePage.click("#sc-step-1 .sc-next-btn");
    await mobilePage.waitForTimeout(300);

    const step1StillActive = await mobilePage.isVisible("#sc-step-1");
    const firstInvalidFocused = await mobilePage.evaluate(() => document.activeElement?.id);
    console.log(`Step 1 still active after failed validation: ${step1StillActive}`);
    console.log(`First invalid field auto-focused: ${firstInvalidFocused}`);
    if (firstInvalidFocused !== "sc-p-name") throw new Error(`Expected focus on sc-p-name, got ${firstInvalidFocused}`);

    // Take screenshot of step 1 validation error
    await mobilePage.screenshot({
      path: join(ARTIFACTS_DIR, "sc_mobile_step1_validation.png"),
      fullPage: false,
    });

    // Fill Step 1
    console.log("Filling Step 1 (Plaintiff details)...");
    await mobilePage.fill("#sc-p-name", "ישראל ישראלי");
    await mobilePage.fill("#sc-p-id", "012345678");
    await mobilePage.fill("#sc-p-address", "הרצל 15, תל אביב");
    await mobilePage.fill("#sc-p-phone", "050-1234567");
    await mobilePage.fill("#sc-p-email", "israel@example.com");

    // Advance to Step 2
    await mobilePage.click("#sc-step-1 .sc-next-btn");
    await mobilePage.waitForTimeout(300);
    const step2Visible = await mobilePage.isVisible("#sc-step-2");
    console.log(`Step 2 visible: ${step2Visible}`);
    if (!step2Visible) throw new Error("Step 2 should be visible");

    await mobilePage.screenshot({
      path: join(ARTIFACTS_DIR, "sc_mobile_step2_defendant.png"),
      fullPage: false,
    });

    // Fill Step 2 (Defendant & Court)
    console.log("Filling Step 2 (Defendant & Court)...");
    await mobilePage.fill("#sc-d-name", "אלקטרו מוצרי חשמל בע״מ");
    await mobilePage.fill("#sc-d-id", "516789012");
    await mobilePage.fill("#sc-d-address", "הארבעה 28, תל אביב");
    await mobilePage.fill("#sc-d-phone", "03-9876543");
    await mobilePage.fill("#sc-court-city", "תל אביב - יפו");

    // Advance to Step 3
    await mobilePage.click("#sc-step-2 .sc-next-btn");
    await mobilePage.waitForTimeout(300);
    const step3Visible = await mobilePage.isVisible("#sc-step-3");
    console.log(`Step 3 visible: ${step3Visible}`);
    if (!step3Visible) throw new Error("Step 3 should be visible");

    // Fill Step 3 (Facts & Timeline)
    console.log("Filling Step 3 (Story)...");
    await mobilePage.fill("#sc-incident-date", "2026-08-15");
    await mobilePage.fill(
      "#sc-story",
      "בתאריך 15.08.2026 רכשתי מקרר מדגם פרימיום תמורת 7,500 ₪. המוצר סופק תקול ולא קירר כלל. פניות חוזרות ונשנות לשירות הלקוחות ולמנהל השירות לא הועילו, וסירבו לבטל את העסקה או לתקן."
    );

    // Advance to Step 4
    await mobilePage.click("#sc-step-3 .sc-next-btn");
    await mobilePage.waitForTimeout(300);
    const step4Visible = await mobilePage.isVisible("#sc-step-4");
    console.log(`Step 4 visible: ${step4Visible}`);
    if (!step4Visible) throw new Error("Step 4 should be visible");

    // Fill Step 4 (Damages & Amount)
    console.log("Filling Step 4 (Damages)...");
    await mobilePage.fill("#sc-amount", "10000");
    await mobilePage.fill(
      "#sc-damages-breakdown",
      "7,500 ₪ החזר מלא בגין המוצר הפגום; 1,500 ₪ בגין אובדן מזון שהתקלקל; 1,000 ₪ עוגמת נפש והוצאות משלוח ופניות."
    );

    // Advance to Step 5
    await mobilePage.click("#sc-step-4 .sc-next-btn");
    await mobilePage.waitForTimeout(400);
    const step5Visible = await mobilePage.isVisible("#sc-step-5");
    console.log(`Step 5 visible: ${step5Visible}`);
    if (!step5Visible) throw new Error("Step 5 should be visible");

    // Verify Review Summary in Step 5
    const sumPlaintiff = await mobilePage.textContent("#sc-sum-plaintiff");
    const sumDefendant = await mobilePage.textContent("#sc-sum-defendant");
    const sumAmount = await mobilePage.textContent("#sc-sum-amount");
    console.log(`Review Summary Plaintiff: ${sumPlaintiff}`);
    console.log(`Review Summary Defendant: ${sumDefendant}`);
    console.log(`Review Summary Amount: ${sumAmount}`);
    if (!sumPlaintiff?.includes("ישראל ישראלי")) throw new Error("Summary plaintiff mismatch");
    if (!sumDefendant?.includes("אלקטרו")) throw new Error("Summary defendant mismatch");
    if (!sumAmount?.includes("10,000 ₪")) throw new Error("Summary amount mismatch");

    // Verify Missing Items box shows declaration is missing
    const missingBoxVisible = await mobilePage.isVisible("#sc-missing-items-box");
    const missingCount = await mobilePage.evaluate(() => document.querySelectorAll("#sc-missing-items-list li").length);
    console.log(`Missing items box visible before declaration: ${missingBoxVisible} (${missingCount} items)`);
    if (!missingBoxVisible || missingCount !== 1) throw new Error("Expected 1 missing item (declaration checkbox)");

    // Take screenshot of Step 5 with missing checklist
    await mobilePage.screenshot({
      path: join(ARTIFACTS_DIR, "sc_mobile_step5_review_missing.png"),
      fullPage: false,
    });

    // Check declaration checkbox
    console.log("Checking mandatory legal declaration checkbox...");
    await mobilePage.check("#sc-declaration-checkbox");
    await mobilePage.waitForTimeout(300);

    // Verify missing box hides and ready notice shows
    const readyNoticeVisible = await mobilePage.isVisible("#sc-ready-notice");
    console.log(`Ready notice visible after checking declaration: ${readyNoticeVisible}`);
    if (!readyNoticeVisible) throw new Error("Ready notice should be visible after checking declaration");

    // Take screenshot of Step 5 ready to submit
    await mobilePage.screenshot({
      path: join(ARTIFACTS_DIR, "sc_mobile_step5_ready.png"),
      fullPage: false,
    });

    console.log("\n--- Testing Desktop Viewport (1280x800) ---");
    const desktopContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const desktopPage = await desktopContext.newPage();
    await desktopPage.goto(`http://localhost:${PORT}/services/small-claim-filing/#wizard`, { waitUntil: "networkidle" });

    // Step indicators desktop check (5 pills)
    const pillsCount = await desktopPage.evaluate(() => document.querySelectorAll(".sc-step-indicator").length);
    console.log(`Desktop step indicator pills: ${pillsCount}`);
    if (pillsCount !== 5) throw new Error(`Expected 5 pills, got ${pillsCount}`);

    // Take desktop screenshot of Step 1
    await desktopPage.screenshot({
      path: join(ARTIFACTS_DIR, "sc_desktop_step1.png"),
      fullPage: false,
    });

    console.log("\nALL VERIFICATIONS PASSED SUCCESSFULLY!");
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("FAILED:", err);
  process.exit(1);
});
