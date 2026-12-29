import assert from "node:assert/strict";
import { BW_LISTED, ADDONS, contactHref, DEMOS, demoHref, isDemoId, OFFER, orderTotal, prepaid, pulses } from "./business-website.ts";
import { pathShouldNotBeInXmlSitemap } from "../lib/indexable-site.ts";

assert.deepEqual(pulses(orderTotal([])), [400, 400, 399]);
assert.deepEqual(pulses(orderTotal(["images"])), [450, 449, 449]);
assert.deepEqual(pulses(orderTotal(["brand"])), [500, 499, 499]);
assert.deepEqual(pulses(orderTotal(["brand", "images"])), [549, 549, 549]);
assert.deepEqual(pulses(orderTotal(["years4"])), [450, 450, 449]);
assert.deepEqual(pulses(orderTotal(["brand", "images", "years4"])), [599, 599, 599]);
for (let t = 1; t < 3000; t++) assert.equal(pulses(t).reduce((a, b) => a + b, 0), t);

assert.equal(orderTotal(["nope"]), 1199, "an unknown add-on is ignored");
assert.equal(ADDONS.length, 4);
assert.deepEqual([prepaid(1199), prepaid(1498)], [1115, 1393]);
assert.equal(DEMOS.length, 10);
assert.deepEqual([OFFER.freeUpdatesPerYear, OFFER.extraUpdate, OFFER.renewal], [4, 49, 169]);
assert.ok(!isDemoId("<script>") && !isDemoId(null) && isDemoId("clinic"));

const msg = new URL(contactHref("clinic", ["brand"]), "https://x.test").searchParams.get("message")!;
assert.match(msg, /קליניקת מרווה/);
assert.match(msg, /מיתוג לפייסבוק/);
assert.match(msg, /1,498 ₪/);
assert.doesNotMatch(contactHref("bad"), /undefined/);
assert.match(decodeURIComponent(contactHref(null, [], ["email", "nope"])), /מייל עם שם העסק/);

// Demos never compete with the real pages in search.
for (const d of DEMOS) assert.ok(pathShouldNotBeInXmlSitemap(demoHref(d.id)), `${d.id} is out of the sitemap`);
assert.equal(pathShouldNotBeInXmlSitemap("/services/business-website/"), !BW_LISTED);
