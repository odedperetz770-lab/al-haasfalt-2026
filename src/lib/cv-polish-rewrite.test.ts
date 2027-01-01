// The paid CV upgrade rewrites every job from the customer's facts, and only from them (1.1.2027).
import assert from "node:assert/strict";
import { stripInventions } from "./cv-custom-ai.ts";
import { finalizePolishedCv, parseCoverLetter, polishRewritePrompt, polishStructurePrompt } from "./cv-polish-ai-draft.ts";
import { applyOrderFormToPolishedCv } from "./cv-polish-delivery.ts";
import { renderPortalPage } from "./cv-polish-html.ts";
import type { CvData } from "./cv-model.ts";

const base: CvData = {
  lang: "he",
  basics: { name: "דנה לוי", label: "", summary: "סוכנת שטח" },
  work: [
    { name: "אלפא", position: "סוכנת מכירות שטח", startDate: "2019", highlights: ["טיפול ב-120 לקוחות", "גידול של 18% במחזור"] },
    { name: "בטא", position: "נציגת מכירות", startDate: "2016", endDate: "2019", highlights: ["שימור 90% מהלקוחות"] },
    { name: "גמא", position: "דיילת", startDate: "2016", endDate: "2016", highlights: ["הדגמות בסניפים"] },
  ],
  education: [{ institution: "המכללה למינהל", studyType: "תואר ראשון" }],
  skills: ["מכירות"],
  languages: [{ language: "עברית", fluency: "שפת אם" }],
};
const source = "120 לקוחות, גידול 18%, שימור 90%, Salesforce";

// Two jobs that started the same year keep their own employer, in whatever order the model returns them.
const swapped = structuredClone(base);
swapped.work = [structuredClone(base.work[0]), structuredClone(base.work[2]), structuredClone(base.work[1])];
swapped.work[1].highlights = ["הובלת הדגמות"];
const kept = stripInventions(base, swapped).cv.work;
assert.deepEqual(kept.map((w) => w.name), ["אלפא", "גמא", "בטא"]);
assert.deepEqual(kept[1].highlights, ["הובלת הדגמות"]);

// Jobs without dates are told apart by name too, and an invented one beside them is dropped.
const noDates: CvData = { ...structuredClone(base), work: [{ name: "א", position: "x", startDate: "", highlights: [] }, { name: "ב", position: "y", startDate: "", highlights: [] }] };
const noDatesOut = structuredClone(noDates);
noDatesOut.work.unshift({ name: "מומצאת", position: "z", startDate: "", highlights: [] });
assert.deepEqual(stripInventions(noDates, noDatesOut).cv.work.map((w) => w.name), ["א", "ב"]);

// The rewrite: an invented number goes, a lost job comes back, an emptied job gets the customer's own lines.
const rewritten = structuredClone(base);
rewritten.basics.summary = "סוכנת שטח עם 120 לקוחות. הגדילה מכירות ב-45%.";
rewritten.work = [
  { ...base.work[0], highlights: ["ניהלה תיק של 120 לקוחות והגדילה את המחזור ב-18%"] },
  { ...base.work[1], highlights: ["הגדילה מכירות ב-45%"] },
];
rewritten.skills = ["ניהול תיק לקוחות", "Salesforce"];
const done = finalizePolishedCv(base, rewritten, source);
assert.deepEqual(done.cv.work.map((w) => w.name).sort(), ["אלפא", "בטא", "גמא"].sort(), "no job is lost");
assert.deepEqual(done.cv.work.find((w) => w.name === "אלפא")!.highlights, ["ניהלה תיק של 120 לקוחות והגדילה את המחזור ב-18%"], "the job is delivered rewritten");
assert.deepEqual(done.cv.work.find((w) => w.name === "בטא")!.highlights, ["שימור 90% מהלקוחות"]);
assert.ok(!JSON.stringify(done.cv).includes("45%"), "invented numbers never reach the customer");
assert.deepEqual([done.cv.skills, done.cv.tools], [["ניהול תיק לקוחות"], ["Salesforce"]], "a system name is a tool, not a Hebrew skill");

// The order form wins on contact details, headline and measured achievements; the rewritten jobs stay.
const final = applyOrderFormToPolishedCv(done.cv, {
  contactName: "דנה כהן", contactEmail: "dana@example.com", contactPhone: "0500000000", track: "field_agent",
  payload: { desiredRole: "מנהלת אזור", cvCity: "חולון", targetAchievementPct: "115%", teamSizeManaged: "4", workHistoryJson: JSON.stringify([{ workplace: "אלפא", achievements: "טקסט גולמי" }]) },
});
assert.equal(final.basics.name, "דנה כהן");
assert.equal(final.basics.label, "מנהלת אזור");
assert.equal(final.basics.location, "חולון");
assert.equal(final.keyAchievements?.length, 2);
assert.ok(!JSON.stringify(final).includes("טקסט גולמי"), "the raw form text is not what the customer gets");
assert.deepEqual(final.education, base.education);

// Prompts carry what the customer gave.
assert.ok(polishStructurePrompt({ cvText: "טקסט מהקובץ", intakeContext: "מהטופס", highlights: "", hasFile: true }).prompt.includes("מהטופס"));
assert.ok(polishRewritePrompt(base, { track: "executive", targetRole: "סמנכ״ל", highlights: "ניהול", intakeContext: "" }).prompt.includes("מסלול בכירים"));

// Cover letter: real text only, no placeholders and no invented numbers.
const para = "אני סוכנת מכירות שטח עם ניסיון בניהול תיק לקוחות, ואשמח להשתלב בצוות המכירות שלכם ולתרום מהניסיון שלי בעבודה מול לקוחות עסקיים.";
assert.ok(parseCoverLetter(JSON.stringify({ paragraphs: ["שלום רב,", para, "הגדלתי את המחזור ב-18%.", "דנה לוי"] }), base, source));
assert.equal(parseCoverLetter(JSON.stringify({ paragraphs: [para, "הגדלתי את המחזור ב-45%."] }), base, source), null);
assert.equal(parseCoverLetter(JSON.stringify({ paragraphs: [para, "לכבוד [שם החברה]"] }), base, source), null);
assert.equal(parseCoverLetter("לא JSON", base, source), null);

// The letter is on the download page, escaped.
const file = (mime: string) => ({ version_number: 1, mime_type: mime, original_filename: "cv" });
const page = renderPortalPage({
  serviceRequest: { contact_name: "דנה", status: "WAITING_FOR_CLIENT", revision_count: 0, payload_json: JSON.stringify({ coverLetter: "שלום <b>רב</b>" }) } as never,
  latestFile: null, files: [file("application/pdf"), file("application/vnd.openxmlformats-officedocument.wordprocessingml.document")] as never, token: "t",
});
assert.ok(page.includes("מכתב מקדים") && page.includes("שלום &lt;b&gt;רב&lt;/b&gt;"));
console.log("cv-polish-rewrite ok");
