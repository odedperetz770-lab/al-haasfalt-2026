import assert from "node:assert/strict";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { docxToText } from "./docx-text.ts";

const doc = new Document({ sections: [{ children: [
  new Paragraph({ bidirectional: true, children: [new TextRun({ text: "נועה ברק", rightToLeft: true })] }),
  new Paragraph({ children: [new TextRun("Sales & Key Accounts <FMCG>")] }),
  new Paragraph({ children: [new TextRun("גידול של 18% במחזור")] }),
] }] });
const bytes = new Uint8Array(await Packer.toArrayBuffer(doc));
const text = await docxToText(bytes);
assert.ok(text.includes("נועה ברק"), "Hebrew text read");
assert.ok(text.includes("Sales & Key Accounts <FMCG>"), "entities decoded");
assert.deepEqual(text.split("\n").filter(Boolean), ["נועה ברק", "Sales & Key Accounts <FMCG>", "גידול של 18% במחזור"], "one line per paragraph");
assert.equal(await docxToText(new TextEncoder().encode("not a zip")), "", "garbage → empty, no throw");
console.log("docx-text ok");
