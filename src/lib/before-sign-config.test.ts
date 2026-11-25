import assert from "node:assert/strict";
import { beforeSignFileType } from "./before-sign-config.ts";
import { documentTextStatus } from "./before-sign-html.ts";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// Declared types the browser reports correctly.
assert.equal(beforeSignFileType("heskem.pdf", "application/pdf"), "application/pdf");
assert.equal(beforeSignFileType("heskem.docx", DOCX), DOCX);
// Phones often send an empty or generic type: the extension decides.
assert.equal(beforeSignFileType("חוזה.PDF", ""), "application/pdf");
assert.equal(beforeSignFileType("offer.docx", "application/octet-stream"), DOCX);
// Not accepted: images, old .doc, a real but different type.
assert.equal(beforeSignFileType("scan.jpg", "image/jpeg"), "");
assert.equal(beforeSignFileType("old.doc", "application/msword"), "");
assert.equal(beforeSignFileType("noext", ""), "");
assert.equal(beforeSignFileType("fake.pdf", "image/png"), "");

// Admin flag for scanned (no text) uploads.
assert.match(documentTextStatus(null), /ידנית/);
assert.match(documentTextStatus("   "), /ידנית/);
assert.match(documentTextStatus("הסכם העסקה בין החברה לבין העובד, הכולל שכר בסיס ועמלות"), /אוטומטית/);

console.log("before-sign-config tests ok");
