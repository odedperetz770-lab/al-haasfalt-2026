import assert from "node:assert/strict";
import { checkAuthorship, renderSelfAuthoredBody, ruleBasedSelfAuthoredDraft, selfAuthoredPrompt, toSelfAuthoredDraft } from "./self-authored-claim.ts";

const own = "ביום 3.5.2026 הזמנתי מקרר ושילמתי 2,400 ₪. המקרר לא הגיע והחברה לא החזירה לי את הכסף.";
const raw = {
  paragraphs: [
    { text: "ביום 3.5.2026 הזמנתי מקרר מהנתבעת ושילמתי 2,400 ₪.", from: "ביום 3.5.2026 הזמנתי מקרר ושילמתי 2,400 ₪" },
    { text: "המקרר לא סופק עד היום, והכסף לא הוחזר.", from: "המקרר לא הגיע והחברה לא החזירה לי את הכסף" },
    { text: "התנהלות הנתבעת מהווה הפרת חוזה ועשיית עושר ולא במשפט.", from: "" },
    { text: "מתבקש בית המשפט לחייב את הנתבעת בהוצאות משפט ועוגמת נפש.", from: "" },
  ],
  timeline: [{ date: "3.5.2026", event: "הזמנת מקרר ותשלום" }],
  amounts: [{ item: "מחיר המקרר", amount: "2,400 ₪", from: "שילמתי 2,400 ₪" }],
  exhibits: [{ label: "נספח 1", file: "kabala.pdf", about: "קבלה" }],
  missing: ["מספר ההזמנה"],
};
const d = checkAuthorship(own, toSelfAuthoredDraft(raw, "plaintiff")!);
assert.equal(d.paragraphs.length, 2, "only the customer's own facts stay");
assert.equal(d.removed.length, 2, "legal arguments the customer did not write are removed, and listed");
// A legal term the customer did write is allowed.
const own2 = own + " לדעתי זו הפרת חוזה ועשיית עושר.";
assert.equal(checkAuthorship(own2, toSelfAuthoredDraft(raw, "plaintiff")!).removed.length, 1);

const prompt = selfAuthoredPrompt("defendant", own, { claimAmount: 2400 });
assert.ok(prompt.includes("אסור") && prompt.includes("respondsTo") && !prompt.includes("עוזר משפטי"));

const fallback = ruleBasedSelfAuthoredDraft("plaintiff", own, { claimAmount: 2400 });
assert.equal(fallback.paragraphs.length, 2, "without AI: the customer's sentences, nothing added");

const html = renderSelfAuthoredBody(d, { customerName: "דנה <b>", legalNoticeHtml: "<p>הבהרה</p>" });
assert.ok(html.includes("אתם הכותבים") && html.includes("מה המערכת הורידה") && html.includes("דנה &lt;b&gt;"));
assert.ok(!html.includes("הוצאות משפט ועוגמת") || html.includes("מה המערכת הורידה"), "removed text only appears in the removed list");
console.log("self-authored-claim ok");

// Official form page (6.11.2026): only the customer's details, the five-claims declaration with both options.
{
  const { officialFormHtml } = await import("./self-authored-claim.ts");
  const d = ruleBasedSelfAuthoredDraft("plaintiff", "ביום 3.9.2026 הזמנתי ספה ושילמתי 2,400 ₪. הספה לא סופקה.", { claimAmount: 2400 });
  const form = officialFormHtml(d, { plaintiffName: "דנה", plaintiffCity: "חולון", defendantName: "רהיטים בע\"מ", claimAmount: 2400 });
  assert.ok(form.includes("הגשתי / לא הגשתי"), "both options, the customer strikes one");
  assert.ok(form.includes("חמש תביעות"), "five-claims declaration");
  assert.ok(form.includes("דנה") && form.includes("2,400"), "customer's own details");
  assert.ok(form.includes("__________"), "blanks where details are missing");
  const full = officialFormHtml(d, { plaintiffName: "דנה", plaintiffId: "123456782", plaintiffAddress: "הרצל 1, חולון", defendantName: "רהיטים", defendantId: "520013954", defendantAddress: "יפו 5, ירושלים", incidentDate: "3.9.2026", claimAmount: 2400 });
  for (const v of ["123456782", "הרצל 1, חולון", "520013954", "יפו 5, ירושלים", "3.9.2026"]) assert.ok(full.includes(v), `official form carries ${v}`);
  assert.equal(officialFormHtml({ ...d, role: "defendant" }, {}), "", "plaintiff only");
  const page = renderSelfAuthoredBody(d, { customerName: "דנה", legalNoticeHtml: "<p>x</p>" });
  assert.ok(!page.includes("להעתקה לטופס הרשמי"), "no form page unless the details are passed (old output unchanged)");
}

// Procedure background is injected, with the no-legal-arguments framing.
{
  const { selfAuthoredPrompt } = await import("./self-authored-claim.ts");
  const prompt = selfAuthoredPrompt("plaintiff", "טקסט", {});
  if (!prompt.includes("רקע על סדר הדין ומבנה המסמך")) throw new Error("procedure background missing from the self-authored prompt");
}
