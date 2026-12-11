// Small-claim opening screen (stage B): the sample claim is visible before the start button, and the
// "included / not included" block next to the price carries Oded's approved wording only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const hero = read("src/components/SmallClaimEntryHero.astro");

test("the sample claim and above-the-fold start button are both on the opening screen", () => {
  const sample = hero.indexOf('<DocSamplePreview id="small-claim-filing"');
  const startBtn = hero.indexOf("data-sc-entry-start>");
  assert.ok(sample > 0 && startBtn > 0);
  assert.match(read("src/pages/doc-preview/[id].html.ts"), /content: "דוגמה"/);
});

test("included / not included: exact approved wording, right after the price", () => {
  const block = hero.slice(hero.indexOf("data-sc-included"), hero.indexOf('class="doc-entry-grid"'));
  assert.ok(hero.indexOf("data-sc-included") > hero.indexOf("doc-entry-price"));
  assert.deepEqual(
    [...block.matchAll(/<d[td]>([^<]+)<\/d[td]>/g)].map((m) => m[1]),
    ["כלול", "מסמך תביעה מוכן להגשה, תצוגה מקדימה חינם", "לא כלול", "הגשה לבית המשפט (הלקוח מגיש בנט המשפט), ייעוץ משפטי"],
  );
});

test("no forbidden promises on the opening screen", () => {
  assert.doesNotMatch(hero, /נכתב ומוגש|מוגש עבורכם|נבדק על ידי עורכי|אחוזי הצלחה|\d\s*%\s*הצלחה/);
});

test("the shell shows the wizard's own step counter even when the page has several parts", () => {
  const shell = read("src/components/ServiceStartShell.astro");
  const ext = shell.indexOf("if (ext && ext.total > 1 && current === 0)");
  assert.ok(ext > 0 && ext < shell.indexOf("} else if (steps.length > 1) {"));
});

test("the sample page sizes the emoji glyphs the build injects (no page-wide warning triangle)", () => {
  assert.match(read("src/pages/doc-preview/[id].html.ts"), /\.emo-icon \{[^}]*width: 1\.1em/);
});

test("the sample watermark stays readable, also in the small thumbnail", () => {
  const alpha = Number(read("src/pages/doc-preview/[id].html.ts").match(/content: "דוגמה";[^}]*?rgba\(46, 33, 24, ([\d.]+)\)/)?.[1]);
  assert.ok(alpha >= 0.15 && alpha <= 0.25, `watermark opacity ${alpha}`);
});
