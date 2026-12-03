import assert from "node:assert/strict";
import { upsellHtml, upsellOffers } from "./documents-upsells.ts";
import { docDocumentHtml } from "./documents-registry.ts";
import { priceLabel } from "../config/prices.ts";
import { htmlToBlocks } from "./doc-render.ts";

// The examples from the spec: lease → NDA, hearing → dismissal letter, article → proofreading.
assert.ok(upsellOffers("lease").some((o) => o.ctaHref === "/documents/agreements/nda/"));
assert.deepEqual(upsellOffers("hearing").map((o) => o.ctaHref), ["/documents/letters/termination/"]);
assert.deepEqual(upsellOffers("article").map((o) => o.ctaHref), ["/documents/proofreading/"]);
// Each upsell shows the price of the document it offers.
for (const o of upsellOffers("proofread")) assert.equal(o.priceNote, priceLabel("doc_article_short"));
for (const o of upsellOffers("article")) assert.equal(o.priceNote, priceLabel("doc_proofread"));
for (const o of upsellOffers("lease")) assert.equal(o.priceNote, priceLabel("doc_agreement"));
for (const o of upsellOffers("hearing")) assert.equal(o.priceNote, priceLabel("doc_document"));

// On the delivery page, but not in the Word / PDF files.
const page = docDocumentHtml("hearing", { employer: "א", employee: "ב" });
assert.ok(page.includes("ah-upsell") && page.indexOf("ah-upsell") < page.lastIndexOf("</main>"));
assert.ok(!htmlToBlocks(page).some((b) => b.t !== "img" && b.s.includes("עוד מסמך שכדאי")));
assert.ok(upsellHtml("lease").includes("@media print"));

console.log("documents-upsells ok");
