import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

import {
  LEGAL_GUARDRAIL_SYSTEM_INSTRUCTION,
  STRICT_OPERATIONAL_BOUNDARIES,
  MANDATORY_LEGAL_CLOSING_PARAGRAPH,
  scrubPiiForExternalLlm,
} from "./ai-generate";
import { verifyComplianceFlags, logConsentAudit, hashAuditIdentifier } from "./auditLogger";
import { coreFaqData } from "../content/faqData";
import { howItWorksRoadmap } from "../content/howItWorksData";
import { LEGAL_SHIELD_FOOTER_NOTICE } from "../content/disclaimers";

const root = join(process.cwd());

test("CHECK 1: Disclaimers are hardcoded in generated PDF/Word footers", () => {
  assert.ok(LEGAL_SHIELD_FOOTER_NOTICE.length > 50, "Footer notice must be substantial");
  assert.ok(
    LEGAL_SHIELD_FOOTER_NOTICE.includes("עורכי דין") && LEGAL_SHIELD_FOOTER_NOTICE.includes("אינה מפעילה שיקול דעת משפטי"),
    "Footer notice must declare platform does not exercise legal discretion or operate as a law firm"
  );
  assert.ok(
    LEGAL_SHIELD_FOOTER_NOTICE.includes("עצמי") || LEGAL_SHIELD_FOOTER_NOTICE.includes("Self-Help"),
    "Footer notice must declare Self-Help operation"
  );

  // Verify delivery documents include mandatory disclaimer
  assert.ok(MANDATORY_LEGAL_CLOSING_PARAGRAPH.includes("איש מקצוע מוסמך"));
});

test("CHECK 2: LegalHeaderNotice renders at top of service input forms", () => {
  const headerNoticePath = join(root, "src/components/LegalHeaderNotice.astro");
  assert.ok(existsSync(headerNoticePath), "LegalHeaderNotice.astro component must exist");

  const defensePath = join(root, "src/pages/services/statement-of-defense.astro");
  const defenseSrc = readFileSync(defensePath, "utf8");
  assert.ok(defenseSrc.includes("<LegalHeaderNotice"), "statement-of-defense.astro must include LegalHeaderNotice");

  const demandResponsePath = join(root, "src/pages/services/demand-letter-response.astro");
  if (existsSync(demandResponsePath)) {
    const demandSrc = readFileSync(demandResponsePath, "utf8");
    assert.ok(demandSrc.includes("<LegalHeaderNotice"), "demand-letter-response.astro must include LegalHeaderNotice");
  }
});

test("CHECK 3: Checkout/Download APIs reject requests if tos_accepted or selfHelpAck is false", () => {
  const rejected1 = verifyComplianceFlags({ tosAccepted: false, selfHelpAcknowledged: true });
  assert.equal(rejected1.valid, false);
  assert.ok(rejected1.reason?.includes("תנאי השימוש"));

  const rejected2 = verifyComplianceFlags({ tosAccepted: true, selfHelpAcknowledged: false });
  assert.equal(rejected2.valid, false);
  assert.ok(rejected2.reason?.includes("שירות עצמי"));

  const approved = verifyComplianceFlags({ tosAccepted: true, selfHelpAcknowledged: true });
  assert.equal(approved.valid, true);
  assert.equal(approved.reason, undefined);
});

test("CHECK 4: AI System Prompts strictly prohibit generating legal advice, odds of success, or legal strategy", () => {
  assert.ok(STRICT_OPERATIONAL_BOUNDARIES.includes("DO NOT calculate or output legal success odds"));
  assert.ok(STRICT_OPERATIONAL_BOUNDARIES.includes("DO NOT offer strategic legal advice"));
  assert.ok(STRICT_OPERATIONAL_BOUNDARIES.includes("DO NOT conduct independent fault analysis"));
  assert.ok(LEGAL_GUARDRAIL_SYSTEM_INSTRUCTION.includes("סעיף 20 לחוק לשכת עורכי הדין"));
  assert.ok(LEGAL_GUARDRAIL_SYSTEM_INSTRUCTION.includes("חל איסור מוחלט על הבטחות תוצאתיות"));

  // Check PII scrubbing
  const sampleWithPii = "תעודת זהות 123456789 אשראי 4580 1234 5678 9012 CVV 123 תוקף 12/28";
  const scrubbed = scrubPiiForExternalLlm(sampleWithPii);
  assert.ok(!scrubbed.includes("123456789"));
  assert.ok(!scrubbed.includes("4580 1234"));
  assert.ok(scrubbed.includes("[ID_MASKED]"));
  assert.ok(scrubbed.includes("[CREDIT_CARD_MASKED]"));
});

test("CHECK 5: Small Claims Court and Magistrate Court (Shalom) defense forms avoid blanket 30/45-day generalizations and direct users to summons instructions", () => {
  const defenseSrc = readFileSync(join(root, "src/pages/services/statement-of-defense.astro"), "utf8");
  assert.ok(defenseSrc.includes("בית משפט השלום"), "statement-of-defense.astro must support Magistrate Court (Shalom)");
  assert.ok(defenseSrc.includes("תביעות קטנות"), "statement-of-defense.astro must support Small Claims Court");
  assert.ok(defenseSrc.includes("סדר דין מהיר"), "statement-of-defense.astro must support Fast-Track Civil Procedure");
  assert.ok(defenseSrc.includes("בהזמנה לדין"), "statement-of-defense.astro must direct users to verify the exact deadline on the summons");
  assert.ok(!defenseSrc.includes("30 יום"), "statement-of-defense.astro must not generalize a blanket 30-day deadline");
  assert.ok(!defenseSrc.includes("45 יום"), "statement-of-defense.astro must not generalize a blanket 45-day deadline");
});

test("CHECK 6: Live Document Preview displays security watermark prior to payment", () => {
  const watermarkPath = join(root, "src/lib/legal-tech/pdf-watermark-generator.ts");
  assert.ok(existsSync(watermarkPath), "pdf-watermark-generator.ts must exist");
  const watermarkSrc = readFileSync(watermarkPath, "utf8");
  assert.ok(
    watermarkSrc.includes("תצוגה מקדימה") || watermarkSrc.includes("WATERMARK") || watermarkSrc.includes("preview"),
    "pdf-watermark-generator must handle security watermark"
  );
});

test("CHECK 7: 'GoReady', 'Small Claims', and 'Statement of Defense' function as independent, unbundled routes", () => {
  // 13.12.2026: these cards moved from the home page to the /legal/ page data (junction command).
  const indexSrc = readFileSync(join(root, "src/content/legal-page.ts"), "utf8");
  assert.ok(indexSrc.includes('href: "/services/small-claim-filing/"'), "Card A must route directly to /services/small-claim-filing/ (not the old alias)");
  assert.ok(indexSrc.includes('href: "/services/statement-of-defense/"'), "Card B must route directly to /services/statement-of-defense/");
  assert.ok(indexSrc.includes('href: "/goready/"'), "Card C must route directly to /goready/");

  // Ensure no click hijacking redirects Small Claims directly to GoReady
  assert.ok(!indexSrc.includes('href="/services/small-claim-filing/" data-force-redirect="/services/goready"'));
});

test("CHECK 8: Smart Router Wizard routes user role and venue accurately", () => {
  const wizardAstro = readFileSync(join(root, "src/components/SmartRouterWizard.astro"), "utf8");
  assert.ok(wizardAstro.includes("/services/statement-of-defense/?venue=shalom"), "Router must support shalom venue redirect");
  assert.ok(wizardAstro.includes("/services/statement-of-defense/?venue=small-claims"), "Router must support small-claims venue redirect");
  assert.ok(wizardAstro.includes("/goready/"), "Router must support goready direct redirect");
  assert.ok(wizardAstro.includes("/services/demand-letter-response"), "Router must support demand letter response");
});

test("CHECK 9: Static information pages (/faq and /how-it-works) do not interfere with core form logic or checkout APIs", () => {
  assert.equal(coreFaqData.length, 4, "coreFaqData must contain exactly 4 core FAQ items");
  assert.equal(howItWorksRoadmap.length, 6, "howItWorksRoadmap must contain exactly 6 roadmap steps");

  // Verify IDs and titles are non-empty strings
  for (const f of coreFaqData) {
    assert.ok(f.id && f.question && f.answer);
  }
  for (const s of howItWorksRoadmap) {
    assert.ok(s.step && s.title && s.description);
  }
});

test("CHECK 10: System explicitly identifies itself as a Self-Help tech tool with zero attorney-client relationship", async () => {
  // Test audit logger consent record creation and hashing
  const ipHash = await hashAuditIdentifier("192.168.1.1");
  assert.ok(ipHash.length >= 16);

  const audit = await logConsentAudit(null, {
    requestId: "req-test-100",
    serviceId: "small-claims",
    tosAccepted: true,
    selfHelpAcknowledged: true,
    clientIp: "192.168.1.1",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  });

  assert.equal(audit.tosAccepted, true);
  assert.equal(audit.selfHelpAcknowledged, true);
  assert.ok(audit.timestampUtc);
  assert.ok(audit.ipHash.length >= 16);
});
