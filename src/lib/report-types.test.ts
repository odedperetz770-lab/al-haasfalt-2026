import { REPORT_TYPES, getReportType } from "./report-types.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. police config exists and has valid structure
const police = getReportType("police");
assert(police.id === "police", "police report id matches");
assert(police.name === "דוח משטרה", "police name matches");
assert(police.categories.length === 4, "police has 4 categories");
assert(police.timelineSteps.length === 3, "police has 3 timeline steps");
assert(police.faqs.length === 3, "police has 3 faqs");
assert(police.officialLinks.phone === "*114", "police phone is *114");

// 2. municipality config exists and has valid structure
const muni = getReportType("municipality");
assert(muni.id === "municipality", "municipality report id matches");
assert(muni.name === "דוח עירייה / רשות מקומית", "municipality name matches");
assert(muni.categories.length === 4, "municipality has 4 categories");
assert(muni.timelineSteps.length === 3, "municipality has 3 timeline steps");
assert(muni.faqs.length === 3, "municipality has 3 faqs");
assert(muni.officialLinks.phone === "*106", "municipality phone is *106");

// 3. alias support for municipal
const municipalAlias = getReportType("municipal");
assert(municipalAlias.id === "municipality", "municipal alias returns municipality config");

// 4. fallback to police for unknown type
const fallback = getReportType("unknown_type");
assert(fallback.id === "police", "fallback returns police config");

console.log("report-types tests ok");
