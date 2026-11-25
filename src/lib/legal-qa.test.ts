import assert from "node:assert/strict";
import { verifiedFactText } from "./legal-facts.ts";
import { QA_TOPICS, bestPassages, oldestAsOf, qaSystemPrompt, qaUserPrompt, questionTerms, topicById } from "./legal-qa.ts";

// Every topic has laws, clarifying questions and a referral.
for (const t of QA_TOPICS) {
  assert.ok(t.laws.length > 0, `${t.id} laws`);
  assert.equal(t.clarify.length, 2, `${t.id} clarify`);
  assert.ok(t.referrals.length > 0, `${t.id} referrals`);
}
assert.equal(topicById("traffic")?.icon, "🚗");
assert.equal(topicById("nope"), undefined);

// Terms drop stopwords and add the unprefixed form.
const terms = questionTerms("האם המעסיק חייב לשלם פיצויי פיטורים והודעה מוקדמת?");
assert.ok(terms.includes("פיצויי"));
assert.ok(terms.includes("והודעה") && terms.includes("הודעה"));
assert.ok(!terms.includes("האם"));

// Passages: the matching section wins, in original order.
const law = [
  "סעיף 1. הגדרות כלליות לחוק זה.",
  "סעיף 2. עובד שפוטר זכאי לפיצויי פיטורים בשיעור משכורת חודש לכל שנה.",
  "סעיף 3. הוראות שונות שאינן נוגעות לעניין.",
  "סעיף 4. התפטרות בנסיבות מסוימות רואים אותה כפיטורים לעניין פיצויי פיטורים.",
].join("\n");
const p = bestPassages(law, questionTerms("מגיעים לי פיצויי פיטורים אחרי התפטרות?"), { count: 2 });
assert.equal(p.length, 2);
assert.ok(p[0].startsWith("סעיף 2") && p[1].startsWith("סעיף 4"));
assert.deepEqual(bestPassages(law, []), []);

// Prompts carry the grounding rules and the sources.
assert.equal(topicById("criminal"), undefined);
assert.equal(topicById("military"), undefined);
assert.ok(qaSystemPrompt(topicById("labor")!).includes("הצעד המעשי הבא"));
const up = qaUserPrompt(topicById("labor")!, "שאלה", ["פוטרתי"], [{ n: 1, kind: "law", title: "חוק פיצויי פיטורים", url: "https://x", text: "טקסט" }]);
assert.ok(up.includes("[1] לשון החוק: חוק פיצויי פיטורים") && up.includes("פוטרתי"));

// Site-verified facts: every id a topic lists exists and is verified, and the prompt treats them as overriding.
for (const t of QA_TOPICS) for (const id of t.facts ?? []) assert.ok(verifiedFactText(id), `${t.id} fact ${id} must be verified`);
assert.ok((topicById("small_claims")!.facts ?? []).includes("small-claims-ceiling-2026"));
assert.ok((topicById("traffic")!.facts ?? []).includes("winter-daylights-rule"));
assert.ok(qaSystemPrompt(topicById("small_claims")!).includes("עובדה מאומתת באתר"));
const factPrompt = qaUserPrompt(topicById("small_claims")!, "מה התקרה?", [], [{ n: 1, kind: "fact", title: "עובדות מאומתות באתר", text: "תקרה 39,900" }]);
assert.ok(factPrompt.includes("[1] עובדה מאומתת באתר: עובדות מאומתות באתר"));

// "Correct as of": the OLDEST date among the sources, null when none carries one.
assert.equal(oldestAsOf([]), null);
assert.equal(oldestAsOf([{}, { asOf: undefined }]), null);
assert.equal(oldestAsOf([{ asOf: "2026-11-10T08:00:00.000Z" }, { asOf: "2026-11-02T08:00:00.000Z" }, {}]), "2026-11-02T08:00:00.000Z");
assert.equal(oldestAsOf([{ asOf: "not a date" }, { asOf: "2026-11-05T00:00:00.000Z" }]), "2026-11-05T00:00:00.000Z");
console.log("legal-qa ok");
