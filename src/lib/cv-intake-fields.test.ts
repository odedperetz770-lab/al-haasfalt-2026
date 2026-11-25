import { collectWorkHistory, formatWorkHistoryText, composeLanguages, collectCvPolishExtraPayload } from "./cv-intake-fields.ts";
import { CV_TEMPLATE_IDS, normalizeCvTemplateChoice } from "./cv-templates.ts";
import { buildCvDraftHtml } from "./cv-draft.ts";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const form = new FormData();
form.append("whWorkplace", "טובול");
form.append("whFromYear", "2018");
form.append("whToYear", "2022");
form.append("whRoleDescription", "ניהול טריטוריית שרון");
form.append("whCompany", "");
form.append("whIndustry", "כלי עבודה");
form.append("whWorkplace", "");
form.append("whFromYear", "2023");
form.append("whToYear", "היום");
form.append("whRoleDescription", "should skip empty workplace");
form.append("whCompany", "x");
form.append("whIndustry", "y");
form.append("langHebrew", "on");
form.append("langHebrewLevel", "שפת אם");
form.append("languagesOther", "צרפתית: טוב");

const identity = (v: unknown, max = 200) => String(v ?? "").slice(0, max);
const rows = collectWorkHistory(form, identity);
assert(rows.length === 1, "empty workplace row must be dropped");
assert(rows[0].workplace === "טובול", "workplace kept");
assert(rows[0].industry === "כלי עבודה", "industry optional kept");
const text = formatWorkHistoryText(rows);
assert(text.includes("2018–2022"), "year range formatted");
assert(text.includes("ניהול טריטוריית שרון"), "role description in payload text");
const langs = composeLanguages(form, identity);
assert(langs.includes("עברית: שפת אם"), "hebrew level");
assert(langs.includes("צרפתית: טוב"), "other language");

// CV template choice (CvTemplatePicker -> hidden cv_template -> payload_json).
assert(CV_TEMPLATE_IDS.join(",") === "classic,clean,executive,asphalt,sidebar,timeline,compact,monochrome,corporate,field,boardroom,summit,ledger,atlas,vertex,junior,hybrid,agency,scorecard,atelier,care,route,rail", `theme ids: ${CV_TEMPLATE_IDS.join(",")}`);
for (const id of ["classic", "clean", "executive"]) {
  const r = normalizeCvTemplateChoice(id);
  assert(r.cvTemplate === id && r.cvVariant === "designed", `${id} kept as a designed theme`);
}
const ats = normalizeCvTemplateChoice("ats");
assert(ats.cvTemplate === "classic" && ats.cvVariant === "ats", "ats maps to classic theme + ATS variant");
for (const bad of [null, "", "<script>", "modern", 7]) {
  const r = normalizeCvTemplateChoice(bad);
  assert(r.cvTemplate === "classic" && r.cvVariant === "designed", `unknown ${String(bad)} falls back to classic`);
}
const tmplForm = new FormData();
tmplForm.append("cv_template", "clean");
const extra = collectCvPolishExtraPayload(tmplForm, identity);
assert(extra.cvTemplate === "clean" && extra.cvVariant === "designed", "payload carries the chosen template");
const coverForm = new FormData();
coverForm.append("coverLetterRequested", "1");
coverForm.append("coverLetterNotes", "למנהל גיוס");
const coverExtra = collectCvPolishExtraPayload(coverForm, identity);
assert(coverExtra.coverLetterRequested === "1" && coverExtra.coverLetterNotes === "למנהל גיוס", "cover letter request is carried");
const noCover = collectCvPolishExtraPayload(new FormData(), identity);
assert(noCover.coverLetterRequested === "" && noCover.coverLetterNotes === "", "no cover letter by default");
const missing = collectCvPolishExtraPayload(new FormData(), identity);
assert(missing.cvTemplate === "classic", "no choice -> classic default");
const draft = buildCvDraftHtml({ track: "field_agent", name: "n", phone: "p", email: "e", extra: { cvTemplate: "executive", cvVariant: "designed" } });
assert(draft.includes("executive"), "admin draft shows the chosen template");

// The hidden input must live INSIDE the form that posts, and the picker must sync that name.
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const formSrc = readFileSync(join(root, "src/components/CvPolishForm.astro"), "utf8");
const formBody = formSrc.slice(formSrc.indexOf('<form id="cv-polish-form"'), formSrc.indexOf("</form>"));
assert(/<input type="hidden" name="cv_template"/.test(formBody), "cv_template hidden input is inside #cv-polish-form");
assert(formSrc.includes('input[name="cv_selected_template"]:checked'), "submit re-reads the picker radio");
const pickerSrc = readFileSync(join(root, "src/components/CvTemplatePicker.astro"), "utf8");
assert(pickerSrc.includes('input[name="cv_template"]'), "picker syncs into cv_template inputs");
// The template list lives in the shared catalog (picker + /templates/cv/ gallery).
const catalogSrc = readFileSync(join(root, "src/data/cv-template-catalog.ts"), "utf8");
assert(pickerSrc.includes("CV_TEMPLATE_CATALOG"), "picker renders the shared catalog");
const pickerIds = [...catalogSrc.matchAll(/^\s{4}id: "([a-z]+)",$/gm)].map((m) => m[1]);
for (const id of pickerIds) {
  assert(id === "ats" || (CV_TEMPLATE_IDS as string[]).includes(id), `picker template ${id} has a real theme`);
}
assert(pickerIds.length === CV_TEMPLATE_IDS.length + 1, `picker offers every theme plus ATS, found ${pickerIds.join(",")}`);

console.log("cv-intake-fields.test.ts ok");
