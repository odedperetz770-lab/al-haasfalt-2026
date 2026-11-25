import {
  handleInitCase,
  handleSaveStep,
  handleGenerateDraft,
  handleVerifyPayment,
  handleDownloadDocument,
  handleGetChecklist,
  handleLegalTechApi,
} from "./api-handlers";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Test init-case
const initReq = new Request("https://al-haasfalt.com/api/legal-tech/init-case", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    case_type: "small_claim",
    customer_name: "דני כהן",
    customer_email: "dani@example.com",
    claim_amount: 5000,
  }),
});

const initRes = await handleInitCase(initReq, {});
assert(initRes.status === 200, "initCase should return 200");
const initData = (await initRes.json()) as any;
assert(initData.ok === true, "initCase should return ok");
assert(typeof initData.caseId === "string", "caseId must be string");
assert(typeof initData.accessToken === "string", "accessToken must be string");

// 2. Test save-step
const saveReq = new Request("https://al-haasfalt.com/api/legal-tech/save-step", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    case_id: initData.caseId,
    step_key: "dispute_details",
    answers: {
      respondent_name: "ספק שירות בע״מ",
      claim_reason: "אי אספקת סחורה במועד",
    },
  }),
});

const saveRes = await handleSaveStep(saveReq, {});
assert(saveRes.status === 200, "saveStep should return 200");
const saveData = (await saveRes.json()) as any;
assert(saveData.ok === true, "saveStep should return ok");

// 3. Test generate-draft
const draftReq = new Request("https://al-haasfalt.com/api/legal-tech/generate-draft", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    case_id: initData.caseId,
  }),
});

const draftRes = await handleGenerateDraft(draftReq, {});
assert(draftRes.status === 200, "generateDraft should return 200");
const draftData = (await draftRes.json()) as any;
assert(draftData.ok === true, "generateDraft ok");
// No AI before payment: a summary of what was received, not a document.
assert(draftData.pendingPayment === true, "drafting waits for payment");
assert(!("documentId" in draftData), "no document before payment");
assert(draftData.previewHtml.includes("אחרי התשלום"), "summary says the document comes after payment");

// 4. Test verify-payment
const payReq = new Request("https://al-haasfalt.com/api/legal-tech/verify-payment", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    case_id: initData.caseId,
    order_id: "PAYPAL_TEST_123",
  }),
});

const payRes = await handleVerifyPayment(payReq, {});
// The browser can never mark a case paid; only the PayPal capture can.
assert(payRes.status === 410, "verifyPayment is closed");

// 5. Test download
const dlReq = new Request(`https://al-haasfalt.com/api/legal-tech/download?case_id=${initData.caseId}`);
const dlRes = await handleDownloadDocument(dlReq, {});
assert(dlRes.status === 403, "download without a signed token is refused");
// With a valid token (and no D1) the "being prepared" page comes back.
const { signToken } = await import("../quick-approve");
const tok = await signToken("test-secret", "lt-download", initData.caseId);
const okRes = await handleDownloadDocument(new Request(`https://al-haasfalt.com/api/legal-tech/download?case_id=${initData.caseId}&t=${tok}`), { ADMIN_SECRET: "test-secret" });
assert(okRes.status === 202, "signed download reaches the document check");
const wrongRes = await handleDownloadDocument(new Request(`https://al-haasfalt.com/api/legal-tech/download?case_id=other&t=${tok}`), { ADMIN_SECRET: "test-secret" });
assert(wrongRes.status === 403, "a token for one case does not open another");

// 6. Test checklist
const checkReq = new Request("https://al-haasfalt.com/api/legal-tech/checklist?case_type=fast_tenant_eviction");
const checkRes = await handleGetChecklist(checkReq);
assert(checkRes.status === 200, "checklist returns 200");
const checkData = (await checkRes.json()) as any;
assert(checkData.guide.portalName === "נט המשפט", "eviction targets נט המשפט");
assert(checkData.guide.filingFeeIls === 673, "eviction filing fee 673");

// 7. Test router dispatcher
const routeRes = await handleLegalTechApi(
  "/api/legal-tech/checklist",
  new Request("https://al-haasfalt.com/api/legal-tech/checklist?case_type=small_claim"),
  {}
);
assert(routeRes !== null && routeRes.status === 200, "router dispatches checklist");

// 8. Test CORS preflight OPTIONS
const corsReq = new Request("https://al-haasfalt.com/api/legal-tech/init-case", {
  method: "OPTIONS",
});
const corsRes = await handleLegalTechApi("/api/legal-tech/init-case", corsReq, {});
assert(corsRes !== null, "OPTIONS preflight returns response");
if (!corsRes) throw new Error("OPTIONS preflight returned null");
assert(corsRes.status === 204, "OPTIONS preflight returns 204");
assert(corsRes.headers.get("Access-Control-Allow-Origin") === "*", "CORS allow origin *");
assert(corsRes.headers.get("Access-Control-Allow-Methods")?.includes("POST"), "CORS methods include POST");

// 9. Test open legal RAG template endpoint
const tplReq = new Request("https://al-haasfalt.com/api/legal-tech/template?case_type=spam_law_claims");
const tplRes = await handleLegalTechApi("/api/legal-tech/template", tplReq, {});
assert(tplRes !== null, "template endpoint returns response");
if (!tplRes) throw new Error("template endpoint returned null");
assert(tplRes.status === 200, "template endpoint returns 200");
const tplData = (await tplRes.json()) as any;
assert(tplData.ok === true, "template ok");
assert(tplData.template.courtForum === "בית משפט לתביעות קטנות", "spam forum is small claims");
assert(tplData.template.sourceOrigin.length > 0, "sourceOrigin must be populated");
assert(Array.isArray(tplData.statutes) && tplData.statutes.length > 0, "statutes returned");
assert(tplData.statutes.some((s: any) => s.sectionNumber === "30א"), "statute contains Sec 30a spam law");

// 10. Test Guardrails: reject invalid input / missing case_type
const invalidReq = new Request("https://al-haasfalt.com/api/legal-tech/init-case", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({}),
});
const invalidRes = await handleInitCase(invalidReq, {});
assert(invalidRes.status === 400, "missing case_type must return 400");
const invalidData = (await invalidRes.json()) as any;
assert(invalidData.ok === false, "ok must be false on invalid input");

// 11. Test Statutory Disclaimer Guardrail on the written document (after payment)
const { generateLegalDraft } = await import("./drafting-engine");
const written = await generateLegalDraft({
  caseType: "small_claim",
  title: "כתב טענות - small_claim",
  parties: { applicant: { name: "דני", idNumber: "[מספר זהות — להשלים]", address: "[כתובת — להשלים]", phone: "050" }, respondent: { name: "ספק שירות בע״מ" } },
  facts: ["אי אספקת סחורה במועד"],
}, {} as any);
const writtenData = { previewHtml: written.htmlContent };
assert(
  writtenData.previewHtml.includes("חוק לשכת עורכי הדין, תשכ״א-1961"),
  "draft previewHtml MUST include Bar Association Law 1961 disclaimer"
);
assert(
  writtenData.previewHtml.includes("השירות אינו מהווה ייעוץ משפטי"),
  "draft previewHtml MUST explicitly state service is not legal advice"
);
assert(
  writtenData.previewHtml.includes("טיוטה אוטומטית להמחשה בלבד – אינו מהווה ייעוץ משפטי מחייב"),
  "draft previewHtml MUST include persistent Watermark banner"
);
assert(
  writtenData.previewHtml.includes("העוזר הטכנולוגי החכם למסמכים ומידע משפטי"),
  "draft previewHtml MUST use official brand name"
);
assert(
  writtenData.previewHtml.includes("מידע זה מבוסס על ניתוח אוטומטי של חקיקה ופסיקה ציבורית פתוחה"),
  "draft previewHtml MUST include closing paragraph"
);

// 12. Test activatePaidLegalTechCase
import { activatePaidLegalTechCase } from "./api-handlers";

let updatedStatus = "";
const mockDb = {
  prepare: (sql: string) => ({
    bind: (...args: any[]) => ({
      first: async () => ({ id: "lt_case_123", customer_name: "דני", customer_email: "dani@example.com", status: "DRAFT" }),
      run: async () => {
        if (sql.includes("UPDATE lt_cases SET status = 'PAID'")) {
          updatedStatus = "PAID";
        }
        return { success: true };
      },
    }),
  }),
};

await activatePaidLegalTechCase({ DB: mockDb }, new Request("https://al-haasfalt.com/"), "lt_case_123", "paypal", { id: "ORDER_999" });
assert(updatedStatus === "PAID", "activatePaidLegalTechCase should update status to PAID");


