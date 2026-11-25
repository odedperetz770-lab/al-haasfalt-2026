// Real-AI follow-ups, run after each service's normal flow (paid via bypass). One real AI job per service.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, ART, d1 } from "./harness.mjs";
import { runJob, aiTextProblems, latinShare, adminLogin, adminApprove, tokenFor, payload, standInCvFiles, pdfText, docxText, hebrewChecks } from "./real-ai.mjs";
import { r2Size } from "./harness.mjs";
import { center } from "./svc-common.mjs";
import * as more from "./svc-real-ai-more.mjs";

const art = (name) => join(ART, name);

/** Every string leaf of a JSON value. */
function leaves(v, path = "", out = []) {
  if (typeof v === "string") out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => leaves(x, `${path}[${i}]`, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out);
  return out;
}

async function saveDownload(s, url, name) {
  const r = await s.ctx.request.get(url);
  const buf = await r.body();
  const file = art(name);
  writeFileSync(file, buf);
  return { status: r.status(), buf, file, type: r.headers()["content-type"] || "" };
}

// ---------------- 1. CV from scratch ----------------
async function cvCustom(s, rec, fx) {
  const reqId = rec.reqId;
  await runJob(reqId, rec, "cv_custom");
  const { p, status } = payload(reqId);
  if (status !== "WAITING_FOR_CLIENT") rec.problems.push(`after the AI job the status is ${status}, expected WAITING_FOR_CLIENT`);
  const cv = p.cvTailored;
  if (!cv) throw new Error("no cvTailored stored by the AI job");
  rec.aiOutput = { score: p.report?.score, removedLines: (p.removedLines || []).length, lang: cv.lang, work: cv.work?.length, skills: cv.skills?.length };
  // structure: valid CvData, no empty fields
  if (!cv.basics?.name) rec.problems.push("cvTailored.basics.name is empty");
  else if (!cv.basics.name.includes("דנה")) rec.problems.push(`basics.name is "${cv.basics.name}", expected the customer's name`);
  if ((cv.basics?.summary || "").length < 40) rec.problems.push("summary is empty or very short");
  if (!Array.isArray(cv.work) || cv.work.length < 2) rec.problems.push(`work history has ${cv.work?.length} entries, expected the 3 jobs the customer gave (at least 2)`);
  for (const w of cv.work || []) { if (!w.name || !w.position || !w.startDate) rec.problems.push(`work entry has empty name/position/startDate: ${JSON.stringify(w).slice(0, 100)}`); if (!w.highlights?.length) rec.problems.push(`work entry "${w.name}" has no highlights`); }
  if (!cv.skills?.length) rec.problems.push("skills are empty");
  if (!cv.education?.length) rec.problems.push("education is empty");
  const allText = leaves(cv).map(([, v]) => v).join("\n");
  for (const [path, v] of leaves(cv)) if (typeof v === "string" && path !== "photo" && !v.trim()) rec.problems.push(`empty string at ${path}`);
  for (const w of ["אלפא כלי עבודה", "בטא חומרי בניין"]) if (!allText.includes(w)) rec.problems.push(`employer "${w}" is missing from the tailored CV`);
  for (const pr of aiTextProblems(allText.replace(/data:image[^"]*/g, ""), "cvTailored")) rec.problems.push(pr);
  if (latinShare(allText.replace(/data:image[^"]*/g, "")) > 0.25) rec.problems.push(`Hebrew CV is ${(latinShare(allText) * 100).toFixed(0)}% Latin letters (English leaked into a Hebrew document?)`);
  if (typeof p.report?.score !== "number") rec.problems.push("match report has no numeric score");

  // review page, like the customer's email link
  const token = tokenFor(reqId);
  const page = s.page;
  await s.goto(`/cv-custom/view/${token}`);
  const reviewText = await page.locator("body").innerText();
  for (const pr of aiTextProblems(reviewText, "review page")) rec.problems.push(pr);
  const chk = await s.finalChecks("body");
  for (const x of chk.problems) rec.problems.push("review page: " + x);
  rec.finalScreen = await s.shot("cv-custom-review");
  await center(page.locator("#approve"));
  await page.locator("#approve").click();
  await page.waitForFunction(() => /הקבצים מוכנים|נכשלה|משהו/.test(document.getElementById("msg")?.textContent || "") , null, { timeout: 120000 }).catch(() => {});
  await page.waitForLoadState("load").catch(() => {});
  await page.waitForTimeout(4000);
  const after = payload(reqId);
  if (after.status !== "COMPLETED") rec.problems.push(`after approval the status is ${after.status}, expected COMPLETED`);
  await s.goto(`/cv-custom/view/${token}`);
  const delivered = await page.locator("body").innerText();
  rec.steps.push("delivered page: " + delivered.replace(/\s+/g, " ").slice(0, 120));
  const chk2 = await s.finalChecks("body");
  for (const x of chk2.problems) rec.problems.push("delivered page: " + x);
  await s.shot("cv-custom-delivered");
  // every file link the customer sees
  const links = await page.locator('a[href^="/cv-custom/file/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  rec.steps.push("download links on the delivered page: " + links.map((l) => l.split("/").pop()).join(", "));
  if (!links.length) rec.problems.push("delivered page has no download links");
  const words = ["דנה", "כהן", "אלפא", "כלי", "עבודה", "בטא"];
  for (const href of links) {
    const name = href.split("/").pop();
    const d = await saveDownload(s, BASE + href, `ai-cv-custom-${name}`);
    if (d.status !== 200) { rec.problems.push(`${name}: HTTP ${d.status}`); continue; }
    if (d.buf.length < 2048) rec.problems.push(`${name}: under 2 KB (${d.buf.length})`);
    if (name.endsWith(".docx")) {
      const { text } = await docxText(d.buf);
      const iss = [...hebrewChecks(text, ["דנה כהן-לוי", "אלפא כלי עבודה"]), ...aiTextProblems(text, name)];
      rec.files.push({ name, type: "docx", size: d.buf.length, textIssues: iss });
      iss.forEach((i) => rec.problems.push(`${name}: ${i}`));
    } else if (name.endsWith(".pdf")) {
      const r = await pdfText(d.buf);
      const iss = hebrewChecks(r.text, ["דנה כהן-לוי", "אלפא כלי עבודה"], { perWord: true });
      rec.files.push({ name, type: "pdf", size: d.buf.length, pages: r.pages, textIssues: iss });
      iss.forEach((i) => rec.problems.push(`${name}: ${i}`));
    }
  }
  if (!links.some((l) => l.endsWith(".pdf"))) rec.envLimited.push("PDF files are not produced by the worker locally (cvHtmlToPdf needs the BROWSER binding): the designed and ATS PDFs below are the production renderers printed with local Chromium");
  // PDFs: production renderers + local Chromium
  const dp = await s.ctx.newPage();
  await standInCvFiles(dp, after.p.cvTailored, after.p.template || "classic", `ai-cv-custom-${s.vpName}`, rec, words);
  await dp.close();
}

export const realAi = { "cv-custom": cvCustom, "cv-polish": more.cvPolish, "small-claim": more.smallClaim, "driver-shield": more.driverShield, goready: more.goready };
