import { priceLabel } from "../config/prices.ts";
import { relatedServicesForPost, topicServiceCta } from "./internal-links.ts";
import { MATCH_ENABLED, isMatchHref } from "./match-visibility.ts";
import { INTERVIEW_PREP_LIVE } from "./interview-prep-availability.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const recruit = relatedServicesForPost(["גיוס סוכני שטח", "השמה של אנשי מכירות שטח"], "טעויות בגיוס");
assert(MATCH_ENABLED ? recruit.some((l) => l.href === "/services/match/") : !recruit.some((l) => isMatchHref(l.href)), "recruitment article links MATCH only while MATCH is on");
assert(recruit.length <= 3, "cap at 3 outbound service links");

const interview = relatedServicesForPost(["ראיון עבודה לסוכן שטח"], "הכנה לראיון");
// Interview prep links only while the service is on (src/lib/interview-prep-availability.ts).
assert(interview.some((l) => l.href === "/services/interview-prep/") === INTERVIEW_PREP_LIVE, "interview label → interview-prep only while it is on");
assert(interview.some((l) => l.href === "/tools/interview-questions/"), "interview label → questions tool");

const generic = relatedServicesForPost(["בלוג מכירות שטח", "עודד פרץ"], "טיפ כללי מהשטח");
assert(generic.length === 0, "generic blog labels should not force a service CTA");

for (const [labels, title] of [
  [["Built for the Field", "מכירות שטח", "ניהול", "שירות"], "\"אני אחזור אליך\""],
  [["בלוג מכירות שטח", "גיוס סוכני שטח", "ייעוץ חברות לאנשי מכירות שטח", "שחיקה של סוכני שטח"], "השחיקה והבדידות"],
  [["לקוחות", "מערכות יחסים עסקיות"], "הלקוח"],
] as [string[], string][]) {
  assert(relatedServicesForPost(labels, title).some((l) => l.href === "/services/lectures/"), `lecture CTA for labels ${labels.join(",")}`);
}

const cv = relatedServicesForPost([], "שדרוג קורות חיים לסוכן שטח");
assert(cv.some((l) => l.href === "/services/cv/"), "CV in title → /services/cv/ (not the redirecting cv-polish)");

const contractCta = topicServiceCta([], "לפני שחותמים על חוזה עבודה", true);
assert(contractCta?.href === "/services/before-you-sign/", "contract title → before-you-sign CTA");
assert(topicServiceCta([], "לפני שחותמים על חוזה עבודה")?.href !== "/services/before-you-sign/", "an article the blog lists does not link to a document service");
assert(contractCta?.anchor.includes(priceLabel("before_you_sign")), "contract CTA shows the before_you_sign price");

const matchCta = topicServiceCta(["גיוס סוכני שטח"], "חיפוש עבודה דיסקרטי");
assert(MATCH_ENABLED ? matchCta?.href === "/services/match/" : !isMatchHref(matchCta?.href), "recruitment → MATCH CTA only while MATCH is on");

const dbCta = topicServiceCta(["CRM"], "ניהול טריטוריה ונקודות מכירה");
assert(dbCta?.href === "/database/", "territory/CRM → database CTA");

console.log("internal-links tests ok");
