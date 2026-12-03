// E2E: customer journeys up to the payment button, against a LOCAL Worker on the built site.
// Needs dist/ (npm run build). `npm run test:e2e` builds first; a single spec reuses the last build.
// tests/e2e/serve.mjs runs the Worker with tests/e2e/wrangler.e2e.jsonc: no secrets, no AI/Browser, no cron,
// so it cannot send mail or charge. The browser also stubs or blocks every non-GET request.
import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const executablePath = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => existsSync(p));

const PORT = 8798; // also in tests/e2e/serve.mjs

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",
  outputDir: "./.wrangler/e2e-results",
  timeout: 180_000, // the long wizards take over 90s
  expect: { timeout: 15_000 },
  // One at a time: a single local server.
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "he-IL",
    viewport: { width: 1280, height: 800 },
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    command: "node tests/e2e/serve.mjs",
    url: `http://127.0.0.1:${PORT}/`,
    timeout: 180_000,
    reuseExistingServer: !!process.env.E2E_REUSE,
  },
});
