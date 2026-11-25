import assert from "node:assert/strict";
import { bulletListHtml, formToCvData, splitBulletLines } from "./cv-form-to-model.ts";
import { renderCvHtml } from "./cv-templates.ts";

// One item per line, whatever marker the visitor typed.
assert.deepEqual(splitBulletLines("גידול 18%\n- 12 לקוחות מפתח\n* פתיחת רשת\n• הטמעת CRM"), ["גידול 18%", "12 לקוחות מפתח", "פתיחת רשת", "הטמעת CRM"]);
assert.deepEqual(splitBulletLines("1. ראשון\r\n2) שני"), ["ראשון", "שני"]);
// Semicolons (Latin and Arabic) and bullet glyphs inside one line split too.
assert.deepEqual(splitBulletLines("a; b؛ c • d"), ["a", "b", "c", "d"]);
// Commas inside a sentence are NOT split, and neither are years or ranges.
assert.deepEqual(splitBulletLines("ניהול קו לקוחות, פתיחת נקודות, עמידה ביעד"), ["ניהול קו לקוחות, פתיחת נקודות, עמידה ביעד"]);
assert.deepEqual(splitBulletLines("2019 - 2021 סוכן שטח"), ["2019 - 2021 סוכן שטח"]);
assert.deepEqual(splitBulletLines("   \n\n  "), []);

// The work history of the form becomes separate highlights.
const cv = formToCvData(
  () => "",
  [{ workplace: "חברה", roleTitle: "סוכן", company: "", fromYear: "2020", toYear: "", industry: "", description: "", achievements: "הגדלת מחזור ב-20%\nפתיחת 15 לקוחות; שימור לקוחות" }],
  "general",
);
assert.deepEqual(cv.work[0].highlights, ["הגדלת מחזור ב-20%", "פתיחת 15 לקוחות", "שימור לקוחות"]);

// The renderer prints each highlight as its own <li> (never a paragraph).
const html = renderCvHtml(cv, { template: "classic", variant: "designed", fontCss: "" });
for (const h of cv.work[0].highlights) assert.ok(html.includes(`<li>${h}</li>`), `missing bullet: ${h}`);
const ats = renderCvHtml(cv, { template: "classic", variant: "ats", fontCss: "" });
assert.equal((ats.match(/<li>/g) ?? []).length >= 3, true);

// Live preview list (cv form): escaped, one <li> per achievement, nothing for empty input.
assert.equal(bulletListHtml("א\n- ב"), "<ul><li>א</li><li>ב</li></ul>");
assert.equal(bulletListHtml("<b>x</b>"), "<ul><li>&lt;b&gt;x&lt;/b&gt;</li></ul>");
assert.equal(bulletListHtml(""), "");
assert.equal(bulletListHtml("a", "pv-bullets"), '<ul class="pv-bullets"><li>a</li></ul>');

console.log("cv-bullets ok");
