import assert from "node:assert/strict";
import {
  MANDATORY_SELF_HELP_FOOTER,
  processSmallClaimOrDefense,
  handleSmallClaimProcessEndpoint,
  PARTIAL_PREVIEW_LOCK_TEXT,
  PARTIAL_PREVIEW_WATERMARK,
  cutOnWordBoundary,
} from "./small-claim-dual-engine.ts";

const TAIL = "ZZTAILMARKERZZ";
const REMEDY = "ZZREMEDYMARKERZZ";
const words = Array.from({ length: 80 }, (_, i) => `מילה${i}`).join(" ");

async function call(role: "plaintiff" | "defendant") {
  const req = new Request("https://x.test/api/services/small-claim/process", {
    method: "POST",
    body: JSON.stringify({
      role,
      court_city: "חיפה",
      plaintiff: { name: "דוד כהן", address: "הרצל 12, חיפה" },
      defendant: { name: "מוסך שלום", address: "הנפח 4, חיפה" },
      claim_amount_ils: 12000,
      factual_chronology: [{ event: `${words} ${TAIL}` }],
      defense_narrative: role === "defendant" ? `${words} ${TAIL}` : undefined,
      allegations_denial: role === "defendant" ? [{ clause_num: 2, denial_reason: `${REMEDY} ${TAIL}` }] : undefined,
      requested_remedies: [`${REMEDY} פיצוי נוסף`],
    }),
  });
  const res = await handleSmallClaimProcessEndpoint(req);
  assert.equal(res.status, 200);
  const text = await res.text();
  return { text, json: JSON.parse(text) };
}

for (const role of ["plaintiff", "defendant"] as const) {
  const { text, json } = await call(role);
  assert.equal(json.ok, true);
  assert.equal(json.partial, true, `${role}: partial flag`);
  assert.ok(!text.includes(TAIL), `${role}: facts tail must not leave the server`);
  assert.ok(!text.includes(REMEDY), `${role}: remedies must not leave the server`);
  assert.ok(text.includes(PARTIAL_PREVIEW_LOCK_TEXT), `${role}: lock sentence present`);
  assert.ok(json.document_html.includes(PARTIAL_PREVIEW_WATERMARK), `${role}: watermark element present`);
  assert.ok(json.document_html.includes("מילה0"), `${role}: beginning of the facts is shown`);
  assert.ok(!json.document_html.includes("מילה79"), `${role}: end of the facts is not shown`);
  assert.ok(Array.isArray(json.structured_sections) && json.structured_sections.length > 0);
  for (const sec of json.structured_sections) assert.deepEqual(sec.items, [], `${role}: section bodies stripped`);
}

assert.equal(cutOnWordBoundary("אחד שתיים שלוש ארבע חמש שש", 0.5).endsWith("…"), true);
assert.ok(!cutOnWordBoundary("אחד שתיים שלוש ארבע חמש שש", 0.5).includes("שש"));

// 28.12.2026: the document never declares for the customer, and the self-help notice stands at its top.
{
  const doc = processSmallClaimOrDefense({ role: "plaintiff", plaintiff: { name: "א", address: "ב" }, defendant: { name: "ג", address: "ד" }, claim_amount_ils: 1000 }).document_html;
  assert.ok(doc.includes("הגשתי / לא הגשתי"), "both options, the customer strikes one");
  assert.ok(doc.indexOf(MANDATORY_SELF_HELP_FOOTER, doc.indexOf("<body>")) < doc.indexOf('<div class="court-header">'), "notice before the court header");
}

console.log("small-claim-partial tests passed");
