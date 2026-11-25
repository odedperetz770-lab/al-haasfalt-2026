import assert from "node:assert/strict";
import { ARTICLE_TONES, articleBodyHtml, articleContradictionMessage, articleFixture, articleKeywords, articlePageHtml, articlePrompt, detectArticleContradiction, highlightKeywords, parseArticleReply, sanitizeArticleInput } from "./documents-articles.ts";
import { docDocumentHtml, docLabel, isGeneratedKind } from "./documents-registry.ts";
import { DOC_MODULES } from "./documents-hub.ts";
import { fixturePng } from "./png-fixture.ts";
import { imageSize } from "./doc-render.ts";

assert.equal(ARTICLE_TONES.length, 5);

// Required fields, including the SEO question; "other" needs its own niche.
{
  const { missing } = sanitizeArticleInput({ niche: "other", topic: "x" });
  assert.deepEqual(missing, ["איזה תחום", "איך היית רוצה שלקוחות ימצאו אותך בגוגל?"]);
  const ok = sanitizeArticleInput({ niche: "retail", topic: "מקדחות", seoQuery: "מקדחה לבית, איזו מקדחה לקנות", withImage: "image", length: "bogus" });
  assert.deepEqual(ok.missing, []);
  assert.equal(ok.input.length, "medium");
  assert.equal(ok.input.withImage, "image");
  assert.ok(articlePrompt(ok.input).includes("מקדחה לבית | איזו מקדחה לקנות"));
}

// Search phrases: split on commas / lines, de-duplicated; highlighted in the text, escaped.
assert.deepEqual(articleKeywords("מקדחה לבית, מקדחה לבית\nמברגה"), ["מקדחה לבית", "מברגה"]);
assert.equal(highlightKeywords("קונים מקדחה לבית <b>", ["מקדחה לבית"]), 'קונים <mark class="ar-kw">מקדחה לבית</mark> &lt;b&gt;');

// The fixture reply goes through the real parser; the page has both metas and the post.
{
  const { input } = sanitizeArticleInput({ niche: "retail", topic: "מקדחות", seoQuery: "מקדחה לבית" });
  const a = parseArticleReply(articleFixture(input), input);
  assert.equal(a.metaDescriptions.length, 2);
  assert.ok(a.metaDescriptions.every((m) => m.length <= 170));
  const page = articlePageHtml(a, { imageSrc: "https://x/documents/view/t/img/0", imageHref: "https://x/documents/view/t/img/0" });
  assert.ok(page.includes("2 תיאורי מטא") && page.includes("פוסט קצר") && page.includes('<mark class="ar-kw">'));
  assert.ok(page.includes("data-doc-image") && page.includes("הורדת התמונה"));
  assert.ok(!articleBodyHtml(a).includes("<img"), "no image unless one was made");
  // Registry: the image address comes from the stored image's position.
  const html = docDocumentHtml("article", {}, { article: a, docImages: [{ key: "k", mime: "image/png", role: "article" }] }, "https://x/documents/view/t/img/");
  assert.ok(html.includes('src="https://x/documents/view/t/img/0"'));
  assert.ok(!docDocumentHtml("article", {}, { article: a }, "https://x/img/").includes("<img"));
}

// A reply without a title or body is rejected rather than delivered empty.
assert.throws(() => parseArticleReply(JSON.stringify({ title: "", sections: [] }), sanitizeArticleInput({}).input));

// The local fixture image is a real PNG.
assert.deepEqual(imageSize(fixturePng(1024, 576)), { w: 1024, h: 576, type: "png" });

assert.ok(isGeneratedKind("article"));
assert.equal(docLabel("article"), "מאמר לבלוג לפי נישה");
assert.equal(DOC_MODULES.find((m) => m.id === "articles")!.items[0].href, "/documents/articles/");

// Contradictory requirements detection (Fix 2): refuses partial output & asks customer to pick one constraint.
{
  const c1 = detectArticleContradiction({
    topic: "מאמר של 80 מילים בדיוק עם חמש דוגמאות של 30 מילים כל אחת",
    business: "",
    audience: "",
    seoQuery: "מכירות שטח",
  });
  assert.ok(c1, "detects 80 words total vs 5x30=150 words");
  assert.equal(c1.code, "items_exceed_total_words");
  assert.ok(c1.message.includes("80") && c1.message.includes("150") && c1.message.includes("מגבלה אחת"));
  assert.ok(articleContradictionMessage(c1, "en").includes("80"));
  assert.ok(articleContradictionMessage(c1, "ar").includes("80"));

  const cEn = detectArticleContradiction({
    topic: "An article of 80 words exactly with 5 examples of 30 words each",
    business: "",
    audience: "",
    seoQuery: "field sales",
  });
  assert.equal(cEn?.code, "items_exceed_total_words");

  const cMinMax = detectArticleContradiction({
    topic: "מאמר עד 80 מילים שלפחות 200 מילים יהיו על החוק",
    business: "",
    audience: "",
    seoQuery: "חוק",
  });
  assert.equal(cMinMax?.code, "conflicting_word_limits");

  const cNoEx = detectArticleContradiction({
    topic: "מאמר בלי דוגמאות עם 3 דוגמאות של 40 מילים כל אחת",
    business: "",
    audience: "",
    seoQuery: "שיווק",
  });
  assert.equal(cNoEx?.code, "examples_zero_and_positive");

  // Consistent requirements must pass cleanly.
  const ok = detectArticleContradiction({
    topic: "איך בוחרים מקדחה לבית עם 3 דוגמאות קצרות של 30 מילים כל אחת",
    business: "חנות כלי עבודה בחולון",
    audience: "בעלי דירות",
    seoQuery: "מקדחה לבית",
  });
  assert.equal(ok, null);
}

console.log("documents-articles ok");
