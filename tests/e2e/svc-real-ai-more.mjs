// Real-AI follow-ups for the four admin-approved services (cv-polish, small-claim, driver-shield, goready).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { BASE, ART, d1, r2Get } from "./harness.mjs";
import { runJob, aiTextProblems, latinShare, adminLogin, adminApprove, tokenFor, payload, pdfText, hebrewChecks } from "./real-ai.mjs";
import * as SC from "./svc-small-claim.mjs";
import * as DS from "./svc-driver-shield.mjs";
import * as GR from "./svc-goready.mjs";

const art = (name) => join(ART, name);

function leaves(v, path = "", out = []) {
  if (typeof v === "string") out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => leaves(x, `${path}[${i}]`, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out);
  return out;
}

async function saveDownload(s, url, name) {
  const r = await s.ctx.request.get(url);
  const buf = await r.body();
  writeFileSync(art(name), buf);
  return { status: r.status(), buf, type: r.headers()["content-type"] || "" };
}

const numbersOf = (t) => new Set((t.match(/\d[\d,.]*\d|\d/g) || []).map((n) => n.replace(/,/g, "").replace(/\.$/, "")));
/** Numbers in the AI output that appear nowhere in the customer's input (possible invented facts). */
function unknownNumbers(output, source) {
  const src = numbersOf(source);
  return [...numbersOf(output)].filter((n) => !src.has(n) && n.length > 1);
}
const htmlText = (html) => html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/\s+/g, " ");
const note = (rec, x) => { (rec.notes = rec.notes || []).push(x); };

/** Opens a customer page like the email link does and runs the screen checks. */
async function customerPage(s, rec, path, shotName, label) {
  const page = s.page;
  const res = await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  if (!res || res.status() >= 400) rec.problems.push(`${label}: HTTP ${res && res.status()} for ${path}`);
  const text = await page.locator("body").innerText();
  const chk = await s.finalChecks("body");
  chk.problems.forEach((x) => rec.problems.push(`${label}: ${x}`));
  aiTextProblems(text, label, { allowBracketPlaceholders: true }).forEach((x) => rec.problems.push(x));
  rec.finalScreen = await s.shot(shotName);
  return text;
}

const controlsOf = (page, re) => page.locator("a[href],button").evaluateAll((as, src) => {
  const r = new RegExp(src, "i");
  return as.map((a) => [a.textContent.trim().slice(0, 40), a.getAttribute("href")]).filter(([t, h]) => r.test((t || "") + (h || "")));
}, re.source);

// ---------------- 2. CV upgrade ----------------
export async function cvPolish(s, rec, fx) {
  const reqId = rec.reqId;
  await runJob(reqId, rec, "cv_polish");
  const files = d1(`SELECT id, storage_key, original_filename, mime_type, file_size, uploaded_by FROM cv_files WHERE service_request_id='${reqId}' AND uploaded_by='admin'`);
  if (!files.length) throw new Error("the AI job stored no admin draft in cv_files");
  const f = files[0];
  const buf = r2Get(f.storage_key);
  if (!buf) throw new Error("draft HTML not found in local R2");
  writeFileSync(art("ai-cv-polish-draft.html"), buf);
  const text = htmlText(buf.toString("utf8"));
  rec.files.push({ name: f.original_filename, type: "html (admin draft with the AI suggestion)", size: buf.length });
  if (buf.length < 2048) rec.problems.push("draft HTML under 2 KB");
  hebrewChecks(text, ["דנה כהן-לוי", "סוכנת מכירות שטח"]).forEach((i) => rec.problems.push("draft: " + i));
  if (!text.includes("הצעת ניסוח מ-AI")) rec.problems.push("the draft has no AI suggestion section (suggestCvPolishRewrite returned nothing)");
  const m = text.match(/תקציר מוצע:(.*?)(?:מילות מפתח:|דיווח עצמי|$)/);
  const suggestion = m ? m[1].trim() : "";
  rec.aiOutput = { suggestionChars: suggestion.length };
  if (suggestion.length < 60) rec.problems.push(`AI suggested summary is empty/very short (${suggestion.length} chars)`);
  aiTextProblems(suggestion, "AI suggestion").forEach((x) => rec.problems.push(x));
  const { p } = payload(reqId);
  const unk = unknownNumbers(suggestion, fx.person.cvLines.join(" ") + " " + JSON.stringify(p));
  if (unk.length) rec.problems.push(`AI suggestion contains numbers not in the customer's input (possible invention): ${unk.join(", ")}`);
  if (latinShare(suggestion) > 0.25) rec.problems.push("AI suggestion for a Hebrew CV is mostly Latin letters");
  await adminLogin(s.ctx);
  const r = await s.page.goto(`${BASE}/admin/requests/${reqId}`);
  rec.steps.push("admin request page HTTP " + (r && r.status()));
  const chk = await s.finalChecks("body");
  // The admin page is Oded's internal desktop tool, not customer-facing: layout issues are noted, not failed.
  chk.problems.forEach((x) => note(rec, "admin request page (internal): " + x));
  rec.finalScreen = await s.shot("cv-polish-admin");
}

// ---------------- 3. Small claims ----------------
export async function smallClaim(s, rec) {
  const reqId = rec.reqId;
  await runJob(reqId, rec, "small_claims");
  const { p } = payload(reqId);
  const a = p.authored;
  if (!a) throw new Error("no authored draft stored by the AI job");
  rec.aiOutput = { source: a.source, paragraphs: a.paragraphs && a.paragraphs.length, removed: a.removed && a.removed.length };
  if (a.source !== "claude") rec.problems.push(`draft source is "${a.source}", expected the real model ("claude"): the AI call failed and the rule-based fallback was used`);
  if (!a.paragraphs || a.paragraphs.length < 3) rec.problems.push(`draft has ${a.paragraphs && a.paragraphs.length} paragraphs, expected at least 3`);
  const body = (a.paragraphs || []).map((x) => x.text).join("\n");
  (a.paragraphs || []).forEach((x, i) => { if (!(x.text || "").trim()) rec.problems.push(`paragraph ${i + 1} is empty`); });
  aiTextProblems(body, "authored draft").forEach((x) => rec.problems.push(x));
  const source = `${SC.STORY} ${SC.DAMAGES} ${SC.P.name} ${SC.D.name} ${JSON.stringify(p)}`;
  const unk = unknownNumbers(body, source);
  if (unk.length) rec.problems.push(`draft contains numbers the customer never wrote (possible invention): ${unk.join(", ")}`);
  if (/סעיף\s*\d+/.test(body) && !/סעיף/.test(source)) rec.problems.push("draft adds legal citations (section numbers) the customer did not write");
  rec.steps.push("authored paragraphs: " + (a.paragraphs || []).length + ", removed by the legal-language filter: " + ((a.removed || []).length));
  await adminLogin(s.ctx);
  await adminApprove(s.ctx, reqId, "approve-small-claim-filing");
  const token = tokenFor(reqId);
  const text = await customerPage(s, rec, `/small-claim-filing/report/${token}`, "small-claim-report", "small-claim report page");
  hebrewChecks(text, [SC.P.name, SC.D.name]).forEach((i) => rec.problems.push("report page: " + i));
  if (text.length < 500) rec.problems.push(`report page text is very short (${text.length} chars)`);
  const links = await controlsOf(s.page, /exhibits|\.pdf|\.docx|download|word/);
  rec.steps.push("download links on the report page: " + JSON.stringify(links));
  const ex = await saveDownload(s, `${BASE}/small-claim-filing/report/${token}/exhibits`, "ai-small-claim-exhibits.pdf");
  if (ex.status !== 200) rec.problems.push(`exhibits PDF: HTTP ${ex.status}`);
  else {
    const r = await pdfText(ex.buf);
    const iss = hebrewChecks(r.text, [SC.P.name, SC.D.name], { perWord: true });
    rec.files.push({ name: "exhibits.pdf (built in the worker with pdf-lib)", type: "pdf", size: ex.buf.length, pages: r.pages, textIssues: iss });
    if (ex.buf.length < 2048) rec.problems.push("exhibits PDF under 2 KB");
    iss.forEach((i) => rec.problems.push("exhibits PDF: " + i));
  }
  for (const [label, href] of links) {
    if (!href || /exhibits/.test(href) || /^#/.test(href)) continue;
    const d = await saveDownload(s, new URL(href, s.page.url()).toString(), "ai-small-claim-" + (href.split("/").pop() || "file").replace(/[^\w.-]/g, "_"));
    rec.files.push({ name: `${label} -> ${href}`, type: d.type, size: d.buf.length });
    if (d.status !== 200 || d.buf.length < 2048) rec.problems.push(`link ${href}: HTTP ${d.status}, ${d.buf.length} B`);
  }
}

// ---------------- 4. Driver shield ----------------
export async function driverShield(s, rec) {
  const reqId = rec.reqId;
  await runJob(reqId, rec, "driver_shield");
  const t = d1(`SELECT * FROM driver_shield_tickets WHERE service_request_id='${reqId}'`)[0];
  if (!t) throw new Error("no ticket row stored by the AI job");
  rec.aiOutput = { ticket_number: t.ticket_number, authority: t.issuing_authority, fine: t.penalty_amount, points: t.points_assigned, offense: t.offense_type };
  if (t.ticket_number !== "987654321") rec.problems.push(`ticket number read as "${t.ticket_number}", expected 987654321 (vision read of the ticket picture; the hint field was left empty on purpose)`);
  if (!/משטר/.test(t.issuing_authority || "")) rec.problems.push(`issuing authority "${t.issuing_authority}" does not look like the police`);
  if (!(t.penalty_amount > 0)) rec.problems.push("fine amount not read");
  if (t.ticket_type !== "police") rec.problems.push(`ticket_type is "${t.ticket_type}" for a police ticket`);
  if (!t.offense_type) rec.problems.push("offense type is empty");
  const { p } = payload(reqId);
  const letter = p.appealDraft || "";
  rec.files.push({ name: "appealDraft (stored letter text)", type: "text", size: Buffer.byteLength(letter) });
  if (letter.length < 300) rec.problems.push(`appeal letter is very short (${letter.length} chars)`);
  hebrewChecks(letter, [DS.P.name, "987654321"]).forEach((i) => rec.problems.push("appeal letter: " + i));
  aiTextProblems(letter, "appeal letter", { allowBracketPlaceholders: true }).forEach((x) => rec.problems.push(x));
  const brackets = letter.match(/\[[^\]\n]{3,60}\]/g) || [];
  if (brackets.length) rec.steps.push("letter still contains fill-in placeholders: " + brackets.join(" | "));
  for (const fact of ["12345678", "אלפא הפצה"]) if (!letter.includes(fact)) note(rec, `the letter does not mention "${fact}" (plate/employer from the form)`);
  await adminLogin(s.ctx);
  await adminApprove(s.ctx, reqId, "approve-driver-shield");
  const token = p.letterToken || tokenFor(reqId);
  const text = await customerPage(s, rec, `/driver-shield/letter/${token}`, "driver-shield-letter", "driver-shield letter page");
  hebrewChecks(text, [DS.P.name, "987654321"]).forEach((i) => rec.problems.push("letter page: " + i));
  if (text.length < 500) rec.problems.push(`letter page text is very short (${text.length} chars)`);
  const links = await controlsOf(s.page, /pdf|word|docx|הורד|הדפס/);
  rec.steps.push("download/print controls on the letter page: " + JSON.stringify(links));
}

// ---------------- 5. GoReady ----------------
export async function goready(s, rec) {
  const reqId = rec.reqId;
  await runJob(reqId, rec, "goready");
  const { p } = payload(reqId);
  const an = p.analysis;
  if (!an) throw new Error("no analysis stored by the AI job");
  rec.aiOutput = { source: an.analysisSource, timeline: an.timeline && an.timeline.length, parties: an.parties && an.parties.length, contradictions: an.contradictions && an.contradictions.length, claims: an.financialClaims && an.financialClaims.length };
  if (an.analysisSource !== "claude") rec.problems.push(`analysis source is "${an.analysisSource}", expected the real model ("claude")`);
  if ((an.summary || "").length < 80) rec.problems.push("analysis summary is empty or very short");
  if (!an.timeline || !an.timeline.length) rec.problems.push("timeline is empty");
  (an.timeline || []).forEach((e, i) => { if (!e.date || !e.event) rec.problems.push(`timeline entry ${i + 1} has an empty date/event`); });
  const flat = leaves(an).map(([, v]) => v).join("\n");
  aiTextProblems(flat, "analysis").forEach((x) => rec.problems.push(x));
  if (!/רונית|שמעוני/.test(flat)) rec.problems.push("analysis never mentions the claimant");
  if (!/8%|5%|עמלה/.test(flat)) rec.problems.push("analysis misses the central dispute (commission 8% vs 5%)");
  const unk = unknownNumbers(flat, `${GR.CONTRACT} ${GR.ACTUALS} ${GR.STORY} ${JSON.stringify(p)}`);
  if (unk.length) note(rec, `numbers in the analysis not literally in the input (derived or invented, check): ${unk.slice(0, 12).join(", ")}`);
  await adminLogin(s.ctx);
  await adminApprove(s.ctx, reqId, "approve-goready");
  const token = tokenFor(reqId);
  const text = await customerPage(s, rec, `/goready/report/${token}`, "goready-report", "goready report page");
  hebrewChecks(text, [GR.P.name]).forEach((i) => rec.problems.push("report page: " + i));
  if (text.length < 600) rec.problems.push(`report page text is very short (${text.length} chars)`);
  const links = await controlsOf(s.page, /pdf|word|docx|הורד|הדפס/);
  rec.steps.push("download/print controls on the report page: " + JSON.stringify(links));
  rec.envLimited.push("The analyzer report PDF is the browser print dialog; the HTML download was verified in the analyzer step");
}
