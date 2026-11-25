// Real-AI mode helpers (npm run e2e:core -- --real-ai). Costs real money: one run per service, no retry loops.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { BASE, ART, d1, sleep } from "./harness.mjs";
import { pdfText, docxText, hebrewChecks } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

/** ADMIN_SECRET from .dev.vars (never printed). */
export function adminSecret() {
  const m = readFileSync(join(ROOT, ".dev.vars"), "utf8").match(/^ADMIN_SECRET=(.*)$/m);
  if (!m) throw new Error("ADMIN_SECRET missing from .dev.vars");
  return m[1].trim().replace(/^["']|["']$/g, "");
}

/** Jobs queued by earlier (fixture) runs must not spend real AI calls: drop their aiJob marker (local D1 only). */
export function neutralizeOldJobs() {
  d1("UPDATE service_requests SET payload_json = json_remove(payload_json, '$.aiJob') WHERE json_extract(payload_json, '$.aiJob.kind') IS NOT NULL");
}

// A Monday at noon (Asia/Jerusalem): the cron handler skips Shabbat by the scheduled time it is given.
const MONDAY_NOON = Date.parse("2026-11-09T10:00:00Z");

export async function triggerCron() {
  const r = await fetch(`${BASE}/__scheduled?cron=*+*+*+*+*&time=${MONDAY_NOON}`);
  return r.status;
}

/** Runs the cron every ~20 s until the request's deferred job is gone (done or failed). Max 5 minutes. */
export async function runJob(reqId, rec, label) {
  const t0 = Date.now();
  let ticks = 0, reclaimed = 0;
  while (Date.now() - t0 < 5 * 60 * 1000) {
    const st = await triggerCron();
    ticks++;
    await sleep(20000);
    const r = d1(`SELECT status, json_extract(payload_json,'$.aiJob.kind') AS job, json_extract(payload_json,'$.aiJobFailed') AS failed FROM service_requests WHERE id='${reqId}'`)[0] || {};
    if (r.job) {
      // Local workerd cancels waitUntil work 30 s after the cron response; a job that was claimed but never finished stays
      // locked for 10 minutes (DEFERRED_JOB_STALE_MS). Release it once so the run does not idle (this costs one more AI call).
      const claimed = d1(`SELECT json_extract(payload_json,'$.aiJob.startedAt') AS st FROM service_requests WHERE id='${reqId}'`)[0]?.st;
      if (claimed && Date.now() - Date.parse(claimed) > 90000 && reclaimed < 1) {
        reclaimed++;
        d1(`UPDATE service_requests SET payload_json = json_remove(payload_json, '$.aiJob.startedAt') WHERE id='${reqId}'`);
        rec.steps.push(label + ": claimed job did not finish within 90 s (local waitUntil cancelled?), claim released once");
      }
    }
    if (!r.job) {
      rec.steps.push(`${label}: deferred job finished after ~${Math.round((Date.now() - t0) / 1000)} s (${ticks} cron tick(s), cron HTTP ${st}), status ${r.status}`);
      if (r.failed) throw new Error(`${label}: AI job failed: ${String(r.failed).slice(0, 200)}`);
      return r;
    }
  }
  throw new Error(`${label}: AI job did not finish within 5 minutes`);
}

/** Model refusals, placeholders and leftovers that must never reach a customer's Hebrew document. */
export function aiTextProblems(text, label, { allowBracketPlaceholders = false } = {}) {
  const out = [];
  const bad = [
    [/\bI (can(no|')t|am unable|'m sorry|apologi[sz]e)\b/i, "English model refusal/apology"],
    [/\bas an AI\b|\blanguage model\b/i, "mentions being an AI/model"],
    [/אני מצטער|אין באפשרותי|איני יכול לעזור|כמודל שפה|כבינה מלאכותית/, "Hebrew refusal/apology"],
    [/```|^\s*[{\[]\s*"/m, "raw JSON / code fence"],
    [/\b(lorem ipsum|TODO|TBD|placeholder|N\/A)\b/i, "placeholder word"],
    [/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b/, "undefined/NaN/null"],
    [new RegExp(String.fromCharCode(0xfffd)), "U+FFFD"],
  ];
  for (const [re, what] of bad) { const m = text.match(re); if (m) out.push(`${label}: ${what} ("${m[0].slice(0, 40)}")`); }
  if (!allowBracketPlaceholders) { const m = text.match(/\[[^\]\n]{3,60}\]/); if (m) out.push(`${label}: bracket placeholder "${m[0]}"`); }
  return out;
}

/** Share of letters that are Latin inside what should be a Hebrew document (tool names like CRM/Excel are fine in small numbers). */
export function latinShare(text) {
  const heb = (text.match(/[א-ת]/g) || []).length;
  const lat = (text.match(/[A-Za-z]/g) || []).length;
  return heb + lat ? lat / (heb + lat) : 0;
}

/** Admin session cookie on the browser context (the way Oded approves). */
export async function adminLogin(ctx) {
  const r = await ctx.request.post(`${BASE}/admin/login`, { form: { secret: adminSecret() }, maxRedirects: 0 });
  if (r.status() !== 302) throw new Error("admin login failed: HTTP " + r.status());
}

export async function adminApprove(ctx, reqId, route) {
  const r = await ctx.request.post(`${BASE}/admin/requests/${reqId}/${route}`, { maxRedirects: 0 });
  if (![200, 302, 303].includes(r.status())) throw new Error(`approve ${route}: HTTP ${r.status()} ${(await r.text()).slice(0, 120)}`);
}

export function tokenFor(reqId) {
  return d1(`SELECT token FROM secure_links WHERE service_request_id='${reqId}' ORDER BY created_at ASC LIMIT 1`)[0]?.token;
}

export function payload(reqId) {
  const r = d1(`SELECT payload_json, status FROM service_requests WHERE id='${reqId}'`)[0];
  return { p: JSON.parse(r?.payload_json || "{}"), status: r?.status };
}

/** A Hebrew traffic-ticket picture (PNG) drawn with Chromium: a real image for the vision model to read. */
export async function makeTicketImage(browser, t) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 1100 }, locale: "he-IL" });
  const page = await ctx.newPage();
  await page.setContent(`<html dir="rtl"><body style="font-family:Arial;margin:0;padding:40px;background:#fff;width:820px">
  <div style="border:3px solid #000;padding:24px">
  <h1 style="text-align:center;margin:0 0 6px">הודעת תשלום קנס</h1>
  <h2 style="text-align:center;margin:0 0 18px">${t.authority}</h2>
  <table style="width:100%;font-size:22px;line-height:2;border-collapse:collapse">
  <tr><td>מספר הדוח:</td><td><b>${t.number}</b></td></tr>
  <tr><td>מספר רישוי:</td><td><b>${t.plate}</b></td></tr>
  <tr><td>תאריך ושעה:</td><td><b>${t.date}</b></td></tr>
  <tr><td>מקום העבירה:</td><td><b>${t.place}</b></td></tr>
  <tr><td>העבירה:</td><td><b>${t.offense}</b></td></tr>
  <tr><td>סכום הקנס:</td><td><b>${t.fine} ₪</b></td></tr>
  <tr><td>נקודות:</td><td><b>${t.points}</b></td></tr>
  <tr><td>שם בעל הרכב:</td><td><b>${t.owner}</b></td></tr>
  </table></div></body></html>`);
  const file = join(ART, "fixture-ticket-he.png");
  await page.screenshot({ path: file, fullPage: true });
  await ctx.close();
  return file;
}

/** Renders stored CvData JSON with the production renderers, prints PDFs with local Chromium (stand-in for BROWSER). */
export async function standInCvFiles(page, cv, template, prefix, rec, words) {
  const jsonFile = join(ART, `${prefix}.json`);
  writeFileSync(jsonFile, JSON.stringify(cv));
  const hook = pathToFileURL(join(ROOT, "scripts/test-resolve-hook.mjs")).href;
  const reg = `data:text/javascript,import{register}from"node:module";register(${JSON.stringify(hook)});`;
  const dir = join(ART, "ai-cv");
  const gen = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--import", reg, join(ROOT, "tests/e2e/gen-cv-from-json.ts"), dir, BASE, jsonFile, template, prefix], { cwd: ROOT, encoding: "utf8" });
  if (gen.status !== 0) throw new Error("cv renderer failed: " + (gen.stderr || gen.stdout).split("\n")[0]);
  for (const variant of ["designed", "ats"]) {
    const html = readFileSync(join(dir, `${prefix}-${variant}.html`), "utf8");
    await page.goto(BASE + "/robots.txt");
    await page.evaluate((h) => { document.open(); document.write(h); document.close(); }, html);
    await page.evaluate(() => document.fonts.ready);
    if (variant === "designed") await page.waitForSelector("html[data-fit]", { timeout: 10000, state: "attached" }).catch(() => {});
    await page.waitForTimeout(300);
    const buf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    const file = join(dir, `${prefix}-${variant}.pdf`);
    writeFileSync(file, buf);
    const r = await pdfText(buf);
    const issues = hebrewChecks(r.text, words, { perWord: true });
    rec.files.push({ name: `${prefix}-${variant}.pdf (local Chromium stand-in for BROWSER)`, type: "pdf", size: buf.length, pages: r.pages, textIssues: issues });
    if (buf.length < 2048) rec.problems.push(`${prefix}-${variant}.pdf under 2 KB`);
    if (variant === "designed" && r.pages > 1) rec.problems.push(`${prefix}-designed.pdf runs over ${r.pages} pages`);
    for (const i of issues) rec.problems.push(`${prefix}-${variant}.pdf: ${i}`);
    for (const i of aiTextProblems(r.text, `${prefix}-${variant}.pdf text`)) rec.problems.push(i);
  }
}
export { pdfText, docxText, hebrewChecks };
