import { SITE_CATALOG, matchCatalog, triageCatalog, assistantCatalog, uncoveredSources } from "./site-catalog.ts";
import { visibleSources, isHiddenRoute } from "./service-sources.ts";
import { isPausedRoute } from "../next-steps.ts";
import { EVIDENCE_TRANSCRIPT_LIVE } from "../evidence-transcript.ts";
import { processConciergeRoute } from "./concierge-agent.ts";
import { MATCH_ENABLED, isMatchHref } from "../match-visibility.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const cases: Array<[string, string, ("legal" | "agent" | "employer")?]> = [
  ["קיבלתי דוח חניה מהעירייה", "driver_shield"],
  ["המוסך לא החזיר לי 4000 שקל", "small_claims"],
  ["תבעו אותי בתביעה קטנה", "statement_of_defense"],
  ["המעסיק לא שילם לי עמלות", "wages_labor"],
  ["אני צריך לשפר קורות חיים", "cv_polish", "agent"],
  ["אני מחפש עבודה חדשה כסוכן", "match_candidate", "agent"],
  ["מתי כדאי לי להתפטר", "right_timing", "agent"],
  ["אני מחפש סוכן שטח לצפון", "match_employer", "employer"],
  ["צריך חוזה לסוכן החדש", "employer_contract", "employer"],
  ["צריך הרצאה לצוות המכירות", "lectures", "employer"],
  ["אני צריך חוזה שכירות לדירה", "residential_lease"],
  ["רוצה לבדוק חוזה עבודה לפני חתימה", "contracts"],
  ["המשכיר לא מחזיר לי את הפיקדון", "deposit_recovery"],
  ["אני צריך חוזה לשכר דירה", "residential_lease"],
  ["צריך חוזה שכירות", "residential_lease"],
  ["אני משכיר דירה וצריך הסכם", "residential_lease"],
  ["בעל הבית לא מחזיר לי את הפיקדון", "deposit_recovery"],
  ["צריך חוזה עבודה", "contracts"],
  ["המעסיק לא שילם לי שכר", "wages_labor"],
  ["יש לי דיון בבית משפט ואני לחוץ", "goready"],
  // Stage 7: services that were added after the first catalog.
  ["הורידו לי את העמלות והרעת תנאים", "worsened_terms"],
  ["אני רוצה לבטל עסקה", "deal_cancellation"],
  ["הטיסה שלי בוטלה", "flight_compensation"],
  ["אני מקבל ספאם כל יום", "spam"],
  ["הטכנאי לא הגיע בזמן", "technician"],
  ["אני רוצה לכתוב מכתב התפטרות", "labor_letters"],
  ["קיבלתי מכתב התראה מעורך דין", "demand_letter_response"],
  ["אני רוצה בדיקת ATS", "ats_check", "agent"],
  ["בניית חוזה עבודה לשטח", "contract_construction"],
  ["אני צריך להכין חוזה עבודה", "employee_contract"],
  ["צריך זיכרון דברים לעסקה", "doc_mou"],
  ["צריך הסכם סודיות", "doc_nda"],
  ["צריך לשלוח דרישת חוב", "doc_demand"],
  ["צריך לזמן לשימוע לעובד", "doc_hearing", "employer"],
  ["צריך מכתב פיטורים", "doc_termination"],
  ["צריך הודעה על תנאי עבודה", "doc_conditions", "employer"],
  ["אני צריך הגהה לטקסט", "doc_proofread"],
  ["צריך מאמר לבלוג", "doc_article"],
  ["כמה עולה לבנות אתר תדמית לעסק", "business_website"],
];
for (const [text, expected, audience] of cases.filter(([, cat]) => MATCH_ENABLED || !cat.startsWith("match_"))) {
  const got = matchCatalog(text, audience)?.category;
  assert(got === expected, `"${text}" -> expected ${expected}, got ${got}`);
}

// Without AI keys the endpoint answers from the catalog: URL and explanation always match the category.
const r = await processConciergeRoute({ message: "אני מחפש סוכן שטח לצפון", audience: "employer" });
if (MATCH_ENABLED) assert(r.category === "match_employer" && r.target_service_route === "/services/match-employer/", "employer routed to MATCH employer");
else assert(!r.category.startsWith("match_") && !isMatchHref(r.target_service_route), "MATCH hidden: the assistant never routes to it");
if (MATCH_ENABLED) assert(r.audience === "employer" && r.why_he.length > 10, "audience + explanation returned");
const unknown = await processConciergeRoute({ message: "שלום", audience: "agent" });
assert(unknown.target_service_route === "/services/", "unknown agent question goes to the services page");

// Interview prep is paused: the catalog never offers it and the keyword match goes elsewhere.
assert(!SITE_CATALOG.some((e) => e.category === "interview_prep"), "paused interview prep is not in the catalog");
assert(matchCatalog("הכנה לראיון עבודה", "agent")?.category !== "interview_prep", "interview prep text does not route to the paused page");

// Every visible source (services, menu, live documents) has a catalog row.
assert(uncoveredSources().length === 0, `visible sources without a catalog row: ${uncoveredSources().join(", ")}`);
const urls = new Set(SITE_CATALOG.map((e) => e.url));
for (const src of visibleSources()) assert(urls.has(src.href), `source ${src.href} missing from the catalog`);

// No catalog URL is paused, MATCH, or hidden by a flag.
for (const e of SITE_CATALOG) {
  assert(!isPausedRoute(e.url), `paused route offered: ${e.url}`);
  assert(MATCH_ENABLED || !isMatchHref(e.url), `MATCH route offered: ${e.url}`);
  assert(!isHiddenRoute(e.url), `hidden route offered: ${e.url}`);
  assert(e.name && e.why && e.keywords.length > 0, `incomplete row: ${e.category}`);
}
assert(new Set(SITE_CATALOG.map((e) => e.category)).size === SITE_CATALOG.length, "categories are unique");

// The evidence transcript is never offered while its flag is off.
if (!EVIDENCE_TRANSCRIPT_LIVE) {
  assert(!SITE_CATALOG.some((e) => e.url.includes("evidence-transcript")), "transcript is hidden while the flag is off");
  assert(!matchCatalog("צריך תמלול של הקלטה")?.url.includes("evidence-transcript"), "transcript text does not route to the hidden page");
}

// Residential lease goes to the stage 4 product.
assert(matchCatalog("צריך חוזה שכירות")?.url === "/documents/agreements/lease/", "lease routes to /documents/agreements/lease/");

// Vague requests ask one question with 2-4 different options.
for (const [text, mustHave] of [
  ["צריך חוזה", ["contracts"]],
  ["צריך מכתב", ["demand_letter"]],
  ["תביעה", ["small_claims"]],
  ["צריך מסמך או חוזה", ["contracts", "documents"]],
] as Array<[string, string[]]>) {
  const t = triageCatalog(text);
  assert(t.kind === "clarify", `"${text}" should clarify, got ${t.kind}`);
  if (t.kind !== "clarify") continue;
  assert(t.options.length >= 2 && t.options.length <= 4, `"${text}" options: ${t.options.length}`);
  assert(new Set(t.options.map((o) => o.url)).size === t.options.length, `"${text}" options must be distinct URLs`);
  for (const c of mustHave) assert(t.options.some((o) => o.category === c), `"${text}" should offer ${c}`);
}
assert(triageCatalog("צריך חוזה", "employer").kind === "clarify" && (triageCatalog("צריך חוזה", "employer") as any).options[0].category === "employer_contract", "audience options come first");
assert(triageCatalog("אני צריך חוזה שכירות לדירה").kind === "match", "a specific request is not clarified");
assert(triageCatalog("שלום").kind === "none", "no match and no generic word: nothing");

// A tie between different URLs clarifies instead of guessing.
assert(matchCatalog("בדיקת קורות חיים")?.category === "ats_check", "the longer, more specific phrase wins");
const tie = triageCatalog("קורות חיים שעוברים סינון");
assert(tie.kind === "clarify" && tie.options.length === 2, "cv vs ATS check tie asks which one");

// Browser copy carries only what the widget needs and the same rows.
const browser = assistantCatalog();
assert(browser.length === SITE_CATALOG.length && Object.keys(browser[0]).sort().join() === "audience,category,keywords,name,url,why", "assistantCatalog shape");

// A clarify answer carries options and no contact details; the single route stays filled for old callers.
const vague = await processConciergeRoute({ message: "צריך חוזה" });
assert(vague.clarify && vague.clarify.options.length >= 2 && vague.clarify.options.length <= 4, "server returns clarify options without AI keys");
// Old callers (ask, appeal) ignore `clarify`: why_he stays a neutral sentence, never a question without options.
assert(vague.clarify!.question.length > 5 && vague.why_he !== vague.clarify!.question && vague.why_he.length > 10, "why_he stays neutral on clarify");
assert(vague.target_service_route === "/services/legal-tech/", "target route stays the audience default on clarify");
assert(vague.category === "clarify", "category is clarify");
assert(!/wa\.me|tel:|mailto:/.test(JSON.stringify(vague)), "no contact details in the response");
const specific = await processConciergeRoute({ message: "קיבלתי דוח חניה" });
assert(!specific.clarify && specific.category === "driver_shield", "a clear request has no clarify");

console.log("site-catalog tests passed");
