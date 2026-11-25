import { CAMPUS_IL_CV_COURSE, CAMPUS_IL_CV_COURSE_OPENEDX, CBS_OCCUPATION_CLASSIFICATION, CV_WRITING_BRIEF, MOD_CV_WRITING } from "./cv-writing.ts";
import { EMPLOYMENT_CONTRACT_BRIEF, KOL_ZCHUT_NOTICE_TO_EMPLOYEE, WIKISOURCE_MINIMUM_WAGE_LAW, WIKISOURCE_NOTICE_TO_EMPLOYEE_LAW } from "./employment-contract.ts";
import { GOV_POLICE_COMPLAINT_REQUEST, GOV_TRAFFIC_ACCIDENT_NOTICE, GOV_TRAFFIC_TICKET_APPEAL, POLICE_CHANNELS_BRIEF } from "./police-channels.ts";
import { ADVANCE_NOTICE_BRIEF, KOL_ZCHUT_ADVANCE_NOTICE, WIKISOURCE_ADVANCE_NOTICE_LAW } from "./advance-notice-law.ts";
import { LABOR_LAW_BENCHMARKS } from "./labor-law.ts";
import { EVIDENCE_STANDARDS_BENCHMARKS } from "./evidence-standards.ts";
import { SALES_TAXONOMY_BENCHMARKS } from "./sales-taxonomy.ts";
import { CIVIL_TORT_LAW_BRIEF, WIKISOURCE_LIMITATIONS_LAW, WIKISOURCE_TORTS_ORDINANCE } from "./civil-tort-law.ts";
import {
  COMMERCIAL_DISPUTES_BENCHMARKS,
  GOV_FILE_SMALL_CLAIM,
  GOV_STATEMENT_OF_DEFENSE_SMALL_CLAIMS,
  NET_HAMISHPAT_SMALL_CLAIMS,
  SMALL_CLAIMS_LAW_BRIEF,
  WIKISOURCE_CONSUMER_PROTECTION_LAW,
  WIKISOURCE_SALE_LAW,
  WIKISOURCE_SMALL_CLAIMS_PROCEDURE_REGULATIONS,
} from "./small-claims-law.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assert(CAMPUS_IL_CV_COURSE.includes("campus.gov.il"), "Campus IL course URL");
assert(CAMPUS_IL_CV_COURSE_OPENEDX.includes("courses.campus.gov.il"), "Campus IL Open edX URL");
assert(CV_WRITING_BRIEF.includes("יישור לימין"), "CV brief uses MOD RTL layout");
assert(CV_WRITING_BRIEF.includes("תבנית קו״ח אקדמית") || CV_WRITING_BRIEF.includes("אקדמית"), "CV brief rejects academic CV template");
assert(CBS_OCCUPATION_CLASSIFICATION.includes("cbs.gov.il"), "CBS occupations URL");
assert(MOD_CV_WRITING.includes("hachvana.mod.gov.il"), "MOD CV guidance URL");
assert(CV_WRITING_BRIEF.includes("3322"), "CV brief names CBS 3322");
assert(!CV_WRITING_BRIEF.includes("O*NET") || CV_WRITING_BRIEF.includes("אין O*NET"), "CV brief must not claim O*NET");

assert(KOL_ZCHUT_NOTICE_TO_EMPLOYEE.includes("kolzchut.org.il"), "notice page");
assert(WIKISOURCE_NOTICE_TO_EMPLOYEE_LAW.includes("wikisource.org"), "statute page");
assert(EMPLOYMENT_CONTRACT_BRIEF.includes("30 ימים"), "30-day notice duty");
assert(EMPLOYMENT_CONTRACT_BRIEF.includes("אינו יכול לגרוע"), "contract cannot waive statutory rights");
assert(WIKISOURCE_MINIMUM_WAGE_LAW.includes("wikisource.org"), "minimum wage law statute page");
assert(EMPLOYMENT_CONTRACT_BRIEF.includes("שכר מינימום"), "contract brief flags minimum wage floor");

assert(GOV_POLICE_COMPLAINT_REQUEST.includes("request-file-complaint"), "complaint request service");
assert(GOV_TRAFFIC_ACCIDENT_NOTICE.includes("traffic-accident-notice"), "accident notice service");
assert(GOV_TRAFFIC_TICKET_APPEAL.includes("appeal_traffic_report"), "ticket appeal service");
assert(POLICE_CHANNELS_BRIEF.includes("לא תלונה רשמית") || POLICE_CHANNELS_BRIEF.includes("אינו תלונה רשמית"), "online form is a request, not the complaint");
assert(POLICE_CHANNELS_BRIEF.includes("מוקד 100"), "emergency is 100");
assert(POLICE_CHANNELS_BRIEF.includes("מפנ״א"), "police fine goes to MFN\"A");
assert(POLICE_CHANNELS_BRIEF.includes("בית דין לתעבורה"), "2024/2026 administrative tribunal");
assert(POLICE_CHANNELS_BRIEF.includes("חניה עירוני"), "municipal parking is not the tribunal");
assert((GOV_POLICE_COMPLAINT_REQUEST as string) !== GOV_TRAFFIC_ACCIDENT_NOTICE, "complaint ≠ crash report");
assert((GOV_TRAFFIC_ACCIDENT_NOTICE as string) !== GOV_TRAFFIC_TICKET_APPEAL, "crash report ≠ ticket appeal");

assert(WIKISOURCE_ADVANCE_NOTICE_LAW.includes("wikisource.org"), "advance notice statute page");
assert(KOL_ZCHUT_ADVANCE_NOTICE.includes("kolzchut.org.il"), "advance notice explainer page");
assert((WIKISOURCE_ADVANCE_NOTICE_LAW as string) !== WIKISOURCE_NOTICE_TO_EMPLOYEE_LAW, "advance-notice law ≠ notice-of-terms law - different statutes");
assert(ADVANCE_NOTICE_BRIEF.includes("יום אחד לכל חודש עבודה"), "advance notice: first 6 months tenure band");
assert(ADVANCE_NOTICE_BRIEF.includes("חודש ימים"), "advance notice: full month after a year");
assert(ADVANCE_NOTICE_BRIEF.includes("לא ייעוץ משפטי"), "advance notice brief disclaims legal advice");

assert(LABOR_LAW_BENCHMARKS.wageProtectionLaw.section5.includes("סעיף 5"), "wage protection law is really section 5, not 24");
assert(LABOR_LAW_BENCHMARKS.nonCompeteLegalTest.checkPointCase.includes("164/99"), "Check Point case citation");
assert(EVIDENCE_STANDARDS_BENCHMARKS.admissibilityRules.length === 3, "evidence standards has its 3 rules");
assert(SALES_TAXONOMY_BENCHMARKS.categories.length === 16, "all 16 commercial categories present");

assert(WIKISOURCE_TORTS_ORDINANCE.includes("wikisource.org"), "torts ordinance statute page");
assert(WIKISOURCE_LIMITATIONS_LAW.includes("wikisource.org"), "limitations law statute page");
assert(CIVIL_TORT_LAW_BRIEF.includes("7 שנים"), "civil/tort brief states the 7-year general limitation period");
assert(CIVIL_TORT_LAW_BRIEF.includes("רשלנות"), "civil/tort brief covers negligence");

assert(WIKISOURCE_SMALL_CLAIMS_PROCEDURE_REGULATIONS.includes("wikisource.org"), "small claims procedure regulations page");
assert(WIKISOURCE_SALE_LAW.includes("wikisource.org"), "sale law statute page");
assert(WIKISOURCE_CONSUMER_PROTECTION_LAW.includes("wikisource.org"), "consumer protection law statute page");
assert(GOV_FILE_SMALL_CLAIM.includes("filing_a_small_claim"), "gov.il file-a-small-claim service");
assert(GOV_STATEMENT_OF_DEFENSE_SMALL_CLAIMS.includes("statement_of_defense_in_small_claims"), "gov.il statement-of-defense service");
assert(NET_HAMISHPAT_SMALL_CLAIMS.includes("court.gov.il"), "Net HaMishpat small claims page");
assert(SMALL_CLAIMS_LAW_BRIEF.defendantDeadlineDays === 30, "defendant has 30 days to file a statement of defense (Rule 4(b))");
assert(SMALL_CLAIMS_LAW_BRIEF.localJurisdiction.includes("מקום מגורי הנתבע"), "local jurisdiction keys off the defendant's residence/business");
assert(COMMERCIAL_DISPUTES_BENCHMARKS.consumerProtection.distanceSellingCancel.includes("14 יום"), "consumer cancellation period 14 days");
assert(COMMERCIAL_DISPUTES_BENCHMARKS.commercialEvidenceChecklist.length >= 6, "checklist has core commercial evidence types");

console.log("research-packs tests passed");
