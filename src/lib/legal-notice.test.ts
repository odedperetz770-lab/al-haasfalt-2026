import assert from "node:assert/strict";
import { withLegalNotice } from "./delivery-document.ts";

const doc = "<html><body><h1>כתב תביעה</h1></body></html>";
const out = withLegalNotice(doc, "/goready/report/abc");
assert.ok(out.includes("אינו ייעוץ משפטי"), "legal documents get the not-legal-advice notice");
assert.ok(out.indexOf("ah-legal-notice") < out.indexOf("</body>"), "notice sits inside the body");
assert.equal(withLegalNotice(out, "/goready/report/abc"), out, "added once");
assert.equal(withLegalNotice(doc, "/right-timing/view/abc"), doc, "right timing is not a legal document");
console.log("legal-notice ok");
