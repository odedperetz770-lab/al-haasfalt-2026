import assert from "node:assert/strict";
import { appendixLabel, appendixLines, extrasToText, buildMailtoUrl, buildWhatsAppUrl } from "./doc-extras.ts";

assert.equal(appendixLabel(0), "נספח א׳");
assert.equal(appendixLabel(2), "נספח ג׳");
assert.equal(appendixLabel(30), "נספח 31");

assert.deepEqual(appendixLines([{ name: "תעודת זהות.pdf", note: "" }, { name: "צילום.jpg", note: " ליקוי במטבח " }]), [
  "נספח א׳: תעודת זהות.pdf",
  "נספח ב׳: צילום.jpg - הערות: ליקוי במטבח",
]);

assert.equal(extrasToText({ attachments: [], coverLetter: "" }), "");
const both = extrasToText({ attachments: [{ name: "a.pdf", note: "x" }], coverLetter: "שלום" });
assert.match(both, /^מכתב מקדים:\nשלום\n\nנספחים:\nנספח א׳: a\.pdf - הערות: x$/);

assert.ok(buildMailtoUrl("נושא", "גוף\nשורה").startsWith("mailto:?subject=%D7"));
assert.ok(buildMailtoUrl("a", "b\nc").includes("%0A"));
assert.equal(buildWhatsAppUrl("hi there"), "https://wa.me/?text=hi%20there");
console.log("doc-extras tests passed");
