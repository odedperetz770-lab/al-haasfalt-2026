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

// The before-you-sign knowledge brief is injected as background; the no-opinion rules stay.
{
  const { comparePrompt } = await import("./contract-compare.ts");
  const prompt = comparePrompt("חוזה", {});
  if (!prompt.includes("רקע על מבנה ומונחים")) throw new Error("knowledge background missing");
  if (!prompt.includes("אסור: חוות דעת")) throw new Error("no-opinion rule missing");
}

// No contract text: topics are "not_checked" (never "not_in_contract") and rendered as "לא נבדק".
{
  const { compareContract } = await import("./contract-compare.ts");
  const res = await compareContract({} as never, "", { "שכר בסיס": "9,000" });
  assert.equal(res.source, "none");
  assert.ok(res.rows.length === CONTRACT_TOPICS.length && res.rows.every((r) => r.status === "not_checked"));
  assert.equal(res.rows.find((r) => r.topic === "שכר בסיס")?.youWrote, "9,000");
  const out = renderComparisonBody(res, { title: "t", legalNoticeHtml: "" });
  assert.ok(out.includes("לא נבדק") && !out.includes("לא מופיע בחוזה") && !out.includes("נושאים שלא מצאנו בחוזה"));
}
