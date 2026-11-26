// Builds what the server would deliver from the same form values the preview used:
// formToCvData (same function as the preview) -> renderCvHtml + cvToDocx with the server's options.
// Usage (strip-types hook): node ... cv-parity-build.ts <input.json> <outDir> <base>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { formToCvData } from "../../src/lib/cv-form-to-model.ts";
import { renderCvHtml, normalizeCvFit } from "../../src/lib/cv-templates.ts";
import { cvToDocx } from "../../src/lib/cv-docx.ts";
import { cvFontCss } from "../../src/lib/cv-fonts.ts";

const inp = JSON.parse(readFileSync(process.argv[2], "utf8"));
const out = process.argv[3];
const base = process.argv[4];
mkdirSync(out, { recursive: true });
const cv: any = formToCvData((n: string) => inp.fields[n] ?? "", inp.rows, "field_agent");
cv.photo = undefined;
if (inp.jobTitle) cv.targetJob = { title: inp.jobTitle, company: inp.company || undefined };
cv.lang = inp.lang;
const fit = normalizeCvFit(inp.fit);
const fontCss = cvFontCss(`${base}/fonts/cv`);
writeFileSync(join(out, `server-${inp.lang}.html`), renderCvHtml(cv, { template: "classic", variant: "designed", fontCss, fit }));
writeFileSync(join(out, `server-${inp.lang}-ats.html`), renderCvHtml(cv, { template: "classic", variant: "ats", fontCss, fit }));
writeFileSync(join(out, `server-${inp.lang}.docx`), await cvToDocx(cv));
writeFileSync(join(out, `server-${inp.lang}.json`), JSON.stringify(cv));
