import assert from "node:assert/strict";
import {
  SERVICE_RECOMMENDATIONS,
  getRecommendationsForService,
  normalizeServiceKey,
  renderNextStepBannerHtml,
} from "../data/serviceRecommendations.ts";
import { upsellOffers } from "./documents-upsells.ts";
import { LETTER_KINDS, LETTERS } from "./documents-letters.ts";
import { AGREEMENT_KINDS, AGREEMENTS } from "./documents-agreements.ts";

// 1. /documents/letters/demand/ resolves to demand_letters (never to generic "documents" which suggests demand_letters).
assert.equal(normalizeServiceKey("/documents/letters/demand/"), "demand_letters");
const demandRecs = getRecommendationsForService("/documents/letters/demand/", "/documents/letters/demand/");
assert.ok(!demandRecs.some((r) => r.href === "/documents/letters/demand/" || r.targetId === "demand_letters"), "never suggests demand letter on demand letter page");

// 2. Even when ServicePaymentBox passes serviceId="doc_document" on /documents/letters/demand/, currentPathname filters out self-href.
const postPayRecs = getRecommendationsForService("doc_document", "/documents/letters/demand/");
assert.ok(!postPayRecs.some((r) => r.href === "/documents/letters/demand/" || r.targetId === "demand_letters"), "post-payment banner on demand letter page never suggests demand letter");

// 3. No service in SERVICE_RECOMMENDATIONS recommends itself.
for (const [id, recs] of Object.entries(SERVICE_RECOMMENDATIONS)) {
  assert.ok(!recs.some((r) => r.targetId === id), `${id} must not recommend itself`);
}

// 4. renderNextStepBannerHtml on /documents/letters/demand/ never links to /documents/letters/demand/.
const rendered = renderNextStepBannerHtml("/documents/letters/demand/");
assert.ok(!rendered.includes("/documents/letters/demand/"), "SSR next-step banner never links back to itself");

// 5. DocUpsells for every letter, agreement, article and proofread never suggest themselves.
for (const kind of LETTER_KINDS) {
  const selfHref = `/documents/letters/${LETTERS[kind].slug}/`;
  assert.ok(!upsellOffers(kind).some((o) => o.ctaHref === selfHref), `letter ${kind} must not upsell itself`);
}
for (const kind of AGREEMENT_KINDS) {
  const selfHref = `/documents/agreements/${AGREEMENTS[kind].slug}/`;
  assert.ok(!upsellOffers(kind).some((o) => o.ctaHref === selfHref), `agreement ${kind} must not upsell itself`);
}
assert.ok(!upsellOffers("article").some((o) => o.ctaHref === "/documents/articles/"));
assert.ok(!upsellOffers("proofread").some((o) => o.ctaHref === "/documents/proofreading/"));

console.log("self-upsell-guard tests passed");
