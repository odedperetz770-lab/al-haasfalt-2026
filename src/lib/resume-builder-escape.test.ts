// The resume builder's live preview writes the visitor's job fields into
// innerHTML; every interpolated value must go through escapeHtml.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const page = readFileSync(join(root, "src/pages/tools/resume-builder.astro"), "utf8");

const fnMatch = page.match(/function escapeHtml\(value: string\): string \{([\s\S]*?)\n  \}/);
assert(fnMatch, "escapeHtml helper exists");
// Evaluate the helper body to prove it actually neutralizes markup.
const escapeHtml = new Function("value", fnMatch![1]) as (v: string) => string;
const out = escapeHtml(`<img src=x onerror="alert(1)">&'`);
assert(!out.includes("<") && !out.includes(">") && !out.includes('"') && !out.includes("'"), `escaped: ${out}`);
assert(out.includes("&amp;"), "ampersand escaped");

let checked = 0;
for (const m of page.matchAll(/\.innerHTML\s*=\s*`([\s\S]*?)`/g)) {
  for (const expr of m[1].matchAll(/\$\{([^}]*)\}/g)) {
    checked++;
    assert(/^\s*escapeHtml\(/.test(expr[1]), `unescaped interpolation in innerHTML: \${${expr[1]}}`);
  }
}
assert(checked >= 4, `expected the job preview interpolations to be checked, got ${checked}`);

// The rewrite-suggestion panel: the visitor's text only through textContent / value, the hint
// is a fixed element toggled with `hidden` (19.11.2026; it used to be an HTML string interpolated).
assert(/\[data-rb-orig\]'\)!\.textContent = orig;/.test(page), "original text set via textContent");
assert(/\[data-rb-edit\]'\)!\.value = suggestion;/.test(page), "suggestion set via value");
assert(/\[data-rb-metric-hint\]'\)!\.hidden = \/\\d\/\.test\(orig\);/.test(page), "metric hint toggled, not interpolated");
assert(!/metricHint/.test(page), "no HTML-string variable left for the hint");
console.log("resume-builder-escape.test.ts ok");
