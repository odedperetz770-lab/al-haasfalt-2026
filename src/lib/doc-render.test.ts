import assert from "node:assert/strict";
import fs from "node:fs";
import { htmlToBlocks, blocksToDocx, blocksToPdf } from "./doc-render.ts";

const html = `<html><head><title>מכתב</title></head><body><div class="ah-doc-bar"><a>PDF</a></div><script>x()</script><div><h1>מכתב דרישה</h1><div class="card"><h2>הנדון</h2><p>שורה 1</p><ul><li>נספח א</li></ul></div><p>סיום</p></div></body></html>`;
const blocks = htmlToBlocks(html);
assert.deepEqual(blocks, [
  { t: "h1", s: "מכתב דרישה" },
  { t: "h2", s: "הנדון" },
  { t: "p", s: "שורה 1" },
  { t: "li", s: "נספח א" },
  { t: "p", s: "סיום" },
], "toolbar and scripts dropped, structure kept");

const docx = await blocksToDocx(blocks, { title: "מכתב", orderNo: "AS-123456" });
assert.equal(String.fromCharCode(docx[0], docx[1]), "PK", "docx is a zip");
assert.ok(docx.length > 3000);

const font = (n: string) => fs.readFileSync(new URL(`../../public/fonts/${n}`, import.meta.url)).buffer;
const pdf = await blocksToPdf(blocks, { title: "מכתב", orderNo: "AS-123456" }, { regular: font("LiberationSans-Regular.ttf"), bold: font("LiberationSans-Bold.ttf") });
assert.equal(new TextDecoder().decode(pdf.slice(0, 5)), "%PDF-", "pdf header");
console.log("doc-render ok");
