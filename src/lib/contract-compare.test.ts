import assert from "node:assert/strict";
import { CONTRACT_TOPICS, comparePrompt, renderComparisonBody, toComparison } from "./contract-compare.ts";

const contract = "העובד יקבל שכר בסיס של 9,000 ש\"ח לחודש. העובד יקבל עמלה בשיעור 5% מהמכירות. העובד לא יעסוק בתחום למשך 12 חודשים לאחר סיום העבודה.";
const raw = { rows: [
  { topic: "עמלות ובונוסים", quotes: ["העובד יקבל עמלה בשיעור 5% מהמכירות"], youWrote: "6% מהמכירות", status: "different", gap: "בחוזה 5%, כתבתם 6%." },
  { topic: "שכר בסיס", quotes: ["העובד יקבל שכר בסיס של 9,000 ש\"ח לחודש"], youWrote: "9,000", status: "same" },
  { topic: "רכב", quotes: ["העובד יקבל רכב ליסינג"], youWrote: "רכב צמוד", status: "different", gap: "x" },
  { topic: "אי-תחרות", quotes: ["העובד לא יעסוק בתחום למשך 12 חודשים לאחר סיום העבודה"], youWrote: "", status: "same" },
]};
const c = toComparison(raw, contract);
assert.equal(c.rows.length, CONTRACT_TOPICS.length, "every topic appears once");
const by = (t: string) => c.rows.find((r) => r.topic === t)!;
assert.equal(by("עמלות ובונוסים").status, "different");
assert.equal(by("רכב").quotes.length, 0, "an invented quote (not in the contract) is dropped");
assert.equal(by("רכב").status, "not_in_contract", "status follows the verified quotes");
assert.equal(by("אי-תחרות").status, "you_did_not_say", "no customer statement → cannot be 'same'");
assert.equal(by("סודיות").status, "not_in_contract");
assert.ok(!comparePrompt(contract, {}).includes("המלצ") || comparePrompt(contract, {}).includes("אסור"), "prompt forbids recommendations");
const html = renderComparisonBody(c, { title: "<x>", legalNoticeHtml: "" });
assert.ok(html.includes("לא חוות דעת") && html.includes("בחוזה 5%, כתבתם 6%.") && html.includes("&lt;x&gt;"));
assert.ok(!/סיכון|מומלץ לחתום|בעייתי/.test(html), "no opinion words");
console.log("contract-compare ok");
