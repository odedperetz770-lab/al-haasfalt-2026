import assert from "node:assert/strict";
import { cleanName, companiesUrl, normalizeCompany, parseCompanyQuery, rankCompanies } from "./company-lookup.ts";

assert.equal(cleanName("שופרסל בע~מ"), "שופרסל בע״מ");
assert.deepEqual(parseCompanyQuery("520-022-732"), { number: "520022732" });
assert.deepEqual(parseCompanyQuery("שופרסל בע״מ"), { text: "שופרסל" });
assert.equal(parseCompanyQuery("א"), null);

const shufersal = normalizeCompany({
  "מספר חברה": 520022732, "שם חברה": "שופרסל בע~מ", "שם באנגלית": "SHUFERSAL LTD", "סוג תאגיד": "ישראלית חברה ציבורית",
  "סטטוס חברה": "פעילה", "תת סטטוס": "", "מפרה": "", "שם עיר": "ראשון לציון", "שם רחוב": "שמוטקין בנימין", "מספר בית": "30", "מיקוד": 75363, "ת.ד.": "",
});
assert.equal(shufersal.name, "שופרסל בע״מ");
assert.equal(shufersal.address, "שמוטקין בנימין 30, ראשון לציון 75363");
assert.ok(shufersal.active && !shufersal.violator);

const other = normalizeCompany({ "מספר חברה": 510845498, "שם חברה": "תנשמת חברה להשקעות בע~מ", "סטטוס חברה": "פעילה", "אצל": "שופרסל" });
const dead = normalizeCompany({ "מספר חברה": 513653964, "שם חברה": "שופרסל - מזון כל בע~מ", "סטטוס חברה": "בפרוק מרצון", "מפרה": "מפרה" });
assert.ok(dead.violator && !dead.active);
const ranked = rankCompanies([other, dead, shufersal], "שופרסל");
assert.equal(ranked[0].number, "520022732");
assert.equal(ranked[2].number, "510845498");

assert.ok(companiesUrl({ number: "520022732" }, 1).includes("filters="));
assert.ok(companiesUrl({ text: "שופרסל" }, 40).includes("q="));
console.log("company-lookup ok");
