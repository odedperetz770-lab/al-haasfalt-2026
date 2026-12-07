// Usage: node scripts/shot.mjs <outDir> <label> <path> [<path>...]
// Screenshots (mobile 390 + desktop 1280, full page) of pages on the local dev server (port 4321).
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync } from "node:fs";

const [outDir, label, ...paths] = process.argv.slice(2);
const base = process.env.SHOT_BASE || "http://127.0.0.1:4321";
const exe = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => existsSync(p));
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
for (const [name, vp] of [["mobile", { width: 390, height: 844 }], ["desktop", { width: 1280, height: 800 }]]) {
  const ctx = await browser.newContext({ viewport: vp, locale: "he-IL", serviceWorkers: "block" });
  const page = await ctx.newPage();
  for (const p of paths) {
    const slug = p.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home";
    await page.goto(base + p, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(1500);
    await page.addStyleTag({ content: "[data-reveal],[data-reveal-group]>*{opacity:1!important;transform:none!important}" });
    const f = `${outDir}/${slug}-${label}-${name}.png`;
    await page.screenshot({ path: f, fullPage: true });
    const imgs = await page.$$eval("img", (els) => els.map((e) => `${e.currentSrc.split("/").pop()} ${e.naturalWidth}x${e.naturalHeight}`));
    console.log(f, "|", imgs.slice(0, 4).join("; "));
  }
  await ctx.close();
}
await browser.close();
