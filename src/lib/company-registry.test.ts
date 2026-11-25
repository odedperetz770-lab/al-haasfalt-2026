import assert from "node:assert/strict";
import { hasValidIsraeliCheckDigit, isCompanyNumber, lookupCompany, parseRegistryRecord, registryQueryUrl } from "./company-registry.ts";

assert.ok(hasValidIsraeliCheckDigit("510000011"), "registry sample number");
assert.ok(isCompanyNumber("51-000001-1"));
assert.ok(!isCompanyNumber("510000012"), "bad check digit");
assert.ok(!isCompanyNumber("012345674"), "an ID card number is not a company number");

const active = parseRegistryRecord({
  "מספר חברה": 510000011, "שם חברה": "אולימפיה אוטו בע~מ", "סוג תאגיד": "ישראלית חברה פרטית",
  "סטטוס חברה": "פעילה", "מפרה": "", "שם עיר": "תל אביב - יפו", "שם רחוב": "הירקון", "מספר בית": "325",
  "שנה אחרונה של דוח שנתי (שהוגש)": 2015,
});
assert.equal(active.name, 'אולימפיה אוטו בע"מ');
assert.equal(active.address, "הירקון 325, תל אביב - יפו");
assert.equal(active.active, true);
assert.equal(active.warning, null);

const struck = parseRegistryRecord({ "מספר חברה": 510000029, "שם חברה": "הילרו בעמ", "סטטוס חברה": "מחוקה", "מפרה": "מפרה" });
assert.equal(struck.active, false);
assert.ok(struck.warning!.includes("מחוקה") && struck.warning!.includes("מפרה"));
assert.equal(struck.address, "");

assert.ok(decodeURIComponent(registryQueryUrl("510000011")).includes('{"מספר חברה":510000011}'));

// Silent failures: bad number, HTTP error, network error, empty result.
let called = 0;
const ok = (body: unknown, status = 200) => (async () => { called++; return new Response(JSON.stringify(body), { status }); }) as unknown as typeof fetch;
assert.equal(await lookupCompany("123", ok({})), null);
assert.equal(called, 0, "no request for an invalid number");
assert.equal(await lookupCompany("510000011", ok({}, 500)), null);
assert.equal(await lookupCompany("510000011", (async () => { throw new Error("down"); }) as unknown as typeof fetch), null);
assert.equal(await lookupCompany("510000011", ok({ success: true, result: { records: [] } })), null);
const found = await lookupCompany("510000011", ok({ success: true, result: { records: [{ "מספר חברה": 510000011, "שם חברה": "א~ב", "סטטוס חברה": "פעילה" }] } }));
assert.equal(found?.name, 'א"ב');
console.log("company-registry ok");
