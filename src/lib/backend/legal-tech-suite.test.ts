import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateSuccessProbability,
  trackStatutoryDeadlines,
  auditPayslipData,
  mapToNetHaMishpatSchema,
} from "./analytical-layers";
import {
  processSmartTriage,
  handleSmartTriageEndpoint,
  MANDATORY_LEGAL_TECH_DISCLAIMER,
} from "./legal-tech-suite";

describe("Analytical Layers - Success Probability Score", () => {
  it("calculates high confidence score for strong written evidence and statutory grounding", () => {
    const res = calculateSuccessProbability(
      [
        { type: "written_contract" },
        { type: "invoices_receipts" },
        { type: "written_messages" },
      ],
      true,
      true
    );

    assert(res.score_percentage >= 80);
    assert.equal(res.confidence_grade, "very_high");
    assert(res.strengths.length >= 4);
    assert(res.risk_mitigation_advice.includes("תשתית ראייתית איתנה"));
  });

  it("calculates lower score when written evidence is absent", () => {
    const res = calculateSuccessProbability(
      [{ type: "oral_claim" }],
      false,
      false
    );

    assert(res.score_percentage <= 50);
    assert(res.weaknesses.some((w) => w.includes("היעדר חוזה חתום בכתב")));
  });
});

describe("Analytical Layers - Statute of Limitations & Deadlines Tracker", () => {
  it("computes 30-day deadline for small claims statement of defense", () => {
    const nowStr = new Date().toISOString().slice(0, 10);
    const deadline = trackStatutoryDeadlines("small_claims_defense", nowStr);

    assert.equal(deadline.statutory_limit_days, 30);
    assert(deadline.days_remaining_estimate > 0);
    assert.equal(deadline.is_expired_warning, false);
    assert(deadline.action_required_he.includes("הגשת כתב הגנה"));
  });

  it("computes 90-day deadline for traffic ticket contest", () => {
    const nowStr = new Date().toISOString().slice(0, 10);
    const deadline = trackStatutoryDeadlines("traffic_ticket_appeal", nowStr);

    assert.equal(deadline.statutory_limit_days, 90);
    assert(deadline.statutory_rule_he.includes("90 יום"));
  });

  it("flags expired deadlines when incident was in the past", () => {
    const pastDate = "2015-01-01";
    const deadline = trackStatutoryDeadlines("civil_claim", pastDate);

    assert.equal(deadline.is_expired_warning, true);
    assert(deadline.days_remaining_estimate < 0);
    assert(deadline.action_required_he.includes("אזהרה: המועד הסטטוטורי המוערך חלף"));
  });
});

describe("Analytical Layers - Payslip Auditor", () => {
  it("detects pension underpayment, overtime discrepancies and illegal deductions", () => {
    const report = auditPayslipData({
      base_gross_salary_ils: 10000,
      actual_pension_employer_ils: 400, // Should be 650 (6.5%)
      actual_severance_employer_ils: 300, // Should be 600 (6%)
      overtime_hours_125: 10,
      actual_overtime_paid_ils: 0,
      unauthorized_deductions_ils: 500,
    });

    assert.equal(report.is_compliant, false);
    assert(report.total_unlawful_gap_ils > 1000);
    assert(report.findings.length >= 3);
    assert(report.findings.some((f) => f.violation_type === "missing_mandatory_pension"));
    assert(report.findings.some((f) => f.violation_type === "illegal_deduction"));
  });

  it("confirms compliance for fully compliant payslip", () => {
    const report = auditPayslipData({
      base_gross_salary_ils: 10000,
      actual_pension_employer_ils: 650,
      actual_severance_employer_ils: 600,
      overtime_hours_125: 0,
      overtime_hours_150: 0,
      actual_overtime_paid_ils: 0,
      unauthorized_deductions_ils: 0,
    });

    assert.equal(report.is_compliant, true);
    assert.equal(report.total_unlawful_gap_ils, 0);
  });
});

describe("Analytical Layers - Net HaMishpat Court Form Export Mapping", () => {
  it("maps claim details to valid Net HaMishpat court schema", () => {
    const mapped = mapToNetHaMishpatSchema({
      court_city: "חיפה",
      claim_amount_ils: 14500,
      plaintiff_name: "דוד לוי",
      plaintiff_id: "012345678",
      plaintiff_address: "העצמאות 20, חיפה",
      plaintiff_phone: "054-1234567",
      defendant_name: "חברת שילוח ארצית בע\"מ",
      defendant_id: "515123456",
      defendant_address: "הנפח 5, חיפה",
    });

    assert.equal(mapped.court_instance, "SMALL_CLAIMS");
    assert.equal(mapped.claim_amount_exact, 14500);
    assert.equal(mapped.filing_plaintiff.party_type, "INDIVIDUAL");
    assert.equal(mapped.filing_defendant.party_type, "CORPORATION");
    assert.equal(mapped.procedural_declarations.digital_service_consent, true);
  });
});

describe("Legal Tech Suite - Smart Triage Router", () => {
  it("routes traffic fine queries with embedded deadline tracker", async () => {
    const res = await processSmartTriage({
      user_query: "קיבלתי דו\"ח תנועה ממשטרת ישראל ואני רוצה לבדוק כשלים טכניים",
    });

    assert.equal(res.ok, true);
    assert.equal(res.service_key, "driver_shield");
    assert.equal(res.target_route_url, "/services/driver-shield/");
    assert(res.deadlines_tracker !== undefined);
    assert.equal(res.deadlines_tracker.statutory_limit_days, 90);
    assert.equal(res.disclaimer, MANDATORY_LEGAL_TECH_DISCLAIMER);
  });

  it("routes B2B contract matching queries to GoReady", async () => {
    const res = await processSmartTriage({
      user_query: "יש לי פערים בעמלות מכירה בין החוזה שלי לאקסל דיווחים החודשי",
    });

    assert.equal(res.ok, true);
    assert.equal(res.service_key, "goready");
    assert.equal(res.target_route_url, "/services/goready/");
  });

  it("dispatches smart-triage endpoint with HTTP 200", async () => {
    const req = new Request("https://al-haasfalt.com/api/legal-tech/smart-triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_query: "אני רוצה להגיש תביעה קטנה נגד ספק שהפר חוזה",
      }),
    });

    const res = await handleSmartTriageEndpoint(req, {});
    assert.equal(res.status, 200);
    const data: any = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.service_key, "small_claim");
    assert.equal(data.court_form_ready, true);
  });
});
