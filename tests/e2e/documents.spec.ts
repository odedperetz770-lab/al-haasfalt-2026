// Documents hub: letters, agreements, blog article (with and without image) and proofreading.
import { test } from "@playwright/test";
import type { PriceId } from "../../src/config/prices.ts";
import { guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

const pages: [string, PriceId, string, RegExp][] = [
  ...["demand", "hearing", "termination", "conditions"].map((k) => [`letter ${k}`, "doc_document", `/documents/letters/${k}/`, /^\/api\/documents\/submit$/] as [string, PriceId, string, RegExp]),
  ...["lease", "mou", "nda"].map((k) => [`agreement ${k}`, "doc_agreement", `/documents/agreements/${k}/`, /^\/api\/documents\/submit$/] as [string, PriceId, string, RegExp]),
  ["blog article", "doc_article", "/documents/articles/", /^\/api\/documents\/article$/],
  ["proofreading", "doc_proofread", "/documents/proofreading/", /^\/api\/documents\/proofread$/],
];

for (const [title, id, path, api] of pages) {
  test(title, async ({ page }) => {
    const g = await guard(page, intake(api, id));
    await open(page, path);
    // The hearing letter needs a hearing date well after the invitation date, which defaults to today.
    await journeyToPayment(page, g, id, { values: { hearingDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10) } });
  });
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path));
}
