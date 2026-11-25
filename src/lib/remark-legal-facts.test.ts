import assert from "node:assert/strict";
import { remarkLegalFacts, replaceFactTokens, FACT_UNDER_REVIEW } from "./remark-legal-facts.ts";
import type { LegalFact } from "./legal-facts.ts";

const facts: LegalFact[] = [
  { id: "ok-fact", text: "טקסט מאומת", source: "s", verified: true },
  { id: "pending-fact", text: "לא מאומת", source: "s", verified: false },
];

assert.equal(replaceFactTokens("לפני {{fact:ok-fact}} אחרי", facts), "לפני טקסט מאומת אחרי");
assert.equal(replaceFactTokens("{{fact:pending-fact}}", facts), FACT_UNDER_REVIEW);
assert.equal(FACT_UNDER_REVIEW, "(הנתון בבדיקה)");
assert.ok(!replaceFactTokens("{{fact:pending-fact}}", facts).includes("לא מאומת"), "unverified text never leaks");
assert.equal(replaceFactTokens("{{fact:ok-fact}} ו-{{fact:pending-fact}} ו-{{fact:ok-fact}}", facts), "טקסט מאומת ו-(הנתון בבדיקה) ו-טקסט מאומת");
assert.throws(() => replaceFactTokens("{{fact:nope}}", facts, "post.md"), /nope.*post\.md/);
// "{{fact:...}}" in a TODO note is not a real id and stays as is
assert.equal(replaceFactTokens("דרך {{fact:...}} בלבד", facts), "דרך {{fact:...}} בלבד");
assert.equal(replaceFactTokens("אין טוקנים", facts), "אין טוקנים");

// the plugin: text nodes replaced, html comment nodes untouched, unknown id throws with the file
const tree = {
  type: "root",
  children: [
    { type: "html", value: "<!-- TODO {{fact:...}} -->" },
    { type: "paragraph", children: [{ type: "text", value: "א {{fact:ok-fact}}" }] },
    { type: "html", value: "<p>{{fact:pending-fact}}</p>" },
  ],
};
remarkLegalFacts(facts)(tree, { path: "x.md" });
assert.equal(tree.children[0].value, "<!-- TODO {{fact:...}} -->");
assert.equal((tree.children[1] as { children: { value: string }[] }).children[0].value, "א טקסט מאומת");
assert.equal(tree.children[2].value, "<p>(הנתון בבדיקה)</p>");
assert.throws(() => remarkLegalFacts(facts)({ type: "root", children: [{ type: "text", value: "{{fact:zzz}}" }] }, { path: "bad.md" }), /zzz.*bad\.md/);

console.log("remark-legal-facts ok");
