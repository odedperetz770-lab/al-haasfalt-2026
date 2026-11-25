// Deliverable files of the two CV services (what the customer receives after approval): Word, designed PDF, ATS PDF.
// The worker builds these from model output; here the same code (cvToDocx / renderCvHtml) runs on a fixed Hebrew + English CV.
// PDFs are printed with local Chromium (stand-in for the BROWSER binding that wrangler --local lacks).
import { spawnSync } from "node:child_process";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BASE, ART } from "./harness.mjs";
import { hebrewChecks, pdfText, docxText } from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ART, "cv");
const HE_WORDS = ["דנה כהן-לוי", "תקציר מקצועי", "ניסיון תעסוקתי", "אלפא כלי עבודה", "סוכנת מכירות שטח", "המכללה למינהל"];
const EN_WORDS = ["Dana Cohen-Levi", "Experience", "Alpha Tools"];

export const cvFiles = {
  id: "cv-files",
  once: true,
  async run(s, rec) {
    const hook = pathToFileURL(join(root, "scripts/test-resolve-hook.mjs")).href;
    const reg = `data:text/javascript,import{register}from"node:module";register(${JSON.stringify(hook)});`;
    const gen = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--import", reg, join(root, "tests/e2e/gen-cv-deliverables.ts"), OUT, BASE], { cwd: root, encoding: "utf8" });
    if (gen.status !== 0) throw new Error("generator failed: " + (gen.stderr || gen.stdout).split("\n")[0]);
    const names = JSON.parse(gen.stdout.trim().split("\n").pop());
    rec.steps.push("generated " + names.length + " deliverable files with cvToDocx / renderCvHtml");
    const p = s.page;
    for (const name of names) {
      const file = join(OUT, name);
      const lang = name.startsWith("cv-he") ? "he" : "en";
      // The designed layout shows the summary without a "profile" heading on purpose; ATS and Word keep every section heading.
      const base = lang === "he" ? HE_WORDS : EN_WORDS;
      const words = name.includes("designed") ? base.filter((w) => w !== "תקציר מקצועי") : base;
      if (name.endsWith(".docx")) {
        const buf = readFileSync(file);
        const { text } = await docxText(buf);
        const issues = hebrewChecks(text, words);
        rec.files.push({ name, type: "docx", size: buf.length, textIssues: issues });
        if (buf.length < 2048) rec.problems.push(`${name}: under 2 KB (${buf.length})`);
        for (const i of issues) rec.problems.push(`${name}: ${i}`);
        // Hebrew paragraphs must carry the bidi flag, otherwise Word shows them left aligned / mixed.
        if (lang === "he") {
          const JSZip = (await import("node:module")).createRequire(import.meta.url)("jszip");
          const zip = await JSZip.loadAsync(buf);
          const xml = await zip.file("word/document.xml").async("string");
          if (!/<w:bidi\b/.test(xml)) rec.problems.push(`${name}: Hebrew docx has no w:bidi paragraphs`);
          if (!/<w:rtl\b/.test(xml)) rec.problems.push(`${name}: Hebrew docx has no w:rtl runs`);
        }
        continue;
      }
      // html -> pdf with Chromium, in the site's origin so the CV fonts load like in production
      const html = readFileSync(file, "utf8");
      if (lang === "he" && !/dir=["']rtl["']/.test(html)) rec.problems.push(`${name}: HTML is not dir=rtl`);
      await p.goto(BASE + "/robots.txt");
      await p.evaluate((h) => { document.open(); document.write(h); document.close(); }, html);
      await p.evaluate(() => document.fonts.ready);
      if (name.includes("designed")) await p.waitForSelector("html[data-fit]", { timeout: 10000, state: "attached" }).catch(() => rec.steps.push(`${name}: html[data-fit] never appeared (fit-to-page script)`));
      await p.waitForTimeout(300);
      const pdfFile = file.replace(/\.html$/, ".pdf");
      const buf = await p.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
      writeFileSync(pdfFile, buf);
      const r = await pdfText(buf);
      const issues = hebrewChecks(r.text, words, { perWord: true });
      rec.files.push({ name: name.replace(/\.html$/, ".pdf"), type: "pdf", size: buf.length, pages: r.pages, textIssues: issues });
      if (buf.length < 2048) rec.problems.push(`${name}: PDF under 2 KB`);
      if (r.pages < 1) rec.problems.push(`${name}: PDF has no pages`);
      if (name.includes("designed") && r.pages > 1) rec.problems.push(`${name}: designed CV runs over ${r.pages} pages (expected one A4 page)`);
      for (const i of issues) rec.problems.push(`${name}.pdf: ${i}`);
    }
  },
  async api() { return { checks: [] }; },
};
