import assert from "node:assert/strict";
import { formatCaseLawForPrompt, queryTerms } from "./case-law.ts";

const terms = queryTerms("העובד פוטר ללא שימוע, ולא שולמו לו פיצויי פיטורים והלנת שכר של 3 חודשים");
assert.ok(terms.includes("פיצויי"), terms.join(","));
assert.ok(terms.includes("שימוע"));
assert.ok(!terms.includes("של"));
assert.ok(!terms.some((t) => /^\d+$/.test(t)));

assert.equal(formatCaseLawForPrompt([]), "");
const block = formatCaseLawForPrompt([
  { case_number: 'ע"א 1234/19', case_name: "פלוני נ' אלמוני", court: "בית המשפט העליון", decision_date: "2020-01-01", topic: "labor", excerpt: "סוף דבר: הערעור מתקבל." },
]);
assert.match(block, /ע"א 1234\/19/);
assert.match(block, /אסור להמציא מספר תיק/);

console.log("case-law: ok");
