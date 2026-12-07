#!/usr/bin/env node
/**
 * Stage 1: Mobile Button Group Consistency Guard (360px & 390px)
 * Checks that buttons in the same group/row on every service page share the same
 * height, width, border-radius, and font-size. Fails with exit code 1 if any differ.
 * Usage: node scripts/mobile-buttons-guard.mjs [--phase=before|after] [--screenshots]
 */
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const phaseArg = args.find((a) => a.startsWith("--phase="))?.split("=")[1] || "check";
const takeScreenshots = args.includes("--screenshots") || phaseArg === "before" || phaseArg === "after";
const shotDir = path.resolve("tests/e2e/artifacts/mobile-buttons", phaseArg);
if (takeScreenshots) fs.mkdirSync(shotDir, { recursive: true });

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

const distDir = path.resolve("dist");
const server = http.createServer((req, res) => {
  let reqPath = (req.url || "/").split("?")[0];
  if (reqPath.endsWith("/")) reqPath += "index.html";
  if (!path.extname(reqPath)) reqPath += "/index.html";
  let filePath = path.join(distDir, reqPath);
  if (!fs.existsSync(filePath)) filePath = path.join(distDir, "404.html");
  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(fs.readFileSync(filePath));
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

const SERVICE_PAGES = [
  "/services/",
  "/goready/",
  "/services/cv/",
  "/services/executive-resume/",
  "/services/driver-shield/",
  "/services/small-claim-filing/",
  "/services/statement-of-defense/",
  "/services/before-you-sign/",
  "/services/contract-construction/",
  "/services/employer-claim/",
  "/services/right-timing/",
  "/services/demand-letter-response/",
  "/services/flight-compensation/",
  "/services/worsened-terms/",
  "/services/lectures/",
  "/services/legal-tech/",
  "/services/field-agent-calculator/",
];

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
];

const PORT = 4175;
await new Promise((resolve) => server.listen(PORT, resolve));
console.log(`[mobile-buttons-guard] Listening on http://localhost:${PORT} (phase=${phaseArg})`);

let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
} catch {
  try {
    browser = await chromium.launch({ channel: "msedge", headless: true });
  } catch {
    browser = await chromium.launch({ headless: true });
  }
}

const failures = [];
try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: vp, locale: "he-IL" });
    const page = await ctx.newPage();

    for (const urlPath of SERVICE_PAGES) {
      await page.goto(`http://localhost:${PORT}${urlPath}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(250);

      if (takeScreenshots) {
        const slug = urlPath.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home";
        await page.screenshot({ path: path.join(shotDir, `${slug}-${vp.width}.png`), fullPage: false });
      }

      const pageIssues = await page.evaluate(() => {
        const issues = [];
        const isBtnLike = (el) => {
          if (!(el instanceof HTMLElement)) return false;
          const tag = el.tagName;
          if (tag !== "BUTTON" && !(tag === "A" && el.getAttribute("href"))) return false;
          const st = getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") return false;
          const r = el.getBoundingClientRect();
          if (r.width < 24 || r.height < 24) return false;
          // Must actually look like a button (has background or border and is not inline prose link)
          const hasBg = st.backgroundColor !== "rgba(0, 0, 0, 0)" && st.backgroundColor !== "transparent";
          const hasBorder = parseFloat(st.borderTopWidth) > 0 && st.borderTopStyle !== "none";
          return tag === "BUTTON" || (hasBg || hasBorder) && st.display !== "inline";
        };

        const containers = document.querySelectorAll("main div, main nav, main ul, main form, main section");
        const seenGroups = new Set();

        for (const container of containers) {
          if (!(container instanceof HTMLElement)) continue;
          const stC = getComputedStyle(container);
          if (stC.display !== "flex" && stC.display !== "grid" && stC.display !== "inline-flex") continue;
          // Direct children that are buttons (or <li> wrapping a single button)
          const btns = [];
          for (const child of container.children) {
            if (isBtnLike(child)) btns.push(child);
            else if (child.tagName === "LI" && child.children.length === 1 && isBtnLike(child.firstElementChild)) {
              btns.push(child.firstElementChild);
            }
          }
          if (btns.length < 2) continue;
          // Skip giant card grids (e.g., 2+ column service directory cards > 120px tall)
          const firstRect = btns[0].getBoundingClientRect();
          if (firstRect.height > 110) continue;

          const sig = btns.map((b) => b.textContent?.trim().slice(0, 20)).join("|");
          if (seenGroups.has(sig)) continue;
          seenGroups.add(sig);

          const metrics = btns.map((b) => {
            const r = b.getBoundingClientRect();
            const s = getComputedStyle(b);
            return {
              text: (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28),
              w: Math.round(r.width),
              h: Math.round(r.height),
              radius: s.borderRadius,
              font: s.fontSize,
            };
          });

          const ref = metrics[0];
          for (let i = 1; i < metrics.length; i++) {
            const cur = metrics[i];
            const diffs = [];
            if (Math.abs(cur.h - ref.h) > 2) diffs.push(`height ${ref.h} vs ${cur.h}`);
            if (Math.abs(cur.w - ref.w) > 2) diffs.push(`width ${ref.w} vs ${cur.w}`);
            if (cur.radius !== ref.radius) diffs.push(`radius ${ref.radius} vs ${cur.radius}`);
            if (cur.font !== ref.font) diffs.push(`fontSize ${ref.font} vs ${cur.font}`);
            if (diffs.length) {
              issues.push(`Group "${ref.text}" vs "${cur.text}": ${diffs.join(", ")}`);
              break;
            }
          }
        }
        return issues;
      });

      if (pageIssues.length) {
        failures.push({ vp: vp.width, urlPath, issues: pageIssues });
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.log(`\n[mobile-buttons-guard] Found ${failures.length} page/viewport mismatches:`);
  for (const f of failures) {
    console.log(`  [${f.vp}px] ${f.urlPath}`);
    for (const iss of f.issues) console.log(`    - ${iss}`);
  }
  process.exit(1);
} else {
  console.log(`\n[mobile-buttons-guard] PASSED: All ${SERVICE_PAGES.length} service pages consistent at 360px & 390px.`);
}
