import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { routeUserInquiryDeterministic, MANDATORY_CONCIERGE_DISCLAIMER } from "./concierge";
import {
  generateWatermarkedLegalPdf,
  generateWatermarkedPdfBase64,
  MANDATORY_LEGAL_WATERMARK,
} from "./pdf-watermark-generator";
import {
  evaluateInsolvencyTriage,
  STATUTORY_DEBT_THRESHOLD_ILS,
  INSOLVENCY_MANDATORY_DISCLAIMER,
} from "./insolvency-triage";
import { runGoReadyMultiDocAnalysis } from "./goready-r2-analyzer";
import { handleLegalTechApi } from "./api-handlers";
import {
  processSmallClaimOrDefense,
  MANDATORY_SELF_HELP_FOOTER,
  SMALL_CLAIMS_STATUTORY_CAP_ILS,
} from "./small-claim-dual-engine";
import { processGoReadyMultiDocAdvanced } from "./goready-analyzer-advanced";
import { saveWizardState, getWizardState } from "./session-cache";
import { processConciergeRoute } from "../ai-agents/concierge-agent";

describe("Legal Tech Unification - Concierge Routing", () => {
  it("routes debt/insolvency queries to insolvency triage with disclaimer", () => {
    const res = routeUserInquiryDeterministic("יש לי חובות כבדים של 200 אלף שח ואני רוצה הפטר ושיקום כלכלי");
    assert.equal(res.category, "insolvency");
    assert.equal(res.target_url, "/services/legal-tech/#insolvency-triage");
    assert(res.disclaimer.includes("אינה מספקת ייעוץ משפטי"));
    assert.equal(res.disclaimer, MANDATORY_CONCIERGE_DISCLAIMER);
    assert(res.checklist_items.length >= 3);
  });

  it("routes traffic fine queries to driver shield", () => {
    const res = routeUserInquiryDeterministic("קיבלתי דוח תנועה ממשטרת ישראל על מהירות ואני רוצה לבטל");
    assert.equal(res.category, "driver_shield");
    assert.equal(res.target_url, "/services/driver-shield/");
  });

  it("routes lawsuit defense queries to statement of defense generator", () => {
    const res = routeUserInquiryDeterministic("נתבעתי בתביעות קטנות ויש לי 30 יום להגיש כתב הגנה");
    assert.equal(res.category, "statement_of_defense");
    assert.equal(res.target_url, "/services/statement-of-defense/");
  });

  it("routes commercial sales discrepancies to GoReady 2.0", () => {
    const res = routeUserInquiryDeterministic("החברה המפיצה קיזזה לי עמלות בניגוד להסכם ההפצה ויש לי קובץ אקסל");
    assert.equal(res.category, "goready");
    assert.equal(res.target_url, "/services/goready/");
  });

  it("routes small claims and monetary breach to small claims filing", () => {
    const res = routeUserInquiryDeterministic("ספק שילמתי לו 15000 שח ולא סיפק את הסחורה ואני רוצה מכתב דרישה ותביעה");
    assert.equal(res.category, "small_claims");
    assert.equal(res.target_url, "/services/small-claim-filing/");
  });

  it("falls back gracefully for generic queries with mandatory disclaimer", () => {
    const res = routeUserInquiryDeterministic("שלום רציתי לברר פרטים על שירותי האתר");
    assert.equal(res.category, "general_inquiry");
    assert.equal(res.target_url, "/services/legal-tech/");
    assert(res.disclaimer.length > 0);
  });
});

describe("Legal Tech Unification - PDF Watermark Generator", () => {
  it("generates a valid binary PDF with header and footer watermarks", async () => {
    const pdfBytes = await generateWatermarkedLegalPdf({
      documentTitle: "כתב תביעה לדוגמה",
      courtHeader: "בית המשפט לתביעות קטנות תל אביב",
      plaintiffName: "ישראל ישראלי",
      defendantName: "חברת אלפא בע\"מ",
      claimAmountIls: 12500,
      bodyText: "1. התובע התקשר עם הנתבעת בהסכם אספקה.\n2. הנתבעת הפרה את החוזה.\n3. סעדים מבוקשים: 12,500 ש\"ח.",
    });

    assert(pdfBytes instanceof Uint8Array, "Must return a Uint8Array");
    assert(pdfBytes.length > 1000, "PDF should be larger than 1KB");

    // PDF magic bytes: %PDF-
    const header = String.fromCharCode(...pdfBytes.slice(0, 5));
    assert.equal(header, "%PDF-", "PDF file header must match %PDF-");
  });

  it("encodes valid base64 data URI", async () => {
    const b64 = await generateWatermarkedPdfBase64({
      documentTitle: "כתב הגנה",
      bodyText: "הנתבע מכחיש את כל טענות כתב התביעה.",
    });

    assert.equal(typeof b64, "string");
    assert(b64.length > 100);
  });
});

describe("Legal Tech Unification - Insolvency Triage Engine", () => {
  it("determines execution office track for individual with debt <= 150K ILS", () => {
    const res = evaluateInsolvencyTriage({
      entity_type: "individual",
      total_debt_ils: 95000,
      monthly_net_income_ils: 7000,
    });

    assert.equal(res.track_code, "execution_short_track");
    assert(res.designated_forum_he.includes("הוצאה לפועל"));
    assert.equal(res.total_debt_ils, 95000);
    assert.equal(res.mandatory_disclaimer_he, INSOLVENCY_MANDATORY_DISCLAIMER);
    assert(res.roadmap_steps.length >= 4);
    assert(res.exempt_assets_he.length >= 2);
  });

  it("determines official receiver and magistrate court for individual with debt > 150K ILS", () => {
    const res = evaluateInsolvencyTriage({
      entity_type: "individual",
      total_debt_ils: 320000,
      monthly_net_income_ils: 9000,
    });

    assert.equal(res.track_code, "official_receiver_magistrate");
    assert(res.designated_forum_he.includes("הממונה"));
    assert(res.designated_forum_he.includes("שלום"));
    assert.equal(res.total_debt_ils, 320000);
    assert.equal(res.roadmap_steps.length, 5);
  });

  it("determines district court corporate track for corporation regardless of debt amount", () => {
    // Under 150k debt: still goes to District Court because it's a corporation
    const smallCorporate = evaluateInsolvencyTriage({
      entity_type: "corporation",
      total_debt_ils: 80000,
    });
    assert.equal(smallCorporate.track_code, "district_court_corporate");
    assert(smallCorporate.designated_forum_he.includes("המחוזי"));

    // High debt corporate
    const largeCorporate = evaluateInsolvencyTriage({
      entity_type: "corporation",
      total_debt_ils: 1500000,
    });
    assert.equal(largeCorporate.track_code, "district_court_corporate");
    assert(largeCorporate.designated_forum_he.includes("המחוזי"));
    assert(largeCorporate.statutory_warnings_he.some((w) => w.includes("288")));
  });
});

describe("Legal Tech Unification - GoReady Multi-Document Analyzer", () => {
  it("processes contract and actuals cross-referencing and compiles brief", async () => {
    const mockEnv = {
      DB: null,
      EVIDENCE_FILES: null,
    };

    const res = await runGoReadyMultiDocAnalysis(
      {
        contractRawText: "סעיף 4: עמלת הסוכן תהיה 5% ממחזור המכירות ברוטו. תשלום בשוטף+30. קיזוזים אסורים.",
        actualsRawData: "חודש,מחזור,עמלה_מחושבת,עמלה_ששולמה\n01/2026,100000,5000,3000\n02/2026,80000,4000,2000",
        disputeType: "agent_distribution",
        clientName: "דני סוכן שטח",
        counterpartyName: "חברת סחר בע\"מ",
      },
      mockEnv
    );

    assert(res.discrepancies.length === 0, "Without AI: no fabricated discrepancies");
    assert(res.status === "needs_manual_review", "Without AI: needs_manual_review");
    assert(res.totalPotentialGapIls >= 0, "Must calculate potential financial gap");
    assert(res.briefHtml.includes("דני סוכן שטח"), "Brief must include client name");
    assert(res.briefHtml.includes("מגיעים מוכנים"), "Brief must carry the service name (מגיעים מוכנים, renamed from GoReady 14.11)");
    assert(!res.briefHtml.includes("GoReady"), "Brief must not show the old name GoReady");
  });
});

describe("Legal Tech Unification - GoReady empty input", () => {
  it("rejects empty contract or actuals instead of using sample data", async () => {
    let threw = false;
    try {
      await runGoReadyMultiDocAnalysis({ contractRawText: "", actualsRawData: "" }, { DB: null, EVIDENCE_FILES: null });
    } catch (e: any) {
      threw = e?.name === "GoReadyEmptyInputError";
    }
    assert(threw, "Empty input must throw GoReadyEmptyInputError");
  });
});

describe("Legal Tech Unification - API Handlers Integration", () => {
  it("dispatches concierge endpoint via handleLegalTechApi", async () => {
    const req = new Request("https://al-haasfalt.com/api/legal-tech/concierge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "קיבלתי דוח משטרה ואני רוצה לבטל" }),
    });

    const res = await handleLegalTechApi("/api/legal-tech/concierge", req, {});
    assert(res !== null);
    assert.equal(res.status, 200);

    const data: any = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.category, "driver_shield");
  });

  it("dispatches insolvency-triage endpoint via handleLegalTechApi", async () => {
    const req = new Request("https://al-haasfalt.com/api/legal-tech/insolvency-triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity_type: "individual",
        total_debt_ils: 85000,
      }),
    });

    const res = await handleLegalTechApi("/api/legal-tech/insolvency-triage", req, {});
    assert(res !== null);
    assert.equal(res.status, 200);

    const data: any = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.track_code, "execution_short_track");
  });

  it("dispatches generate-pdf endpoint via handleLegalTechApi", async () => {
    const req = new Request("https://al-haasfalt.com/api/legal-tech/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        documentTitle: "טיוטת כתב תביעה",
        bodyText: "פירוט עובדות המקרה והסעדים המבוקשים.",
      }),
    });

    const res = await handleLegalTechApi("/api/legal-tech/generate-pdf", req, {});
    assert(res !== null);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "application/pdf");
    assert(res.headers.has("X-Mandatory-Watermark"));
  });

  it("dispatches preview-pdf endpoint with sub-second streaming", async () => {
    const start = Date.now();
    const req = new Request("https://al-haasfalt.com/api/legal-tech/preview-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        documentTitle: "תצוגה מקדימה מהירה",
        bodyText: "טיוטת תביעה קטנה לבדיקת מהירות.",
      }),
    });

    const res = await handleLegalTechApi("/api/legal-tech/preview-pdf", req, {});
    assert(res !== null);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "application/pdf");

    const elapsed = Date.now() - start;
    assert(elapsed < 1000, `Preview generation must complete under 1 second (took ${elapsed}ms)`);
  });
});

describe("Legal Tech Directive - Small Claims & Defensive Legal Engine", () => {
  it("processes valid plaintiff claim under 39,900 ILS cap with mandatory watermark", () => {
    const result = processSmallClaimOrDefense({
      role: "plaintiff",
      court_city: "חיפה",
      plaintiff: { name: "דוד כהן", address: "הרצל 12, חיפה", phone: "050-1234567" },
      defendant: { name: "מוסך שלום בע\"מ", address: "הנפח 4, חיפה" },
      claim_amount_ils: 18500,
      factual_chronology: [
        { date: "01/01/2026", event: "הרכב הוכנס לטיפול", doc_ref: "הזמנת עבודה" },
        { date: "05/01/2026", event: "הרכב נמסר עם תקלת מנוע חוזרת", doc_ref: "קבלה" },
      ],
      requested_remedies: ["השבת עלות התיקון", "פיצוי על השבתת הרכב"],
    });

    assert.equal(result.ok, true);
    assert.equal(result.role, "plaintiff");
    assert.equal(result.claim_amount_ils, 18500);
    assert(result.document_html.includes(MANDATORY_SELF_HELP_FOOTER));
    assert(result.document_html.includes("כתב תביעה"));
    assert(result.document_html.includes("חיפה"));
  });

  it("strictly rejects claims exceeding the 39,900 ILS statutory ceiling", () => {
    const result = processSmallClaimOrDefense({
      role: "plaintiff",
      court_city: "תל אביב",
      plaintiff: { name: "תובע", address: "תל אביב" },
      defendant: { name: "נתבע", address: "תל אביב" },
      claim_amount_ils: 45000, // Exceeds cap
      factual_chronology: [{ event: "אירוע" }],
    });

    assert.equal(result.ok, false);
    assert(result.validation_errors && result.validation_errors.length > 0);
    assert(result.validation_errors[0].includes("עולה על תקרת הסמכות"));
    assert(result.validation_errors[0].includes("39,900"));
  });

  it("defense holds only the customer's own answers — no added denials or requests for costs (section 20)", () => {
    const result = processSmallClaimOrDefense({
      role: "defendant",
      court_city: "ירושלים",
      plaintiff: { name: "יוסי לוי", address: "ירושלים" },
      defendant: { name: "חברת הפצה ארצית", address: "ירושלים" },
      claim_amount_ils: 22000,
      factual_chronology: [{ date: "15/01/2026", event: "קבלת מכתב התראה ללא פירוט" }],
      allegations_denial: [
        { clause_num: 3, denial_reason: "הסחורה סופקה במלואה לשביעות רצון התובע" },
        { clause_num: 4, denial_reason: "הקיזוז נעשה בהתאם לסעיף 8 להסכם ההתקשרות" },
      ],
    });

    assert.equal(result.ok, true);
    assert.equal(result.role, "defendant");
    assert(result.document_html.includes("כתב הגנה"));
    assert(result.document_html.includes("הסחורה סופקה במלואה לשביעות רצון התובע"), "the customer's answer is kept");
    assert(!result.document_html.includes("הוצאות משפט"), "no request for costs the customer did not write");
    assert(!result.document_html.includes("מכל וכל"), "no boilerplate denial");
    assert(!result.document_html.includes("תום לב"), "no accusation the customer did not write");
    assert(result.document_html.includes(MANDATORY_SELF_HELP_FOOTER));
  });
});

describe("Legal Tech Directive - GoReady 2.0 Advanced Analyzer & Privacy TTL", () => {
  it("analyzes multi-document inputs and returns discrete Argument Cards with privacy TTL", async () => {
    const result = await processGoReadyMultiDocAdvanced({
      contract_text: "עמלת הפצה: 6% ממחזור מכירות. איסור קיזוז ללא הסכמה. תשלום בשוטף+30.",
      sales_data_csv: "חודש,מחזור,עמלה_חוזה,עמלה_שולמה,הפרש\n01/2026,200000,12000,8000,4000",
      dispute_type: "agent_distribution",
      ttl_hours: 48,
    });

    assert.equal(result.ok, true);
    // Without AI nothing is invented: zero cards and a manual-review status.
    assert.equal(result.argument_cards.length, 0);
    assert.equal(result.status, "needs_manual_review");
    assert.equal(result.privacy_policy.ttl_hours, 48);
    assert.equal(result.privacy_policy.auto_delete_enabled, true);
    assert(result.privacy_policy.expires_at.length > 10);
  });
});

describe("Legal Tech Directive - Progress Persistence & Session Cache", () => {
  it("saves and retrieves wizard progress state preventing data loss", async () => {
    const testSessionId = `test_sess_${Date.now()}`;
    const saveRes = await saveWizardState({
      session_id: testSessionId,
      wizard_type: "small_claim",
      current_step: 3,
      form_data: {
        claim_amount: 14500,
        court_city: "פתח תקווה",
        plaintiff_name: "משה כהן",
      },
    });

    assert.equal(saveRes.ok, true);
    assert.equal(saveRes.step, 3);

    const retrieved = await getWizardState(testSessionId);
    assert(retrieved !== null);
    assert.equal(retrieved.ok, true);
    assert.equal(retrieved.data.current_step, 3);
    assert.equal(retrieved.data.form_data.claim_amount, 14500);
  });
});

describe("Legal Tech Directive - AI Routing Concierge Endpoint", () => {
  it("processes colloquial queries within latency budget and never gives legal advice", async () => {
    const result = await processConciergeRoute({
      message: "המעסיק קיזז לי שכר ועמלות רכב בלי להודיע ואני רוצה לבדוק זכויות",
    });

    assert.equal(result.ok, true);
    assert(result.empathetic_sentence_he.length > 5);
    assert(result.target_service_route.startsWith("/services/"));
    assert(result.disclaimer.includes("אינה מספקת ייעוץ משפטי"));
    assert(result.latency_ms < 800, `Latency must be <800ms (was ${result.latency_ms}ms)`);
  });
});
