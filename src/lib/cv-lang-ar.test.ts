import assert from "node:assert/strict";
import { formatCvDate, formatCvPhone, formatCvRange, isRtlLang } from "./cv-model.ts";
import { CV_TEMPLATE_IDS, renderCvHtml } from "./cv-templates.ts";
import { SAMPLE_CV, SAMPLE_CV_AR, SAMPLE_CV_EN } from "../data/cv-sample.ts";

assert.equal(isRtlLang("ar"), true);
assert.equal(isRtlLang("he"), true);
assert.equal(isRtlLang("en"), false);

assert.equal(formatCvDate("2021-03", "ar"), "مارس 2021");
assert.equal(formatCvDate(undefined, "ar"), "حتى الآن");
assert.equal(formatCvRange("2017-01", "2021-02", "ar"), "يناير 2017 – فبراير 2021");
assert.equal(formatCvPhone("+972501234567", "ar"), "050-1234567");

// Every design renders in all three languages, with the right direction and section labels.
for (const id of CV_TEMPLATE_IDS) {
  for (const [cv, dir, label] of [[SAMPLE_CV, "rtl", "ניסיון תעסוקתי"], [SAMPLE_CV_EN, "ltr", "Experience"], [SAMPLE_CV_AR, "rtl", "الخبرة العملية"]] as const) {
    for (const variant of ["designed", "ats"] as const) {
      const html = renderCvHtml(cv, { template: id, variant });
      assert.ok(html.includes(`dir="${dir}"`), `${id}/${cv.lang}/${variant} dir`);
      assert.ok(html.includes(`lang="${cv.lang}"`), `${id}/${cv.lang}/${variant} lang`);
      assert.ok(html.includes(label), `${id}/${cv.lang}/${variant} label`);
      assert.ok(html.includes(cv.service!.split(",")[0]), `${id}/${cv.lang}/${variant} military service`);
      assert.ok(html.includes(cv.extras![0].split(",")[0].replace("'", "'").slice(0, 8)), `${id}/${cv.lang}/${variant} extras`);
    }
  }
}
// Arabic text brings the Arabic font into the stack.
assert.ok(renderCvHtml(SAMPLE_CV_AR, { template: "classic" }).includes("Noto Sans Arabic"));
console.log("cv-lang-ar tests passed");
