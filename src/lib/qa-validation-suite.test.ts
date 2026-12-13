import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

import {
  buildStandardResignationLetter,
  buildSection11aLetter,
  buildSpecialStatutoryResignation,
  buildWageDemandLetter,
  buildHearingNoticeDocument,
  buildTermsOfEmploymentDocument,
  renderLaborDocumentHtml,
  handleLaborDocumentGenerateApi,
  LABOR_MANDATORY_IMMUTABLE_FOOTER,
} from "./labor-engine.ts";
import { logConsentAudit, queryAuditLogs, hashAuditIdentifier } from "./auditLogger.ts";
import {
  calculateStatutoryDeadline,
  calculateProcedureDeadline,
  DETERMINISTIC_CALC_DISCLAIMER,
} from "../utils/dateCalculators.ts";
import * as disclaimers from "../content/disclaimers.ts";
const { AI_PRIVACY_DISCLOSURE } = disclaimers;

const root = join(process.cwd());

// 1. HARDCODED DISCLAIMER & FOOTER TEST
test("1. HARDCODED DISCLAIMER & FOOTER TEST: Verify disclaimer in all modules and LiveDocumentPreview watermark", () => {
  const mandatorySubstr = "מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help)";

  // Check 1.1: Standard Resignation
  const std = buildStandardResignationLetter({
    employeeName: "ישראל ישראלי",
    employerName: "חברת מופת",
    roleTitle: "סוכן מכירות",
    deliveryDate: "2026-11-02",
  });
  assert.ok(std.statutoryFooter.includes(mandatorySubstr), "Standard resignation must include Self-Help disclaimer");
  const htmlStd = renderLaborDocumentHtml(std);
  assert.ok(htmlStd.includes(mandatorySubstr), "Rendered HTML must include Self-Help disclaimer");

  // Check 1.2: Section 11(a) Warning and Final
  const s11Warning = buildSection11aLetter({
    step: "warning",
    employeeName: "דנה כהן",
    employerName: "חברת מופת",
    roleTitle: "סוכנת",
    breachesList: ["אי הפרשה לפנסיה"],
    currentDate: "2026-11-02",
  });
  assert.ok(s11Warning.statutoryFooter.includes(mandatorySubstr), "Section 11a warning must include Self-Help disclaimer");
  assert.ok(renderLaborDocumentHtml(s11Warning).includes(mandatorySubstr));

  const s11Final = buildSection11aLetter({
    step: "final",
    employeeName: "דנה כהן",
    employerName: "חברת מופת",
    roleTitle: "סוכנת",
    breachesList: ["אי הפרשה לפנסיה"],
    currentDate: "2026-11-02",
  });
  assert.ok(s11Final.statutoryFooter.includes(mandatorySubstr), "Section 11a final notice must include Self-Help disclaimer");

  // Check 1.3: Special Statutory Resignations (Medical, Childcare, Relocation)
  const med = buildSpecialStatutoryResignation({
    causeType: "medical",
    employeeName: "דוד לוי",
    employerName: "חברה",
    roleTitle: "עובד",
    deliveryDate: "2026-11-02",
    effectiveDate: "2026-12-02",
  });
  assert.ok(med.statutoryFooter.includes(mandatorySubstr), "Special resignation must include Self-Help disclaimer");

  // Check 1.4: Wage Demand
  const wage = buildWageDemandLetter({
    employeeName: "רון לוי",
    employerName: "חברה",
    currentDate: "2026-11-02",
    unpaidMonths: ["ספטמבר 2026"],
    totalWageDue: 8500,
  });
  assert.ok(wage.statutoryFooter.includes(mandatorySubstr), "Wage demand must include Self-Help disclaimer");

  // Check 1.5: Hearing Notice
  const hearing = buildHearingNoticeDocument({
    employerName: "חברה",
    hearingOfficerName: "סמנכ\"ל",
    employeeName: "יובל שטרן",
    currentDate: "2026-11-02",
    hearingDateTime: "10.11.2026 10:00",
    hearingLocation: "משרדי החברה",
    claimsAndReasons: ["צמצומים"],
  });
  assert.ok(hearing.statutoryFooter.includes(mandatorySubstr), "Hearing notice must include Self-Help disclaimer");

  // Check 1.6: Terms of Employment
  const terms = buildTermsOfEmploymentDocument({
    employerName: "חברה",
    employerIdOrHp: "515151515",
    employeeName: "עובד חדש",
    employeeId: "123456789",
    startDate: "2026-11-01",
    jobTitle: "מפתח",
    jobDescription: "פיתוח תוכנה",
    directManager: "ראש צוות",
    salaryStructure: "15,000 ש\"ח",
    paymentDueDate: "ה-9 לחודש",
    workSchedule: "42 שעות שבועיות",
    weeklyRestDay: "שבת",
    socialBenefits: "פנסיה כחוק",
  });
  assert.ok(terms.statutoryFooter.includes(mandatorySubstr), "Terms of employment must include Self-Help disclaimer");

  // Check 1.7: LiveDocumentPreview diagonal watermark
  const previewAstro = readFileSync(join(root, "src/components/LiveDocumentPreview.astro"), "utf8");
  assert.ok(previewAstro.includes("תצוגה מקדימה - על האספלט"), "LiveDocumentPreview.astro must render watermark");
  assert.ok(previewAstro.includes("rotate-[-30deg]"), "LiveDocumentPreview.astro must render diagonal rotation");

  const previewTsx = readFileSync(join(root, "src/components/LiveDocumentPreview.tsx"), "utf8");
  assert.ok(previewTsx.includes("תצוגה מקדימה - על האספלט"), "LiveDocumentPreview.tsx must render watermark");
  assert.ok(previewTsx.includes("rotate-[-30deg]"), "LiveDocumentPreview.tsx must render diagonal rotation");
});

// 2. TOS MANDATORY CHECKPOINT TEST
test("2. TOS MANDATORY CHECKPOINT TEST: Expect HTTP 403 Forbidden when tos_accepted is false", async () => {
  const req = new Request("https://al-haasfalt.com/api/services/labor/generate-doc", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      serviceId: "labor_resignation_standard",
      employeeName: "ישראל ישראלי",
      employerName: "חברה בע\"מ",
      tos_accepted: false,
    }),
  });

  const res = await handleLaborDocumentGenerateApi(req);
  assert.equal(res.status, 403, "API must return HTTP 403 Forbidden when tos_accepted is false");

  const data = (await res.json()) as any;
  assert.equal(data.ok, false);
  assert.equal(data.field, "tos_accepted");
  assert.ok(data.error.includes("חובה לאשר את תנאי השימוש"));
});

// 3. UNBUNDLING & ROUTE ISOLATION TEST
test("3. UNBUNDLING & ROUTE ISOLATION TEST: Verify independent routes without forced auto-redirects", () => {
  // 3.1: Check that independent routes exist in pages/services
  assert.ok(
    existsSync(join(root, "src/pages/services/small-claims-claim.astro")) ||
    existsSync(join(root, "src/pages/services/small-claim-filing.astro")),
    "Small claims plaintiff route must exist"
  );
  assert.ok(
    existsSync(join(root, "src/pages/services/statement-of-defense.astro")),
    "Statement of defense route must exist"
  );
  assert.ok(
    existsSync(join(root, "src/pages/goready.astro")),
    "GoReady trial prep route must exist"
  );

  // 3.2: Verify no auto-redirect in small claims filing page
  const smallClaimsFilingSrc = readFileSync(
    join(root, "src/pages/services/small-claim-filing.astro"),
    "utf8"
  );
  assert.ok(
    !smallClaimsFilingSrc.includes('return Astro.redirect("/goready"'),
    "Small claims must NOT auto-redirect into GoReady"
  );
  assert.ok(
    !smallClaimsFilingSrc.includes('location.href = "/goready"'),
    "Small claims must not force client-side redirect into GoReady"
  );

  // 3.3: Verify index cards have unbundled distinct URLs
  // 13.12.2026: the cards moved to the /legal/ page data (junction command).
  const indexSrc = readFileSync(join(root, "src/content/legal-page.ts"), "utf8");
  assert.ok(indexSrc.includes('href: "/services/small-claim-filing/"'));
  assert.ok(indexSrc.includes('href: "/services/statement-of-defense/"'));
  assert.ok(indexSrc.includes('href: "/goready/"'));
});

// 4. STATUTORY TIMELINE LOGIC TEST
test("4. STATUTORY TIMELINE LOGIC TEST: Defense summons guidance (no blanket 30d/45d), Shalom fast-track, and Labor 11(a) (7-14d)", () => {
  const defenseSrc = readFileSync(join(root, "src/pages/services/statement-of-defense.astro"), "utf8");

  // Defense page must direct users to verify exact summons deadline without blanket 30/45-day generalizations
  assert.ok(
    defenseSrc.includes("בהזמנה לדין"),
    "Statement of defense must direct users to check the exact deadline in the summons"
  );
  assert.ok(
    !defenseSrc.includes("30 יום") && !defenseSrc.includes("45 יום"),
    "Statement of defense must not generalize blanket 30/45-day filing deadlines"
  );
  assert.ok(
    defenseSrc.includes("סדר דין מהיר"),
    "Must reference Fast-Track Civil Procedure regulations"
  );

  // Labor Section 11(a): 7-14 days cure ultimatum
  const s11Src = readFileSync(join(root, "src/pages/services/labor/resignation-section-11a.astro"), "utf8");
  assert.ok(
    s11Src.includes('value="7"') && s11Src.includes('value="10"') && s11Src.includes('value="14"'),
    "Section 11(a) wizard must enforce 7-14 days cure notice options"
  );
});

// 5. AUDIT TRAIL LOGGING TEST
test("5. AUDIT TRAIL LOGGING TEST: Verify Session ID, UTC Timestamp, IP Hash, Service Name, and TOS Flag", async () => {
  // Create an in-memory mock D1 database mimicking the audit logs / event log table
  const auditLogsStore: Array<{
    id: string;
    request_id: string;
    customer_id: string | null;
    service_type: string;
    event_type: string;
    actor_type: string;
    metadata_json: string;
    created_at: string;
  }> = [];

  const mockDb = {
    prepare(sql: string) {
      return {
        bind(...args: any[]) {
          return {
            async run() {
              if (sql.includes("INSERT INTO event_log")) {
                auditLogsStore.push({
                  id: args[0],
                  request_id: args[1],
                  customer_id: args[2],
                  service_type: args[3],
                  event_type: "CONSENT_AUDIT_LOGGED",
                  actor_type: "client",
                  metadata_json: args[4],
                  created_at: args[5],
                });
              }
              return { success: true };
            },
            async first() {
              if (sql.includes("SELECT metadata_json FROM event_log")) {
                const reqId = args[0];
                const match = auditLogsStore.find((r) => r.request_id === reqId);
                return match ? { metadata_json: match.metadata_json } : null;
              }
              return null;
            },
          };
        },
      };
    },
  };

  const testSessionId = `req-qa-${Date.now()}`;
  const testClientIp = "192.0.2.42";
  const expectedIpHash = await hashAuditIdentifier(testClientIp);

  // Log consent audit
  const loggedRecord = await logConsentAudit(mockDb as any, {
    requestId: testSessionId,
    serviceId: "labor_resignation_standard",
    tosAccepted: true,
    selfHelpAcknowledged: true,
    clientIp: testClientIp,
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityQA",
  });

  // Verify in-memory store
  assert.equal(auditLogsStore.length, 1, "Audit log record must be stored");
  assert.equal(auditLogsStore[0].request_id, testSessionId, "Session ID must match");
  assert.equal(auditLogsStore[0].service_type, "labor_resignation_standard", "Service Name must match");

  // Query audit logs table using helper
  const queriedRecord = await queryAuditLogs(mockDb as any, testSessionId);
  assert.ok(queriedRecord !== null, "Queried audit record must exist");
  assert.equal(queriedRecord.requestId, testSessionId, "Queried Session ID must match");
  assert.equal(queriedRecord.serviceId, "labor_resignation_standard", "Service name must match");
  assert.equal(queriedRecord.tosAccepted, true, "TOS Acceptance Flag must be true");
  assert.equal(queriedRecord.selfHelpAcknowledged, true, "Self-Help flag must be true");
  assert.equal(queriedRecord.ipHash, expectedIpHash, "IP Hash must match cryptographic SHA-256");
  assert.ok(queriedRecord.timestampUtc.endsWith("Z"), "Timestamp must be in UTC ISO format");
  assert.ok(Date.parse(queriedRecord.timestampUtc) > 0, "Timestamp must be a valid date");
});

// 6. MASTERPIECE 12 WALL 2: PRE-PAYMENT WAIVER, IMMUTABLE FILE FOOTER & DETERMINISTIC CALCULATORS
test("6. WALL 2: PrePaymentWaiver checkbox lock, immutable file footer & deterministic date calculators", () => {
  const waiverTsx = readFileSync(join(root, "src/components/PrePaymentWaiver.tsx"), "utf8");
  const expectedWaiverText =
    "ידוע לי כי הטיוטה מופקת באופן אוטומטי באמצעות בינה מלאכותית (AI) על בסיס העובדות שהזנתי בלבד, ועלולה לכלול אי-דיוקים. המערכת אינה מעניקה ייעוץ משפטי, והאחריות המלאה לאימות העובדות, המועדים והתאמת המסמך חלה עליי בלבד.";
  assert.ok(waiverTsx.includes(expectedWaiverText), "PrePaymentWaiver.tsx must include exact required AI waiver text");
  assert.ok(waiverTsx.includes("disabled={!checked}"), "PrePaymentWaiver.tsx must lock checkout button until checked");
  assert.ok(existsSync(join(root, "src/components/PrePaymentWaiver.tsx")), "src/components/PrePaymentWaiver.tsx must exist");

  // The second immutable footer was removed (one short footer line + the shield notice once at the end of the body).
  assert.ok(!("IMMUTABLE_SELF_HELP_FILE_FOOTER" in disclaimers), "IMMUTABLE_SELF_HELP_FILE_FOOTER is gone");
  assert.ok(!("TOS_CHECKBOX_ACK_TEXT" in disclaimers), "TOS_CHECKBOX_ACK_TEXT is gone");

  // Deterministic math logic test
  assert.ok(existsSync(join(root, "src/utils/dateCalculators.ts")), "src/utils/dateCalculators.ts must exist");
  const scDeadline = calculateProcedureDeadline("SMALL_CLAIMS_DEFENSE", "2026-11-01", "2026-11-02");
  assert.ok(scDeadline !== null);
  assert.equal(scDeadline.statutoryDays, 30);
  assert.equal(scDeadline.disclaimer, DETERMINISTIC_CALC_DISCLAIMER);

  const shalomDeadline = calculateStatutoryDeadline("2026-11-01", 45, "2026-11-02");
  assert.ok(shalomDeadline !== null);
  assert.equal(shalomDeadline.statutoryDays, 45);
  assert.ok(shalomDeadline.disclaimer.includes("מזכירות בית המשפט / הרשות בלבד"));
});

// 7. MASTERPIECE 12 WALL 3: PRIVACY LAW AMENDMENT 13, ZERO-RETENTION, CLEAR DATA & COOKIE BANNER
test("7. WALL 3: API Zero-Retention Notice, ClearDataButton & CookieBanner", () => {
  // 2026-11-21 consent version (the 2026-11-05 text stays in consent-archive.ts for older acceptances).
  const expectedZeroRetention =
    "הטקסט שהזנתם והקבצים שצירפתם נשלחים לשירות בינה מלאכותית חיצוני (API) רק לצורך הפקת המסמך. אנחנו לא משתמשים במידע הזה לאימון מודלים, ולפי הצהרות הספקים שאנחנו עובדים איתם, הם לא עושים זאת במסלול השימוש שלנו. המחיקה אצלנו נעשית באופן תקופתי ובהיקף מוגבל, בלי מועד מובטח. חלק מהמידע לא נמחק אוטומטית, ועותקים עשויים להישאר לזמן מוגבל אצל ספקי התשתית. הפירוט במדיניות הפרטיות, סעיף 6.";
  assert.equal(AI_PRIVACY_DISCLOSURE, expectedZeroRetention);

  const privacyPage = readFileSync(join(root, "src/pages/privacy.astro"), "utf8");
  assert.ok(privacyPage.includes(expectedZeroRetention), "/privacy/ must display the API Zero-Retention notice");

  const clearBtnTsx = readFileSync(join(root, "src/components/ClearDataButton.tsx"), "utf8");
  assert.ok(clearBtnTsx.includes("נקה טופס ומחק נתונים שמורים מהדפדפן"));
  assert.ok(clearBtnTsx.includes("localStorage.clear()"));
  assert.ok(existsSync(join(root, "src/components/ClearDataButton.tsx")), "src/components/ClearDataButton.tsx must exist");

  const cookieTsx = readFileSync(join(root, "src/components/CookieBanner.tsx"), "utf8");
  assert.ok(cookieTsx.includes('href="/terms/"') && cookieTsx.includes('href="/privacy/"'));
  assert.ok(existsSync(join(root, "src/components/CookieBanner.tsx")), "src/components/CookieBanner.tsx must exist");
});

// 8. MASTERPIECE 12 WALL 4: CONSUMER PROTECTION (14G(D)(4)), ACCESSIBILITY & AXE-CORE SUITE
test("8. WALL 4: Consumer Protection 14g(d)(4), /accessibility/ declaration & axe-core suite", () => {
  const termsPage = readFileSync(join(root, "src/pages/terms.astro"), "utf8");
  // 14ג(ד)(3) = information as defined in the Computers Law; (4) (goods made to order) was cited by mistake until 2026-11-05.
  assert.ok(termsPage.includes("14ג(ד)(3)") && !termsPage.includes("14ג(ד)(4)"), "/terms/ must cite Section 14g(d)(3) of the Consumer Protection Law");

  const payBox = readFileSync(join(root, "src/components/ServicePaymentBox.astro"), "utf8");
  assert.ok(payBox.includes("DIGITAL_PRODUCT_CANCELLATION_NOTICE"), "Payment form must show the 14g(d)(3) cancellation notice");
  assert.ok(payBox.includes("<ClearDataButton"), "Payment form must render ClearDataButton on final step");

  const a11yPage = readFileSync(join(root, "src/pages/accessibility.astro"), "utf8");
  assert.ok(a11yPage.includes("עודד פרץ"), "/accessibility/ must include Accessibility Coordinator name");
  // No phone (CLAUDE.md fixed rule 1); the accessibility contact is the service mailbox plus the form (5.11.2026).
  assert.ok(!a11yPage.includes("050-8448886") && a11yPage.includes("/contact/"), "/accessibility/ must give a contact channel without a phone number");
  assert.ok(!a11yPage.includes("service" + "@al-haasfalt.com"), "/accessibility/ has no email address: contact by the site form only (Oded 14.11)");
  assert.ok(a11yPage.includes("60 ימים") && a11yPage.includes("19יא1"), "/accessibility/ must include 60-day pre-litigation notice clause");
  assert.ok(a11yPage.includes(".docx") && a11yPage.includes("PDF"), "/accessibility/ must offer accessible .docx version alongside .pdf");

  // axe-core accessibility integration in application layout
  const appLayoutPath = join(root, "src/app/layout.tsx");
  assert.ok(existsSync(appLayoutPath), "src/app/layout.tsx must exist");
  const appLayoutSrc = readFileSync(appLayoutPath, "utf8");
  assert.ok(appLayoutSrc.includes("@axe-core/react") && appLayoutSrc.includes("process.env.NODE_ENV !== \"production\""));
});

