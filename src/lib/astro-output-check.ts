/**
 * Output validation for the AI reading of the "right timing" report. Precise on purpose: ordinary Hebrew
 * (כפות המאזניים, קשת של אפשרויות, בית ראשון, 24/7, 3/4) must pass, so a word counts as astrology only
 * next to astrological words.
 *
 * - astrologicalAnalysis (strict): signs only near a planet or an astrology word, houses only after a planet or with
 *   astrology context, dates that carry a year or a date-like prefix, aspects, planet-in-sign pairs, no ASC / MC / houses
 *   without a birth time. Everything must exist in the computed block.
 * - every field: planet-in-sign pairs and aspects between two named planets/points are checked against the block.
 *   Dates in other fields (customer's own dates, plan steps) are not checked.
 */
import type { ComputedAstro } from "./natal-chart";

const HEB = "\\u05D0-\\u05EA";
const PREFIX = "[בלהמוכש]{0,2}";

const SIGNS = ["טלה", "שור", "תאומים", "סרטן", "אריה", "בתולה", "מאזניים", "עקרב", "קשת", "גדי", "דלי", "דגים"];

const PLANETS: Array<{ key: string; names: string[] }> = [
  { key: "sun", names: ["שמש"] },
  { key: "moon", names: ["ירח"] },
  { key: "mercury", names: ["מרקורי", "כוכב חמה"] },
  { key: "venus", names: ["ונוס", "נוגה"] },
  { key: "mars", names: ["מאדים"] },
  { key: "jupiter", names: ["צדק"] },
  { key: "saturn", names: ["שבתאי"] },
  { key: "uranus", names: ["אורנוס"] },
  { key: "neptune", names: ["נפטון"] },
  { key: "pluto", names: ["פלוטו"] },
];

const PLANET_WORDS = new Set(["שמש", "ירח", "מרקורי", "ונוס", "נוגה", "מאדים", "צדק", "שבתאי", "אורנוס", "נפטון", "פלוטו"]);
/** Points that can be an aspect partner. */
const POINT_WORDS = new Set(["אופק", "ASC", "MC", "אמצע"]);
const CONTEXT_WORDS = new Set(["מזל", "אופק", "היבט", "מעבר", "בבית"]);

const ASPECT_WORDS: Array<{ kind: string; word: string }> = [
  { kind: "צמידות", word: "צמידות" },
  { kind: "סקסטיל", word: "סקסטיל" },
  { kind: "ריבוע", word: "ריבוע" },
  { kind: "טריין", word: "טריין" },
  { kind: "אופוזיציה", word: "אופוזיציה" },
];

const ORDINALS: Array<[string, number]> = [
  ["ראשון", 1], ["שני", 2], ["שלישי", 3], ["רביעי", 4], ["חמישי", 5], ["שישי", 6],
  ["שביעי", 7], ["שמיני", 8], ["תשיעי", 9], ["עשירי", 10], ["אחד-עשר", 11], ["שנים-עשר", 12],
];

const MONTHS: Record<string, number> = {
  ינואר: 1, פברואר: 2, מרץ: 3, מרס: 3, אפריל: 4, מאי: 5, יוני: 6, יולי: 7, אוגוסט: 8, ספטמבר: 9, אוקטובר: 10, נובמבר: 11, דצמבר: 12,
};

const wordRx = (w: string, prefix = PREFIX) => new RegExp(`(?<![${HEB}])${prefix}${w}(?![${HEB}])`);
const dm = (d: number, m: number) => `${d}/${m}`;

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------

/** Words with punctuation stripped (keeps ה-7 style numbers apart from their words). */
function tokens(text: string): string[] {
  return text.split(/[\s,.;:()"!?]+/).map((t) => t.replace(/^[-־'׳]+|[-־'׳]+$/g, "")).filter(Boolean);
}
/** The token itself and the token without 1-2 Hebrew prefix letters (ב, ל, ה, מ, ו, כ, ש). */
function forms(t: string): string[] {
  const out = [t];
  if (/^[בלהמוכש]/.test(t) && t.length > 2) out.push(t.slice(1));
  if (/^[בלהמוכש]{2}/.test(t) && t.length > 3) out.push(t.slice(2));
  return out;
}
const isIn = (t: string, set: Set<string>) => forms(t).some((f) => set.has(f));
const isPlanetAt = (tk: string[], i: number) => isIn(tk[i], PLANET_WORDS) || (forms(tk[i]).includes("חמה") && tk[i - 1] === "כוכב");
const isPointAt = (tk: string[], i: number) => isIn(tk[i], POINT_WORDS) || /^(?:ASC|MC)$/.test(tk[i]);
const signAt = (tk: string[], i: number): string | null => SIGNS.find((s) => forms(tk[i]).includes(s)) ?? null;

/** Astrological context within `reach` tokens of index i (a planet name or an astrology word). */
function astroContextNear(tk: string[], i: number, reach: number): boolean {
  for (let j = Math.max(0, i - reach); j <= Math.min(tk.length - 1, i + reach); j++) {
    if (j === i) continue;
    if (isPlanetAt(tk, j) || isIn(tk[j], CONTEXT_WORDS)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/** All valid "day/month" dates in a text, written dd/mm[/yyyy], dd.mm.yyyy or "12 באפריל" (loose: any valid day and month). */
export function extractDates(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?<![\d/.])(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?(?![\d/])/g)) {
    const d = Number(m[1]), mo = Number(m[2]);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) out.add(dm(d, mo));
  }
  for (const m of text.matchAll(/(?<![\d.])(\d{1,2})\.(\d{1,2})\.\d{2,4}(?![\d])/g)) {
    const d = Number(m[1]), mo = Number(m[2]);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) out.add(dm(d, mo));
  }
  for (const m of text.matchAll(new RegExp(`(?<![\\d/.])(\\d{1,2})\\s+(?:ב|ל|מ)?(${Object.keys(MONTHS).join("|")})(?![${HEB}])`, "g"))) {
    const d = Number(m[1]);
    if (d >= 1 && d <= 31) out.add(dm(d, MONTHS[m[2]]));
  }
  return [...out];
}

/**
 * Dates that are really dates: a 4-digit year, a month name, or dd/mm after a date-like prefix ("ב-", "ביום", "עד", "בתאריך")
 * and not followed by a quantity word. 24/7, 1/3 and 3/4 of the cases are therefore not dates.
 */
export function extractAttributedDates(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?<![\d/.])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/g)) {
    const d = Number(m[1]), mo = Number(m[2]);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) out.add(dm(d, mo));
  }
  for (const m of text.matchAll(/(?<![\d/.])(\d{1,2})\.(\d{1,2})\.(\d{4})(?![\d])/g)) {
    const d = Number(m[1]), mo = Number(m[2]);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) out.add(dm(d, mo));
  }
  for (const m of text.matchAll(/(?<![\d/.])(\d{1,2})\/(\d{1,2})(?![\d/])/g)) {
    const d = Number(m[1]), mo = Number(m[2]);
    if (!(d >= 1 && d <= 31 && mo >= 1 && mo <= 12)) continue;
    const before = text.slice(Math.max(0, m.index! - 12), m.index!);
    const after = text.slice(m.index! + m[0].length, m.index! + m[0].length + 12);
    const prefixed = /(?:תאריך|ביום|עד|מתאריך|החל מ|מ|ב|ל)[-־\s]*$/.test(before) && /(?:תאריך|ביום|עד|החל מ|[-־])\s*$/.test(before);
    const quantity = /^\s*(?:שעות|ימים|מ[־-]?[א-ת]|מן|בשבוע|ב[א-ת]|מהמקרים)/.test(after);
    if (prefixed && !quantity) out.add(dm(d, mo));
  }
  for (const m of text.matchAll(new RegExp(`(?<![\\d/.])(\\d{1,2})\\s+(?:ב|ל|מ)?(${Object.keys(MONTHS).join("|")})(?![${HEB}])`, "g"))) {
    const d = Number(m[1]);
    if (d >= 1 && d <= 31) out.add(dm(d, MONTHS[m[2]]));
  }
  return [...out];
}

export interface AstroCheckResult {
  ok: boolean;
  problems: string[];
}

function planetSignPairs(text: string): Array<{ planet: string; name: string; sign: string }> {
  const out: Array<{ planet: string; name: string; sign: string }> = [];
  for (const p of PLANETS) {
    for (const name of p.names) {
      for (const s of SIGNS) {
        const rx = new RegExp(`(?<![${HEB}])${PREFIX}${name}(?:\\s+(?:ה?נטאלי(?:ת)?|הנוכחי|במעבר|המקורב))?\\s+ב${s}(?![${HEB}])`);
        if (rx.test(text)) out.push({ planet: p.key, name, sign: s });
      }
    }
  }
  return out;
}

/** Aspect words that sit between/next to two planet or point names (within 4 tokens on each side). */
function aspectsBetweenPlanets(tk: string[]): string[] {
  const found: string[] = [];
  for (let i = 0; i < tk.length; i++) {
    const a = ASPECT_WORDS.find((w) => forms(tk[i]).includes(w.word));
    if (!a) continue;
    const named = (from: number, to: number) => {
      for (let j = Math.max(0, from); j <= Math.min(tk.length - 1, to); j++) if (isPlanetAt(tk, j) || isPointAt(tk, j)) return true;
      return false;
    };
    if (named(i - 4, i - 1) && named(i + 1, i + 4)) found.push(a.kind);
  }
  return found;
}

/**
 * Checks the fields of an AI diagnosis against the computed data.
 * The key "astrologicalAnalysis" gets the strict check; the other fields only the planet+sign and aspect checks.
 * `customerText` (the dilemma, the customer's name) may contain its own dates, signs and house phrases.
 */
export function checkAstroOutput(
  fields: Record<string, string | undefined>,
  computed: ComputedAstro,
  customerText = "",
): AstroCheckResult {
  const problems: string[] = [];
  const blockText = computed.text;
  const all = Object.values(fields).filter(Boolean).join("\n");
  const strictText = String(fields.astrologicalAnalysis ?? "");
  const customerTk = tokens(customerText);
  const customerSigns = new Set(customerTk.map((_, i) => signAt(customerTk, i)).filter(Boolean) as string[]);
  const blockTk = tokens(blockText);
  const blockSigns = new Set(blockTk.map((_, i) => signAt(blockTk, i)).filter(Boolean) as string[]);

  // Every field: planet placed in a sign must be a sign the block gives for that planet.
  for (const pr of planetSignPairs(all)) {
    if (!(computed.planetSigns[pr.planet] ?? []).includes(pr.sign)) problems.push(`מיקום שלא בנתונים המחושבים: ${pr.name} ב${pr.sign}`);
  }
  // Every field: an aspect between two named planets/points must be an aspect kind that the block contains.
  const blockHasKind = (kind: string) => wordRx(kind).test(blockText);
  for (const kind of new Set(aspectsBetweenPlanets(tokens(all)))) {
    if (!blockHasKind(kind)) problems.push(`היבט שלא בנתונים המחושבים: ${kind}`);
  }

  if (strictText) {
    const tk = tokens(strictText);

    // Dates attributed to the analysis must exist in the block (or be the customer's own).
    const allowedDates = new Set([...extractDates(blockText), ...extractDates(customerText)]);
    for (const d of extractAttributedDates(strictText)) if (!allowedDates.has(d)) problems.push(`תאריך שלא בנתונים המחושבים: ${d}`);

    // Signs only in astrological context.
    for (let i = 0; i < tk.length; i++) {
      const s = signAt(tk, i);
      if (!s || !astroContextNear(tk, i, 3)) continue;
      if (!blockSigns.has(s) && !customerSigns.has(s)) problems.push(`מזל שלא בנתונים המחושבים: ${s}`);
    }

    // Houses: "בית N" / "בבית ה-N" / "בית שביעי" after a planet (within 3 tokens) or with astrology context.
    const houseSet = new Set(computed.houses);
    const mentioned = new Set<number>();
    for (let i = 0; i < tk.length; i++) {
      if (!forms(tk[i]).includes("בית")) continue;
      const afterTok = tk[i + 1] ?? "";
      let n: number | null = null;
      const num = afterTok.match(/^(?:ה[-־]?)?(\d{1,2})$/);
      if (num) n = Number(num[1]);
      else {
        const ord = ORDINALS.find(([w]) => forms(afterTok).includes(w));
        if (ord) n = ord[1];
      }
      if (n === null) continue;
      let planetBefore = false;
      for (let j = Math.max(0, i - 3); j < i; j++) if (isPlanetAt(tk, j)) planetBefore = true;
      const prepositional = tk[i] !== "בית" && /^ב/.test(tk[i]);
      if (!(planetBefore || (prepositional && astroContextNear(tk, i, 4)))) continue;
      const phrase = `${tk[i]} ${afterTok}`;
      if (customerText.includes(phrase)) continue;
      mentioned.add(n);
    }
    for (const h of mentioned) if (!houseSet.has(h)) problems.push(computed.timeKnown ? `בית שלא בנתונים המחושבים: ${h}` : `בית ${h} אינו מחושב (שעת לידה לא ידועה)`);

    if (!computed.timeKnown && /מזל\s+עולה|אסנדנט|אופק\s+(?:שלך\s+)?ב(?:טלה|שור|תאומים|סרטן|אריה|בתולה|מאזניים|עקרב|קשת|גדי|דלי|דגים)|(?<![A-Za-z])ASC(?![A-Za-z])|אמצע\s+שמיים|(?<![A-Za-z])MC(?![A-Za-z])/.test(strictText)) {
      problems.push("אופק או אמצע שמיים אינם מחושבים (שעת לידה לא ידועה)");
    }
  }

  return { ok: problems.length === 0, problems: [...new Set(problems)] };
}

/** True when the text points at least once to the computed data: a date, a sign or an aspect from the block. */
export function referencesComputedData(text: string, computed: ComputedAstro): boolean {
  if (!text) return false;
  const blockDates = new Set(extractDates(computed.text));
  if (extractDates(text).some((d) => blockDates.has(d))) return true;
  const tk = tokens(text);
  const blockTk = tokens(computed.text);
  const blockSigns = new Set(blockTk.map((_, i) => signAt(blockTk, i)).filter(Boolean) as string[]);
  if (tk.some((_, i) => { const s = signAt(tk, i); return s !== null && blockSigns.has(s) && astroContextNear(tk, i, 3); })) return true;
  return aspectsBetweenPlanets(tk).some((k) => wordRx(k).test(computed.text));
}

/** Relaxed reference for the recommendation: any date from the block, or any planet+sign pair that the block gives. */
export function referencesWindowOrPair(text: string, computed: ComputedAstro): boolean {
  if (!text) return false;
  const blockDates = new Set(extractDates(computed.text));
  if (extractDates(text).some((d) => blockDates.has(d))) return true;
  return planetSignPairs(text).some((pr) => (computed.planetSigns[pr.planet] ?? []).includes(pr.sign));
}
