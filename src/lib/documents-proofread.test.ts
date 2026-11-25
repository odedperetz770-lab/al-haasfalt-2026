import assert from "node:assert/strict";
import { PROOFREAD_TONES, parseProofreadReply, proofreadDiffHtml, proofreadDiffSampleHtml, proofreadFixture, proofreadPageHtml, proofreadStats, wordDiff } from "./documents-proofread.ts";
import { docDocumentHtml, docLabel, isDocKind, isGeneratedKind } from "./documents-registry.ts";
import { DOC_MODULES } from "./documents-hub.ts";

assert.equal(PROOFREAD_TONES.length, 6);

// The diff gives the corrected text back, and marks only what changed.
{
  const parts = wordDiff("אני ממש רוצה את זה", "אני מאוד רוצה את זה.");
  assert.equal(parts.filter((p) => p.op !== "del").map((p) => p.text).join(""), "אני מאוד רוצה את זה.");
  assert.equal(parts.filter((p) => p.op !== "ins").map((p) => p.text).join(""), "אני ממש רוצה את זה");
  assert.ok(parts.some((p) => p.op === "del" && p.text.includes("ממש")));
}

// Claude's reply: unknown types become "wording", no-op fixes are dropped, an empty corrected text keeps the original.
{
  const r = parseProofreadReply(JSON.stringify({ corrected: "", fixes: [{ before: "א", after: "ב", reason: "x", type: "odd" }, { before: "ג", after: "ג" }] }), "מקור", "keep");
  assert.equal(r.corrected, "מקור");
  assert.deepEqual(r.fixes.map((f) => f.type), ["wording"]);
}

// Types written in another case, as the Hebrew label, or under "category" are still recognised.
{
  const fixes = [
    { before: "א ,", after: "א,", type: "Punctuation" },
    { before: "ב", after: "ג", type: "כתיב" },
    { before: "ד", after: "ה", category: "grammar" },
  ];
  const r = parseProofreadReply(JSON.stringify({ corrected: "x", fixes }), "y", "keep");
  assert.deepEqual(r.fixes.map((f) => f.type), ["punctuation", "spelling", "grammar"]);
}

// The local fixture behaves like a real reply.
{
  const text = "שלום , אני ממש מבקש את המסמכים בגלל שהם חסרים לי";
  const r = parseProofreadReply(proofreadFixture(text), text, "formal");
  assert.ok(r.corrected.includes("מאוד") && r.corrected.includes("מכיוון ש") && r.corrected.endsWith("."));
  const s = proofreadStats(r);
  assert.equal(s.fixes, r.fixes.length);
  assert.ok(s.byType.punctuation >= 2 && s.byType.wording === 1 && s.byType.tone === 1);
  const html = proofreadDiffHtml(r);
  assert.ok(html.includes("<del>") && html.includes("<ins title="));
  const page = proofreadPageHtml(r);
  assert.ok(page.includes("תיקונים: ") && page.includes("טון: רשמי"));
}

// Escaping: typed markup never becomes markup.
{
  const r = parseProofreadReply(JSON.stringify({ corrected: "<b>x</b>.", fixes: [] }), "<b>x</b>", "keep");
  assert.ok(!proofreadPageHtml(r).includes("<b>x"));
}

// Diff sample for the preview before payment: the corrections themselves, only the first changes.
{
  const mk = (original: string, corrected: string) => ({ original, corrected, fixes: [], tone: "keep" as const });
  // Five separate changes, far enough apart to be separate groups.
  const filler = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `${tag}${i}`).join(" ");
  const orig = ["alpha1 x", filler(10, "a"), "beta1 x", filler(10, "b"), "gamma1 x", filler(10, "c"), "delta1 x", filler(10, "d"), "eps1 x", filler(10, "e")].join(" ");
  const corr = orig.replace(/ x/g, " y");
  const sample = proofreadDiffSampleHtml(mk(orig, corr), 3);
  assert.ok(sample.startsWith('<div class="pr-diff">'));
  assert.ok(sample.includes("<del>") && sample.includes("<ins"), "shows deletions and insertions");
  assert.ok(sample.includes("alpha1") && sample.includes("beta1") && sample.includes("gamma1"), "first three changes shown");
  assert.ok(!sample.includes("delta1") && !sample.includes("eps1"), "4th and 5th changes are absent");
  assert.ok(sample.includes(" …"), "ends with an ellipsis when more text remains");
  assert.ok(!sample.includes("e9"), "never the whole corrected text");

  // No changes -> empty.
  assert.equal(proofreadDiffSampleHtml(mk("שלום עולם", "שלום עולם")), "");

  // Escaping.
  const esc = proofreadDiffSampleHtml(mk("hello <script>alert(1)</script> world", "hello <script>alert(2)</script> world"), 3);
  assert.ok(!esc.includes("<script>") && esc.includes("&lt;script&gt;"));

  // Long text before the first change is cut to its last words.
  const lead = filler(40, "w");
  const cut = proofreadDiffSampleHtml(mk(`${lead} bad end`, `${lead} good end`), 3);
  assert.ok(cut.includes("… ") && !cut.includes("w0 "), "leading text is cut");
  // A full rewrite inside one change group must not hand over the paid text.
  const big = Array.from({ length: 200 }, (_, i) => `old${i}`).join(" ");
  const bigNew = Array.from({ length: 200 }, (_, i) => `new${i}`).join(" ");
  const bs = proofreadDiffSampleHtml(mk(big, bigNew), 3);
  assert.ok((bs.match(/new/g) ?? []).length <= 30, "at most 30 inserted words");
  assert.ok(!bs.includes("new199") && !bs.includes("new50"), "does not contain the end of the rewrite");
}

// Registry and hub.
assert.ok(isDocKind("proofread") && isGeneratedKind("proofread") && !isGeneratedKind("lease"));
assert.equal(docLabel("proofread"), "הגהה וליטוש ניסוחים");
assert.ok(docDocumentHtml("proofread", {}, { proofread: parseProofreadReply(JSON.stringify({ corrected: "טקסט.", fixes: [] }), "טקסט", "keep") }).includes("טקסט."));
assert.equal(DOC_MODULES.find((m) => m.id === "proofreading")!.items[0].href, "/documents/proofreading/");

console.log("documents-proofread ok");
