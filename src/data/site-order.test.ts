import assert from "node:assert/strict";
import { cleanAnswers, clicheIn, cleanDomain, domainIdeas, dueNudge, fileProblem, nextStage, partCount, pulseOf, recommendStyles, tradeOf, refundablePulse, STAGES, type Stage } from "./site-order.ts";

// answers from the browser never pass through unchecked
const a = cleanAnswers({ what: " מספרה ", reach: "moon", goal: 7, feel: "x", photos: null, reviews: "yes", domain: "http://www.My-Shop.com/a", bizName: "א".repeat(200) });
assert.equal(a.what, "מספרה");
assert.equal(a.reach, "visit");
assert.equal(a.goal, "call");
assert.equal(a.reviews, false);
assert.equal(a.domain, "my-shop.com");
assert.equal(a.bizName.length, 60);
assert.deepEqual([cleanAnswers({ inbox: "a@b.co", whatsapp: "yes" }).inbox, cleanAnswers({ inbox: "<x>@b.co" }).inbox, cleanAnswers({ whatsapp: "maybe" }).whatsapp], ["a@b.co", "", ""]);
assert.deepEqual([a.search, a.access, a.logo], ["", [], ""]);
assert.deepEqual(cleanAnswers({ reach: "visit", access: ["ramp<", "toilet", "entrance"], logo: "no" }).access, ["entrance", "toilet"]);
assert.deepEqual(cleanAnswers({ reach: "area", access: ["toilet"] }).access, [], "asked only when customers come in");

for (const bad of ["a.co.il", "x", "-a.com", "a--b.com", "שלום.com", "a b.com", null, "evil.com.net"]) assert.equal(cleanDomain(bad), null, String(bad));
assert.deepEqual(domainIdeas("Moshe Cohen", ["haifa"]).slice(0, 3), ["moshecohen.com", "moshe-cohen.com", "moshecohen-haifa.com"]);
assert.deepEqual(domainIdeas("משה"), []);

// recommendation: the trade leads, the client's feeling wins, always two different ones
const rec = (what: string, feel = "") => recommendStyles({ what, special: "", feel, photos: "yes" }).map((r) => r.id);
assert.equal(rec("אני חשמלאי מוסמך")[0], "contractor");
assert.equal(rec("מספרה בחיפה, ספר גברים")[0], "barber");
assert.equal(rec("מרצה ומנחה")[0], "stage");
assert.equal(rec("נגרייה, מטבחים ורהיטים")[0], "wood");
assert.equal(rec("חנות פרחים ועציצים")[0], "flowers");
assert.equal(rec("אני חשמלאי", "fitness")[0], "fitness");
assert.equal(rec("אני חשמלאי", "fitness")[1], "contractor");
assert.deepEqual([tradeOf("קרמיקה ושיש"), tradeOf("חשמלאי"), tradeOf("א"), tradeOf("בלשנות"), tradeOf("سيراميك ورخام")], ["tiles", "contractor", null, null, "tiles"]);
assert.equal(cleanAnswers({ colors: "ירוק. כמו הלוגו" }).colors, "ירוק. כמו הלוגו");
assert.deepEqual([cleanAnswers({ letters: "קלאסי" }).letters, cleanAnswers({ letters: "x" }).letters], ["קלאסי", ""]);
for (const w of ["", "משהו מוזר לגמרי"]) assert.equal(new Set(rec(w)).size, 2);

// the whole road, and no shortcuts on it
let s: Stage = "pay1";
for (const e of ["paid", "materials_sent", "show", "notes", "show", "approve", "paid", "show", "approve", "paid", "live"] as const) {
  const n = nextStage(s, e);
  assert.ok(n, `${s} + ${e}`);
  s = n;
}
assert.equal(s, "live");
assert.equal(nextStage("sketch_review", "paid"), null, "no payment before the client approves");
assert.equal(nextStage("materials", "approve"), null);
assert.equal(nextStage("live", "stop"), null);
assert.deepEqual((Object.keys(STAGES) as Stage[]).filter((k) => pulseOf(k) !== null), ["pay1", "pay2", "pay3"]);

// stopping: open at every stage until the site is live; money back only while that stage's work has not begun
for (const k of Object.keys(STAGES) as Stage[]) assert.equal(nextStage(k, "stop"), k === "live" || k === "stopped" ? null : "stopped", k);
assert.deepEqual((Object.keys(STAGES) as Stage[]).filter((k) => refundablePulse(k, true) !== null), ["materials", "launch"]);
assert.equal(refundablePulse("full_work", false), 1);
assert.equal(refundablePulse("sketch_review", false), null);

const t0 = "2026-12-01T00:00:00.000Z";
const at = (d: number) => Date.parse(t0) + d * 86_400_000;
assert.equal(dueNudge(t0, 0, at(6)), null);
assert.equal(dueNudge(t0, 0, at(7)), "remind");
assert.equal(dueNudge(t0, 1, at(13)), null);
assert.equal(dueNudge(t0, 1, at(14)), "remind");
assert.equal(dueNudge(t0, 2, at(20)), null);
assert.equal(dueNudge(t0, 2, at(21)), "hold");
assert.equal(dueNudge(t0, 3, at(40)), null);

assert.deepEqual([clicheIn("שירות אישי ומקצועיות"), clicheIn("שירות אישי, 14 שנה באותו רחוב"), clicheIn("אני מצלם כל צינור לפני שסוגרים את הקיר")], ["שירות אישי", "", ""]);

const none = { image: 0, video: 0, doc: 0 };
assert.equal(fileProblem({ type: "image/jpeg", size: 10 }, none), null);
assert.match(fileProblem({ type: "image/svg+xml", size: 10 }, none)!, /לא נתמך/);
assert.match(fileProblem({ type: "image/jpeg", size: 26 * 1048576 }, none)!, /25MB/);
assert.match(fileProblem({ type: "video/mp4", size: 10 }, { ...none, video: 1 })!, /סרטון/);
assert.match(fileProblem({ type: "image/png", size: 10 }, { ...none, image: 40 })!, /40/);
assert.equal(partCount(1), 1);
assert.equal(partCount(8 * 1048576 + 1), 2);
console.log("ok");
