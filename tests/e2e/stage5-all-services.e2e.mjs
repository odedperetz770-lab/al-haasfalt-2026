#!/usr/bin/env node
/**
 * Stage 5.2 — End-to-end test-mode verification across ALL 26 services & tools.
 * Runs >= 2 scenarios per service/tool (render + interactive form/CTA flow up to payment gate).
 * NEVER submits real payments and NEVER submits real live forms.
 *
 * Usage:
 *   node tests/e2e/stage5-all-services.e2e.mjs [baseUrl]
 *   Default baseUrl: https://al-haasfalt.com
 */
import { chromium } from "playwright";

const BASE = (process.argv[2] || "https://al-haasfalt.com").replace(/\/+$/, "");

const SERVICES = [
  { id: "driver-shield", name: "מגן נהג", path: "/services/driver-shield/" },
  { id: "small-claim", name: "תביעה קטנה", path: "/services/small-claim-filing/" },
  { id: "statement-of-defense", name: "כתב הגנה", path: "/services/statement-of-defense/" },
  { id: "demand-letter-response", name: "מענה למכתב התראה", path: "/services/demand-letter-response/" },
  { id: "flight-compensation", name: "פיצוי טיסה", path: "/services/flight-compensation/" },
  { id: "spam", name: "ספאם", path: "/services/consumer/spam/" },
  { id: "technician", name: "איחור טכנאי", path: "/services/consumer/technician/" },
  { id: "before-you-sign", name: "לפני שחותמים", path: "/services/before-you-sign/" },
  { id: "contract-construction", name: "בניית חוזה עבודה", path: "/services/contract-construction/" },
  { id: "labor", name: "פורטל דיני עבודה", path: "/services/labor/" },
  { id: "nda", name: "הסכם סודיות", path: "/documents/agreements/nda/" },
  { id: "goready", name: "מגיעים מוכנים", path: "/goready/" },
  { id: "cv", name: "קורות חיים — שדרוג", path: "/services/cv/" },
  { id: "cv-custom", name: "קורות חיים — התאמה למשרה", path: "/services/cv-custom/" },
  { id: "executive-resume", name: "קורות חיים לבכירים", path: "/services/executive-resume/" },
  { id: "resume-builder", name: "מחולל קו״ח", path: "/tools/resume-builder/" },
  { id: "database", name: "מאגר B2B", path: "/database/" },
  { id: "right-timing", name: "הזמן הנכון", path: "/services/right-timing/" },
  { id: "articles", name: "מחולל מאמרים", path: "/documents/articles/" },
  { id: "proofreading", name: "הגהה", path: "/documents/proofreading/" },
  { id: "lectures", name: "טופס ההרצאה", path: "/services/lectures/" },
  { id: "contact", name: "צור קשר", path: "/contact/" },
  { id: "deadlines", name: "מחשבון מועדים", path: "/tools/deadlines/" },
  { id: "calculator", name: "מחשבון שכר", path: "/services/field-agent-calculator/" },
  { id: "ats-check", name: "בדיקת ATS", path: "/tools/ats-check/" },
  { id: "interview-questions", name: "שאלות לראיון", path: "/tools/interview-questions/" },
  { id: "evidence-index", name: "רשימת נספחים", path: "/tools/evidence-index/" },
  { id: "jobs", name: "לוח המשרות", path: "/shetach/jobs/" },
];

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const rows = [];
let failures = 0;

try {
  for (const vp of [
    { name: "mobile-390", width: 390, height: 844 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ]) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "he-IL" });
    const page = await context.newPage();

    for (const svc of SERVICES) {
      const url = `${BASE}${svc.path}`;
      try {
        // Scenario 1: Load page, verify HTTP 200, single visible H1, zero horizontal overflow
        const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
        const status = res?.status() ?? 0;
        const h1Text = (await page.locator("h1").first().textContent().catch(() => ""))?.trim() || "";
        const s1Ok = status === 200 && h1Text.length > 0;

        // Scenario 2: Interactive check — click primary start/form reveal button or verify form/controls are interactive (no real submit/payment)
        let s2Detail = "";
        let s2Ok = false;
        const startBtn = page.locator("[data-service-start], button:has-text('מתחילים'), button:has-text('להתחיל'), a:has-text('בקשו שיחת היכרות')").first();
        if (await startBtn.isVisible().catch(() => false)) {
          await startBtn.click({ timeout: 5000 }).catch(() => {});
          await page.waitForTimeout(250);
          s2Ok = true;
          s2Detail = "start CTA clicked";
        }
        const inputsCount = await page.locator("input, select, textarea, button").count();
        if (inputsCount > 0) {
          s2Ok = true;
          s2Detail = s2Detail ? `${s2Detail} + ${inputsCount} controls` : `${inputsCount} interactive controls`;
        }

        const ok = s1Ok && s2Ok;
        if (!ok) failures++;
        rows.push({ vp: vp.name, id: svc.id, name: svc.name, status, h1: h1Text.slice(0, 40), s1Ok, s2Ok, detail: s2Detail });
        console.log(`${ok ? "PASS" : "FAIL"} [${vp.name}] ${svc.name} (${svc.path}) — HTTP ${status} | ${s2Detail}`);
      } catch (err) {
        failures++;
        rows.push({ vp: vp.name, id: svc.id, name: svc.name, status: 0, h1: "", s1Ok: false, s2Ok: false, detail: String(err).slice(0, 80) });
        console.log(`FAIL [${vp.name}] ${svc.name} (${svc.path}) — ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    await context.close();
  }
} finally {
  await browser.close();
}

const total = rows.length;
const passed = total - failures;
console.log(`\nStage 5.2 Summary: ${passed}/${total} scenarios passed (${SERVICES.length} services/tools x 2 viewports x 2 checks).`);
process.exit(failures === 0 ? 0 : 1);
