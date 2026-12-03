/**
 * Layer 4 audit: Playwright + Network Intercept against built `dist/` pages.
 * Serves `dist/` locally on 127.0.0.1, stubs PayPal SDK JS and `/api/paypal/*`
 * locally (zero real network calls, zero live charges), and verifies on every
 * payment page that:
 * 1. PayPal buttons load cleanly without site/PayPal console errors.
 * 2. SDK loads with `currency=ILS` and `intent=capture`.
 * 3. Intercepted `POST /api/paypal/create-order` resolves to an amount + ILS
 *    currency equal to the price shown in `[data-pp-price]`.
 * 4. `/documents/articles/` dynamically updates `[data-pp-price]` across all
 *    length × image combinations (35 / 40 / 45 / 50 ₪).
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

function loadPricesFromConfig() {
  const src = readFileSync(join(ROOT, "src/config/prices.ts"), "utf8");
  const prices = {};
  for (const m of src.matchAll(/^\s*([a-z0-9_]+):\s*(\d+),/gm)) {
    prices[m[1]] = Number(m[2]);
  }
  return prices;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function startStaticServer() {
  const notFoundPaths = new Set();
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = decodeURIComponent((req.url || "/").split(/[?#]/)[0]);
      if (cleanPath === "/favicon.ico") {
        res.writeHead(204);
        res.end();
        return;
      }
      if (cleanPath.startsWith("/api/")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end("{}");
        return;
      }
      let target = join(DIST, cleanPath.replace(/^\/+/, ""));
      if (existsSync(target) && statSync(target).isDirectory()) {
        target = join(target, "index.html");
      } else if (!existsSync(target) && existsSync(join(target, "index.html"))) {
        target = join(target, "index.html");
      } else if (!existsSync(target) && existsSync(target + ".html")) {
        target = target + ".html";
      }
      if (!existsSync(target) || !statSync(target).isFile()) {
        notFoundPaths.add(cleanPath);
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      const ext = extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(readFileSync(target));
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}`, notFoundPaths });
    });
  });
}

const PAYMENT_PAGES = [
  "/services/small-claim-filing/",
  "/ar/services/small-claim-filing/",
  "/services/statement-of-defense/",
  "/services/demand-letter-response/",
  "/services/employer-claim/",
  "/services/worsened-terms/",
  "/services/deposit-recovery/",
  "/services/deal-cancellation/",
  "/services/before-you-sign/",
  "/services/driver-shield/",
  "/services/flight-compensation/",
  "/services/right-timing/",
  "/services/cv/",
  "/services/cv-custom/",
  "/services/executive-resume/",
  "/goready/",
  "/services/legal-tech/goready/",
  "/services/legal-tech/",
  "/database/",
  "/services/labor/wage-demand/",
  "/services/labor/resignation-standard/",
  "/services/labor/resignation-special/",
  "/services/labor/resignation-section-11a/",
  "/documents/agreements/lease/",
  "/documents/agreements/mou/",
  "/documents/agreements/nda/",
  "/documents/letters/demand/",
  "/documents/letters/hearing/",
  "/documents/letters/conditions/",
  "/documents/letters/termination/",
  "/documents/proofreading/",
  "/documents/articles/",
];

const PAYPAL_SDK_STUB = `
window.paypal = {
  FUNDING: { CARD: "card", PAYPAL: "paypal" },
  Buttons: function (opts) {
    return {
      isEligible: function () { return true; },
      render: function (container) {
        var el = typeof container === "string" ? document.querySelector(container) : container;
        if (!el) return Promise.resolve();
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mock-pp-btn";
        btn.setAttribute("data-funding-source", String(opts.fundingSource || "default"));
        btn.textContent = "Mock PayPal (" + (opts.fundingSource || "default") + ")";
        btn.addEventListener("click", function () {
          var actions = {
            resolve: function () { return Promise.resolve(); },
            reject: function () { return Promise.reject(new Error("rejected")); }
          };
          Promise.resolve(opts.onClick ? opts.onClick({ paymentSource: opts.fundingSource || "paypal" }, actions) : true)
            .then(function () {
              return opts.createOrder({ paymentSource: opts.fundingSource || "paypal" });
            })
            .catch(function () {});
        });
        el.appendChild(btn);
        return Promise.resolve();
      }
    };
  }
};
`;

const PRICES = loadPricesFromConfig();
const pricesPayload = Object.fromEntries(Object.entries(PRICES).map(([k, v]) => [k, { amount: v }]));

const executablePath = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => existsSync(p));

const { server, baseUrl, notFoundPaths } = await startStaticServer();
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
});

try {
  const results = [];
  const failures = [];

  for (const pagePath of PAYMENT_PAGES) {
    const context = await browser.newContext({ locale: "he-IL" });
    const page = await context.newPage();

    const pageErrors = [];
    const consoleErrors = [];
    const sdkRequests = [];
    const createOrderCalls = [];

    page.on("pageerror", (err) => pageErrors.push(String(err.message || err)));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (/favicon|fonts\.|googletagmanager|cloudflareinsights/i.test(text)) return;
      consoleErrors.push(text.slice(0, 220));
    });

    await context.route("**/*", async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.startsWith(baseUrl + "/api/prices")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ prices: pricesPayload }),
        });
      }
      if (url.startsWith(baseUrl + "/api/paypal/config")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ clientId: "audit-mock-client-id", mode: "sandbox", currency: "ILS", testPriceIls: null }),
        });
      }
      if (url.startsWith(baseUrl + "/api/paypal/create-order") && req.method() === "POST") {
        let body = {};
        try {
          body = JSON.parse(req.postData() || "{}");
        } catch {}
        const svc = String(body.serviceId || "");
        const unit = PRICES[svc];
        if (typeof unit !== "number") {
          createOrderCalls.push({ serviceId: svc, ok: false, error: "unknown_service", body });
          return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "unknown service" }) });
        }
        const qty = 1;
        const amount = (unit * qty).toFixed(2);
        const rec = { serviceId: svc, serverAmount: Number(amount), formatted: amount, currency: "ILS", selfHelpAck: !!body.selfHelpAck };
        createOrderCalls.push({ ok: true, ...rec });
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ id: "AUDIT-ORD-1", amount, quantity: qty, branded: true }),
        });
      }
      if (url.startsWith("https://www.paypal.com/sdk/js")) {
        const u = new URL(url);
        sdkRequests.push({
          currency: u.searchParams.get("currency"),
          intent: u.searchParams.get("intent"),
          clientIdSet: Boolean(u.searchParams.get("client-id")),
        });
        return route.fulfill({ status: 200, contentType: "application/javascript", body: PAYPAL_SDK_STUB });
      }
      if (!url.startsWith(baseUrl)) {
        return route.fulfill({ status: 204, body: "" });
      }
      return route.continue();
    });

    await page.goto(baseUrl + pagePath, { waitUntil: "domcontentloaded", timeout: 30000 });
    // Dismiss cookie banner if present
    await page.locator("#cookie-consent-dismiss").click({ timeout: 500 }).catch(() => {});

    // Wait for PayPal SDK + mock buttons render in every card on page
    await page.waitForSelector(".service-payment-card .mock-pp-btn", { state: "attached", timeout: 10000 });
    // Give LivePrices async fetch/apply a short settle tick
    await page.waitForTimeout(150);

    if (pagePath === "/database/") {
      await page.evaluate(() => {
        const reg = document.getElementById("db-unlock-region");
        const cat = document.getElementById("db-unlock-category");
        if (reg) {
          reg.value = "center";
          reg.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (cat) {
          cat.value = "ceramics_sanitary";
          cat.dispatchEvent(new Event("change", { bubbles: true }));
        }
        sessionStorage.setItem("db-unlock-region", "center");
        sessionStorage.setItem("db-unlock-category", "ceramics_sanitary");
      });
    }

    const cardCount = await page.locator(".service-payment-card").count();
    for (let i = 0; i < cardCount; i++) {
      const card = page.locator(".service-payment-card").nth(i);
      const beforeCount = createOrderCalls.length;
      const meta = await card.evaluate((el) => {
        const svc = el.getAttribute("data-service-id") || "";
        const priceEl = el.querySelector("[data-pp-price]");
        const uiText = (priceEl?.textContent || "").trim();
        const errEl = el.querySelector("[data-payment-error]");
        const errVisible = !!errEl && !errEl.classList.contains("hidden");
        const ack = el.querySelector("input[data-self-help-ack-check]");
        if (ack) {
          ack.checked = true;
          ack.dispatchEvent(new Event("change", { bubbles: true }));
        }
        const btn = el.querySelector(".mock-pp-btn");
        if (btn) btn.click();
        return { svc, uiText, errVisible, hasBtn: !!btn };
      });

      const deadline = Date.now() + 2000;
      while (createOrderCalls.length <= beforeCount && Date.now() < deadline) {
        await page.waitForTimeout(30);
      }

      const call = createOrderCalls[beforeCount];
      const uiNum = Number((meta.uiText.match(/(\d+)/) || [])[1] || NaN);
      const sdkOk =
        sdkRequests.length > 0 &&
        sdkRequests.every((s) => s.currency === "ILS" && s.intent === "capture" && s.clientIdSet);

      const pass =
        Boolean(call?.ok) &&
        !meta.errVisible &&
        meta.hasBtn &&
        sdkOk &&
        pageErrors.length === 0 &&
        consoleErrors.length === 0 &&
        uiNum === call.serverAmount &&
        call.currency === "ILS";

      const row = {
        pagePath,
        serviceId: meta.svc,
        uiText: meta.uiText,
        uiAmount: uiNum,
        serverAmount: call?.serverAmount ?? null,
        currency: call?.currency ?? null,
        sdkOk,
        consoleErrors: consoleErrors.length,
        pageErrors: pageErrors.length,
        pass,
      };
      results.push(row);
      if (!pass) failures.push({ row, call, consoleErrors, pageErrors, sdkRequests });
    }

    // Extra dynamic UI verification on /documents/articles/ across all 6 length × image options
    if (pagePath === "/documents/articles/") {
      const matrix = [
        ["short", "none", 35],
        ["short", "image", 40],
        ["medium", "none", 40],
        ["medium", "image", 45],
        ["long", "none", 45],
        ["long", "image", 50],
      ];
      for (const [len, img, expected] of matrix) {
        const uiAfter = await page.evaluate(
          ([l, im]) => {
            const lenSel = document.querySelector('#doc-form select[name="length"]');
            const imgRadio = document.querySelector(`#doc-form input[name="withImage"][value="${im}"]`);
            if (lenSel) {
              lenSel.value = l;
              lenSel.dispatchEvent(new Event("change", { bubbles: true }));
            }
            if (imgRadio) {
              imgRadio.checked = true;
              imgRadio.dispatchEvent(new Event("change", { bubbles: true }));
            }
            return (document.querySelector(".service-payment-card [data-pp-price]")?.textContent || "").trim();
          },
          [len, img],
        );
        const uiVal = Number((uiAfter.match(/(\d+)/) || [])[1] || NaN);
        const ok = uiVal === expected;
        results.push({
          pagePath: `/documents/articles/ [${len}+${img}]`,
          serviceId: `doc_article_${len}${img === "image" ? "_image" : ""}`,
          uiText: uiAfter,
          uiAmount: uiVal,
          serverAmount: expected,
          currency: "ILS",
          sdkOk: true,
          consoleErrors: 0,
          pageErrors: 0,
          pass: ok,
        });
        if (!ok) failures.push({ row: `article combo ${len}+${img}`, uiAfter, expected });
      }
    }

    await context.close();
  }

  console.log(`PLAYWRIGHT_PAYPAL_AUDIT total=${results.length} passed=${results.filter((r) => r.pass).length} failed=${failures.length}`);
  if (notFoundPaths.size) console.log("STATIC_404_PATHS:", JSON.stringify([...notFoundPaths]));
  for (const r of results) {
    console.log(`${r.pass ? "OK  " : "FAIL"} | ${r.pagePath} | ${r.serviceId} | UI=${r.uiText} | Server=${r.serverAmount} ${r.currency}`);
  }
  if (failures.length) {
    console.error("FAILURES:", JSON.stringify(failures, null, 2));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
