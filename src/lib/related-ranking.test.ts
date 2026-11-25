import assert from "node:assert/strict";
import { buildIndex, relatedFor, relatedForTopic, tokenize, specificLabels } from "./related-ranking.ts";

const doc = (id: string, title: string, body: string, labels: string[] = [], date = "2026-01-01", related: string[] = []) => ({ id, title, body, labels, date, related });
const docs = [
  doc("a", "גיוס סוכני שטח: איך בוחרים נכון", "גיוס סוכנים מצריך ראיון עבודה מעמיק ובדיקת התאמה לגיוס", ["מכירות שטח", "גיוס"]),
  doc("b", "ראיון עבודה לסוכן שטח", "בראיון העבודה בודקים התאמה לגיוס ולתפקיד", ["מכירות שטח", "גיוס"], "2026-02-01"),
  doc("c", "התנגדויות במכירה", "התנגדות של לקוח היא הזדמנות להקשיב ללקוח", ["מכירות שטח"]),
  doc("d", "תביעה קטנה נגד חברה", "כתב תביעה בבית משפט לתביעות קטנות", ["מכירות שטח"], "2026-03-01", ["c"]),
  doc("e", "עוד על גיוס", "גיוס ראיון התאמה", ["מכירות שטח"], "2026-01-01"),
];
const index = buildIndex(docs);

assert.deepEqual(specificLabels(["מכירות שטח", "עודד פרץ", "גיוס"]), ["גיוס"], "generic labels never count");
assert.ok(tokenize("והגיוס של הסוכנים").includes("גיוס"), "common Hebrew prefixes are peeled");

const forA = relatedFor(index, "a").map((h) => h.id);
assert.ok(!forA.includes("a"), "never the article itself");
assert.ok(forA[0] === "b" || forA[0] === "e", "the closest topic comes first");
assert.ok(!forA.includes("d"), "an unrelated article is not filled in");
assert.equal(new Set(forA).size, forA.length, "no duplicates");

assert.deepEqual(relatedFor(index, "d").map((h) => h.id).slice(0, 1), ["c"], "manual related always comes first");
assert.equal(relatedFor(index, "d")[0].reason, "manual");

assert.ok(relatedForTopic(index, ["תביעות קטנות"]).some((h) => h.id === "d"), "topic search for service pages");
assert.equal(relatedForTopic(index, ["אסטרולוגיה"]).length, 0, "no match → empty, the section hides");
// A shared topic breaks a tie between equally similar texts, but never creates a match on its own.
const t = buildIndex([
  { id: "q", title: "מעגל סוכנים", body: "שיחה בקבוצה של סוכנים", labels: [], date: "2026-01-01", topics: ["מעגלי סוכנים"] },
  { id: "x", title: "מעגל סוכנים", body: "שיחה בקבוצה של סוכנים", labels: [], date: "2026-02-01", topics: ["ניהול סוכנים"] },
  { id: "y", title: "מעגל סוכנים", body: "שיחה בקבוצה של סוכנים", labels: [], date: "2026-01-01", topics: ["מעגלי סוכנים"] },
  { id: "z", title: "גבייה מלקוח", body: "חוב פתוח וחשבונית", labels: [], date: "2026-01-01", topics: ["מעגלי סוכנים"] },
]);
const forQ = relatedFor(t, "q").map((h) => h.id);
assert.equal(forQ[0], "y", "shared topic wins the tie over a newer article");
assert.ok(!forQ.includes("z"), "a topic alone, with no text support, is not a match");
console.log("related-ranking ok");
