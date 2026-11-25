import { getGovIdChecklistForCase, GOV_PORTALS } from "./checklist-engine";
import { generateLegalDraft, STATUTORY_DISCLAIMER_TEXT } from "./drafting-engine";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Test GovID Checklist Engine
const smallClaimGuide = getGovIdChecklistForCase("small_claim");
assert(smallClaimGuide.portalName === "נט המשפט", "Small claim should target נט המשפט");
assert(smallClaimGuide.steps.length >= 4, "Small claim should have at least 4 steps");
assert(smallClaimGuide.filingFeeIls === 50, "Small claim minimum fee 50 ils");

const executionGuide = getGovIdChecklistForCase("cancel_bank_seizure");
assert(executionGuide.portalName === "כלים שלובים (הוצל״פ)", "Execution debtor should target כלים שלובים");
assert(executionGuide.filingFeeIls === 0, "Form 214 debtor motion has no fee");

const finesCenterGuide = getGovIdChecklistForCase("fine_reduction_and_installments");
assert(finesCenterGuide.portalName === "המרכז לגביית קנסות", "Fines center debt reduction targets המרכז לגביית קנסות");

const evictionGuide = getGovIdChecklistForCase("fast_tenant_eviction");
assert(evictionGuide.filingFeeIls === 673, "Eviction lawsuit fee is 673 ils");

const depositGuide = getGovIdChecklistForCase("deposit_refund_demand");
assert(depositGuide.portalName === "נט המשפט", "Deposit refund targets נט המשפט");

const spamGuide = getGovIdChecklistForCase("spam_law_claims");
assert(spamGuide.portalName === "נט המשפט", "Spam claims target נט המשפט");

const distanceGuide = getGovIdChecklistForCase("distance_selling_cancellation");
assert(distanceGuide.portalName === "נט המשפט", "Distance selling targets נט המשפט");

// 2. Test Drafting Engine
const draft = await generateLegalDraft({
  caseType: "small_claim",
  title: "כתב תביעה לתביעות קטנות",
  parties: {
    applicant: {
      name: "יוסי לוי",
      idNumber: "012345678",
      address: "רחוב הרצל 10, תל אביב",
      phone: "050-1234567",
      email: "yossi@example.com",
    },
    respondent: {
      name: "חברת רהיטים בע״מ",
      idNumber: "510000000",
      address: "רחוב המסגר 20, תל אביב",
    },
  },
  facts: [
    "ביום 01.01.2026 רכש התובע שולחן סלון בסך 3,500 ₪.",
    "המוצר סופק פגום ושבור ללא אפשרות שימוש.",
    "הנתבעת סירבה להחליף או לבטל את העסקה למרות פניות חוזרות ונשנות.",
  ],
  claimAmountIls: 3500,
});

assert(draft.title === "כתב תביעה לתביעות קטנות", "Title should match");
assert(draft.formattedText.includes("יוסי לוי"), "Draft contains applicant name");
assert(draft.formattedText.includes("חברת רהיטים בע״מ"), "Draft contains respondent name");
assert(draft.formattedText.includes("3500 ₪") || draft.formattedText.includes("3,500"), "Draft contains claim amount");
assert(draft.htmlContent.includes("<!DOCTYPE html>"), "Draft provides valid HTML");
assert(draft.htmlContent.includes(STATUTORY_DISCLAIMER_TEXT), "HTML contains statutory disclaimer");
assert(draft.annexes.length >= 2, "Draft contains annexes list");
