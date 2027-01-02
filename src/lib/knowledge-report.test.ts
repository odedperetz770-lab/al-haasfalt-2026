import { knowledgeAppendixHtml, knowledgeAppendixPlain } from "./knowledge-report.ts";
import { filterCareerKnowledgeSources } from "./knowledge-bases/packs.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const html = knowledgeAppendixHtml("goready");
assert(html.includes("על מה המסמך מבוסס"), "appendix heading");
assert(html.includes("overflow-wrap:anywhere"), "long source URLs must wrap, not widen the page on a phone");
assert(html.includes("לקריאה נוספת"), "unloaded sources are listed as further reading, not as used");
assert(knowledgeAppendixHtml("goready", ["פסק דין: ע\"א 1/20 — א נ' ב"]).includes("נבדק במסמך הזה"), "per-document grounding shown");
assert(html.includes("כל-זכות"), "pack source listed");
assert(!html.includes("נבו מנוי"), "must not claim Nevo subscription");

const match = knowledgeAppendixPlain("match");
assert(match.includes("אזור") && match.includes("ענף"), "match pack explains match in plain language");

const screening = knowledgeAppendixPlain("candidate-screening");
assert(screening.includes("wa.me") || screening.includes("הקלטה"), "screening pack mentions recording");

const cv = knowledgeAppendixHtml("cv-polish");
assert(cv.includes("ATS"), "cv pack lists ATS");
assert(!cv.includes("משפטי") && !knowledgeAppendixHtml("right-timing").includes("משפטי") && html.includes("לא ייעוץ משפטי"), "only legal documents speak of legal sources");
assert(cv.includes("קמפוס IL") || cv.includes("campus.gov.il"), "cv pack lists Campus IL CV course");
assert(cv.includes("3322"), "cv pack cites CBS occupation 3322");
assert(!cv.includes("נקודות מכירה"), "cv page must not list the sales-points database");

const careerFiltered = filterCareerKnowledgeSources("cv-polish", [
  { source_name: "מנוע ATS מקומי (מילות מפתח שטח / בכירים)" },
  { source_name: "מאגר 3,359 נקודות מכירה ורשתות בישראל (התאמת תחומי שטח)" },
  { source_name: "מאגר Cloudflare D1 (3,359 עסקים ב-local_businesses)" },
]);
assert(careerFiltered.length === 1 && careerFiltered[0].source_name.includes("ATS"), "cv widget must drop sales-points and D1");

const contract = knowledgeAppendixPlain("contract-generation");
assert(contract.includes("הודעה לעובד"), "contract pack cites notice-to-employee law");
assert(contract.includes("kolzchut.org.il"), "contract pack lists Kol-Zchut");

const goreadyPolice = knowledgeAppendixPlain("goready");
assert(goreadyPolice.includes("request-file-complaint") || goreadyPolice.includes("תלונה"), "goready pack lists police complaint channel");
assert(goreadyPolice.includes("traffic-accident-notice"), "goready pack lists accident notice, separate from complaint");

const driver = knowledgeAppendixPlain("driver-shield");
assert(driver.includes("traffic-accident-notice"), "driver shield distinguishes crash report from ticket appeal");
assert(driver.includes("בית דין לתעבורה") || driver.includes("מפנ"), "driver pack names who receives the filing");

const cvPlain = knowledgeAppendixPlain("cv-polish");
assert(cvPlain.includes("הכוונה") || cvPlain.includes("hachvana"), "cv pack lists MOD CV guide");

console.log("knowledge-report tests passed");
