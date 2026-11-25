import assert from "node:assert/strict";
import { checkSeniorCv } from "./senior-cv-check.ts";

const weak = checkSeniorCv("מנהל מכירות דינמי, שחקן צוות עם מוטיבציה גבוהה ויכולת עבודה תחת לחץ.");
assert.deepEqual(weak.buzzwords.map((b) => b.phrase).sort(), ["דינמי", "מוטיבציה גבוהה", "עבודה תחת לחץ", "שחקן צוות"].sort());
assert.ok(weak.signals.every((s) => !s.found), "no numbers, no signals");
assert.equal(weak.numbers, 0);

const strong = checkSeniorCv(
  "2019–2024 סמנכ״ל מכירות, אזור מרכז. ניהול צוות של 24 סוכנים ו-3 מנהלי אזור. מחזור שנתי 60 מיליון ₪, גידול של 18% בשנתיים. 12 לקוחות מפתח ברשתות שיווק.",
);
assert.equal(strong.buzzwords.length, 0);
assert.ok(strong.signals.every((s) => s.found), `all signals: ${strong.signals.filter((s) => !s.found).map((s) => s.id)}`);
assert.ok(strong.numbers >= 5, "years are not counted as numbers");

const en = checkSeniorCv("Results-driven team player. Team of 12 reps, revenue up 30%.");
assert.ok(en.buzzwords.some((b) => b.phrase === "מונע תוצאות") && en.buzzwords.some((b) => b.phrase === "שחקן צוות"));
assert.ok(en.signals.find((s) => s.id === "team")!.found);

assert.equal(checkSeniorCv("").words, 0);
console.log("senior-cv-check ok");
