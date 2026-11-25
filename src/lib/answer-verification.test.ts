import assert from "node:assert/strict";
import { verifyAnswer } from "./answer-verification.ts";

const sources = [
  { n: 1, text: "סעיף 5: הנתבע רשאי להגיש כתב הגנה בתוך 30 ימים מיום המצאת כתב התביעה." },
  { n: 2, text: "האגרה היא 1% מסכום התביעה, ולא פחות מ-50 ₪. התקרה היא 39,900 ₪." },
];

// verified: every claim cites an existing source that contains one of its numbers
const v = verifyAnswer("יש להגיש כתב הגנה בתוך 30 ימים [1]. התקרה היא 39900 ₪ [2].", sources);
assert.equal(v.level, "verified", "all claims backed");
assert.equal(v.uncited, 0);
assert.deepEqual(v.badRefs, []);

// thousands separator in the source still matches
assert.equal(verifyAnswer("התקרה היא 39900 ₪ [2].", sources).level, "verified", "39,900 equals 39900");

// partial: one backed, one claim without citation
const p = verifyAnswer("יש להגיש כתב הגנה בתוך 30 ימים [1].\nהאגרה היא 50 ₪.", sources);
assert.equal(p.level, "partial", "one claim has no citation");
assert.equal(p.uncited, 1);

// partial: cited, but the number is not in that source
const wrongNum = verifyAnswer("יש להגיש כתב הגנה בתוך 45 ימים [1]. התקרה היא 39900 ₪ [2].", sources);
assert.equal(wrongNum.level, "partial", "number missing from cited source");
assert.equal(wrongNum.uncited, 1);

// unverified: claims and no citations at all
const u = verifyAnswer("יש להגיש כתב הגנה בתוך 30 ימים. האגרה היא 50 ₪.", sources);
assert.equal(u.level, "unverified", "no citations");
assert.equal(u.uncited, 2);

// unverified: the only citation points to a source without the number
assert.equal(verifyAnswer("יש להגיש כתב הגנה בתוך 30 ימים [2].", sources).level, "unverified", "wrong source");

// bad ref: points to no source, so never verified
const bad = verifyAnswer("יש להגיש כתב הגנה בתוך 30 ימים [1]. האגרה היא 50 ₪ [7].", sources);
assert.deepEqual(bad.badRefs, [7]);
assert.equal(bad.level, "partial", "one backed, one bad ref");
const onlyBad = verifyAnswer("האגרה היא 50 ₪ [9].", sources);
assert.deepEqual(onlyBad.badRefs, [9]);
assert.equal(onlyBad.level, "unverified");
// a bad ref on a non-claim sentence still downgrades a verified answer
assert.equal(verifyAnswer("מומלץ לשמור ראיות [4]. יש להגיש כתב הגנה בתוך 30 ימים [1].", sources).level, "partial");

// no claim sentences: general text is partial, not verified
const g = verifyAnswer("כדאי לנסות קודם לפתור את העניין בשיחה, ולשמור ראיות.", sources);
assert.equal(g.level, "partial", "no claims");
assert.equal(g.uncited, 0);
assert.deepEqual(g.badRefs, []);
assert.equal(verifyAnswer("", sources).level, "partial", "empty answer");

// citation digits alone do not make a sentence a claim
assert.equal(verifyAnswer("כדאי לשמור ראיות [1].", sources).level, "partial");

// multiple refs in one bracket, and a section number after "סעיף"
assert.equal(verifyAnswer("לפי סעיף 5 [1, 2].", sources).level, "verified", "[1, 2] form");
