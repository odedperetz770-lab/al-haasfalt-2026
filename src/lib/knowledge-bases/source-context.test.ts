import assert from "node:assert/strict";
import { mirroredSource, setMirrorCache, sourceContextBlock } from "./source-context.ts";

const sources = [
  { source_name: "חוק הירושה", source_url: "https://he.wikisource.org/wiki/חוק_הירושה" },
  { source_name: "כל-זכות: ירושה", source_url: "https://www.kolzchut.org.il/he/ירושה" },
];

// Nothing loaded -> nothing claimed.
setMirrorCache([]);
assert.equal(sourceContextBlock(sources), "");

setMirrorCache([{ url: sources[0].source_url, title: "חוק הירושה", text: "סעיף 10. אלה היורשים על פי דין...".repeat(40), fetchedAt: "2026-09-30T08:00:00Z" }]);
const block = sourceContextBlock(sources, 1000);
assert.match(block, /### חוק הירושה/);
assert.match(block, /נטען 2026-09-30/);
assert.doesNotMatch(block, /כל-זכות: ירושה/, "unloaded sources are never presented to the AI");
assert.ok(block.length < 1500, "respects the budget");
assert.ok(mirroredSource(sources[0].source_url));

console.log("source-context: ok");
