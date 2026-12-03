// Demand letters and the response to a warning letter.
import { test } from "@playwright/test";
import type { PriceId } from "../../src/config/prices.ts";
import { guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

const services: [PriceId, string, RegExp, string?][] = [
  ["worsened_terms", "/services/worsened-terms/", /^\/api\/submit-worsened-terms$/, "#ld-submit"],
  ["deposit_recovery", "/services/deposit-recovery/", /^\/api\/submit-deposit-recovery$/, "#ld-submit"],
  ["deal_cancellation", "/services/deal-cancellation/", /^\/api\/submit-deal-cancellation$/, "#ld-submit"],
  ["demand_letter_response", "/services/demand-letter-response/", /^\/api\/submit-demand-letter-response$/],
];

for (const [id, path, api, submit] of services) {
  test(`${id}`, async ({ page }) => {
    const g = await guard(page, intake(api, id));
    await open(page, path);
    await journeyToPayment(page, g, id, { submit });
  });
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path));
}
