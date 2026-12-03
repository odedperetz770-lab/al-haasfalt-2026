// Labour: claim against an employer, wage demand and the three resignation letters.
import { test } from "@playwright/test";
import type { PriceId } from "../../src/config/prices.ts";
import { guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

test("employer_claim", async ({ page }) => {
  const g = await guard(page, intake(/^\/api\/submit-employer-claim$/, "employer_claim"));
  await open(page, "/services/employer-claim/");
  await journeyToPayment(page, g, "employer_claim");
});
test("mobile 390 /services/employer-claim/", async ({ page }) => mobileCheck(page, "/services/employer-claim/"));

// These four build the letter in the browser and sell its download, so nothing is sent before payment.
const services: [PriceId, string][] = [
  ["labor_wage_demand", "/services/labor/wage-demand/"],
  ["labor_resignation_standard", "/services/labor/resignation-standard/"],
  ["labor_resignation_special", "/services/labor/resignation-special/"],
  ["labor_resignation_section_11a", "/services/labor/resignation-section-11a/"],
];

for (const [id, path] of services) {
  test(`${id}`, async ({ page }) => {
    const g = await guard(page);
    await open(page, path);
    await journeyToPayment(page, g, id, { clientOnly: "דנה בדיקה" });
  });
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path));
}
