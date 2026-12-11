import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lectureStatus } from "../config/navigation.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("lectureStatus defaults to 'soon' in src/config/navigation.ts", () => {
  assert.equal(lectureStatus, "soon");
});

test("LectureBanner hero-strip supports both soon and booking states with exact lecture title", () => {
  const banner = read("src/components/LectureBanner.astro");
  assert.ok(banner.includes("על האספלט - מכירות שטח שבונות יחסים"), "uses exact lecture title");
  assert.ok(banner.includes('"בקרוב"'), "includes soon badge");
  assert.ok(banner.includes("עדכנו אותי"), "includes soon CTA");
  assert.ok(banner.includes("מה יהיה בהרצאה"), "includes secondary lecture link");
  assert.ok(banner.includes('"לחברות ולצוותי מכירות"'), "includes booking badge");
  assert.ok(banner.includes("לפרטים ולהזמנה"), "includes booking CTA");
});

test("ContactForm supports lecture-updates short waitlist mode", () => {
  const cf = read("src/components/ContactForm.astro");
  assert.ok(cf.includes("הרצאה – עדכון כשתהיה מוכנה"), "includes lecture-updates category label");
  assert.ok(cf.includes("company_or_role"), "includes optional company/role field");
  assert.ok(cf.includes("נשתמש בפרטים רק כדי לעדכן אותך על ההרצאה."), "includes privacy line under submit");
  assert.ok(cf.includes("תודה, נעדכן אותך כשההרצאה תהיה מוכנה."), "includes thank-you message");
});
