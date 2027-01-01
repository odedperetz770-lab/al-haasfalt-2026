import assert from "node:assert/strict";
import { dropGarbledBlocks, isGarbled } from "./text-sense.ts";

for (const ok of [
  "", "האם לעבור לתפקיד ניהולי בחברה קטנה יותר", "להישאר או לעזוב", "שכר 12,000 + רכב", "15.3.2027", "B2B sales manager",
  "הצעה מ-CRM ישראל, CRMPLS", "יש לי משכנתאא ושני ילדים!!", "עבודה חדשה???", "البقاء في العمل أو الانتقال", "ok", "לא", "מע\"מ וביט\"ל",
]) assert.equal(isGarbled(ok), false, `readable: ${ok}`);

for (const bad of ["×©×œ×•× ×¢×•×œ×", "שלום \uFFFD\uFFFD", "???? ?????", "שדגכעי שדגכעי", "asdfgh asdfgh", "אאאאאאאא", "....", "xcvbnmdf"])
  assert.equal(isGarbled(bad), true, `garbled: ${bad}`);

const kept = dropGarbledBlocks("החלטה ומטרה: לעבור חברה\n\nידוע וחסר: שדגכעי שדגכעי\n\nמגבלות והתחייבויות: משכנתא");
assert.ok(kept.includes("לעבור חברה") && kept.includes("משכנתא") && !kept.includes("שדגכעי"));
console.log("text-sense ok");
