import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkWording, hasDisclaimer } from "./wording-guard.ts";

// The rules catch what they should...
assert.ok(checkWording("אנחנו מבטיחים זכייה בתיק").length);
assert.ok(checkWording("100% הצלחה בבית המשפט").length);
assert.ok(checkWording("אנו עורכי דין מנוסים").length);
assert.ok(checkWording("כאן מקבלים ייעוץ משפטי מקצועי").length);
assert.ok(checkWording("מסמך מוכן להגשה לבית המשפט").length);
// ...and leave honest copy alone.
assert.deepEqual(checkWording("הכלי אינו ייעוץ משפטי. בחוב גדול כדאי להתייעץ עם עורך דין."), []);
assert.deepEqual(checkWording("לא נותנים ייעוץ משפטי"), []);
assert.ok(hasDisclaimer("הכלי אינו ייעוץ משפטי"));
assert.ok(hasDisclaimer("זה לא ייעוץ משפטי"));
assert.ok(!hasDisclaimer("ייעוץ משפטי מקצועי"));

// Every self-help legal / data tool: no banned wording, and a plain disclaimer on the page.
const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const TOOLS: Array<{ file: string; needsDisclaimer: boolean }> = [
  { file: "../components/DebtDemandTool.astro", needsDisclaimer: true },
  { file: "../components/EvidenceIndexTool.astro", needsDisclaimer: true },
  { file: "../components/HearingPrep.astro", needsDisclaimer: true },
  { file: "../pages/tools/debt-calculator.astro", needsDisclaimer: false },
  { file: "../pages/tools/evidence-index.astro", needsDisclaimer: false },
  { file: "./debt-calc.ts", needsDisclaimer: false },
  { file: "./hearing-prep.ts", needsDisclaimer: false },
  { file: "./company-registry.ts", needsDisclaimer: false },
  { file: "../scripts/new-client-form.ts", needsDisclaimer: false },
];
for (const t of TOOLS) {
  const src = read(t.file);
  assert.deepEqual(checkWording(src), [], `${t.file} wording`);
  if (t.needsDisclaimer) assert.ok(hasDisclaimer(src), `${t.file} says it is not legal advice`);
}
console.log("wording-guard ok");

// Site-wide sweep for the two phrases that present the site as a lawyer's substitute (the lawyer-less pitch
// and a "reasoned" legal draft). Pages, components and lib copy; the blog is editorial and checked by hand.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const SWEEP_RULES = new Set(["pitches replacing a lawyer", "claims a reasoned legal draft"]);
const SKIP = /(?:content|blog-posts|knowledge|packs|statutory|israeli-law|\.test\.|wording-guard|legal-disclaimer)/;
const srcRoot = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const walk = (dir: string, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (SKIP.test(p.split("\\").join("/"))) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(astro|ts)$/.test(name)) out.push(p);
  }
  return out;
};
for (const f of walk(srcRoot)) {
  const hits = checkWording(readFileSync(f, "utf8")).filter((i) => SWEEP_RULES.has(i.rule));
  assert.deepEqual(hits, [], `${f}: ${JSON.stringify(hits)}`);
}
console.log("wording sweep ok");
// The approved /ask/ sentence passes, but any other "בלי עורך דין" pitch is still caught.
assert.deepEqual(checkWording("בתביעה קטנה אפשר להתנהל בלי עורך דין."), []);
assert.equal(checkWording("מגישים תביעה בלי עורך דין, בקליק.")[0]?.rule, "pitches replacing a lawyer");
