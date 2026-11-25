import { pickScreeningQuestions, QUESTION_BANK } from "./question-bank.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const first = pickScreeningQuestions(5);
assert(first.length === 5, "five questions");
const ids = new Set(first.map((q) => q.id));
assert(ids.size === 5, "unique in one draw");

const second = pickScreeningQuestions(5, ids);
assert(second.every((q) => !ids.has(q.id)), "second candidate does not reuse first draw");
assert(QUESTION_BANK.length > 10, "bank is large enough for two draws");

console.log("question-bank tests passed");
