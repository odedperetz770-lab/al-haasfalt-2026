import assert from "node:assert/strict";
import { classifyOwnerListRow } from "./owner-list-category.ts";

const cat = (row: { name?: string; field?: string; notes?: string }) => classifyOwnerListRow(row)?.category ?? null;

// Aviad's "תחום עיסוק" decides per row, not the whole file.
assert.equal(cat({ name: "השבב ל. א. בע\"מ", field: "עיבוד שבבי" }), "cnc_machining");
assert.equal(cat({ name: "מכונות בע\"מ", field: "מכונות כלים לעיבוד שבבי" }), "industrial_machines");
assert.equal(cat({ name: "א.ב. מסגרות", field: "עבודות כלליות קבלן מסגרות" }), "iron_metals");
assert.equal(cat({ name: "מוסך הגליל", field: "מוסך לאופנועים" }), "spare_parts_motorcycles");
assert.equal(cat({ name: "דנט בע\"מ", field: "ייצור שתלים" }), "dental_implants");
assert.equal(cat({ name: "סיכה בע\"מ", field: "שמנים וחומרי סיכה" }), "fuels_oils");

// Route cards: building materials are the "אספקה טכנית וחומרי בניין" category, wall cladding is claddings.
assert.equal(cat({ name: "פתחי ייבוא ושיווק בע\"מ", notes: "חומרי בנין" }), "work_tools");
assert.equal(cat({ name: "אבו ראס", notes: "חיפוי קירות" }), "claddings");

// NULL > GUESS: no signal, generic trades, or two different trades -> null.
assert.equal(cat({ name: "סטארפלסט תעשיות בע\"מ" }), null);
assert.equal(cat({ name: "עיריית חיפה", field: "עירייה" }), null);
assert.equal(cat({ name: "X", field: "בית מסחר" }), null);
assert.equal(cat({ name: "ברזל ועיבוד שבבי בע\"מ" }), null);
assert.equal(cat({ name: "זית", field: "תעיית המזון ייצור שמן זית" }), null);

console.log("owner-list-category tests ok");
