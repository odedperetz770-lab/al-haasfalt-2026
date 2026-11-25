#!/usr/bin/env node
// Post-build check. Run after `npm run build`:  node scripts/verify-dist.mjs
// Asserts the built dist/ still renders the pay boxes (see scripts/lib/guard-checks.mjs).
// deploy-guard runs this automatically when dist/ exists.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyDist } from "./lib/guard-checks.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { errors, summary } = verifyDist(root);

console.log("verify-dist summary:");
console.log(`  ServicePaymentBox pages checked: ${summary.paymentPages.length}`);
for (const p of summary.paymentPages) console.log(`    ok  dist/${p}`);
if (summary.dynamicSkipped.length) {
  console.log(`  dynamic routes skipped (cannot map to a file): ${summary.dynamicSkipped.join(", ")}`);
}
console.log(
  `  dist html files: ${summary.htmlFiles} (meta-refresh redirects: ${summary.tinyRedirects}, verbatim public/ stubs: ${summary.verbatimStatic})`,
);

if (errors.length) {
  console.error(`\nverify-dist: FAILED with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("verify-dist: ok");
