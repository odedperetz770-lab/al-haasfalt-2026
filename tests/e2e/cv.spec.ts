// CV: custom CV in Hebrew / English / Arabic / both, upgrade of an existing CV, and the executive track.
import { expect, test } from "@playwright/test";
import { guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

for (const [lang, serviceId] of [["he", "cv_custom"], ["en", "cv_custom"], ["ar", "cv_custom"], ["both", "cv_custom_bilingual"]] as const) {
  test(`custom CV, document language ${lang}`, async ({ page }) => {
    const g = await guard(page, intake(/^\/api\/submit-cv-custom$/, serviceId));
    await open(page, "/services/cv-custom/");
    await journeyToPayment(page, g, serviceId, {
      choices: ["#cv-start-file"],
      before: async (p) => {
        const radio = p.locator(`input[name="lang"][value="${lang}"]`);
        if ((await radio.count()) && !(await radio.isChecked())) await radio.evaluate((e: HTMLInputElement) => e.click());
      },
    });
  });
}

test("CV upgrade", async ({ page }) => {
  const g = await guard(page, intake(/^\/api\/submit-cv-custom$/, "cv_custom"));
  await open(page, "/services/cv/");
  const uploadLink = page.locator("#cve-cta-upload");
  await expect(uploadLink).toBeVisible();
  const href = await uploadLink.getAttribute("href");
  expect(href).toBe("/services/cv-custom/?track=general&mode=file");
  await open(page, href!);
  await journeyToPayment(page, g, "cv_custom");
});

test("executive CV", async ({ page }) => {
  test.setTimeout(480_000); // three long steps; every field redraws all the template previews
  const g = await guard(page, intake(/^\/api\/submit-cv-polish$/, "cv_executive"));
  await open(page, "/services/executive-resume/");
  await journeyToPayment(page, g, "cv_executive");
});

// The CV pages open on a hero/choice screen with a primary CTA at least 44px high.
for (const [path, primary] of [["/services/cv-custom/", "#cv-start-file"], ["/services/cv/", "#cve-cta-start"], ["/services/executive-resume/"]]) {
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path, primary));
}
