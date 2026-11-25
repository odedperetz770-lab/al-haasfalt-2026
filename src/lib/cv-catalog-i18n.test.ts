import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CV_TEMPLATE_CATALOG } from "../data/cv-template-catalog.ts";

// Every design of the picker has an English and an Arabic version of its card texts.
const i18n = JSON.parse(readFileSync(new URL("../data/cv-catalog-i18n.json", import.meta.url), "utf8")) as Record<
  string,
  Record<"en" | "ar", Record<string, string>>
>;
const HEBREW = /[֐-׿]/;

for (const t of CV_TEMPLATE_CATALOG) {
  const e = i18n[t.id];
  assert.ok(e, `missing translations for ${t.id}`);
  for (const lang of ["en", "ar"] as const) {
    for (const key of ["tagline", "badge", "description", "bestFor"] as const) {
      const v = e[lang][key];
      assert.ok(v && v.trim(), `${t.id}.${lang}.${key} is empty`);
      assert.ok(!HEBREW.test(v), `${t.id}.${lang}.${key} still has Hebrew`);
    }
  }
  if (HEBREW.test(t.name)) {
    assert.ok(e.en.name && !HEBREW.test(e.en.name), `${t.id}: Hebrew name needs an English name`);
    assert.ok(e.ar.name && !HEBREW.test(e.ar.name), `${t.id}: Hebrew name needs an Arabic name`);
  }
}

// English entries must not contain Arabic and the other way around.
for (const [id, e] of Object.entries(i18n)) {
  for (const v of Object.values(e.en)) assert.ok(!/[؀-ۿ]/.test(v), `${id}: Arabic inside English text`);
  for (const [k, v] of Object.entries(e.ar)) if (k !== "name") assert.ok(/[؀-ۿ]/.test(v), `${id}.ar.${k} has no Arabic`);
}

console.log("cv-catalog-i18n ok");
