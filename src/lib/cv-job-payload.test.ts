import assert from "node:assert/strict";
import { mergeJobPayload, parsePayloadJson } from "./cv-job-payload.ts";

const stored: Record<string, any> = {
  documentLanguage: "ar",
  selfHelpAckAt: "2026-11-01",
  tosAcceptedAt: "2026-11-01",
  rawInput: { a: 1 },
  venue: "x",
  caseNumber: "123",
  opposingAttorney: "y",
  links: ["https://a.test"],
  transcriptText: "t",
  fileCategories: ["a"],
  aiJob: { kind: "small_claims", requirePaid: true, origin: "o", attempts: 2, startedAt: "2026-11-02T00:00:00Z" },
};
const keep = ["documentLanguage", "selfHelpAckAt", "tosAcceptedAt", "rawInput", "venue", "caseNumber", "opposingAttorney", "links", "transcriptText", "fileCategories"];

// success: stored keys survive, aiJob removed
const ok = mergeJobPayload(stored, { analysis: { ok: true } }, { done: true });
assert.equal(ok.aiJob, undefined);
assert.deepEqual(ok.analysis, { ok: true });
for (const k of keep) assert.deepEqual(ok[k], stored[k], `success keeps ${k}`);

// failure: attempts/startedAt come from the stored row, not from a stale snapshot
const fail = mergeJobPayload(stored, { aiJobFailed: "x", retryAiJob: stored.aiJob, aiJob: { ...stored.aiJob, attempts: 0, startedAt: undefined } }, { done: false });
assert.equal(fail.aiJob.attempts, 2);
assert.equal(fail.aiJob.startedAt, "2026-11-02T00:00:00Z");
assert.equal(fail.aiJobFailed, "x");
for (const k of keep) assert.deepEqual(fail[k], stored[k], `failure keeps ${k}`);

// failure without aiJob in the update keeps the stored job as is
assert.deepEqual(mergeJobPayload(stored, { translationError: "e" }, { done: false }).aiJob, stored.aiJob);

// inputs are not mutated
const copy = JSON.parse(JSON.stringify(stored));
mergeJobPayload(stored, { a: 1 }, { done: true });
assert.deepEqual(stored, copy);

assert.deepEqual(mergeJobPayload(null, { a: 1 }, { done: true }), { a: 1 });

assert.deepEqual(parsePayloadJson("not json"), {});
assert.deepEqual(parsePayloadJson("[1]"), {});
assert.deepEqual(parsePayloadJson('{"a":1}'), { a: 1 });
console.log("cv-job-payload ok");

// submit path: no stored aiJob, the update brings it
assert.deepEqual(mergeJobPayload({ a: 1 }, { aiJob: { kind: "x" } }, { done: false }), { a: 1, aiJob: { kind: "x" } });
// undefined never erases a stored key; remove does
assert.equal(mergeJobPayload({ a: 1, b: 2 }, { a: undefined }, { done: true, remove: ["b"] }).a, 1);
assert.equal("b" in mergeJobPayload({ a: 1, b: 2 }, {}, { done: true, remove: ["b"] }), false);

import { ARTICLE_IMAGE_MAX_ATTEMPTS, articleImageFailureStep, imageExtForMime, sniffImageMime, CV_POLISH_FINAL_FAILURE_EMAIL_TEXT, CV_CUSTOM_FAILURE_VIEW_TEXT } from "./cv-job-payload.ts";
assert.equal(ARTICLE_IMAGE_MAX_ATTEMPTS, 3);
assert.deepEqual(articleImageFailureStep(0), { attempts: 1, action: "retry" });
assert.deepEqual(articleImageFailureStep(1), { attempts: 2, action: "retry" });
assert.deepEqual(articleImageFailureStep(2), { attempts: 3, action: "deliver_without_image" });
assert.deepEqual(articleImageFailureStep(NaN), { attempts: 1, action: "retry" });
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
assert.equal(sniffImageMime(webp), "image/webp");
assert.equal(sniffImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), "image/png");
assert.equal(sniffImageMime(new Uint8Array([0xff, 0xd8, 0xff])), "image/jpeg");
assert.equal(imageExtForMime("image/webp"), "webp");
assert.equal(imageExtForMime("image/png"), "png");
assert.equal(imageExtForMime("image/jpeg"), "jpg");
assert.equal(CV_POLISH_FINAL_FAILURE_EMAIL_TEXT, "חלה תקלה בהפקת קורות החיים שלך. אנחנו מטפלים בזה ונחזור אליך עם הקובץ או עם החזר מלא.");
assert.equal(CV_CUSTOM_FAILURE_VIEW_TEXT, "חלה תקלה בהפקה. אנחנו מטפלים בזה ונחזור אליך.");
console.log("cv-job-payload extras ok");
