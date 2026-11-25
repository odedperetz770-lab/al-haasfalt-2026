import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { legalFact, verifiedFactText, verifiedFactValue } from "./legal-facts.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// Facts moved out of the stage-4 start screens (command 13.11): unverified means hidden.
for (const id of [
  "resignation-11a-warning-days",
  "wage-protection-s25-deductions",
  "wage-protection-amendment-24-fuel-claim",
]) {
  assert.ok(legalFact(id), `${id} exists`);
  assert.equal(legalFact(id)?.verified, false, `${id} is not verified`);
  assert.equal(verifiedFactText(id), null, `${id} is hidden`);
}
// Sections 6 and 8 of the Severance Pay Law were checked against the statute text on 13.11.2026.
for (const [id, section] of [["severance-health-s6", "6"], ["severance-relocation-s8", "8"]] as const) {
  assert.equal(verifiedFactValue<{ section: string }>(id)?.section, section, `${id} is verified`);
}
assert.ok(!/משפחה \(סעיף 6\)|מגורים \(סעיף 8\)/.test(read("data/answer-first.ts")), "answer-first gates sections 6 and 8 on the verified facts");
assert.equal(verifiedFactValue<number>("severance-childcare-months"), 9, "childcare months are read from the value");
assert.equal(verifiedFactValue<{ days: number }>("small-claims-defense-days")?.days, 30);

// The pages must not hard-code the moved facts again.
const banned: Array<[string, RegExp]> = [
  ["pages/services/labor/resignation-special.astro", />[^<{]*\(סעיף [68]\)|עד 9 חודשים/],
  ["pages/services/labor/resignation-section-11a.astro", /7[–-]14 ימים?/],
  ["pages/services/labor/index.astro", /(description|badge): "[^"]*(7-14|סעיפים 6, 7, 8|\(סעיף [678]\))/],
  ["components/InteractiveTimelineBar.astro", /subtitle: "[^"]*7–14/],
  ["pages/services/statement-of-defense.astro", /30 עד 45|30 או 45/],
  ["pages/services/before-you-sign.astro", /לפי תיקון 24 לחוק/],
  ["pages/services/legal-tech/contract-check.astro", /לפי תיקון 24 לחוק/],
];
for (const [file, re] of banned) assert.ok(!re.test(read(file)), `${file} hard-codes a moved fact`);
console.log("legal-facts-stage5.test.ts ok");
