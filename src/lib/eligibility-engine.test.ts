import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";

import {
  calculateFlightCompensation,
  calculateTechnicianCompensation,
  calculateNoticePeriodDays,
  resolveSearchIntent,
  resolveSmartRouterTarget,
} from "./eligibility-engine.ts";

const root = join(process.cwd());

test("1. FLIGHT DELAY CALCULATOR: Aviation Services Law (חוק שירותי תעופה)", () => {
  // Test 1.1: Delay under 8 hours is not eligible for statutory compensation
  const shortDelay = calculateFlightCompensation(1500, 5);
  assert.equal(shortDelay.eligible, false);
  assert.equal(shortDelay.amountIls, 0);

  // Test 1.2: Tier 1 - Distance up to 2,000 km (1,530 ₪)
  const tier1 = calculateFlightCompensation(1200, 9);
  assert.equal(tier1.eligible, true);
  assert.equal(tier1.amountIls, 1530);
  assert.ok(tier1.targetUrl.includes("amount=1530"));

  // Test 1.3: Tier 2 - Distance 2,000 to 4,500 km (2,450 ₪)
  const tier2 = calculateFlightCompensation(3200, 8);
  assert.equal(tier2.eligible, true);
  assert.equal(tier2.amountIls, 2450);
  assert.ok(tier2.targetUrl.includes("amount=2450"));

  // Test 1.4: Tier 3 - Distance over 4,500 km (3,670 ₪)
  const tier3 = calculateFlightCompensation(6500, 12);
  assert.equal(tier3.eligible, true);
  assert.equal(tier3.amountIls, 3670);
  assert.ok(tier3.targetUrl.includes("amount=3670"));
});

test("2. TECHNICIAN DELAY CALCULATOR: Consumer Protection Law Section 18a", () => {
  // Test 2.1: Delay under 2 hours - no statutory damages
  const noDelay = calculateTechnicianCompensation(1);
  assert.equal(noDelay.eligible, false);
  assert.equal(noDelay.amountIls, 0);

  // Test 2.2: more than 2 hours - 300 ₪ (section 18א)
  const tier1 = calculateTechnicianCompensation(2.5);
  assert.equal(tier1.eligible, true);
  assert.equal(tier1.amountIls, 300);
  assert.ok(tier1.statutoryClause.includes("18א"));

  // Test 2.3: more than 3 hours - 600 ₪ (the legal maximum; 1,000 was wrong)
  const tier2 = calculateTechnicianCompensation(4);
  assert.equal(tier2.eligible, true);
  assert.equal(tier2.amountIls, 600);
});

test("3. ADVANCE NOTICE CALCULATOR: Notice Law 2001", () => {
  // Test 3.1: Monthly salary under 6 months -> 1 day per month
  const salEarly = calculateNoticePeriodDays("salary", 4);
  assert.equal(salEarly.days, 4);
  assert.equal(salEarly.isMonth, false);

  // Test 3.2: Monthly salary between 6 and 12 months
  const salMid = calculateNoticePeriodDays("salary", 8);
  assert.equal(salMid.days, 11); // 6 + 2.5 * 2 = 11

  // Test 3.3: Monthly salary 12+ months -> capped at 30 days (1 month)
  const salFull = calculateNoticePeriodDays("salary", 24);
  assert.equal(salFull.days, 30);
  assert.equal(salFull.isMonth, true);

  // Test 3.4: Hourly wage under 12 months -> 1 day per month
  const wageEarly = calculateNoticePeriodDays("wage", 7);
  assert.equal(wageEarly.days, 7);

  // Test 3.5: Hourly wage year 2 (14 + 1 day per 2 months)
  const wageYear2 = calculateNoticePeriodDays("wage", 18);
  assert.equal(wageYear2.days, 17); // 14 + 3 = 17

  // Test 3.6: Hourly wage 3+ years -> capped at 30 days
  const wageSenior = calculateNoticePeriodDays("wage", 48);
  assert.equal(wageSenior.days, 30);
  assert.equal(wageSenior.isMonth, true);
});

test("4. NATURAL LANGUAGE INTENT SEARCH: Keyword mapping engine", () => {
  // 4.1 Labor Law: פנסיה / הלנת שכר / שימוע / התפטרות
  const laborMatch = resolveSearchIntent("פנסיה שלא הפרישו לי בעבודה");
  assert.ok(laborMatch.route.startsWith("/services/labor/"));

  const section11Match = resolveSearchIntent("הרעת תנאים בעבודה התפטרות בדין מפוטר");
  assert.equal(section11Match.route, "/services/labor/resignation-section-11a");

  // 4.2 Aviation: איחור בטיסה / טיסה בוטלה
  const aviationMatch = resolveSearchIntent("עיכוב בטיסה מעל 8 שעות חוק טיבי");
  assert.equal(aviationMatch.route, "/services/flight-compensation/");

  // 4.3 Technician: איחור טכנאי
  const techMatch = resolveSearchIntent("טכנאי אינטרנט איחר בשלוש שעות");
  assert.equal(techMatch.route, "/services/consumer/technician");

  // 4.4 Spam: חוק הספאם / הודעת פרסומת
  const spamMatch = resolveSearchIntent("הודעת ספאם שנשלחה אליי ב-SMS ללא אישור");
  assert.equal(spamMatch.route, "/services/consumer/spam");

  // 4.5 Rent: ערבות שכירות / פיקדון
  const rentMatch = resolveSearchIntent("המשכיר לא מחזיר לי את הפיקדון וערבות השכירות");
  assert.equal(rentMatch.route, "/services/deposit-recovery/");
});

test("5. DIAGNOSTIC SMART ROUTER: Decision tree logic", () => {
  // 5.1 Insurer/Corporate claim in Shalom Court -> Shalom Court 45 days
  const shalomRoute = resolveSmartRouterTarget("defense", "corporate", "lawsuit");
  assert.equal(shalomRoute.route, "/services/statement-of-defense?court=shalom&days=45");

  // 5.2 Small claims claim between private individuals
  const smallClaimsDef = resolveSmartRouterTarget("defense", "private", "lawsuit");
  assert.equal(smallClaimsDef.route, "/services/statement-of-defense?court=small_claims&days=30");

  // 5.3 Labor resignation initial -> Section 11a
  const laborRoute = resolveSmartRouterTarget("labor", "employer", "initial");
  assert.equal(laborRoute.route, "/services/labor/resignation-section-11a");

  // 5.4 Traffic / parking ticket
  const trafficRoute = resolveSmartRouterTarget("traffic", "authority", "initial");
  assert.equal(trafficRoute.route, "/services/driver-shield");

  // 5.5 Hearing preparation
  const hearingRoute = resolveSmartRouterTarget("consumer", "corporate", "hearing");
  assert.equal(hearingRoute.route, "/services/goready");
});

test("6. COMPONENT INTEGRITY: Masterpiece UI Component Files", () => {
  // Verify existence of all specified components in /src/components
  assert.ok(existsSync(join(root, "src/components/SmartRouterWizard.tsx")), "src SmartRouterWizard.tsx must exist");
  assert.ok(existsSync(join(root, "src/components/InteractiveTimelineBar.tsx")), "src InteractiveTimelineBar.tsx must exist");
  assert.ok(existsSync(join(root, "src/components/SemanticSearchInput.tsx")), "src SemanticSearchInput.tsx must exist");
  assert.ok(existsSync(join(root, "src/components/EligibilityCalculators.tsx")), "src EligibilityCalculators.tsx must exist");

  // Verify Astro wrappers
  assert.ok(existsSync(join(root, "src/components/InteractiveTimelineBar.astro")), "InteractiveTimelineBar.astro must exist");
  assert.ok(existsSync(join(root, "src/components/SemanticSearchInput.astro")), "SemanticSearchInput.astro must exist");
});
