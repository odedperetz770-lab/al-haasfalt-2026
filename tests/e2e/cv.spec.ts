// CV: custom CV in Hebrew / English / Arabic / both, upgrade of an existing CV, and the executive track.
import { test } from "@playwright/test";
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
  const g = await guard(page, intake(/^\/api\/submit-cv-polish$/, "cv_polish"));
  await open(page, "/services/cv/");
  await journeyToPayment(page, g, "cv_polish", { choices: ["[data-cve-option]"] });
});

test("executive CV", async ({ page }) => {
  test.setTimeout(480_000); // three long steps; every field redraws all the template previews
  const g = await guard(page, intake(/^\/api\/submit-cv-polish$/, "cv_executive"));
  await open(page, "/services/executive-resume/");
  await journeyToPayment(page, g, "cv_executive");
});

// The CV pages open on a choice screen: its first option is the primary button.
for (const [path, primary] of [["/services/cv-custom/", "#cv-start-file"], ["/services/cv/", "[data-cve-option]"], ["/services/executive-resume/"]]) {
  test(`mobile 390 ${path}`, async ({ page }) => mobileCheck(page, path, primary));
}
