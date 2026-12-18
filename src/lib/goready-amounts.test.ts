import { test } from "node:test";
import assert from "node:assert/strict";
import { extractAmounts } from "./goready-ai-analysis.ts";

test("years inside dates are not read as amounts (QA 18.12.2026)", () => {
  const text = "ביום 3.9.2026 הזמנתי ספה במחיר 4,200 ₪ ושילמתי מקדמה של 2,400 ₪. עד 1.10.2026 לא סופקה. אני תובעת 600 ₪.";
  assert.deepEqual(extractAmounts(text), ["4,200 ₪", "2,400 ₪", "600 ₪"]);
});

test("a bare year or a phone-like number is not an amount", () => {
  assert.deepEqual(extractAmounts("בשנת 2026 התקשרתי 0523456781"), []);
});
