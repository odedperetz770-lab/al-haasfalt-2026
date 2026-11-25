// Read-only: opens live service pages, records the PayPal config answer,
// console errors and failed requests, clicks the payment CTA, takes screenshots.
import { chromium } from "playwright";
const pages = ["/services/right-timing/", "/goready/", "/services/small-claim-filing/", "/services/cv-polish/"];
const b = await chromium.launch();
for (const path of pages) {
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const log = [];
  p.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.push(`console.${m.type()}: ${m.text().slice(0, 300)}`); });
  p.on("requestfailed", (r) => log.push(`FAILED ${r.url().slice(0, 150)} ${r.failure()?.errorText}`));
  p.on("response", async (r) => {
    const u = r.url();
    if (u.includes("/api/paypal/config")) log.push(`paypal/config ${r.status()} ${(await r.text().catch(() => "")).slice(0, 200)}`);
    if (u.includes("paypal.com/sdk/js")) log.push(`paypal sdk ${r.status()}`);
  });
  await p.goto("https://al-haasfalt.com" + path, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(18000);
  const state = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll("[data-payment-widget]").forEach((w) => {
      const cta = w.querySelector("[data-fallback-cta]");
      const err = w.querySelector("[data-payment-error]");
      const slots = w.querySelectorAll(".payment-method-slot, iframe").length;
      const r = w.getBoundingClientRect();
      out.push({ ctaText: cta?.textContent?.trim(), ctaDisplay: cta ? getComputedStyle(cta).display : null, error: err && !err.classList.contains("hidden") ? err.textContent.trim() : null, paypalSlots: slots, widgetVisible: r.height > 0, hiddenAncestor: !!w.closest(".hidden,[hidden]") });
    });
    return out;
  });
  console.log(`\n===== ${path}\n` + JSON.stringify(state, null, 1) + "\n" + log.join("\n"));
  await p.screenshot({ path: `shot-${path.replace(/\W+/g, "_")}.png`, fullPage: false });
  await p.close();
}
await b.close();
