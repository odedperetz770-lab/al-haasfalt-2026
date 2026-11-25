import assert from "node:assert/strict";
import fs from "node:fs";
import { htmlToBlocks, blocksToDocx, blocksToPdf, imageSize } from "./doc-render.ts";
import { fixturePng } from "./png-fixture.ts";

// Only images marked data-doc-image become blocks; other images and the text order are kept as before.
const html = `<body><div><h1>כותרת</h1><p>לפני<img src="/logo.png" alt="x">אחרי</p><div class="box"><img data-doc-image src="/documents/view/abc/img/0" alt="חתימה"><p>שם</p></div></div></body>`;
const blocks = htmlToBlocks(html);
assert.deepEqual(blocks, [
  { t: "h1", s: "כותרת" },
  { t: "p", s: "לפניאחרי" },
  { t: "img", src: "/documents/view/abc/img/0", alt: "חתימה" },
  { t: "p", s: "שם" },
]);

// Image size from the header, PNG and JPEG.
const png = fixturePng(64, 32);
assert.deepEqual(imageSize(png), { w: 64, h: 32, type: "png" });
const jpegHead = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x10, 0x00, 0x20, 0, 0, 0]);
assert.deepEqual(imageSize(jpegHead), { w: 32, h: 16, type: "jpg" });
assert.equal(imageSize(new Uint8Array([1, 2, 3])), null);

// With the bytes loaded, the image goes into Word and PDF; without them it is skipped.
const withData = blocks.map((b) => (b.t === "img" ? { ...b, data: png } : b));
const docx = await blocksToDocx(withData, { title: "x" });
const docxNoImg = await blocksToDocx(blocks, { title: "x" });
assert.ok(docx.length > docxNoImg.length + 50, "the Word file carries the image");
const font = (n: string) => fs.readFileSync(new URL(`../../public/fonts/${n}`, import.meta.url)).buffer;
const fonts = { regular: font("LiberationSans-Regular.ttf"), bold: font("LiberationSans-Bold.ttf") };
const pdf = await blocksToPdf(withData, { title: "x" }, fonts);
const pdfNoImg = await blocksToPdf(blocks, { title: "x" }, fonts);
assert.ok(pdf.length > pdfNoImg.length, "the PDF carries the image");
assert.ok(new TextDecoder("latin1").decode(pdf).includes("/Subtype /Image"));

console.log("doc-render images ok");
