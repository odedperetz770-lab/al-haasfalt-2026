import assert from "node:assert/strict";
import { ASSET_MOU_CLAUSES, DOCUMENT_FORMATS, docToText, isDraftFormat, formatById, fullMonthsBetween, noticePeriod, SAMPLE_NOTE } from "./document-formats.ts";

// Advance Notice Law, sections 3 and 4 (text read 2.10.2026).
assert.equal(noticePeriod("salary", 3).days, 3, "3(1): a day per month in the first six months");
assert.equal(noticePeriod("salary", 8).days, 11, "3(2): 6 + 2.5 × 2");
assert.equal(noticePeriod("salary", 14).days, "month", "3(3): a month after the first year");
assert.equal(noticePeriod("wage", 9).days, 9, "4(1)");
assert.equal(noticePeriod("wage", 18).days, 17, "4(2): 14 + one per two months");
assert.equal(noticePeriod("wage", 30).days, 24, "4(3): 21 + one per two months");
assert.equal(noticePeriod("wage", 40).days, "month", "4(4)");
assert.equal(fullMonthsBetween("2025-01-15", "2026-01-14"), 11);
assert.equal(fullMonthsBetween("2025-01-15", "2026-01-15"), 12);

assert.equal(DOCUMENT_FORMATS.length, 15);
for (const f of DOCUMENT_FORMATS) {
  assert.ok(f.id && f.version >= 1 && f.fields.length > 0);
  assert.ok(f.sources.every((s) => s.verified && s.url.startsWith("https://he.wikisource.org/")), "only free, verified sources");
  const empty = f.render({});
  assert.ok(docToText(empty).includes("[להשלים"), `${f.id}: empty fields become placeholders, never guesses`);
  assert.ok(docToText(empty).includes(SAMPLE_NOTE));
  assert.ok(!/nevo|takdin|נבו|תקדין/i.test(JSON.stringify(f.sources) + docToText(empty)), "no paid source");
}

const wc = formatById("work-conditions-notice")!.render({ employer: "חברה בע\"מ", employee: "דנה", restDay: "שבת" });
assert.ok(wc.list!.length >= 8 && wc.footnote!.includes("אין באמור בהודעה זו כדי לגרוע"), "all section 2(a) items + 2(b) sentence");

const r = formatById("resignation-letter")!.render({ name: "דנה", employer: "חברה", role: "סוכנת", start: "2025-01-01", payKind: "salary", date: "2026-10-02", askSlip: "1" });
assert.ok(r.paragraphs[1].includes("2.10.2026") && r.paragraphs[1].includes("2.11.2026"), "effective date = issue date + a month (3(3))");
assert.ok(r.footnote!.includes("סעיף 2(ג)") && r.list!.length === 1);

const p = formatById("pay-documents-request")!.render({ slips: "1", from: "01/2026", to: "09/2026" });
assert.ok(p.list![0].includes("01/2026 עד 09/2026") && p.footnote!.includes("סעיף 24"));

const b2b = formatById("b2b-field-agent-agreement")!.render({ employer: "אלפא בע\"מ", employee: "יוסי כהן", section14: "yes" });
assert.ok(b2b.title.includes("סוכן שטח") && b2b.list!.some((item) => item.includes("סעיף 14")));

const fsr = formatById("final-settlement-request")!.render({ employee: "דנה", employer: "חברה בע\"מ" });
assert.ok(fsr.title.includes("גמר חשבון") && fsr.list!.length >= 1);

const free = formatById("b2b-freelance-sales-agreement")!.render({ company: "בטא בע\"מ", contractor: "אבי שירותי מכירות" });
assert.ok(free.list!.some((item) => item.includes("קבלן עצמאי")));

const nda = formatById("b2b-sales-nda-agreement")!.render({ disclosingParty: "גמא בע\"מ", receivingParty: "דן" });
assert.ok(nda.title.includes("סודיות") && nda.footnote!.includes("חוק עוולות מסחריות"));

const mou = formatById("memorandum-of-understanding")!.render({ firstParty: "אלפא שיווק בע\"מ", secondParty: "ישראל ישראלי", subjectMatter: "הפצת מוצרים בצפון" });
assert.ok(mou.title.includes("זיכרון דברים") && mou.paragraphs[0].includes("אלפא שיווק"));

const lease = formatById("residential-lease-agreement")!.render({ landlordName: "ראובן", tenantName: "שמעון", propertyAddress: "רחוב הרצל 10, תל אביב", monthlyRent: "5,500" });
assert.ok(lease.title.includes("חוזה שכירות") && lease.footnote!.includes("חוק השכירות והשאילה"));

// Apartment / car MOU: the approved MOU wording plus the asset details; drafts until Oded supplies the asset clauses.
const apt = formatById("memorandum-apartment")!.render({ firstParty: "ראובן", secondParty: "שמעון", propertyAddress: "הרצל 10, חולון", parcel: "גוש 1 חלקה 2" });
assert.ok(apt.title.includes("דירה") && apt.list!.some((l) => l.includes("הרצל 10, חולון") && l.includes("גוש 1 חלקה 2")));
const car = formatById("memorandum-car")!.render({ plate: "12-345-67", carModel: "טויוטה קורולה 2021" });
assert.ok(car.list!.some((l) => l.includes("12-345-67") && l.includes("טויוטה")));
assert.ok(isDraftFormat("memorandum-car") && !isDraftFormat("memorandum-of-understanding"));
assert.ok(!DOCUMENT_FORMATS.some((f) => isDraftFormat(f.id)), "drafts must not be listed");
assert.ok(!docToText(apt).includes("TODO") && !docToText(car).includes("TODO"), "TODO text must not reach the customer");
assert.ok(ASSET_MOU_CLAUSES.apartment.length === 4 && ASSET_MOU_CLAUSES.car("84,000").some((l) => l.includes("84,000 ק״מ")));
assert.ok(![...ASSET_MOU_CLAUSES.apartment, ...ASSET_MOU_CLAUSES.car("1")].some((l) => l.includes("TODO")));

console.log("document-formats ok");
