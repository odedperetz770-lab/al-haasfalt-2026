import assert from "node:assert/strict";
import { SIGNATURE_WORDING, isValidIsraeliId, parseImageDataUrl, photoAnnexHtml, signatureBoxHtml } from "./documents-signature.ts";
import { docDocumentHtml } from "./documents-registry.ts";
import { fixturePng } from "./png-fixture.ts";
import { htmlToBlocks } from "./doc-render.ts";

const png = fixturePng(40, 20);
let bin = "";
for (const b of png) bin += String.fromCharCode(b);
const pngUrl = `data:image/png;base64,${btoa(bin)}`;

// Data URLs: type, size and the real bytes must agree.
assert.ok(parseImageDataUrl(pngUrl, 10_000));
assert.equal(parseImageDataUrl(pngUrl, 10), null, "over the size limit");
assert.equal(parseImageDataUrl(pngUrl.replace("image/png", "image/jpeg"), 10_000), null, "says JPEG, is PNG");
assert.equal(parseImageDataUrl("data:image/svg+xml;base64,PHN2Zz4=", 10_000), null, "SVG refused");
assert.equal(parseImageDataUrl(42, 10_000), null);

// Israeli ID check digit.
assert.ok(isValidIsraeliId("000000018"));
assert.ok(!isValidIsraeliId("123456789"));
assert.ok(!isValidIsraeliId("12a"));

// The verification box: facts escaped, images marked for the files, declaration pending.
const signer = { name: "דנה <b>", idNumber: "000000018", ip: "203.0.113.7", signedAt: "2026-10-29T10:00:00.000Z", consentAt: "2026-10-29T09:59:30.000Z" };
const box = signatureBoxHtml(signer, { selfie: "https://x/img/0", drawing: "https://x/img/1" });
assert.ok(box.includes("דנה &lt;b&gt;") && box.includes("203.0.113.7") && box.includes(SIGNATURE_WORDING.declaration));
assert.equal((box.match(/data-doc-image/g) ?? []).length, 2);
assert.equal(photoAnnexHtml([]), "");
assert.ok(photoAnnexHtml(["a", "b"]).includes("צילום 2 מתוך 2"));

// Through the registry: the contract, then the box, then the numbered annex; the files see the images in order.
const html = docDocumentHtml(
  "nda",
  { disclosingParty: "א", receivingParty: "ב", confidentialData: "מחירונים" },
  { signer, docImages: [{ key: "k0", mime: "image/jpeg", role: "selfie" }, { key: "k1", mime: "image/png", role: "signature" }, { key: "k2", mime: "image/jpeg", role: "annex" }] },
  "https://x/documents/view/t/img/",
);
assert.ok(html.indexOf("אימות זהות וחתימה") < html.indexOf("נספח — צילומים מצורפים"));
const imgs = htmlToBlocks(html).filter((b) => b.t === "img").map((b) => (b as { src: string }).src);
assert.deepEqual(imgs, ["https://x/documents/view/t/img/0", "https://x/documents/view/t/img/1", "https://x/documents/view/t/img/2"]);
// Without a signer or photos, the contract page is as before.
assert.ok(!docDocumentHtml("nda", { disclosingParty: "א" }, {}, "https://x/").includes("sg-box"));

console.log("documents-signature ok");
