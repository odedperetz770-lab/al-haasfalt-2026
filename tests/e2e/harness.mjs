// Browser/session harness for the core-services E2E suite.
import { execSync } from "node:child_process";
import { statSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { BASE, ART, VIEWPORTS, BAD_TEXT, bypassCode, sleep } from "./lib.mjs";

const require = createRequire(import.meta.url);
export const { chromium } = require("playwright-core");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

/** Console noise from third parties / the local sandbox that is not a site bug (still listed in the report). */
const NOISE = [/paypal/i, /google/i, /gstatic/i, /fonts\./i, /favicon/i, /ERR_(INTERNET|NAME|CONNECTION|BLOCKED|FAILED|ABORTED|CERT)/i, /net::/i, /Failed to load resource/i, /googletagmanager|analytics|clarity|facebook|tiktok/i];

let ipSeq = 10;
export function newIp() { ipSeq++; return `10.77.${(ipSeq >> 8) & 255}.${ipSeq & 255}`; }

export class Session {
  constructor(browser, vpName) { this.browser = browser; this.vpName = vpName; this.consoleErrors = []; this.noise = []; this.timings = []; this.downloads = []; }
  async open() {
    this.ctx = await this.browser.newContext({ ...VIEWPORTS[this.vpName], locale: "he-IL", acceptDownloads: true, extraHTTPHeaders: { "CF-Connecting-IP": newIp() } });
    await this.ctx.addInitScript(() => {
      window.__blobs = [];
      const orig = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (o) => { try { if (o instanceof Blob) window.__blobs.push(o); } catch {} return orig(o); };
    });
    this.page = await this.ctx.newPage();
    const p = this.page;
    p.on("console", (m) => {
      if (m.type() !== "error") return;
      const t = m.text();
      (NOISE.some((r) => r.test(t) || r.test(m.location()?.url || "")) ? this.noise : this.consoleErrors).push(t.slice(0, 300));
    });
    p.on("pageerror", (e) => this.consoleErrors.push("pageerror: " + String(e.message).slice(0, 300)));
    const starts = new Map();
    p.on("request", (r) => { if (r.url().includes("/api/")) starts.set(r, Date.now()); });
    p.on("response", (r) => {
      const req = r.request();
      if (starts.has(req)) { this.timings.push({ url: new URL(r.url()).pathname, method: req.method(), status: r.status(), ms: Date.now() - starts.get(req) }); starts.delete(req); }
    });
    p.on("download", async (d) => {
      const name = d.suggestedFilename();
      const path = join(ART, `dl-${this.vpName}-${Date.now()}-${name.replace(/[^\w.\-֐-׿]/g, "_")}`);
      try { await d.saveAs(path); this.downloads.push({ name, path }); } catch (e) { this.downloads.push({ name, error: String(e) }); }
    });
    return this;
  }
  async close() { await this.ctx.close(); }
  async goto(path) {
    await this.page.goto(BASE + path, { waitUntil: "load", timeout: 60000 });
    await this.page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    // Like a real visitor: decline non-essential cookies so the banner does not cover the form.
    const dismiss = this.page.locator("#cookie-consent-dismiss");
    if (await dismiss.isVisible().catch(() => false)) await dismiss.click().catch(() => {});
  }

  /** Pays through the real UI: the coupon box with ?oded -> /api/payment/test-bypass. */
  async payViaBypass(gateId, rootSel) {
    const p = this.page;
    const gate = p.locator(rootSel || `[data-payment-gate="${gateId}"]`);
    await gate.waitFor({ state: "visible", timeout: 20000 });
    await this.settle();
    // Consent to the terms / self-help notice that unlocks the payment box (LegalTechDisclaimerModal).
    const lt = gate.locator("[data-lt-check]:visible").first();
    if (await lt.count()) { await lt.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await this.settle(); if (!(await lt.isChecked())) await lt.check(); }
    const det = gate.locator("details[data-coupon]:visible").first();
    await det.evaluate((d) => d.scrollIntoView({ block: "center", behavior: "instant" }));
    await this.settle();
    if (!(await det.evaluate((d) => d.open))) await det.locator("summary").click();
    const input = gate.locator("[data-coupon-code]:visible").first();
    await input.waitFor({ state: "visible", timeout: 10000 });
    await input.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const ack = gate.locator("input[data-self-help-ack-check]");
    if (await ack.count()) await ack.first().check({ force: true }).catch(() => {});
    await input.fill(bypassCode());
    await gate.locator("[data-coupon-apply]:visible").first().click();
    const ok = gate.locator("[data-payment-success]:visible").first();
    try { await ok.waitFor({ state: "visible", timeout: 20000 }); }
    catch {
      const msg = await gate.locator("[data-coupon-msg]").first().innerText().catch(() => "");
      const err = await gate.locator("[data-payment-error]").first().innerText().catch(() => "");
      throw new Error("payment bypass did not confirm: " + (msg + " " + err).slice(0, 160));
    }
    return (await ok.innerText()).trim();
  }

  /** Waits until smooth-scrolling / ring animations on the page stop moving. */
  async settle(ms = 700) {
    let last = -1, since = Date.now();
    for (let i = 0; i < 60; i++) {
      const y = await this.page.evaluate(() => Math.round(window.scrollY));
      if (y !== last) { last = y; since = Date.now(); } else if (Date.now() - since >= ms) return;
      await sleep(100);
    }
  }

  async shot(name) {
    const file = join(ART, `${this.prefix || ""}${name}-${this.vpName}.png`);
    await this.page.screenshot({ path: file, fullPage: true });
    return file;
  }

  /** The final-screen checks required by the brief. */
  async finalChecks(containerSel) {
    return await this.page.evaluate(({ containerSel, bad }) => {
      const out = { problems: [] };
      const de = document.documentElement;
      const bodyDir = getComputedStyle(document.body).direction;
      if (!(de.dir === "rtl" || bodyDir === "rtl")) out.problems.push(`document not rtl (html dir="${de.dir}", body ${bodyDir})`);
      if (de.scrollWidth > de.clientWidth + 1) out.problems.push(`horizontal overflow: scrollWidth ${de.scrollWidth} > clientWidth ${de.clientWidth}`);
      const c = containerSel ? document.querySelector(containerSel) : document.body;
      if (!c) { out.problems.push("result container not found: " + containerSel); return out; }
      const cr = c.getBoundingClientRect();
      const clipped = (el) => { for (let a = el.parentElement; a && a !== c; a = a.parentElement) { const o = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(o.overflowX)) return true; } return false; };
      const over = [];
      for (const el of c.querySelectorAll("*")) {
        const s = getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden" || s.position === "fixed" || s.position === "absolute") continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > cr.right + 1 || r.left < cr.left - 1) {
          if (!clipped(el)) over.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""} [${Math.round(r.left)}..${Math.round(r.right)}] vs [${Math.round(cr.left)}..${Math.round(cr.right)}]`);
        }
        if (over.length >= 5) break;
      }
      if (over.length) out.problems.push("elements overflow result container: " + over.join(" | "));
      const text = c.innerText || "";
      out.textLen = text.length;
      for (const [src, flags] of bad) {
        const m = text.match(new RegExp(src, flags));
        if (m) out.problems.push(`bad text "${m[0]}" near: ${text.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, " ")}`);
      }
      return out;
    }, { containerSel, bad: BAD_TEXT.map((r) => [r.source, r.flags]) });
  }

  /** Blobs created client-side (download links, PDFs). */
  async capturedBlobs() {
    return await this.page.evaluate(async () => {
      const out = [];
      for (const b of window.__blobs || []) {
        const buf = new Uint8Array(await b.arrayBuffer());
        let s = "";
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        out.push({ type: b.type, size: b.size, b64: btoa(s) });
      }
      return out;
    });
  }
}

export function d1(sql) {
  const out = execSync(`npx wrangler d1 execute DB --local --json --command "${sql.replace(/"/g, '\\"')}"`, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], cwd: ROOT, maxBuffer: 50 * 1024 * 1024 });
  const i = out.indexOf("[");
  try { return JSON.parse(out.slice(i))[0].results; } catch { return []; }
}
/** Size in bytes of a LOCAL R2 object (never --remote), or -1 when it does not exist. */
export function r2Size(key, bucket = "al-haasfalt-cv-files") {
  const out = join(ART, "r2-probe.bin");
  try {
    execSync(`npx wrangler r2 object get "${bucket}/${key}" --local --file "${out}"`, { stdio: ["ignore", "pipe", "pipe"], cwd: ROOT });
    return statSync(out).size;
  } catch { return -1; }
}
/** Bytes of a LOCAL R2 object (never --remote), or null. */
export function r2Get(key, bucket = "al-haasfalt-cv-files") {
  const out = join(ART, "r2-get.bin");
  try {
    execSync(`npx wrangler r2 object get "${bucket}/${key}" --local --file "${out}"`, { stdio: ["ignore", "pipe", "pipe"], cwd: ROOT });
    return readFileSync(out);
  } catch { return null; }
}
export { BASE, ART, sleep };
