import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import arJson from "./ar.json";
import { AR, applyNodes, asDocLang, buildAr, isolateFlat, isolateSegments, lookup, norm, planText, restoreNodes, t, type Swapped } from "./index.ts";
import { formLabelDict } from "./doc-forms.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dict = arJson as Record<string, string>;
const ARABIC = /[؀-ۿ]/;
const HEBREW = /[֐-׿]/;

// Every value is Arabic script (not a copy of the Hebrew), and every key is Hebrew.
{
  const entries = Object.entries(dict);
  assert.ok(entries.length > 400, `ar.json has ${entries.length} entries`);
  for (const [he, ar] of entries) {
    assert.ok(ARABIC.test(ar), `no Arabic letters in the value of "${he}"`);
    assert.ok(HEBREW.test(he), `no Hebrew letters in the key "${he}"`);
    assert.equal(he, norm(he), `key not normalised: "${he}"`);
    assert.ok(ar === ar.trim() && !/\s{2,}/.test(ar), `loose whitespace in the value of "${he}"`);
  }
}

// Appendix A of the X3 command, word for word.
{
  const appendixA: Record<string, string> = {
    "פרטי התביעה": "تفاصيل الدعوى",
    "שם מלא": "الاسم الكامل",
    "טלפון נייד": "رقم الهاتف المحمول",
    "אימייל לקבלת הטיוטה": "البريد الإلكتروني لاستلام المسودة",
    "העיר שלכם": "مدينتك",
    "סכום התביעה המבוקש (₪)": "مبلغ المطالبة المطلوب (₪)",
    "שם הצד שכנגד (הנתבע)": "اسم الطرف المقابل (المدعى عليه)",
  };
  for (const [he, ar] of Object.entries(appendixA)) {
    assert.equal(dict[he], ar, he);
    assert.equal(AR[he], ar, he);
    // The required star keeps working on top of the exact entry.
    assert.equal(lookup(`${he} *`), `${ar} *`);
  }
}

// t(): he is the Hebrew, ar the Arabic (Hebrew when there is none), bi both.
{
  assert.equal(t("שם מלא", "he"), "שם מלא");
  assert.equal(t("שם מלא", "ar"), "الاسم الكامل");
  assert.equal(t("שם מלא", "bi"), "שם מלא / الاسم الكامل");
  assert.equal(t("  שם   מלא ", "bi"), "שם מלא / الاسم الكامل");
  assert.equal(t("טקסט שאין לו תרגום", "ar"), "טקסט שאין לו תרגום");
  assert.equal(t("טקסט שאין לו תרגום", "bi"), "טקסט שאין לו תרגום");
  assert.equal(t("שם מלא *", "ar"), "الاسم الكامل *");
  assert.equal(t("שם מלא *", "bi"), "שם מלא / الاسم الكامل *");
  assert.equal(asDocLang("ar"), "ar");
  assert.equal(asDocLang("bi"), "bi");
  assert.equal(asDocLang("en"), "he");
  assert.equal(asDocLang(undefined), "he");
}

// Emoji become icons at build time, so a key with a leading emoji also answers without it.
{
  const d = buildAr([{ "🚗 שלום": "مرحبا" }]);
  assert.equal(d["🚗 שלום"], "مرحبا");
  assert.equal(d["שלום"], "مرحبا");
  // ar.json wins over the extras.
  assert.equal(buildAr([{ "שם מלא": "غير هذا" }])["שם מלא"], "الاسم الكامل");
}

// Numbers, ₪, dates and Latin terms are isolated; nothing else is.
{
  const segs = isolateSegments("סכום 12,400 ₪ עד 3.11.2026 לפי NDA ו-P&L (A4).");
  assert.deepEqual(
    segs.filter((s) => s.iso).map((s) => s.text),
    ["12,400 ₪", "3.11.2026", "NDA", "P&L", "A4"],
  );
  assert.equal(segs.map((s) => s.text).join(""), "סכום 12,400 ₪ עד 3.11.2026 לפי NDA ו-P&L (A4).");
  assert.deepEqual(isolateSegments("בלי מספרים"), [{ text: "בלי מספרים", iso: false }]);
  assert.equal(isolateFlat("עד 39,900 ₪"), "עד ⁨39,900 ₪⁩");
}

// No missing key: every label / legend text in the target forms has an Arabic entry.
function templateOf(file: string): string {
  return readFileSync(join(root, file), "utf8")
    .replace(/^---[\s\S]*?\n---/, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "");
}
function labelTexts(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/<(label|legend)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    for (const part of m[2].split(/<[^>]*>/)) {
      const text = norm(part.replace(/\{[^}]*\}/g, "")).replace(/^[^\p{L}\p{N}]+/u, "").replace(/[^\p{L}\p{N}\p{P}₪]+$/u, "");
      if (HEBREW.test(text)) out.push(text);
    }
  }
  return out;
}
{
  const files = [
    "src/components/SmallClaimWizard.astro",
    "src/pages/services/small-claim-filing.astro",
    "src/pages/services/statement-of-defense.astro",
  ];
  for (const f of files) {
    const labels = labelTexts(templateOf(f));
    assert.ok(labels.length > 5, `${f}: found ${labels.length} labels`);
    // Legal facts (deadline, amount, section) stay Hebrew until verified in src/content/legal-facts.json.
    const legalFactStaysHebrew = new Set(["יש להגיש הגנה תוך 30 יום (פטור מאגרה)."]);
    const missing = labels.filter((l) => lookup(l, AR) === null && !legalFactStaysHebrew.has(l));
    assert.deepEqual(missing, [], `${f}: labels without an Arabic entry`);
    for (const l of legalFactStaysHebrew) assert.equal(lookup(l, AR), null, "legal fact must not be translated");
  }
}

// Wizard step names (data-wizard-step) of the pages whose forms are translated.
{
  for (const f of ["src/pages/services/statement-of-defense.astro", "src/pages/services/employer-claim.astro", "src/pages/services/driver-shield.astro", "src/pages/services/contract-construction.astro"]) {
    const names = [...templateOf(f).matchAll(/data-wizard-step="([^"]+)"/g)].map((m) => m[1]);
    const missing = names.filter((n) => lookup(n, AR) === null);
    assert.deepEqual(missing, [], `${f}: step names without an Arabic entry`);
  }
}

// Every agreement and letter field label and option has an Arabic text (from the existing maps).
{
  const missing: string[] = [];
  const d = formLabelDict(undefined, undefined, missing);
  assert.deepEqual(missing, [], "agreement / letter labels without an Arabic text");
  assert.ok(Object.keys(d).length > 80);
  for (const [he, ar] of Object.entries(d)) assert.ok(ARABIC.test(ar), he);
  // Merged with ar.json, the form dictionary answers for a known field.
  const merged = buildAr([d]);
  assert.equal(lookup("תאריך חתימת החוזה", merged), "تاريخ توقيع العقد");
  assert.equal(lookup("צ׳ק ביטחון", merged), "شيك ضمان");
  // One kind only.
  const nda = formLabelDict("nda");
  assert.equal(nda["מטרת ההתקשרות"], "غرض التعاقد");
  assert.ok(!("תאריך תחילת תקופת השכירות" in nda));
}

// The swap: he -> ar -> bi -> he restores every node exactly (fake nodes, no DOM).
{
  const originals = ["  שם מלא *\n", "טלפון נייד", "סכום התביעה המבוקש (₪)", "טקסט שאין לו תרגום", "", "A4 123"];
  const nodes = originals.map((v) => ({ nodeValue: v as string | null }));
  const store: Swapped<(typeof nodes)[number]>[] = [];
  const values = () => nodes.map((n) => n.nodeValue);

  // he changes nothing.
  assert.equal(applyNodes(nodes, "he", store), 0);
  assert.deepEqual(values(), originals);

  // ar
  assert.equal(applyNodes(nodes, "ar", store), 3);
  assert.deepEqual(values(), ["  الاسم الكامل *\n", "رقم الهاتف المحمول", "مبلغ المطالبة المطلوب (₪)", "טקסט שאין לו תרגום", "", "A4 123"]);

  // back to he, then bi: the Hebrew is always read from the original, never from a translation.
  assert.equal(restoreNodes(store), 3);
  assert.deepEqual(values(), originals);
  assert.equal(store.length, 0);
  assert.equal(applyNodes(nodes, "bi", store), 3);
  assert.deepEqual(values(), [
    "  שם מלא / الاسم الكامل *\n",
    "טלפון נייד / رقم الهاتف المحمول",
    "סכום התביעה המבוקש (₪) / مبلغ المطالبة المطلوب (₪)",
    "טקסט שאין לו תרגום",
    "",
    "A4 123",
  ]);

  // bi -> ar without going through he, then back to he.
  restoreNodes(store);
  applyNodes(nodes, "ar", store);
  restoreNodes(store);
  assert.deepEqual(values(), originals);

  // A second apply without restore does not double-translate: the result is no longer a key.
  applyNodes(nodes, "ar", store);
  const before = values();
  assert.equal(applyNodes(nodes, "ar", []), 0);
  assert.deepEqual(values(), before);
  restoreNodes(store);
  assert.deepEqual(values(), originals);
}

// planText keeps the whitespace around the text and gives the pieces the DOM layer needs.
{
  const p = planText("  יום\n", "bi")!;
  assert.deepEqual([p.lead, p.trail, p.he, p.ar, p.flat], ["  ", "\n", "יום", "اليوم", "יום / اليوم"]);
  assert.equal(planText("יום", "he"), null);
  assert.equal(planText("אין תרגום", "ar"), null);
}

console.log("i18n tests passed");
