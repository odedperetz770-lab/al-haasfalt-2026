// Price list of 19.11.2026: catalog, document product binding, database categories, custom_id version.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRICES, PRICE_LIST_EFFECTIVE, priceLabel } from "../config/prices.ts";
import { DATABASE_MULTI_CATEGORY_LIVE, PRICE_LIST_VERSION, docPriceIdForPayload, parseDatabaseCategories } from "./checkout-pricing.ts";
import { DEFAULT_SERVICE_PRICES, FLAT_PRICE_RETIRED, defaultAmountIls, launchTestPriceIls } from "./service-prices.ts";
import { parseCheckoutCustomId, serviceIdMatchesRequestType } from "./payment-verify.ts";

// 1. The approved list (with 03.12.2026 documents & article length/image updates).
const APPROVED: Record<string, number> = {
  cv_polish: 49, cv_executive: 54, cv_custom: 49, cv_custom_bilingual: 49, right_timing: 29, before_you_sign: 37,
  contract_check: 37, database_access: 35, driver_shield: 37, goready: 78, small_claim_filing: 49, statement_of_defense: 49, demand_letter_response: 29,
  employer_claim: 49, worsened_terms: 35, deposit_recovery: 35, deal_cancellation: 32, legal_tech_case: 28,
  doc_document: 25, doc_agreement: 35,
  flight_compensation: 28, labor_wage_demand: 35, labor_resignation_standard: 35, labor_resignation_special: 35,
  labor_resignation_section_11a: 35,
  doc_article: 35, doc_article_image: 40,
  doc_article_short: 35, doc_article_short_image: 40,
  doc_article_medium: 40, doc_article_medium_image: 45,
  doc_article_long: 45, doc_article_long_image: 50,
  doc_proofread: 25,
};
for (const [id, amount] of Object.entries(APPROVED)) {
  assert.equal((PRICES as Record<string, number>)[id], amount, `${id} = ${amount}`);
  assert.equal(DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === id)?.amountIls, amount, `${id} in the admin/default list`);
}
// Retired 5 ILS price is gone from every entry in PRICES; non-live services keep their configured price.
assert.equal(Object.values(PRICES).includes(5 as never), false, "no 5 ILS price remains in PRICES");
assert.equal(PRICES.interview_prep, 250);
assert.equal(PRICES.candidate_screening, 199);
assert.equal(PRICES.evidence_transcript, 25);
assert.equal(priceLabel("cv_executive"), "54 ₪ כולל מע״מ");
assert.equal(priceLabel("doc_agreement"), "35 ₪ כולל מע״מ");
assert.equal(priceLabel("doc_document"), "25 ₪ כולל מע״מ");
assert.equal(priceLabel("doc_proofread"), "25 ₪ כולל מע״מ");
assert.equal(PRICE_LIST_EFFECTIVE, "2026-12-03");

// 2. The trial flat price cannot come back through the env var.
assert.equal(FLAT_PRICE_RETIRED, true);
assert.equal(launchTestPriceIls({ LAUNCH_TEST_PRICE_ILS: "5" }), null, "env var ignored");

// 3. Documents: the product comes from what the request stores, not from the browser.
assert.equal(docPriceIdForPayload({ docKind: "article", values: { length: "short", withImage: "none" } }), "doc_article_short");
assert.equal(docPriceIdForPayload({ docKind: "article", values: { length: "short", withImage: "image" } }), "doc_article_short_image");
assert.equal(docPriceIdForPayload({ docKind: "article", values: { length: "medium", withImage: "none" } }), "doc_article_medium");
assert.equal(docPriceIdForPayload({ docKind: "article", values: { length: "medium", withImage: "image" } }), "doc_article_medium_image");
assert.equal(docPriceIdForPayload({ docKind: "article", values: { length: "long", withImage: "none" } }), "doc_article_long");
assert.equal(docPriceIdForPayload({ docKind: "article", values: { length: "long", withImage: "image" } }), "doc_article_long_image");
assert.equal(docPriceIdForPayload({ docKind: "article", values: { withImage: true } }), "doc_article_short", "only the stored value \"image\" counts");
assert.equal(docPriceIdForPayload({ docKind: "lease" }), "doc_agreement");
assert.equal(docPriceIdForPayload({ docKind: "mou" }), "doc_agreement");
assert.equal(docPriceIdForPayload({ docKind: "nda" }), "doc_agreement");
assert.equal(docPriceIdForPayload({ docKind: "demand" }), "doc_document");
assert.equal(docPriceIdForPayload({ docKind: "proofread" }), "doc_proofread");
assert.equal(docPriceIdForPayload({ docKind: "letter" }), "doc_document");
assert.equal(docPriceIdForPayload(null), "doc_document");
// Payment-to-request matching is one-to-one for the doc ids: an image article cannot be paid as a plain one.
assert.equal(serviceIdMatchesRequestType("doc_article_short", "doc_article_short_image"), false);
assert.equal(serviceIdMatchesRequestType("doc_article_short", "doc_article_medium"), false);
assert.equal(serviceIdMatchesRequestType("doc_document", "doc_agreement"), false);
assert.equal(serviceIdMatchesRequestType("doc_document", "doc_proofread"), false);
assert.equal(serviceIdMatchesRequestType("doc_article_long_image", "doc_article_long_image"), true);

// 4. Database categories: explicit, known, no "all", one while multi is off.
const known = new Set(["ceramics_sanitary", "spare_parts_tractors", "storage_products"]);
assert.equal(DATABASE_MULTI_CATEGORY_LIVE, false, "multi-category waits for the time-unit decision");
assert.deepEqual(parseDatabaseCategories("ceramics_sanitary", known), { ok: true, categories: ["ceramics_sanitary"] });
assert.equal(parseDatabaseCategories("", known).ok, false, "no category: no charge");
assert.equal(parseDatabaseCategories("all", known).ok, false, "all categories are not sold");
assert.equal(parseDatabaseCategories("unknown_cat", known).ok, false);
assert.equal(parseDatabaseCategories("ceramics_sanitary,storage_products", known).ok, false, "two categories refused while multi is off");
const multi = parseDatabaseCategories("ceramics_sanitary,storage_products,ceramics_sanitary", known, true);
assert.deepEqual(multi, { ok: true, categories: ["ceramics_sanitary", "storage_products"] }, "deduped when multi is on");
assert.equal(parseDatabaseCategories("ceramics_sanitary,all", known, true).ok, false);
// Price for N categories = 35 × N, no quantity discount (the worker multiplies the catalog unit by the server-derived count).
assert.equal(PRICES.database_access * 2, 70);

// 5. custom_id: version field, legacy orders keep their old shape.
const v = parseCheckoutCustomId(`database_access:2:north::ceramics_sanitary,storage_products:${PRICE_LIST_VERSION}`);
assert.deepEqual(v, { serviceId: "database_access", quantity: 2, region: "north", coupon: "", category: "ceramics_sanitary,storage_products", priceVersion: PRICE_LIST_VERSION });
assert.equal(parseCheckoutCustomId("cv_polish:1")?.priceVersion, "", "legacy order: no version");
assert.equal(parseCheckoutCustomId("cv_polish:1::::zzz"), null, "malformed version rejected");

// 6. Server price parity with UI for demand_letter_response (29 ILS)
assert.equal(defaultAmountIls("demand_letter_response"), 29, "server defaultAmountIls for demand_letter_response is 29");
assert.equal(PRICES.demand_letter_response, defaultAmountIls("demand_letter_response"), "PRICES matches server defaultAmountIls for demand_letter_response");
const __testDir = dirname(fileURLToPath(import.meta.url));
const demandRespPage = readFileSync(join(__testDir, "../pages/services/demand-letter-response.astro"), "utf8");
assert.match(demandRespPage, /serviceId="demand_letter_response"/, "UI binds demand_letter_response serviceId");
assert.match(demandRespPage, /priceLabel\("demand_letter_response"\)/, "UI displays priceLabel(demand_letter_response)");
assert.match(demandRespPage, /PRICES\.demand_letter_response/, "UI passes PRICES.demand_letter_response to payment/schema");

console.log("checkout-pricing ok");
