import { test } from "@playwright/test";
import { guard, intake, journeyToPayment, mobileCheck, open } from "./journey";

test("right timing", async ({ page }) => {
  const g = await guard(page, intake(/^\/api\/submit-right-timing$/, "right_timing", { accessToken: "e2e" }));
  await open(page, "/services/right-timing/");
  await journeyToPayment(page, g, "right_timing");
});
test("mobile 390 /services/right-timing/", async ({ page }) => mobileCheck(page, "/services/right-timing/"));
