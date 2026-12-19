import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lectureStatus } from "../config/navigation.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("lectureStatus is 'booking' (Oded, 20.12.2026: the lecture is open for booking)", () => {
  assert.equal(lectureStatus, "booking");
});

test("LectureBanner hero-strip supports both soon and booking states with exact lecture title", () => {
  const banner = read("src/components/LectureBanner.astro");
  assert.ok(banner.includes("על האספלט - מכירות שטח שבונות יחסים"), "uses exact lecture title");
  assert.ok(!banner.includes("בקרוב"), "no 'soon' badge (Oded, 18.12.2026)");
  assert.ok(banner.includes("עדכנו אותי"), "includes soon CTA");
  assert.ok(banner.includes("מה יהיה בהרצאה"), "includes secondary lecture link");
  assert.ok(banner.includes("לחברות ולצוותי מכירות"), "includes booking badge");
  assert.ok(banner.includes("לפרטים ולהזמנה"), "includes booking CTA");
});

test("ContactForm supports lecture-updates short waitlist mode", () => {
  const cf = read("src/components/ContactForm.astro");
  assert.ok(cf.includes("הרצאה – עדכון כשתהיה מוכנה"), "includes lecture-updates category label");
  assert.ok(cf.includes("company_or_role"), "includes optional company/role field");
  assert.ok(cf.includes("נשתמש בפרטים רק כדי לעדכן אותך על ההרצאה."), "includes privacy line under submit");
  assert.ok(cf.includes("תודה, נעדכן אותך כשההרצאה תהיה מוכנה."), "includes thank-you message");
});

test("lectures page copy (Item 31) is centralized in lecture-copy.ts and obeys soon-mode guards", () => {
  const copyFile = read("src/content/lecture-copy.ts");
  const pageFile = read("src/pages/services/lectures.astro");
  assert.ok(copyFile.includes("הלקוח לא קונה ממי שזול. הוא קונה ממי שסומכים עליו."));
  assert.ok(copyFile.includes("רוב הרצאות המכירות מלמדות איך לסגור. זאת מלמדת למה קונים."));
  assert.ok(copyFile.includes("עם מה הצוות יוצא מהחדר"));
  assert.ok(copyFile.includes("תודה. נעדכן אתכם כשההרצאה תהיה מוכנה."));
  assert.ok(!pageFile.includes("wa.me"), "no wa.me in lectures page source");
  assert.ok(!/mailto:|tel:/.test(pageFile), "no direct mailto/tel in lectures page source");
  assert.ok(!copyFile.includes("כמה זמן היא נמשכת"), "duration FAQ omitted because duration is not stated on site");
});
