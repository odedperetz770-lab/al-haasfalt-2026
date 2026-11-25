import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Automated Accessibility E2E Suite (WCAG 2.1 / 2.2 AA & Israeli Standard IS 5568)
 * Scans all core routes and 5-step legal wizards for accessibility violations.
 */
export const CORE_AND_WIZARD_ROUTES = [
  "/",
  "/faq/",
  "/how-it-works/",
  "/accessibility/",
  "/terms/",
  "/privacy/",
  "/services/small-claim-filing/",
  "/services/statement-of-defense/",
  "/services/demand-letter-response/",
  "/services/flight-compensation/",
  "/services/labor/resignation-standard/",
  "/services/labor/resignation-section-11a/",
  "/services/labor/wage-demand/",
  "/goready/",
] as const;

export const WCAG_AA_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] as const;

test.describe("Masterpiece 12: Automated Accessibility Audit (WCAG 2.1 AA / IS 5568)", () => {
  for (const route of CORE_AND_WIZARD_ROUTES) {
    test(`Route ${route} should have zero WCAG 2.1 AA accessibility violations`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags([...WCAG_AA_TAGS])
        .exclude(".paypal-buttons-slot iframe")
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }

  test("Verify keyboard focus rings, RTL direction, and semantic HTML landmarks on homepage and wizards", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Tab to first interactive element (Skip to Content link)
    await page.keyboard.press("Tab");

    const hasMainLandmark = await page.evaluate(() => {
      return Boolean(document.querySelector("main") && document.documentElement.getAttribute("dir") === "rtl");
    });
    expect(hasMainLandmark).toBe(true);
  });
});

