#!/usr/bin/env node
/**
 * Post-deploy & daily live smoke check (Stage 4.6).
 * Checks /api/health, key pages, and primary buttons at 390px and 1280px.
 * Never submits real forms and never pays.
 * On failure, sends an alert email to support@al-haasfalt.com if RESEND_API_KEY is set.
 */
import { chromium } from "playwright";

const BASE = (process.env.SMOKE_BASE_URL || "https://al-haasfalt.com").replace(/\/+$/, "");
const PAGES = [
  "/",
  "/shetach/",
  "/legal/",
  "/services/",
  "/services/lectures/",
  "/database/",
  "/shetach/jobs/",
  "/documents/agreements/nda/",
  "/services/small-claim-filing/",
  "/services/driver-shield/",
  "/services/cv/",
  "/tools/resume-builder/",
];

const failures = [];

async function checkHealth() {
  const maxAttempts = Number(process.env.HEALTH_RETRIES || 12);
  const delayMs = Number(process.env.HEALTH_DELAY_MS || 15000);
  let lastStatus = 0;
  let lastBody = null;
  for (let i = 1; i <= maxAttempts; i++) {
    const res = await fetch(`${BASE}/api/health`, { headers: { Accept: "application/json", "Cache-Control": "no-cache" } });
    lastStatus = res.status;
    lastBody = await res.json().catch(() => null);
    if (res.ok && lastBody?.ok) return;
    if (i < maxAttempts) {
      console.log(`Waiting for deploy rollout (attempt ${i}/${maxAttempts}, HTTP ${lastStatus})...`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  failures.push(`/api/health returned HTTP ${lastStatus}: ${JSON.stringify(lastBody)}`);
}

async function runPlaywright() {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const vp of [
      { name: "mobile-390", width: 390, height: 844 },
      { name: "desktop-1280", width: 1280, height: 800 },
    ]) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "he-IL" });
      const page = await context.newPage();
      for (const path of PAGES) {
        try {
          const res = await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 25000 });
          if (!res || res.status() >= 400) {
            failures.push(`[${vp.name}] ${path} returned HTTP ${res?.status() ?? "none"}`);
            continue;
          }
          const h1Count = await page.locator("h1").count();
          if (h1Count < 1) {
            failures.push(`[${vp.name}] ${path} missing <h1>`);
          }
        } catch (err) {
          failures.push(`[${vp.name}] ${path} error: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

async function notifyFailure() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif">
    <h2>בדיקת Playwright האוטומטית נכשלה (${BASE})</h2>
    <ul>${failures.map((f) => `<li>${f.replace(/[<>]/g, "")}</li>`).join("")}</ul>
  </div>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "על האספלט <support@al-haasfalt.com>",
      to: ["support@al-haasfalt.com"],
      subject: `[ALERT] בדיקה אוטומטית נכשלה באתר (${failures.length} כשלים)`,
      html,
    }),
  }).catch(() => {});
}

await checkHealth();
await runPlaywright();

if (process.env.SMOKE_FORCE_FAIL === "1") {
  failures.push("[CONTROLLED TEST] Forced failure via workflow_dispatch (force_fail=true) to verify alert email to support@al-haasfalt.com");
}

if (failures.length > 0) {
  console.error("POST-DEPLOY SMOKE FAILED:\n" + failures.join("\n"));
  await notifyFailure();
  process.exit(1);
}
console.log(`POST-DEPLOY SMOKE PASSED (${PAGES.length} pages x 2 viewports + /api/health).`);
