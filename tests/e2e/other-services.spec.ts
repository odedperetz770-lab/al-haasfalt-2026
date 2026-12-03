// The remaining paid services: contract check before signing, traffic report, GoReady, flight compensation,
// the legal-tech generator and the business database.
import { expect, test } from "@playwright/test";
import type { PriceId } from "../../src/config/prices.ts";
import { expectPayButton, guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

/** [title, price id, path, intake endpoints, entry choices, primary button at 390px] */
const services: [string, PriceId, string, RegExp, string[]?, string?][] = [
  ["before you sign", "before_you_sign", "/services/before-you-sign/", /^\/api\/submit-before-sign$/],
  ["driver shield", "driver_shield", "/services/driver-shield/", /^\/api\/(submit-driver-shield|driver-shield\/ocr-preview)$/, ['[data-track="police"]', '[data-route="cancel"]']],
  ["goready", "goready", "/goready/", /^\/api\/(submit-goready|goready\/)/, [], "main [data-gated-cta]:visible"],
  ["goready, Arabic page", "goready", "/ar/goready/", /^\/api\/submit-goready$/, [], "#goready-submit-btn"],
  ["flight compensation", "flight_compensation", "/services/flight-compensation/", /^\/api\/(submit-flight-compensation|services\/flight-compensation\/preview)$/],
  ["legal-tech generator", "legal_tech_case", "/services/legal-tech/", /^\/api\/legal-tech\//, ["#tab-btn-generator"], "#tab-btn-generator"],
];

for (const [title, id, path, api, choices, primary] of services) {
  test(title, async ({ page }) => {
    // KNOWN BUG (open, waiting for Oded): the Arabic GoReady page sends the form and has no payment box at all.
    test.fixme(path === "/ar/goready/", "no payment button on /ar/goready/");
    const g = await guard(page, intake(api, id, { caseId: "e2e-dummy-case", previewHtml: "<p>טיוטת דמה</p>" }));
    await open(page, path);
    // These pages also post previews: only the real send counts.
    await journeyToPayment(page, g, id, { choices, intakePath: /\/submit-|\/legal-tech\/|\/goready\// });
  });
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path, primary));
}

test("business database: pick region and category", async ({ page }) => {
  const g = await guard(page);
  await open(page, "/database/");
  for (const id of ["#db-unlock-region", "#db-unlock-category"]) {
    const select = page.locator(id);
    const value = await select.locator("option[value]:not([value=''])").first().getAttribute("value");
    await select.selectOption(value!);
  }
  await expectPayButton(page, "database_access");
  expect(g.violations, "blocked requests").toEqual([]);
  expect(g.pageErrors, "page errors").toEqual([]);
});
test("mobile 390 /database/", async ({ page }) => mobileCheck(page, "/database/", "[data-payment-widget] [data-fallback-cta]:visible"));
