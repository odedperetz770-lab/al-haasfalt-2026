import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SERVICE_LABELS } from "./google-operations/service-labels.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir: string, acc: string[] = []): string[] {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "blog-posts" || ent.name === "node_modules") continue;
      walk(p, acc);
    } else if (/\.(astro|css)$/.test(ent.name) || (ent.name.endsWith(".ts") && !ent.name.endsWith(".test.ts"))) {
      acc.push(p);
    }
  }
  return acc;
}

const purpleRe = /#7c3aed|#8b5cf6|#a855f7|#9333ea|#6d28d9|#7e22ce|#c084fc|#ddd6fe|#e4d7f5|#d0bcf1|#653e9b|#41236d|#a479e2|violet-|purple-/i;

const scanRoots = [join(root, "pages"), join(root, "components"), join(root, "styles")];
for (const dir of scanRoots) {
  for (const file of walk(dir)) {
    const rel = file.slice(root.length + 1);
    const src = readFileSync(file, "utf8");
    assert(!purpleRe.test(src), `no purple leftovers in src/${rel}`);
  }
}

const privacy = readFileSync(join(root, "pages/privacy.astro"), "utf8");
assert(privacy.includes("מדיניות פרטיות באתר"), "privacy H1 is site-specific");
assert(privacy.includes("עודד פרץ"), "privacy names Oded");
assert(!/Welcome to our privacy/i.test(privacy), "no generic English privacy H1");
assert(!privacy.includes('eyebrow="שקיפות מלאה"'), "no generic transparency eyebrow");

const terms = readFileSync(join(root, "pages/terms.astro"), "utf8");
assert(terms.includes("תנאי שימוש באתר"), "terms H1 is site-specific");
assert(terms.includes("עודד פרץ"), "terms names Oded");
assert(!terms.includes('eyebrow="לפני שמתחילים"'), "no generic terms eyebrow");

const a11y = readFileSync(join(root, "pages/accessibility.astro"), "utf8");
assert(a11y.includes("הצהרת נגישות לאתר"), "accessibility H1 is site-specific");
assert(!a11y.includes('eyebrow="פתוח לכולם"'), "no generic a11y eyebrow");

const interview = readFileSync(join(root, "pages/services/interview-prep.astro"), "utf8");
assert(!interview.includes("assets/services/interview-prep.png"), "no AI HUD image on interview-prep");
assert(!interview.includes("כתיבת קורות חיים מקצועיים והכנה לראיונות"), "interview page must not mix CV headline");

const assessment = readFileSync(join(root, "pages/services/candidate-assessment.astro"), "utf8");
assert(!assessment.includes("assets/services/candidate-assessment.png"), "no AI HUD image on candidate-assessment");

const servicesIndex = readFileSync(join(root, "pages/services/index.astro"), "utf8");
assert(!servicesIndex.includes("database-products.png"), "no AI HUD image on services index");

const goready = readFileSync(join(root, "pages/goready.astro"), "utf8");
assert(!goready.includes("מנועי ניתוח מתקדמים"), "GoReady must not claim a generic advanced-engine stack");

const screening = readFileSync(join(root, "pages/services/candidate-screening.astro"), "utf8");
assert(!screening.includes("100,000"), "screening must not invent a 100k cost stat");

const timing = readFileSync(join(root, "pages/services/right-timing.astro"), "utf8");
assert(
  (timing.includes("לא הבטחה להצלחה") && timing.includes("תחזית עתידית") && timing.includes("אין התחייבות לתוצאה")) ||
    timing.includes("לא הבטחת דיוק") ||
    timing.includes("לא חיזוי ולא הבטחה לתוצאה") ||
    timing.includes("לא מדע ולא הבטחה"),
  "right-timing stays honest"
);
assert(!timing.includes("NASA"), "right-timing must not claim NASA");

const pages = walk(join(root, "pages")).concat(walk(join(root, "components")));
for (const file of pages) {
  const src = readFileSync(file, "utf8");
  assert(!/cursor:\s*none/.test(src), `no custom AI cursor hide in ${file}`);
  assert(!src.includes("<HeroOrb"), `HeroOrb must not mount (${file})`);
}

for (const label of SERVICE_LABELS) {
  const blob = `${label.color.backgroundColor}${label.color.textColor}`;
  assert(!purpleRe.test(blob), `Gmail label ${label.serviceType} must not use purple`);
}

console.log("anti-ai-look tests ok");
