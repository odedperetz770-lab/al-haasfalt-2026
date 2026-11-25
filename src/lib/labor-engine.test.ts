import { strict as assert } from "node:assert";
import {
  calculateAdvanceNotice,
  evaluateWageProtection,
  buildStandardResignationLetter,
  buildSection11aLetter,
  buildSpecialStatutoryResignation,
  buildWageDemandLetter,
  buildHearingNoticeDocument,
  buildTermsOfEmploymentDocument,
} from "./labor-engine.ts";

// 1. Advance notice calculations (Monthly Salary)
{
  const res3m = calculateAdvanceNotice("salary", 3, "2026-11-01");
  assert.equal(res3m.days, 3);
  assert.equal(res3m.isMonth, false);
  assert(res3m.statutoryRule.includes("סעיף 3(1)"));

  const res8m = calculateAdvanceNotice("salary", 8, "2026-11-01");
  assert.equal(res8m.days, 11); // 6 + 2.5 * 2 = 11
  assert.equal(res8m.isMonth, false);
  assert(res8m.statutoryRule.includes("סעיף 3(2)"));

  const res15m = calculateAdvanceNotice("salary", 15, "2026-11-01");
  assert.equal(res15m.days, 30);
  assert.equal(res15m.isMonth, true);
  assert(res15m.statutoryRule.includes("סעיף 3(3)"));
}

// 2. Advance notice calculations (Hourly/Daily Wage)
{
  const res5m = calculateAdvanceNotice("wage", 5, "2026-11-01");
  assert.equal(res5m.days, 5);
  assert.equal(res5m.isMonth, false);
  assert(res5m.statutoryRule.includes("סעיף 4(1)"));

  const res18m = calculateAdvanceNotice("wage", 18, "2026-11-01");
  assert.equal(res18m.days, 17); // 14 + (18 - 12)/2 = 17
  assert(res18m.statutoryRule.includes("סעיף 4(2)"));

  const res30m = calculateAdvanceNotice("wage", 30, "2026-11-01");
  assert.equal(res30m.days, 24); // 21 + (30 - 24)/2 = 24
  assert(res30m.statutoryRule.includes("סעיף 4(3)"));

  const res40m = calculateAdvanceNotice("wage", 40, "2026-11-01");
  assert.equal(res40m.days, 30);
  assert.equal(res40m.isMonth, true);
  assert(res40m.statutoryRule.includes("סעיף 4(4)"));
}

// 3. Wage protection evaluations
{
  const onTime = evaluateWageProtection({ paymentDayOfMonth: 8 });
  assert.equal(onTime.isDelayed, false);
  assert.equal(onTime.delayDays, 0);

  const delayed = evaluateWageProtection({ paymentDayOfMonth: 15, hasUnlawfulDeductions: true, deductionReason: "קנס משמעתי" });
  assert.equal(delayed.isDelayed, true);
  assert.equal(delayed.delayDays, 6);
  assert.equal(delayed.statutoryDelayCompensationApplicable, true);
  assert.equal(delayed.illegalDeductionFlag, true);
  assert(delayed.summary.includes("סעיף 17"));
  assert(delayed.summary.includes("סעיף 25"));
}

// 4. Standard Resignation letter structure & demands
{
  const doc = buildStandardResignationLetter({
    employeeName: "ישראל ישראלי",
    employeeId: "012345678",
    employerName: "חברת אלפא בע\"מ",
    roleTitle: "סוכן מכירות שטח",
    deliveryDate: "2026-11-02",
    tenureMonths: 14,
    payKind: "salary",
    includeFinalSettlement: true,
    includeReleaseDocuments: true,
  });

  assert(doc.title.includes("מכתב התפטרות"));
  const allText = JSON.stringify(doc.sections);
  assert(allText.includes("טופס 161"));
  assert(allText.includes("חוק הודעה מוקדמת לפיטורים ולהתפטרות"));
  assert(allText.includes("סעיף 8"));
  assert(allText.includes("פדיון יתרת ימי חופשה"));
  assert(doc.statutoryFooter.includes("Self-Help"));
}

// 5. Section 11(a) Two-step flow
{
  const warning = buildSection11aLetter({
    step: "warning",
    employeeName: "דנה כהן",
    employerName: "בית מסחר בע\"מ",
    roleTitle: "מנהלת חשבונות",
    breachesList: ["אי הפרשה לפנסיה כדין מזה 5 חודשים", "אי תשלום שעות נוספות"],
    cureDays: 10,
    currentDate: "2026-11-02",
  });
  assert(warning.title.includes("התראה"));
  const warningText = JSON.stringify(warning.sections);
  assert(warningText.includes("10 ימים"));
  assert(warningText.includes("סעיף 11(א)"));

  const finalNotice = buildSection11aLetter({
    step: "final",
    employeeName: "דנה כהן",
    employerName: "בית מסחר בע\"מ",
    roleTitle: "מנהלת חשבונות",
    breachesList: ["אי הפרשה לפנסיה כדין מזה 5 חודשים"],
    warningDate: "2026-10-15",
    currentDate: "2026-11-02",
  });
  assert(finalNotice.title.includes("הודעת התפטרות בדין מפוטר"));
  const finalText = JSON.stringify(finalNotice.sections);
  assert(finalText.includes("טופס 161"));
  assert(finalText.includes("דמי אבטלה"));
  assert(finalText.includes("סעיף 11(א)"));
}

// 6. Special Statutory causes
{
  const med = buildSpecialStatutoryResignation({
    causeType: "medical",
    employeeName: "אברהם לוי",
    employerName: "בנייה ויזמות בע\"מ",
    roleTitle: "פועל בניין",
    deliveryDate: "2026-11-02",
    effectiveDate: "2026-12-02",
    medicalDetails: {
      patientRelation: "employee",
      certificateDate: "2026-10-28",
      physicianName: "ד\"ר כץ",
    },
  });
  assert(med.statutoryAnchor.includes("סעיף 6"));
  assert(JSON.stringify(med.sections).includes("כץ"));

  const child = buildSpecialStatutoryResignation({
    causeType: "childcare",
    employeeName: "רחל ישראלי",
    employerName: "הייטק בע\"מ",
    roleTitle: "מהנדסת תוכנה",
    deliveryDate: "2026-11-02",
    effectiveDate: "2026-12-02",
    childcareDetails: {
      birthDate: "2026-05-10",
      childName: "איתי",
    },
  });
  assert(child.statutoryAnchor.includes("סעיף 7"));
  assert(JSON.stringify(child.sections).includes("תשעת החודשים מיום הלידה"));
}

// 7. Wage Demand & Hearing Notice
{
  const wage = buildWageDemandLetter({
    employeeName: "יוסי כהן",
    employerName: "קייטרינג מהדרין",
    currentDate: "2026-11-02",
    unpaidMonths: ["ספטמבר 2026", "אוקטובר 2026"],
    totalWageDue: 14500,
    illegalDeductionsAmount: 850,
    illegalDeductionsReason: "קנס על שבירת צלחות",
  });
  assert(wage.title.includes("הלנת שכר"));
  const wageText = JSON.stringify(wage.sections);
  assert(wageText.includes("14,500"));
  assert(wageText.includes("סעיף 25"));
  assert(wageText.includes("סעיף 17"));

  const hearing = buildHearingNoticeDocument({
    employerName: "חברת ספנות בע\"מ",
    employeeName: "רון לוי",
    currentDate: "2026-11-02",
    hearingDateTime: "2026-11-10 10:00",
    hearingLocation: "משרדי ההנהלה",
    hearingOfficerName: "סמנכ\"ל משאבי אנוש",
    claimsAndReasons: ["אי עמידה ביעדי מכירות", "היעדרויות חוזרות"],
  });
  assert(hearing.title.includes("זימון לשימוע"));
  const hearingText = JSON.stringify(hearing.sections);
  assert(hearingText.includes("זכות ייצוג"));
}

// 8. Payload validation and TOS Checkpoint
{
  const { validateLaborPayload } = await import("./labor-engine.ts");

  // Rejects when tos_accepted is false
  const noTos = validateLaborPayload({
    serviceId: "labor_resignation_standard",
    employeeName: "משה כהן",
    employerName: "חברה",
    tos_accepted: false,
  });
  assert.equal(noTos.valid, false);
  assert.equal(noTos.field, "tos_accepted");

  // Rejects when empty name
  const noName = validateLaborPayload({
    serviceId: "labor_resignation_standard",
    employeeName: "",
    employerName: "חברה",
    tos_accepted: true,
  });
  assert.equal(noName.valid, false);
  assert.equal(noName.field, "employeeName");

  // Rejects section 11a without breaches
  const noBreaches = validateLaborPayload({
    serviceId: "labor_resignation_section_11a",
    employeeName: "משה כהן",
    employerName: "חברה",
    breachesList: [],
    tos_accepted: true,
  });
  assert.equal(noBreaches.valid, false);
  assert.equal(noBreaches.field, "breachesList");

  // Rejects wage demand with 0 amount
  const zeroWage = validateLaborPayload({
    serviceId: "labor_wage_demand",
    employeeName: "משה כהן",
    employerName: "חברה",
    totalWageDue: 0,
    tos_accepted: true,
  });
  assert.equal(zeroWage.valid, false);
  assert.equal(zeroWage.field, "totalWageDue");

  // Valid payload passes
  const valid = validateLaborPayload({
    serviceId: "labor_resignation_standard",
    employeeName: "משה כהן",
    employerName: "חברה בע\"מ",
    tos_accepted: true,
  });
  assert.equal(valid.valid, true);
}

// 9. Immutable Footer and HTML Rendering
{
  const { renderLaborDocumentHtml, LABOR_MANDATORY_IMMUTABLE_FOOTER } = await import("./labor-engine.ts");
  const html = renderLaborDocumentHtml({
    title: "מכתב התפטרות",
    sections: [{ content: ["תוכן המכתב"] }],
  });
  assert(html.includes(LABOR_MANDATORY_IMMUTABLE_FOOTER));
  assert(html.includes("סעיף 20 לחוק לשכת עורכי הדין"));
  assert(html.includes("@media print"));
}

// 10. Worker API Handler (POST /api/services/labor/generate-doc)
{
  const { handleLaborDocumentGenerateApi } = await import("./labor-engine.ts");

  // Reject without TOS
  const reqNoTos = new Request("https://al-haasfalt.com/api/services/labor/generate-doc", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      serviceId: "labor_resignation_standard",
      employeeName: "ישראל ישראלי",
      employerName: "חברה בע\"מ",
      tos_accepted: false,
    }),
  });
  const resNoTos = await handleLaborDocumentGenerateApi(reqNoTos);
  assert.equal(resNoTos.status, 403);
  const dataNoTos = (await resNoTos.json()) as any;
  assert.equal(dataNoTos.ok, false);
  assert.equal(dataNoTos.field, "tos_accepted");

  // Accept valid generation request
  const reqValid = new Request("https://al-haasfalt.com/api/services/labor/generate-doc", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      serviceId: "labor_resignation_standard",
      employeeName: "ישראל ישראלי",
      employerName: "חברה בע\"מ",
      roleTitle: "סוכן שטח",
      tenureMonths: 18,
      payKind: "salary",
      tos_accepted: true,
    }),
  });
  const resValid = await handleLaborDocumentGenerateApi(reqValid);
  assert.equal(resValid.status, 200);
  const dataValid = (await resValid.json()) as any;
  assert.equal(dataValid.ok, true);
  assert(dataValid.htmlContent.includes("סעיף 20"));
  assert(dataValid.title.includes("התפטרות"));
}
