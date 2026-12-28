import assert from "node:assert/strict";
import { test } from "vitest";
import { PRICES } from "../src/config/prices.ts";
import { ODED_ASSISTANT_SYSTEM_PROMPT } from "../src/lib/oded-assistant-ai.ts";
import { verifyLegalDraft } from "../src/lib/legal-doc-verifier.ts";

test("Golden 1: Oded Assistant system prompt prices stay 100% synced with PRICES single source of truth", () => {
  assert.match(ODED_ASSISTANT_SYSTEM_PROMPT, new RegExp(`/services/consumer/technician/\\) \\[${PRICES.doc_document} ₪\\]`));
  assert.match(ODED_ASSISTANT_SYSTEM_PROMPT, new RegExp(`/services/consumer/spam/\\) \\[${PRICES.doc_document} ₪\\]`));
  assert.match(ODED_ASSISTANT_SYSTEM_PROMPT, new RegExp(`/documents/letters/demand/\\) \\[${PRICES.doc_document} ₪\\]`));
  assert.match(ODED_ASSISTANT_SYSTEM_PROMPT, new RegExp(`/services/interview-pack/\\) \\[${PRICES.cv_interview_pack} ₪`));
  assert.match(ODED_ASSISTANT_SYSTEM_PROMPT, new RegExp(`/services/small-claim-filing/\\) \\[${PRICES.small_claim_filing} ₪\\]`));
  // Ensure technician never regresses back to 49 ₪
  assert.doesNotMatch(ODED_ASSISTANT_SYSTEM_PROMPT, /\/services\/consumer\/technician\/\)\s*\[49\s*₪\]/);
});

test("Golden 2: Legal Verifier catches claim exceeding 39,900 ILS ceiling", () => {
  const res = verifyLegalDraft({
    draftText: "התובע מבקש לחייב את הנתבע בסך 45,000 ₪ בהתאם לנספח 1.",
    claimedAmountIls: 45000,
    expectedExhibitsCount: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.ceilingExceeded, true);
});

test("Golden 3: Legal Verifier catches fabricated Israeli case citations not in user input", () => {
  const res = verifyLegalDraft({
    draftText: 'כפי שנקבע ב-ת"ק 54321-01-25, הנתבע חייב לשלם 3,200 ₪ (נספח א׳).',
    userInputText: "הזמנתי סחורה ב-3,200 ₪ ולא קיבלתי אותה.",
    claimedAmountIls: 3200,
    expectedExhibitsCount: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.fabricatedCaseRefs.length, 1);
});

test("Golden 4: Legal Verifier passes clean, grounded small-claims draft with matching sum and exhibit", () => {
  const res = verifyLegalDraft({
    draftText: "הנתבע איחר ב-4 שעות בניגוד לסעיף 18א לחוק הגנת הצרכן. הסכום הנתבע הוא 600 ₪ כמפורט בנספח 1.",
    userInputText: "הטכנאי לא הגיע ותבעתי 600 ₪.",
    claimedAmountIls: 600,
    expectedExhibitsCount: 1,
  });
  assert.equal(res.ok, true);
  assert.equal(res.warnings.length, 0);
});
