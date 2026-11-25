import assert from "node:assert/strict";
import {
  articleFixtureFromOutline,
  articleFromOutlinePrompt,
  imagePromptFrom,
  outlineFixture,
  outlinePrompt,
  parseOutline,
  parseStudioArticle,
  sanitizeOutline,
  sanitizeStudioInput,
} from "./article-studio.ts";

const { input, missing } = sanitizeStudioInput({ topic: " איך מתמחרים ", niche: "real_estate", audience: "" });
assert.deepEqual(missing, []);
assert.equal(input.topic, "איך מתמחרים");
assert.equal(input.niche, "נדל״ן");
assert.deepEqual(sanitizeStudioInput({ topic: "", niche: "" }).missing, ["נושא", "תחום"]);

const p = outlinePrompt(input);
assert.ok(p.system.includes("sections") && p.system.includes("points"));
assert.ok(p.prompt.includes("איך מתמחרים"));

// Outline parsing tolerates code fences and surrounding text.
const fenced = "הנה:\n```json\n" + outlineFixture(input) + "\n```";
const outline = parseOutline(fenced);
assert.equal(outline.sections.length, 3);
assert.deepEqual(outline.sections[0].points, ["נקודה ראשונה", "נקודה שנייה"]);
assert.throws(() => parseOutline("not json"));
assert.throws(() => parseOutline('{"title":"x","sections":[]}'));
assert.equal(sanitizeOutline({ title: "", sections: [] }), null);
assert.ok(sanitizeOutline(outline));

const ap = articleFromOutlinePrompt(outline);
assert.ok(ap.system.includes("metaDescription"));
assert.deepEqual(JSON.parse(ap.prompt), outline);

const article = parseStudioArticle("```\n" + articleFixtureFromOutline(outline) + "\n```");
assert.equal(article.sections.length, 3);
assert.ok(article.metaDescription.length <= 155);
assert.throws(() => parseStudioArticle('{"title":"x"}'));

const img = imagePromptFrom(article);
assert.ok(/No people/.test(img) && /no text/.test(img) && /terracotta/.test(img));
assert.ok(!/[֐-׿]/.test(imagePromptFrom({ title: "", intro: "" })));

console.log("article-studio tests passed");
