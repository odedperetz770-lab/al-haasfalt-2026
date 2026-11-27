import assert from "node:assert/strict";
import { computeNatalPositions, computeTimingVerdict } from "./astrology-engine.ts";
import { aspectBetween, angularSeparation, computeTransitAspects, dmy, findNatalAspects } from "./natal-aspects.ts";
import { computeNatalChart, hebrewBirthDate } from "./natal-chart.ts";
import { prepareRightTimingAstro } from "./right-timing-astro.ts";
import { checkAstroOutput, extractDates, referencesComputedData, referencesWindowOrPair } from "./astro-output-check.ts";
import { analyzeRightTimingWithAi } from "./right-timing-ai-analysis.ts";
import { computeTimingReport, parseTimingAsk } from "./timing-report-view.ts";
import { findIsraeliCityById } from "./israel-cities-geo.ts";
import { longitude } from "./timing-ephemeris.ts";

const near = (a: number, b: number, tol: number, msg: string) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// 1. Known sky: 1 Jan 2000 12:00 UTC, Sun about 280.4 degrees, Moon about 223.3 degrees (Meeus / J2000).
const j2000 = computeNatalPositions(new Date("2000-01-01T12:00:00Z"));
near(j2000.planets!.find((p) => p.key === "sun")!.longitude!, 280.4, 0.2, "Sun at J2000+0.5d");
near(j2000.planets!.find((p) => p.key === "moon")!.longitude!, 223.3, 0.3, "Moon at J2000+0.5d");

// 2. Aspects by degree, with the orbs 8 (luminaries) and 6 (others).
assert.equal(angularSeparation(350, 10), 20);
assert.deepEqual(aspectBetween(10, 100.5, 6), { kind: "square", he: "ריבוע", orb: 0.5 });
assert.equal(aspectBetween(10, 70, 6)?.kind, "sextile");
assert.equal(aspectBetween(10, 130, 6)?.kind, "trine");
assert.equal(aspectBetween(10, 190, 6)?.kind, "opposition");
assert.equal(aspectBetween(10, 14, 6)?.kind, "conjunction");
assert.equal(aspectBetween(10, 77, 6), null, "7 degrees off a sextile is outside a 6 degree orb");
assert.equal(aspectBetween(10, 77, 8)?.kind, "sextile", "but inside the 8 degree orb of a luminary");
const pts = findNatalAspects([
  { key: "sun", nameHe: "שמש", longitude: 10, luminary: true },
  { key: "venus", nameHe: "ונוס", longitude: 77 },
  { key: "mars", nameHe: "מאדים", longitude: 190.5 },
  { key: "uranus", nameHe: "אורנוס", longitude: 100, outer: true },
  { key: "pluto", nameHe: "פלוטו", longitude: 160, outer: true },
]);
assert.ok(pts.some((a) => a.a === "sun" && a.b === "venus" && a.kind === "sextile"), "luminary orb 8 catches sun-venus sextile at 7");
assert.ok(!pts.some((a) => a.a === "uranus" && a.b === "pluto"), "outer-outer aspects are left out");

// 3. Hebrew date with the sunset rule. 1 Jan 2000 = 23 Tevet 5760 (civil day); after sunset it is already 24 Tevet.
const jer = findIsraeliCityById("jerusalem")!;
assert.ok(hebrewBirthDate({ dob: "2000-01-01", birthTime: "15:00", lat: jer.lat, lon: jer.lon }).formatted.startsWith("כ״ג בטבת"), "before sunset: כ״ג בטבת");
const after = hebrewBirthDate({ dob: "2000-01-01", birthTime: "19:30", lat: jer.lat, lon: jer.lon });
assert.ok(after.formatted.startsWith("כ״ד בטבת"), `after sunset: כ״ד בטבת, got ${after.formatted}`);
assert.equal(after.shifted, true);
assert.ok(after.sunsetLocal && after.sunsetLocal >= "16:30" && after.sunsetLocal <= "17:00", `Jerusalem sunset in January ~16:45: ${after.sunsetLocal}`);
assert.equal(hebrewBirthDate({ dob: "2000-01-01", birthTime: "", lat: jer.lat, lon: jer.lon }).shifted, false, "no time: civil date");

// 4. Natal chart with and without a birth time.
const tlv = findIsraeliCityById("tel-aviv")!;
const known = computeNatalChart({ dob: "1985-03-15", birthTime: "14:20", city: tlv });
assert.equal(known.houses.length, 12);
assert.ok(known.ascendant && known.midheaven, "ASC and MC with a time");
assert.ok(known.points.every((p) => p.house !== null), "every planet has a house");
assert.ok(known.points.find((p) => p.key === "moon")!.degree !== null, "Moon has a degree with a time");
const unknown = computeNatalChart({ dob: "1985-03-15", birthTime: "", city: tlv });
assert.equal(unknown.houses.length, 0);
assert.equal(unknown.ascendant, null);
assert.equal(unknown.midheaven, null);
assert.ok(unknown.points.every((p) => p.house === null), "no houses without a time");
const moonU = unknown.points.find((p) => p.key === "moon")!;
assert.equal(moonU.approximate, true);
assert.equal(moonU.degree, null, "Moon: sign only");
assert.ok(!unknown.aspects.some((a) => a.a === "moon" || a.b === "moon" || a.a === "asc" || a.b === "mc"), "no Moon / angle aspects without a time");
assert.ok(unknown.aspects.length > 0);
assert.equal(computeNatalChart({ dob: "1985-03-15", birthTime: "14:20", city: tlv }).aspects.length, known.aspects.length, "deterministic");

// 5. Transit aspects: exact dates. Mars conjunct a natal point placed where Mars will be on 10 Dec 2026 12:00 UTC.
const marsLon = longitude("Mars", new Date("2026-12-10T12:00:00Z"));
const tr = computeTransitAspects([{ key: "sun", nameHe: "שמש", longitude: marsLon, luminary: true }], new Date("2026-12-01T00:00:00Z"), new Date("2027-01-01T00:00:00Z"));
const hit = tr.find((a) => a.transit === "mars" && a.kind === "conjunction" && a.exactAt);
assert.ok(hit, "Mars conjunction found");
near(Date.parse(hit!.exactAt!), Date.parse("2026-12-10T12:00:00Z"), 3600_000, "exact moment within an hour");
// Sorted by date, and an aspect outside the window is not listed.
const times = tr.filter((a) => a.exactAt).map((a) => Date.parse(a.exactAt!));
assert.deepEqual(times, [...times].sort((a, b) => a - b));
assert.ok(times.every((t) => t >= Date.parse("2026-12-01T00:00:00Z") && t <= Date.parse("2027-01-01T00:00:00Z")));

// 6. Verdict from aspects and electional windows (never the Sun sign alone) + the computed block.
const now = new Date("2026-11-27T09:00:00Z");
const ask = parseTimingAsk({ targetAction: "sign_contract" }, now);
const sun = known.points.find((p) => p.key === "sun")!;
const report = JSON.parse(JSON.stringify(computeTimingReport(ask, "חתימה על חוזה עבודה חדש", ["טלה", "שור", "תאומים", "סרטן", "אריה", "בתולה", "מאזניים", "עקרב", "קשת", "גדי", "דלי", "דגים"].indexOf(sun.sign) * 30 + sun.degree!)));
const prep = prepareRightTimingAstro({ chart: known, timingReport: report, ask, now });
const verdict = computeTimingVerdict(sun.sign as never, { aspects: prep.transitAspects, windows: report.windows }) as typeof prep.verdict;
assert.equal(verdict.basis, "aspects");
assert.ok(verdict.windows.length >= 1 && verdict.windows.length <= 3, "1-3 windows");
assert.ok(verdict.windows.every((w) => w.reasons.some((r) => /מדויק ב-\d{2}\/\d{2}\/\d{4}|פעיל בתחילת הטווח/.test(r))), "every window cites a computed aspect with its date");
for (let i = 1; i < verdict.windows.length; i++) assert.ok(verdict.windows[i - 1].score >= verdict.windows[i].score, "best first");
assert.ok(["favorable", "neutral", "challenging"].includes(verdict.verdict));
const legacy = computeTimingVerdict("דגים");
assert.ok(!("basis" in legacy), "sign-only verdict still available when there is no aspect data");
const block = prep.computed.text;
assert.ok(block.startsWith("נתונים מחושבים — המקור היחיד לאסטרולוגיה"));
assert.ok(block.includes("בית 8") && block.includes("אופק (ASC)") && block.includes("היבטי מעבר"), "block has houses, angles and transit aspects");
assert.ok(prepareRightTimingAstro({ chart: unknown, timingReport: report, ask, now }).computed.text.includes("לא חושבו (שעת לידה לא ידועה)"), "unknown time: no houses in the block");

// 7. Output check against the block.
const firstWindow = dmy(prep.windows[0].start);
const goodAstro = `השמש שלך בדגים והירח בגדי. מרקורי בטריין לאופק במפה. החלון המומלץ הוא ב-${firstWindow}. אסטרולוגיה היא מסורת פרשנית.`;
assert.deepEqual(checkAstroOutput({ astrologicalAnalysis: goodAstro }, prep.computed, "").problems, []);
assert.ok(referencesComputedData(goodAstro, prep.computed));
const bad = (text: string, comp = prep.computed) => checkAstroOutput({ astrologicalAnalysis: text }, comp, "").problems;
assert.ok(bad("כדאי לחתום ב-05/05/2030").some((p) => p.includes("תאריך")), "invented date");
assert.ok(bad("מאדים בעקרב מזמין זהירות").some((p) => p.includes("מאדים בעקרב")), "planet in a sign the block does not give");
assert.deepEqual(bad("מאדים בשור נותן אנרגיה"), [], "planet in the sign the block gives");
assert.ok(bad("הירח בבית 13 תומך").some((p) => p.includes("13")), "invented house");
assert.deepEqual(bad("השמש בבית 8"), [], "house given by the block");
const unknownComp = prepareRightTimingAstro({ chart: unknown, timingReport: report, ask, now }).computed;
assert.ok(bad("השמש בבית 8", unknownComp).length > 0, "no houses when the time is unknown");
assert.ok(bad("האופק שלך באריה", unknownComp).length > 0, "no ASC when the time is unknown");
assert.deepEqual(bad("ההחלטה צודקת וצדק הוא ערך חשוב"), [], "the word justice is not the planet");
assert.deepEqual(checkAstroOutput({ astrologicalAnalysis: "המועד שלכם 03/04/2027" }, prep.computed, "המועד המחייב 03/04/2027").problems, [], "dates from the customer's own text are allowed");
assert.deepEqual(extractDates("ב-12/3/2027 וגם 5 באפריל ו-1.5 מעלות").sort(), ["12/3", "5/4"].sort());
assert.ok(!referencesComputedData("כדאי לחשוב על זה", prep.computed), "text without a computed reference");

// Ordinary Hebrew must pass the strict check (no astrological context).
for (const phrase of [
  "כפות המאזניים של ההחלטה מעט מוטות", "קשת של אפשרויות עומדת לפניך", "מחלת הסרטן אינה קשורה", "הוא אוכל דגים ושותה מים מהדלי", "שור הבר רץ",
  "משולש הכוח בארגון", "בצמידות לחוזה הקיים", "לקנות בית ראשון או בית שני", "השירות זמין 24/7", "ב-1/3 מהמקרים", "ב-3/4 מהמקרים זה עובד",
  "הפרויקט כולל 3/4 מהצוות",
]) assert.deepEqual(bad(phrase), [], `false positive: ${phrase}`);
assert.deepEqual(checkAstroOutput({ reasonedRecommendation: "בית שני, 24/7 וגם 5/5/2030 בתוכנית", firstStep: "עד 3/4" }, prep.computed, "").problems, [], "other fields: no date check");
// Real astrological context is still checked.
assert.deepEqual(bad("ירח בבית השביעי תומך"), [], "house 7 exists with a known time");
assert.ok(bad("מאדים בצמידות לשבתאי").every((p) => !p.includes("צמידות")), "conjunction exists in the block");
assert.ok(bad("שמש בבית 13").some((p) => p.includes("13")));
assert.ok(bad("מאדים בקשת").some((p) => p.includes("מאדים בקשת")), "planet in a sign still checked");
assert.ok(bad("השמש בבית השביעי", unknownComp).length > 0, "ordinal house without a time");
assert.ok(referencesWindowOrPair("מאדים בשור והחלטה", prep.computed), "planet+sign pair from the block");
assert.ok(referencesWindowOrPair(`המועד ${firstWindow}`, prep.computed), "window date");
assert.ok(!referencesWindowOrPair("אין כאן כלום", prep.computed));

// 8. AI call: one retry with a correction note, then a deterministic fallback (no AI prose kept).
type Call = { prompt: string };
let calls: Call[] = [];
let queue: object[] = [];
globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  calls.push({ prompt: JSON.stringify(body) });
  const next = queue.shift() ?? {};
  return new Response(JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(next) }] }), { status: 200 });
}) as typeof fetch;
const diag = (astro: string, rec: string) => ({
  changeReadinessIndex: 60, dilemmaSummary: "סיכום קצר של הדילמה", careerVerdict: "להתקדם בזהירות",
  optionsComparison: [{ option: "לחתום", pros: "מהירות", risks: "חשיפה", fit: "מתאים" }],
  reasonedRecommendation: rec, firstStep: "לבקש הבהרה בכתב", nowSuitable: "להכין", nextWindow: `החלון הקרוב הוא ${firstWindow}`,
  astrologicalAnalysis: astro, practicalRecommendation: "1. לבקש הבהרה", goReadyUpsellRecommended: false,
});
const aiArgs = {
  customerName: "דנה כהן", dilemmaContext: "חתימה על חוזה עבודה חדש. מהלך: חתימה", timingVerdict: verdict,
  computedAstro: prep.computed, deterministicAstroSummary: prep.deterministicSummary,
};
const env = { ANTHROPIC_API_KEY: "sk-test" };
const goodRec = `ההמלצה נשענת על החלון ב-${firstWindow}.`;

calls = []; queue = [diag(goodAstro, goodRec)];
let res = await analyzeRightTimingWithAi(env, aiArgs);
assert.equal(res.astroCheck, "ok");
assert.equal(calls.length, 1, "valid on the first try: one call");

calls = []; queue = [diag("מאדים בעקרב ו-05/05/2030", goodRec), diag(goodAstro, goodRec)];
res = await analyzeRightTimingWithAi(env, aiArgs);
assert.equal(res.astroCheck, "ok", "retry fixed it");
assert.equal(calls.length, 2);
assert.ok(calls[1].prompt.includes("תיקון נדרש") && calls[1].prompt.includes("5/5"), "the retry lists what was wrong");
assert.ok(calls[0].prompt.includes("אסור לציין מיקום כוכב, מזל, בית, היבט או תאריך שלא מופיעים בבלוק הנתונים המחושבים"));
assert.ok(calls[0].prompt.includes("כל המלצה חייבת להפנות לפחות לנתון מחושב אחד מהבלוק"));
assert.ok(calls[0].prompt.includes("נתונים מחושבים — המקור היחיד לאסטרולוגיה"));

calls = []; queue = [diag("מאדים בעקרב", goodRec), diag("ונוס בדגים ב-06/06/2031", goodRec)];
res = await analyzeRightTimingWithAi(env, aiArgs);
assert.equal(calls.length, 2, "exactly one retry");
assert.equal(res.astroCheck, "failed");
assert.equal(res.source, "rule-based", "no AI prose kept");
assert.equal(res.astrologicalAnalysis, prep.deterministicSummary, "astrology section = deterministic summary built from the block");

console.log("natal-chart ok");
