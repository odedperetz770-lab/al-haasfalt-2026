import assert from "node:assert/strict";
import { LETTERS, activeLetterFields, letterFormFields, renderLetter, riskAlerts, sanitizeLetterValues, statutoryNotice } from "./documents-letters.ts";
import { AR_LETTER_FIELD_LABELS, letterArabicSummaryHtml } from "./documents-letters-ar.ts";
import { docDocumentHtml, docLabel, isDocKind, sanitizeDocValues } from "./documents-registry.ts";
import { formatById } from "../data/document-formats.ts";
import { DOC_MODULES } from "./documents-hub.ts";
import type { LegalFact } from "./legal-facts.ts";

const fields = (k: string) => riskAlerts(k as never, {}).map((a) => a.field);

// Demand: the customer's details, the demand letters' closing sentence, the pending demand paragraph.
{
  const doc = renderLetter("demand", { sender: "א", debtor: "ב", debtAmount: "12,400", debtGrounds: "חשבונית 1043", paymentDays: "10", date: "2026-10-24" });
  assert.ok(doc.paragraphs[0].startsWith("אני פונה אליכם בדרישה לתשלום חוב שלא שולם עד היום.") && doc.paragraphs[0].includes("בסך 12,400 ₪ במלואו, בתוך 10 ימים ממועד מכתב זה, ולא יאוחר מיום 3.11.2026."));
  assert.ok(doc.list!.includes("מועד אחרון לתשלום: 3.11.2026"));
  assert.ok(doc.signature[0].startsWith("ככל שלא אקבל מענה עניני בתוך 10 ימים"));
  assert.ok(fields("demand").includes("paymentDays") && fields("demand").includes("debtAmount"));
  assert.equal(riskAlerts("demand", { debtAmount: "1", paymentDays: "7", debtGrounds: "x", debtDocs: "y", debtorAddress: "z" }).length, 0);
}

// Hearing: alert fires for a missing date, a date not after the letter, and no representative right.
{
  assert.ok(fields("hearing").includes("hearingDate"));
  const same = riskAlerts("hearing", { date: "2026-10-24", hearingDate: "2026-10-24" });
  assert.ok(same.some((a) => a.message.includes("לא מאוחר")));
  const full = { date: "2026-10-24", hearingDate: "2026-10-28", hearingTime: "10:00", hearingPlace: "משרד", reasons: "x", documents: "y", representative: "1" };
  assert.equal(riskAlerts("hearing", full).length, 0);
  const doc = renderLetter("hearing", full);
  const rep = "את/ה רשאי/ת להגיע לשימוע בליווי אדם מטעמך, לרבות עורך דין או נציג ועד העובדים.";
  assert.ok(doc.list!.includes(rep));
  assert.ok(!renderLetter("hearing", { ...full, representative: "" }).list!.includes(rep));
  assert.ok(doc.paragraphs[0].includes("בשעה 10:00, במשרד, על ידי [להשלים: עורך/ת השימוע]."));
  assert.ok(doc.list!.some((l) => l.startsWith("המסמכים שעליהם מבוססות הטענות")));
}

// Termination: resignation is the existing format as is; dismissal follows the statutory table.
{
  assert.ok(activeLetterFields("termination", { letterType: "resignation" }).some((f) => f.name === "askSlip"));
  assert.ok(!activeLetterFields("termination", { letterType: "resignation" }).some((f) => f.name === "noticeMode"));
  const resValues = { letterType: "resignation", name: "דנה", employer: "חברה", role: "סוכנת", start: "2025-01-01", payKind: "salary", date: "2026-10-24" };
  assert.deepEqual(renderLetter("termination", resValues).paragraphs, formatById("resignation-letter")!.render(resValues).paragraphs);
  const dis = { letterType: "dismissal", employerName: "חברה", employeeName: "דנה", start: "2026-06-24", payKind: "salary", date: "2026-10-24", hearingDate: "2026-10-20", noticeMode: "work", lastDay: "2026-10-25", settleSalary: "1", confirmAnnex: "1" };
  assert.equal(statutoryNotice(dis)!.days, 4);
  assert.ok(riskAlerts("termination", dis).some((a) => a.field === "lastDay"));
  assert.ok(!riskAlerts("termination", { ...dis, noticeMode: "pay" }).some((a) => a.field === "lastDay"));
  const doc = renderLetter("termination", dis);
  assert.ok(doc.annex!.items[0].startsWith("הרינו לאשר כי דנה הועסק/ה אצלנו בתפקיד [להשלים: התפקיד] מיום "));
  assert.ok(doc.paragraphs[0].startsWith("בהמשך לשימוע שנערך לך ביום 20.10.2026, ולאחר ששקלנו"));
  assert.ok(doc.list![0].startsWith("את/ה מתבקש/ת לעבוד בתקופת ההודעה המוקדמת, ויום העבודה האחרון שלך יהיה "));
  assert.ok(doc.list![1].includes("ובהם: שכר עד יום העבודה האחרון."));
  assert.ok(renderLetter("termination", { ...dis, noticeMode: "pay" }).list![0].startsWith("בתקופת ההודעה המוקדמת לא תידרש/י לעבוד, ותקבל/י תשלום חלף הודעה מוקדמת. יחסי העבודה יסתיימו ביום "));
  assert.ok(riskAlerts("termination", { ...dis, hearingDate: "" }).some((a) => a.field === "hearingDate"));
}

// Notice of working conditions: the existing format as is; alert lists what the law asks for.
{
  const v = { employer: "א", employee: "ב", start: "2026-10-01" };
  assert.deepEqual(renderLetter("conditions", v), formatById("work-conditions-notice")!.render(v));
  assert.ok(fields("conditions").includes("payDay") && fields("conditions").includes("restDay"));
}

// Server input: unknown fields dropped, checkboxes normalised, type-dependent required fields.
{
  const { values, missing } = sanitizeLetterValues("termination", { letterType: "dismissal", evil: "x", settleSalary: "on" });
  assert.equal(values.evil, undefined);
  assert.equal(values.settleSalary, "1");
  assert.ok(missing.includes("שם המעסיק (וח.פ.)"));
}

// One registry for modules A and B.
assert.ok(isDocKind("lease") && isDocKind("hearing") && !isDocKind("x"));
assert.equal(docLabel("demand"), "תבנית פנייה מוקדמת / דרישת תשלום עצמית");
assert.ok(sanitizeDocValues("nda", { disclosingParty: "א" }).values.disclosingParty === "א");
assert.ok(docDocumentHtml("hearing", { employer: "<b>" }).includes("&lt;b&gt;"));
assert.ok(letterArabicSummaryHtml("demand", { sender: "<i>" }).includes("&lt;i&gt;"));

// Every field has an Arabic label; the hub links every letter.
for (const k of Object.keys(LETTERS) as Array<keyof typeof LETTERS>) {
  for (const f of LETTERS[k].fields) assert.ok(AR_LETTER_FIELD_LABELS[k][f.name], `${k}.${f.name} has an Arabic label`);
}
assert.ok(DOC_MODULES.find((m) => m.id === "letters")!.items.every((i) => i.href?.startsWith("/documents/letters/")));

// Stage 4: demand quick picks, hearing prep days (hidden until verified), paid conditions extras.
{
  assert.deepEqual(LETTERS.demand.fields.find((f) => f.name === "paymentDays")!.quick, ["7", "14"]);
  assert.ok(LETTERS.demand.fields.filter((f) => f.name !== "paymentDays").every((f) => !f.quick));

  const near = { date: "2026-10-24", hearingDate: "2026-10-26", hearingTime: "10:00", hearingPlace: "משרד", reasons: "x", documents: "y", representative: "1" };
  assert.equal(riskAlerts("hearing", near).length, 0, "unverified prep days: no alert today");
  const facts = (value: unknown, verified: boolean): LegalFact[] => [{ id: "hearing-prep-days", text: "t", source: "s", verified, value }];
  const alerts = riskAlerts("hearing", near, facts(7, true));
  assert.ok(alerts.some((a) => a.field === "hearingDate" && a.message === "בין הזימון לשימוע יש פחות מ-7 ימים: ייתכן שלעובד/ת לא יהיה זמן סביר להתכונן."));
  assert.equal(riskAlerts("hearing", { ...near, hearingDate: "2026-11-02" }, facts(7, true)).length, 0, "7 days is enough");
  assert.equal(riskAlerts("hearing", near, facts(7, false)).length, 0, "unverified value is ignored");
  assert.equal(riskAlerts("hearing", near, facts(null, true)).length, 0);
  assert.equal(riskAlerts("hearing", { ...near, hearingDate: "2026-10-24" }, facts(7, true)).filter((a) => a.message.includes("פחות מ-7")).length, 0, "same-day case stays with the existing alert");

  const names = LETTERS.conditions.fields.map((f) => f.name);
  assert.ok(names.includes("commissionTerms") && names.includes("vehicleClause") && names.includes("fuelCard"));
  assert.equal(LETTERS.conditions.fields.find((f) => f.name === "fuelCard")!.type, "checkbox");
  const base = { employer: "חברה", employee: "דנה", start: "2026-10-01" };
  assert.deepEqual(renderLetter("conditions", base), formatById("work-conditions-notice")!.render(base), "no extras: the format as is");
  const full = renderLetter("conditions", { ...base, commissionTerms: "3% מהמכירות", vehicleClause: "רכב חברה", fuelCard: "1" });
  const plain = formatById("work-conditions-notice")!.render(base);
  assert.deepEqual(full.list!.slice(0, plain.list!.length), plain.list);
  assert.deepEqual(full.list!.slice(plain.list!.length, plain.list!.length + 2), ["מנגנון עמלות ויעדי מכירה: 3% מהמכירות", "רכב עבודה והוצאות: רכב חברה"]);
  assert.ok(full.list!.at(-1)!.startsWith("לעובד/ת יינתן דלקן"));
  assert.ok(!renderLetter("conditions", { ...base, vehicleClause: "רכב" }).list!.some((l) => l.startsWith("TODO:")));
  const s = sanitizeLetterValues("conditions", { ...base, commissionTerms: "x", fuelCard: "on" });
  assert.equal(s.values.commissionTerms, "x");
  assert.equal(s.values.fuelCard, "1"); // approved 30.10.2026, kept (checkbox normalised)
}

console.log("documents-letters ok");

// Approved wording (30.10.2026): the fuel card is on the form, kept on the server, and no TODO line reaches the output.
{
  assert.ok(letterFormFields("conditions").some((f) => f.name === "fuelCard"));
  const { values } = sanitizeLetterValues("conditions", { fuelCard: "1" });
  assert.equal(values.fuelCard, "1");
  assert.ok(!JSON.stringify(renderLetter("conditions", values)).includes("TODO:"));
}
