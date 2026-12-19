import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DIST = path.join(ROOT, "dist");
const PHASE = process.env.PHASE || "after";
const OUT_DIR = path.join(ROOT, "tests/e2e/artifacts/mobile-buttons", PHASE);
fs.mkdirSync(OUT_DIR, { recursive: true });

const SERVICE_PAGES = [
  "/services/",
  "/goready/",
  "/services/cv/",
  "/services/driver-shield/",
  "/services/small-claim-filing/",
  "/services/statement-of-defense/",
  "/services/before-you-sign/",
  "/services/contract-construction/",
  "/services/employer-claim/",
  "/services/right-timing/",
  "/services/executive-resume/",
  "/services/demand-letter-response/",
  "/services/flight-compensation/",
  "/services/worsened-terms/",
  "/services/lectures/",
  "/services/legal-tech/",
  "/services/legal-tech/contract-check/",
  "/services/field-agent-calculator/",
  "/services/cv-polish/",
  "/services/cv-custom/",
  "/services/demand-letters/",
  "/services/deposit-recovery/",
  "/services/rent/",
  "/services/timing-analysis/",
  "/services/screening/",
  "/services/match/",
  "/services/employer-circles/",
  "/services/labor/",
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      let filePath = path.join(DIST, urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + "/index.html")) {
        filePath = filePath + "/index.html";
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

const { server, baseUrl } = await startStaticServer();
const browser = await chromium.launch({ channel: "chrome", headless: true });
const failures = [];
const checked = [];

try {
  for (const width of [360, 390]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 844 },
      locale: "he-IL",
    });

    for (const route of SERVICE_PAGES) {
      const page = await ctx.newPage();
      await page.goto(baseUrl + route, { waitUntil: "networkidle" });
      await page.waitForTimeout(150);

      // Open service flow if behind an entry hero so in-form button pairs are also checked
      const entryBtn = page.locator("[data-sc-entry-start], [data-svc-start]").first();
      if ((await entryBtn.count()) > 0 && (await entryBtn.isVisible().catch(() => false))) {
        await entryBtn.click().catch(() => {});
        await page.waitForTimeout(120);
      }

      const slug = route.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home";
      await page.screenshot({ path: path.join(OUT_DIR, `${slug}-${width}.png`), fullPage: false });

      const issues = await page.evaluate(() => {
        const root = document.querySelector("#main-content") || document.querySelector("main") || document.body;
        const results = [];
        const candidates = root.querySelectorAll("div, nav, ul, section, form");

        const isVisible = (el) => {
          const style = getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };

        const isButtonLike = (el) => {
          if (!isVisible(el)) return false;
          if (el.closest("[data-float-btn], #accessibility-widget-btn, #back-to-top, .ah-hscroll-btn")) return false;
          if (el.tagName === "BUTTON") return true;
          if (el.tagName === "A") {
            const cls = el.className || "";
            const st = getComputedStyle(el);
            const hasBtnStyle =
              /\b(btn-|svc-start|svc-cta-pill|share-btn|nsb-cta|hp-btn|doc-entry-cta|cv-tab-btn)\b/.test(cls) ||
              (parseFloat(st.minHeight) >= 40 && st.backgroundColor !== "rgba(0, 0, 0, 0)");
            return hasBtnStyle;
          }
          return false;
        };

        const seenGroups = new Set();
        for (const container of candidates) {
          if (!isVisible(container)) continue;
          const directBtns = Array.from(container.children).filter(isButtonLike);
          if (directBtns.length < 2) continue;
          const sig = directBtns.map((b) => b.textContent?.trim().slice(0, 20)).join("|");
          if (seenGroups.has(sig)) continue;
          seenGroups.add(sig);

          // Skip mixed tag groups where one is a tiny icon/close button and another is a submit CTA
          const filtered = directBtns.filter((b) => !/^(✕|×|↑|↓|←|→|\?)$/.test((b.textContent || "").trim()));
          if (filtered.length < 2) continue;

          const metrics = filtered.map((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return {
              text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 35),
              w: Math.round(r.width),
              h: Math.round(r.height),
              r: cs.borderRadius,
              fs: cs.fontSize,
              fw: cs.fontWeight,
              top: Math.round(r.top),
            };
          });

          // A horizontally scrolling chip rail (nowrap, overflow-x: auto/scroll) sizes each chip to its own
          // label by design, so unequal widths are expected there; height, radius and font are still compared.
          const cc = getComputedStyle(container);
          const isChipRail =
            cc.display.includes("flex") &&
            !cc.flexDirection.startsWith("column") &&
            cc.flexWrap === "nowrap" &&
            /auto|scroll/.test(cc.overflowX);
          const base = metrics[0];
          const diffs = [];
          for (let i = 1; i < metrics.length; i++) {
            const m = metrics[i];
            if (Math.abs(m.h - base.h) > 2) diffs.push(`height ${base.h} vs ${m.h} ("${base.text}" vs "${m.text}")`);
            if (!isChipRail && Math.abs(m.w - base.w) > 4) diffs.push(`width ${base.w} vs ${m.w} ("${base.text}" vs "${m.text}")`);
            if (m.r !== base.r) diffs.push(`radius ${base.r} vs ${m.r} ("${base.text}" vs "${m.text}")`);
            if (m.fs !== base.fs) diffs.push(`fontSize ${base.fs} vs ${m.fs} ("${base.text}" vs "${m.text}")`);
            if (m.fw !== base.fw) diffs.push(`fontWeight ${base.fw} vs ${m.fw} ("${base.text}" vs "${m.text}")`);
          }
          if (diffs.length) {
            results.push({ containerClass: container.className || container.tagName, diffs });
          }
        }
        return results;
      });

      checked.push({ route, width, issueCount: issues.length });
      if (issues.length > 0) {
        failures.push({ route, width, issues });
      }
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`Checked ${checked.length} page/width combinations (phase: ${PHASE})`);
if (failures.length > 0) {
  console.error("Button consistency failures:");
  for (const f of failures) {
    console.error(`  ${f.route} @ ${f.width}px:`);
    for (const iss of f.issues) {
      console.error(`    [${iss.containerClass}] -> ${iss.diffs.join("; ")}`);
    }
  }
  process.exit(1);
}
console.log("ALL MOBILE BUTTON GROUPS MATCH (height, width, radius, fontSize, fontWeight)!");
