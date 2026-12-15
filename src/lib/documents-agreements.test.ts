import assert from "node:assert/strict";
import { AGREEMENTS, LEASE_BALANCE_CLAUSES, activeFields, agreementDocumentHtml, formFields, renderAgreement, sanitizeAgreementValues } from "./documents-agreements.ts";
import { AR_FIELD_LABELS, agreementArabicSummaryHtml } from "./documents-agreements-ar.ts";
import { DELIVERY_DOC_PATH } from "./delivery-document.ts";
import { isQuickApprovable } from "./quick-approve.ts";
import { defaultAmountIls } from "./service-prices.ts";
import { PRICES } from "../config/prices.ts";

// Required fields are reported, unknown fields dropped, select values checked.
{
  const { values, missing } = sanitizeAgreementValues("lease", { landlord: "דנה", evil: "x", bondType: "gold" });
  assert.equal(values.evil, undefined);
  assert.equal(values.bondType, undefined);
  assert.ok(missing.includes(AGREEMENTS.lease.fields.find((f) => f.name === "tenant")!.label));
}

// MOU: niche decides the fields and the added clauses.
{
  assert.ok(activeFields("mou", { niche: "car" }).some((f) => f.name === "plate"));
  assert.ok(!activeFields("mou", { niche: "car" }).some((f) => f.name === "goodsDescription"));
  const goods = renderAgreement("mou", { niche: "goods", firstParty: "א", secondParty: "ב", goodsDescription: "40 משטחים" });
  assert.ok(goods.list!.some((l) => l.includes("40 משטחים")));
  assert.ok(goods.list!.some((l) => l.includes("AS IS")) && !goods.list!.some((l) => l.includes("TODO")));
  const car = renderAgreement("mou", { niche: "car", firstParty: "א", secondParty: "ב", mileage: "84,000" });
  assert.ok(car.list!.some((l) => l.includes("84,000 ק״מ")) && !car.list!.some((l) => l.includes("TODO")));
  const apt = renderAgreement("mou", { niche: "apartment", firstParty: "א", secondParty: "ב" });
  assert.ok(apt.list!.some((l) => l.includes("הערת אזהרה")) && !apt.list!.some((l) => l.includes("TODO")));
  assert.deepEqual(sanitizeAgreementValues("mou", { firstParty: "א", secondParty: "ב" }).missing, ["סוג העסקה", "תוקף זיכרון הדברים"]);
}

// Lease: bond and extension join the existing format's fields; defects become an annex.
{
  const doc = renderAgreement("lease", { landlord: "א", tenant: "ב", propertyAddress: "ג", monthlyRent: "5000", bondType: "bank", bondAmount: "15,000", optionPeriod: "12 חודשים", optionNoticeDays: "60", defectsList: "סדק בחלון\nברז מטפטף" });
  assert.ok(doc.list!.some((l) => l.includes("ערבות בנקאית ע״ס 15,000 ₪")));
  assert.ok(doc.list!.some((l) => l.includes("60 ימים מראש")));
  assert.deepEqual(doc.annex!.items, ["סדק בחלון", "ברז מטפטף"]);
}

// NDA: the approved compensation clause, with the amount the customer entered.
{
  const doc = renderAgreement("nda", { disclosingParty: "א", receivingParty: "ב", confidentialData: "מחירונים", compensationAmount: "50,000" });
  assert.ok(doc.list!.at(-1)!.startsWith("הפר המקבל") && doc.list!.at(-1)!.includes("50,000 ₪"));
}

// Lease: the approved defects-annex clause, only when there is an annex.
{
  const doc = renderAgreement("lease", { landlord: "א", tenant: "ב", propertyAddress: "ג", monthlyRent: "5000", defectsList: "סדק בחלון" });
  assert.ok(doc.list!.some((l) => l.startsWith("ליקויים ופגמים שנרשמו")) && !doc.list!.some((l) => l.includes("TODO")));
}

// HTML escapes what the customer typed.
assert.ok(!agreementDocumentHtml("nda", { disclosingParty: "<script>x</script>" }).includes("<script>x"));
assert.ok(agreementArabicSummaryHtml("nda", { disclosingParty: "<b>" }).includes("&lt;b&gt;"));

// Every field has an Arabic label for the preview.
for (const kind of Object.keys(AGREEMENTS) as Array<keyof typeof AGREEMENTS>) {
  for (const f of AGREEMENTS[kind].fields) assert.ok(AR_FIELD_LABELS[kind][f.name], `${kind}.${f.name} has an Arabic label`);
}

// Wiring into the existing paid flow.
assert.ok(DELIVERY_DOC_PATH.test(`/documents/view/${"a".repeat(64)}`));
assert.ok(isQuickApprovable("doc_document"));
assert.equal(defaultAmountIls("doc_document"), PRICES.doc_document);
assert.equal(defaultAmountIls("doc_agreement"), PRICES.doc_agreement);

// Stage 4: lease balance, handover annex, MOU "subject to contract".
{
  const count = (h: string) => (h.match(/ag-annex/g) ?? []).length;
  const lease = { landlord: "א", tenant: "ב", propertyAddress: "ג", monthlyRent: "5000" };
  const plain = renderAgreement("lease", lease);
  assert.equal(plain.annexes, undefined);
  assert.equal(count(agreementDocumentHtml("lease", lease)), count(agreementDocumentHtml("lease", { ...lease, leaseBalance: "" })));
  assert.ok(!agreementDocumentHtml("lease", lease).includes('<div class="ag-annex">'));
  assert.deepEqual(renderAgreement("lease", { ...lease, leaseBalance: "balanced" }), plain, "balanced = unchanged");
  assert.equal(agreementDocumentHtml("lease", { ...lease, leaseBalance: "balanced" }), agreementDocumentHtml("lease", lease));

  const ll = renderAgreement("lease", { ...lease, leaseBalance: "landlord" });
  assert.deepEqual(ll.list!.slice(plain.list!.length), LEASE_BALANCE_CLAUSES.landlord);
  assert.equal(LEASE_BALANCE_CLAUSES.landlord.length, 3);
  const tn = renderAgreement("lease", { ...lease, leaseBalance: "tenant" });
  assert.deepEqual(tn.list!.slice(plain.list!.length), LEASE_BALANCE_CLAUSES.tenant);
  assert.equal(LEASE_BALANCE_CLAUSES.tenant.length, 4);
  for (const c of [...LEASE_BALANCE_CLAUSES.landlord, ...LEASE_BALANCE_CLAUSES.tenant]) assert.ok(!c.startsWith("TODO"));
  assert.ok(!agreementDocumentHtml("lease", { ...lease, leaseBalance: "landlord" }).includes('class="ag-todo"'));

  const ho = renderAgreement("lease", { ...lease, defectsList: "סדק", handoverDate: "2026-11-01", meterWater: "120", meterElectricity: "3400", meterGas: "55", handoverKeys: "2 מפתחות", handoverItems: "מקרר\nמזגן בסלון" });
  assert.deepEqual(ho.annex!.items, ["סדק"], "defects annex stays");
  assert.deepEqual(ho.annexes, [{ title: "נספח מסירה — קריאת מונים וציוד שנמסר", items: ["מועד המסירה: 1.11.2026", "מונה מים: 120", "מונה חשמל: 3400", "מונה גז: 55", "מפתחות: 2 מפתחות", "מקרר", "מזגן בסלון"] }]);
  assert.ok(ho.list!.some((l) => l.startsWith("קריאות המונים")));
  const html = agreementDocumentHtml("lease", { ...lease, defectsList: "סדק", meterWater: "1" });
  assert.equal((html.match(/<div class="ag-annex">/g) ?? []).length, 2);
  const only = renderAgreement("lease", { ...lease, meterGas: "7" });
  assert.deepEqual(only.annexes![0].items, ["מונה גז: 7"]);
  assert.equal(only.annex, undefined);
  const keep = sanitizeAgreementValues("lease", { ...lease, leaseBalance: "tenant", handoverDate: "2026-11-01", meterWater: "1", handoverItems: "x", leaseBalance2: "z" });
  // Approved 30.10.2026 (PENDING_WORDING_LIVE = true): the fields are kept on the server.
  assert.equal(keep.values.leaseBalance, "tenant");
  assert.equal(keep.values.handoverDate, "2026-11-01");
  assert.equal(keep.values.handoverItems, "x");
  assert.equal(sanitizeAgreementValues("lease", { ...lease, leaseBalance: "evil" }).values.leaseBalance, undefined);

  const labels = AGREEMENTS.lease.fields.map((f) => f.name);
  assert.equal(labels[labels.indexOf("tenant") + 1], "leaseBalance");

  // MOU: explicit binding choice required; empty marks pending choice; stc drops the binding lines.
  const base = { firstParty: "א", secondParty: "ב", mileage: "1", goodsDescription: "x" };
  for (const niche of ["car", "goods", "apartment", "general"]) {
    const v = { ...base, niche };
    const want = renderAgreement("mou", { ...v, mouBinding: "binding" });
    const pendingEmpty = renderAgreement("mou", { ...v, mouBinding: "" });
    assert.ok(pendingEmpty.list!.some((l) => l.includes("בחרו למעלה האם זיכרון הדברים מחייב")), `${niche} empty asks to pick binding`);
    const stc = renderAgreement("mou", { ...v, mouBinding: "stc" });
    assert.ok(stc.list![0].startsWith("זיכרון דברים זה משקף הסכמות עקרוניות בלבד"), niche);
    assert.ok(!stc.list!.some((l) => l.startsWith("תוקף משפטי:")), `${niche} no legal-validity line`);
    assert.ok(want.list!.some((l) => l.startsWith("תוקף משפטי:")));
    assert.ok(!/מחייבות/.test(stc.subject!) && stc.subject!.startsWith("זיכרון דברים — בכפוף לחוזה"), niche);
    assert.ok(stc.footnote!.startsWith("זיכרון דברים זה אינו מחייב עד לחתימה"), niche);
    assert.ok(!stc.list!.some((l) => l.startsWith("פיצוי מוסכם: צד שיסרב לחתום")), `${niche} no refuse-to-sign penalty`);
    const dropped = want.list!.filter((l) => l.startsWith("תוקף משפטי:") || l.startsWith("פיצוי מוסכם: צד שיסרב לחתום")).length;
    assert.equal(stc.list!.length, want.list!.length + 1 - dropped, `${niche}: one line added, the binding lines dropped`);
    assert.equal(stc.title, want.title);
  }
  const labelsMou = AGREEMENTS.mou.fields.map((f) => f.name);
  assert.equal(labelsMou[labelsMou.indexOf("niche") + 1], "mouBinding");
  assert.ok(activeFields("mou", { niche: "car" }).some((f) => f.name === "mouBinding"));
  assert.equal(sanitizeAgreementValues("mou", { ...base, niche: "car", mouBinding: "stc" }).values.mouBinding, "stc");
  assert.equal(sanitizeAgreementValues("mou", { ...base, niche: "car", mouBinding: "x" }).values.mouBinding, undefined);
  assert.ok(!agreementDocumentHtml("mou", { ...base, niche: "car", mouBinding: "stc" }).includes('class="ag-todo"'));
}

console.log("documents-agreements ok");

// Approved wording (30.10.2026): the stage 4 fields are on their forms, and no TODO line reaches the output.
{
  const pending = ["leaseBalance", "handoverDate", "meterWater", "meterElectricity", "meterGas", "handoverKeys", "handoverItems", "mouBinding"];
  const leaseNames = formFields("lease").map((f) => f.name);
  for (const n of pending.filter((n) => n !== "mouBinding")) assert.ok(leaseNames.includes(n), `lease form lists ${n}`);
  assert.ok(formFields("mou").map((f) => f.name).includes("mouBinding"));
  assert.ok(!formFields("nda").some((f) => pending.includes(f.name)));
  const raw = { landlord: "דנה", tenant: "רון", leaseBalance: "landlord", handoverDate: "2026-01-01", meterWater: "12", handoverKeys: "2", handoverItems: "מקרר", mouBinding: "stc", firstParty: "א", secondParty: "ב", niche: "general" };
  const lease = sanitizeAgreementValues("lease", raw).values;
  const mou = sanitizeAgreementValues("mou", raw).values;
  assert.equal(lease.leaseBalance, "landlord");
  assert.equal(mou.mouBinding, "stc");
  const leaseDoc = renderAgreement("lease", lease);
  const mouDoc = renderAgreement("mou", mou);
  for (const d of [leaseDoc, mouDoc]) assert.ok(!JSON.stringify(d).includes("TODO:"));
}

// Fair-rental rules (5.11.2026): cap on cash / bank security, 60-day return, 30/3-day repairs.
{
  const { leaseBondCap, leaseMonths } = await import("./documents-agreements.ts");
  if (leaseMonths("2026-01-01", "2026-12-31") !== 12) throw new Error("12-month lease");
  if (leaseMonths("2026-01-01", "2026-06-30") !== 6) throw new Error("6-month lease");
  const base = { landlord: "א", tenant: "ב", propertyAddress: "רחוב 1", monthlyRent: "5,000", startDate: "2026-01-01", endDate: "2026-12-31" };
  const c12 = leaseBondCap({ ...base, bondType: "bank", bondAmount: "20,000" });
  if (!c12 || c12.cap !== 15000) throw new Error(`12 months: cap is 3 months' rent, got ${c12?.cap}`);
  const c6 = leaseBondCap({ ...base, endDate: "2026-06-30", bondType: "cash", bondAmount: "12000" });
  if (!c6 || c6.cap !== 10000) throw new Error(`6 months: cap is a third of the term, got ${c6?.cap}`);
  if (leaseBondCap({ ...base, bondType: "check", bondAmount: "50000" }) !== null) throw new Error("a check is not capped");
  const over = renderAgreement("lease", { ...base, bondType: "bank", bondAmount: "20000" });
  if (!(over.list ?? []).some((l) => l.startsWith("[לבדוק: סכום הביטחון"))) throw new Error("over-cap security is flagged");
  const ok = renderAgreement("lease", { ...base, bondType: "bank", bondAmount: "15000" });
  if ((ok.list ?? []).some((l) => l.startsWith("[לבדוק"))) throw new Error("security at the cap is not flagged");
  if (!(ok.list ?? []).some((l) => l.includes("בתוך 60 ימים"))) throw new Error("60-day return clause");
  if (!(ok.list ?? []).some((l) => l.includes("לא יאוחר מ-30 ימים") && l.includes("בתוך 3 ימים"))) throw new Error("repair deadlines clause");
}
