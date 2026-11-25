import { fixedAnswer, triage } from "./catalog-match.ts";
import { FIXED_CONFIG, matchCatalog, SITE_CATALOG, triageCatalog } from "./site-catalog.ts";
import { PRICES } from "../../config/prices.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const cases: Array<[string, string]> = [
  ["כמה עולים קורות חיים", "/services/cv/"],
  ["איך מקבלים את הקורות חיים?", "/services/cv/"],
  ["כמה עולה CV ואיך מקבלים?", "/services/cv/"],
  ["אני רוצה לדבר עם נציג", "/contact/"],
  ["יש אדם אמיתי שעונה?", "/contact/"],
  ["שילמתי ולא קיבלתי", "/contact/?category=support"],
  ["אני רוצה החזר", "/contact/?category=support"],
  ["יש תקלה באתר", "/contact/?category=support"],
  ["אני צריך עורך דין?", "/ask/"],
  ["צריך עו\"ד לתביעה קטנה", "/ask/"],
  ["האם מותר לפטר אותי בחופשת מחלה", "/ask/"],
  ["מה הזכות שלי לפיצויים?", "/ask/"],
];
for (const [text, url] of cases) {
  const f = fixedAnswer(text, FIXED_CONFIG);
  assert(f?.url === url, `"${text}" -> expected ${url}, got ${f?.url}`);
  const t = triage(text, null, SITE_CATALOG, FIXED_CONFIG);
  assert(t.kind === "match" && t.entry.url === url, `triage("${text}") should return the fixed answer`);
}

// Exact approved wording.
assert(fixedAnswer("כמה עולים קורות חיים", FIXED_CONFIG)?.why === `קורות חיים: ${PRICES.cv_polish} ₪. אחרי בדיקה ואישור נשלח אליך מייל עם קישור להורדת הקובץ (PDF ו-Word), עד 2 ימי עסקים.`, "cv wording follows the price");
assert(fixedAnswer("כמה עולים קורות חיים", { cvPriceIls: 12, lawyerRuleText: null })?.why?.includes("12 ₪"), "cv price is not hard-coded");
assert(!fixedAnswer("אני צריך עורך דין?", { cvPriceIls: 5, lawyerRuleText: null })?.why.includes("63"), "no section 63 when the fact is not verified");
assert(!!FIXED_CONFIG.lawyerRuleText && fixedAnswer("אני צריך עורך דין?", FIXED_CONFIG)!.why.includes("63(א)"), "section 63 shown while verified");
assert(fixedAnswer("נציג", FIXED_CONFIG)?.why === "אין מענה טלפוני. כותבים לנו בטופס יצירת קשר, והתשובה מגיעה במייל.", "rep wording");

// "paid and did not receive" never reaches the right-timing page.
assert(triageCatalog("שילמתי ולא קיבלתי").kind === "match", "payment text is a match");
const paid = triageCatalog("שילמתי ולא קיבלתי");
assert(paid.kind === "match" && paid.entry.url !== "/services/right-timing/", "payment text must not reach right-timing");

// Normal requests are not hijacked.
for (const text of ["קיבלתי דוח חניה מהעירייה", "אני צריך לשפר קורות חיים", "קיבלתי מכתב התראה מעורך דין", "הטכנאי לא הגיע בזמן", "הטיסה שלי בוטלה", "המוסך לא החזיר לי 4000 שקל", "שלום",
  "לא קיבלתי משכורת", "לא קיבלתי פיצויים", "החבילה לא הגיעה", "השליח לא הגיע", "החנות לא נותנת זיכוי", "אני רוצה החזר כספי מהחנות",
  "שירות לקוחות של בזק לא עונה", "איך לדבר עם המעסיק שלי"]) {
  assert(fixedAnswer(text, FIXED_CONFIG) === null, `"${text}" must not get a fixed answer`);
}
assert(matchCatalog("הטכנאי לא הגיע בזמן")?.category === "technician", "technician still routes through the catalog");

console.log("catalog-match tests passed");
