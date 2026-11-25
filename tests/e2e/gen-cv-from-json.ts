// Real-AI mode: renders the AI-tailored CV stored by the worker (CvData JSON) with the production renderers.
// Usage (strip-types + hook): gen-cv-from-json.ts <outDir> <siteBase> <cvJsonFile> <template> <prefix>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { cvToDocx } from "../../src/lib/cv-docx.ts";
import { renderCvHtml } from "../../src/lib/cv-templates.ts";
import { cvFontCss } from "../../src/lib/cv-fonts.ts";

const [out, base, jsonFile, template, prefix] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const cv = JSON.parse(readFileSync(jsonFile, "utf8"));
const fontCss = cvFontCss(`${base}/fonts/cv`);
const written: string[] = [];
for (const variant of ["designed", "ats"] as const) {
  const name = `${prefix}-${variant}.html`;
  writeFileSync(join(out, name), renderCvHtml(cv, { template: template as never, variant, fontCss }));
  written.push(name);
}
writeFileSync(join(out, `${prefix}.docx`), await cvToDocx(cv));
written.push(`${prefix}.docx`);
console.log(JSON.stringify(written));
