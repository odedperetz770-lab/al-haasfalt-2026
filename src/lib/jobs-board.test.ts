import assert from "node:assert/strict";
import {
  cleanCompanyField,
  formatBoardJobAsAd,
  isAllowedDrushimUrl,
  matchesJobFilter,
  normalizeSheetDate,
  parseCsv,
  parseJobsCsv,
} from "./jobs-board.ts";

// 1. Drushim URL allowlist
assert.equal(isAllowedDrushimUrl("https://www.drushim.co.il/job/12345/"), true);
assert.equal(isAllowedDrushimUrl("https://drushim.co.il/job/12345/"), true);
assert.equal(isAllowedDrushimUrl("http://www.drushim.co.il/job/12345/"), false);
assert.equal(isAllowedDrushimUrl("https://evil.drushim.co.il/job/12345/"), false);
assert.equal(isAllowedDrushimUrl("https://www.drushim.co.il.evil.com/job/1"), false);
assert.equal(isAllowedDrushimUrl("https://alljobs.co.il/123"), false);
assert.equal(isAllowedDrushimUrl(""), false);

// 2. Date parsing
assert.equal(normalizeSheetDate("15.12.2026"), "2026-12-15");
assert.equal(normalizeSheetDate("2026-12-30"), "2026-12-30");
assert.equal(normalizeSheetDate("05/01/2027"), "2027-01-05");
assert.equal(normalizeSheetDate("not-a-date"), "");

// 3. CSV parsing with UTF-8 BOM, quotes, and embedded commas
const sampleCsv = `\uFEFFתאריך,תפקיד,חברה/תחום,אזור,סוג תפקיד,תגיות,מה חשוב לדעת,קישור לדרושים,מזהה מייל,תוקף עד
14.12.2026,"סוכן/ת מכירות שטח, חומרי בניין",קרמיקה ופורצלן,צפון,סוכן שטח,"B2B, גבייה, רישיון נהיגה",עבודה מול מגרשי בנייה בצפון,https://www.drushim.co.il/job/1001/,msg-001,2026-12-30
14.12.2026,מנהל אזור,מזון ומשקאות FMCG,מרכז,מנהל אזור,"ניהול צוות, Power BI",ניהול 5 סוכנים,https://drushim.co.il/job/1002/,msg-002,2026-12-28
10.11.2026,משרה ישנה שפג תוקפה,תעשייה,דרום,סוכן שטח,B2B,פג תוקף,https://www.drushim.co.il/job/1003/,msg-003,2026-12-01
14.12.2026,משרה עם קישור שגוי,תעשייה,מרכז,סוכן שטח,B2B,נזרק,https://other-site.co.il/job/9,msg-004,2026-12-30
14.12.2026,משרה בלי קישור,תעשייה,מרכז,סוכן שטח,B2B,נזרק,,msg-005,2026-12-30
`;

const parsedRows = parseCsv(sampleCsv);
assert.equal(parsedRows.length, 6);

const jobs = parseJobsCsv(sampleCsv, new Date("2026-12-15T12:00:00Z"));
assert.equal(jobs.length, 2, "must drop expired, non-drushim, and URL-less rows");
assert.equal(jobs[0].id, "msg-001");
assert.equal(jobs[0].title, "סוכן/ת מכירות שטח, חומרי בניין");
assert.deepEqual(jobs[0].tags, ["B2B", "גבייה", "רישיון נהיגה"]);
assert.equal(jobs[1].id, "msg-002");

// 4. Filter helper & CV ad formatting
assert.equal(matchesJobFilter(jobs[0], "צפון", "סוכן שטח"), true);
assert.equal(matchesJobFilter(jobs[0], "מרכז", "הכל"), false);
assert.equal(matchesJobFilter(jobs[1], "מרכז", "מנהל אזור"), true);

const ad = formatBoardJobAsAd(jobs[0]);
assert.ok(ad.includes("סוכן/ת מכירות שטח"));
assert.ok(ad.includes("צפון"));
assert.ok(ad.includes("גבייה"));

// 5. Missing/placeholder company cleanup (א.3)
assert.equal(cleanCompanyField("לא צוין"), "");
assert.equal(cleanCompanyField("  לא צוינה "), "");
assert.equal(cleanCompanyField("-"), "");
assert.equal(cleanCompanyField("עתידן – ריהוט ומטבחי חוץ"), "עתידן – ריהוט ומטבחי חוץ");

// 6. Stage 1.9: Jerusalem & Sharon regions, TRUX business dev role, backslash cleanup
const stage19Csv = `תאריך,תפקיד,חברה/תחום,אזור,סוג תפקיד,תגיות,מה חשוב לדעת,קישור לדרושים,מזהה מייל,תוקף עד
20.12.2026,דרוש\\ה סוכן\\ת מוצרי הבניה- ירושלים,חומרי בניין,מרכז,סוכן שטח,B2B,אזור ירושלים,https://www.drushim.co.il/job/2001/,msg-201,2027-01-20
20.12.2026,תועמלן/ית רפואי/ת (ירושלים והדרום),פארמה,דרום,סוכן שטח,רפואי,עבודה בירושלים והדרום,https://www.drushim.co.il/job/2002/,msg-202,2027-01-20
20.12.2026,מנהל/ת תיקי לקוחות אזור השרון והמרכז,תעשייה,מרכז,סוכן שטח,B2B,שרון,https://www.drushim.co.il/job/2003/,msg-203,2027-01-20
20.12.2026,מנהל/ת פיתוח עסקי,TRUX,מרכז,סוכן שטח,B2B,פיתוח עסקי,https://www.drushim.co.il/job/2004/,msg-204,2027-01-20
`;
const s19Jobs = parseJobsCsv(stage19Csv, new Date("2026-12-21T12:00:00Z"));
assert.equal(s19Jobs.length, 4);
assert.equal(s19Jobs[0].title, "דרוש/ה סוכן/ת מוצרי הבניה- ירושלים");
assert.equal(matchesJobFilter(s19Jobs[0], "ירושלים", "הכל"), true);
assert.equal(matchesJobFilter(s19Jobs[1], "ירושלים", "הכל"), true);
assert.equal(matchesJobFilter(s19Jobs[2], "שרון", "הכל"), true);
assert.equal(s19Jobs[3].role, "מנהל פיתוח עסקי");

console.log("jobs-board tests ok");
