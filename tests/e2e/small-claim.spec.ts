// Small claims: plaintiff (statement of claim, Hebrew and Arabic) and defendant (statement of defense).
import { test } from "@playwright/test";
import { guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

const draft = { path: /^\/api\/services\/small-claim\/process$/, body: { ok: true, document_html: "<p>טיוטת דמה</p>" } };

for (const [title, path] of [["plaintiff", "/services/small-claim-filing/"], ["plaintiff, Arabic page", "/ar/services/small-claim-filing/"]] as const) {
  test(`small claim: ${title}`, async ({ page }) => {
    const g = await guard(page, [draft, ...intake(/^\/api\/submit-small-claim-filing$/, "small_claim_filing")]);
    await open(page, path);
    // The Hebrew page first runs the free wizard (preview, then "full document") before the paid form.
    await journeyToPayment(page, g, "small_claim_filing", { choices: ["[data-sc-entry-start]", "#sc-get-full-btn"], submit: "#sc-submit-claim-btn", intakePath: /submit-small-claim-filing/ });
  });
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path));
}

test("small claim: defendant", async ({ page }) => {
  const g = await guard(page, [draft, ...intake(/^\/api\/submit-statement-of-defense$/, "statement_of_defense")]);
  await open(page, "/services/statement-of-defense/");
  await journeyToPayment(page, g, "statement_of_defense", { choices: ["[data-sc-entry-start]"], intakePath: /submit-statement-of-defense/ });
});
test("mobile 390 /services/statement-of-defense/", async ({ page }) => mobileCheck(page, "/services/statement-of-defense/"));
