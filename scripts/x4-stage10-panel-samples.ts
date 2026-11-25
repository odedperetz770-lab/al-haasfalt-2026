// X4 stage 10: local samples of the delivered article page with the revision panel
// (open, pending re-send, used up), built from the real render functions and fixture text.
// Usage: npx tsx scripts/x4-stage10-panel-samples.ts <out-dir>
import fs from "node:fs";
import path from "node:path";
import { docDocumentHtml } from "../src/lib/documents-registry";
import { articleFixture, parseArticleReply, sanitizeArticleInput } from "../src/lib/documents-articles";
import { revisionPanelHtml } from "../src/lib/revision-window";

const out = path.resolve(process.argv[2] || "docs/design/x4-stage-10/local");
fs.mkdirSync(out, { recursive: true });
const { input } = sanitizeArticleInput({ niche: "other", otherNiche: "הובלות", topic: "איך מתכוננים להובלה של משרד", seoQuery: "הובלת משרדים", tone: "business", length: "short", withImage: "none" });
const article = parseArticleReply(articleFixture(input), input);
const expires = new Date(Date.now() + 41 * 3600_000 + 17 * 60_000).toISOString();
const samples = {
  open: revisionPanelHtml({ state: "open", expiresAt: expires, submissionsLeft: 2, reviseUrl: "#revise" }),
  pending: revisionPanelHtml({ state: "open", expiresAt: expires, submissionsLeft: 1, reviseUrl: "#revise", pending: true }),
  exhausted: revisionPanelHtml({ state: "exhausted", expiresAt: expires, submissionsLeft: 0, reviseUrl: "#revise" }),
};
for (const [name, panel] of Object.entries(samples)) {
  fs.writeFileSync(path.join(out, `${name}.html`), docDocumentHtml("article", input as any, { article }, "", panel));
}
console.log("written", Object.keys(samples).join(", "), "to", out);
