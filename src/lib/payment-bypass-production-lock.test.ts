import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isProductionBypassHost, paymentBypassAllowed } from "./payment-verify.ts";

const root = join(import.meta.dirname, "..", "..");
const workerSrc = readFileSync(join(root, "src", "worker.ts"), "utf8");

test("production hosts always refuse payment test-bypass even if sandbox mode is passed", () => {
  assert.equal(isProductionBypassHost("https://al-haasfalt.com/api/payment/test-bypass"), true);
  assert.equal(isProductionBypassHost("https://www.al-haasfalt.com/api/payment/test-bypass"), true);
  assert.equal(isProductionBypassHost("https://al-haasfalt-com.odedperetz770.workers.dev/api/payment/test-bypass"), true);
  assert.equal(paymentBypassAllowed("sandbox", "https://al-haasfalt.com/api/payment/test-bypass"), false);
  assert.equal(paymentBypassAllowed("sandbox", "https://www.al-haasfalt.com/api/payment/test-bypass"), false);
  assert.equal(paymentBypassAllowed("sandbox", "https://al-haasfalt-com.odedperetz770.workers.dev/api/payment/test-bypass"), false);
  assert.equal(paymentBypassAllowed("live", "http://127.0.0.1:8799/api/payment/test-bypass"), false);
  assert.equal(paymentBypassAllowed("unconfigured", "http://127.0.0.1:8799/api/payment/test-bypass"), false);
  assert.equal(paymentBypassAllowed("unknown", "http://127.0.0.1:8799/api/payment/test-bypass"), false);
  assert.equal(paymentBypassAllowed("sandbox", "http://127.0.0.1:8799/api/payment/test-bypass"), true);
});

test("worker enforces paymentBypassAllowed with request.url on test-bypass, coupon-check, and create-order", () => {
  const bypassIdx = workerSrc.indexOf("async function handlePaymentTestBypass");
  assert.ok(bypassIdx > 0);
  const bypassSlice = workerSrc.slice(bypassIdx, bypassIdx + 900);
  assert.ok(bypassSlice.includes("paymentBypassAllowed(await payPalModeForBypass(env), request.url)"));

  const couponIdx = workerSrc.indexOf("async function handleCouponCheck");
  assert.ok(couponIdx > 0);
  const couponSlice = workerSrc.slice(couponIdx, couponIdx + 1200);
  assert.ok(couponSlice.includes("paymentBypassAllowed(await payPalModeForBypass(env), request.url)"));

  const orderIdx = workerSrc.indexOf("async function handleCreatePayPalOrder");
  assert.ok(orderIdx > 0);
  const orderSlice = workerSrc.slice(orderIdx, orderIdx + 2800);
  assert.ok(orderSlice.includes("paymentBypassAllowed(await payPalModeForBypass(env), request.url)"));
});

test("CV and shared payment client code contain zero test-bypass or 100%-coupon unlock paths", () => {
  const clientFiles = [
    "src/components/ServicePaymentBox.astro",
    "src/components/CvServicePage.astro",
    "src/pages/services/cv.astro",
    "src/pages/services/cv-custom.astro",
    "src/pages/services/executive-resume.astro",
  ];
  for (const rel of clientFiles) {
    const src = readFileSync(join(root, rel), "utf8");
    assert.ok(!src.includes("/api/payment/test-bypass"), `${rel} must not call /api/payment/test-bypass`);
    assert.ok(!src.includes("קופון 100%"), `${rel} must not expose a 100% coupon bypass path`);
    assert.ok(!src.includes("showFreePath"), `${rel} must not expose showFreePath client bypass`);
  }
});

// QA 18.12.2026: the local e2e sandbox switch must never ship in a deployed config.
{
  const { readFileSync, readdirSync } = await import("node:fs");
  for (const f of readdirSync(".").filter((n) => /^wrangler.*\.(jsonc?|toml)$/.test(n))) {
    assert.ok(!readFileSync(f, "utf8").includes("E2E_LOCAL_PAYPAL_SANDBOX"), `${f} must not set E2E_LOCAL_PAYPAL_SANDBOX`);
  }
}
