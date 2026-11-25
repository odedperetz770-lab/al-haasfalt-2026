import assert from "node:assert/strict";
import { pdfItemsToText } from "./resume-extract-client.ts";

// A designer PDF that writes each glyph as its own item: no spaces inside the number or the word.
const glyphs = (s: string, x: number, y: number) => [...s].map((c, i) => ({ str: c, width: 6, height: 10, transform: [10, 0, 0, 10, x + i * 6, y] }));
const text = pdfItemsToText([
  { str: "ישראל ישראלי", width: 80, height: 14, transform: [14, 0, 0, 14, 300, 800], hasEOL: true },
  ...glyphs("052-1234567", 100, 780),
  { str: "", hasEOL: true },
  { str: "ניסיון תעסוקתי", width: 90, height: 12, transform: [12, 0, 0, 12, 300, 740] },
]);
assert.equal(text.split("\n")[0], "ישראל ישראלי", "the name stays on its own first line");
assert.ok(text.includes("052-1234567"), `the phone is not split: ${JSON.stringify(text)}`);
assert.ok(/\nניסיון תעסוקתי/.test(text), "a new line where the PDF moves down");

// Words that are separate items with a visible gap get a space.
const words = pdfItemsToText([
  { str: "מנהל", width: 30, height: 10, transform: [10, 0, 0, 10, 200, 500] },
  { str: "אזור", width: 30, height: 10, transform: [10, 0, 0, 10, 160, 500] },
]);
assert.equal(words, "מנהל אזור");
console.log("resume-extract-client ok");
