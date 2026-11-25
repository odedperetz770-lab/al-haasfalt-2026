// The legal-tech page's "preview PDF" button must read the party names from
// inputs that actually exist in #lt-case-form (it used to read
// #lt-applicant-name / #lt-claim-amount, which were never in the markup, so
// every preview said "הפונה / התובע" instead of the customer's name).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const page = readFileSync(join(root, "src/pages/services/legal-tech/index.astro"), "utf8");

const markupIds = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const start = page.indexOf("previewPdfBtn?.addEventListener('click'");
assert(start > 0, "preview PDF click handler exists");
const handler = page.slice(start, page.indexOf("/api/legal-tech/preview-pdf", start));
const readIds = [...handler.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);

assert(readIds.length >= 3, `expected the handler to read several fields, got ${readIds.join(", ")}`);
for (const id of readIds) assert(markupIds.has(id), `preview PDF reads #${id}, which is not in the page markup`);
assert(readIds.includes("lt-customer-name"), "applicant name comes from #lt-customer-name");
assert(readIds.includes("lt-respondent-name"), "respondent name comes from #lt-respondent-name");
