#!/usr/bin/env node
/**
 * Fails CI/local if a rejected runtime library is added to package.json.
 * Playwright stays off the production dependencies. Since 04.12.2026 (Oded) @playwright/test is allowed
 * in devDependencies only, for the local e2e tests; it never ships to the Worker.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const names = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.devDependencies ?? {}),
]);

const banned = [
  "supabase",
  "@supabase/supabase-js",
  "pdf-parse",
  "crawlee",
  "puppeteer",
  "playwright",
  "openai",
  "@anthropic-ai/sdk",
];

// Allowed as a dev tool, forbidden as a runtime dependency.
const devOnly = ["@playwright/test"];

const hits = [
  ...banned.filter((n) => names.has(n)),
  ...devOnly.filter((n) => Object.hasOwn(pkg.dependencies ?? {}, n)),
];
if (hits.length) {
  console.error("Forbidden packages in package.json (see docs/TOOLING_VERDICT.md):", hits.join(", "));
  process.exit(1);
}

const required = ["mammoth", "pdfjs-dist"];
const missing = required.filter((n) => !names.has(n));
if (missing.length) {
  console.error("Required document parsers missing:", missing.join(", "));
  process.exit(1);
}

console.log("verify-stack: ok (D1/Worker stack; mammoth + pdfjs-dist present; no Supabase/Crawlee/OpenAI SDK).");
