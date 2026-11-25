import { launchTestPriceIls } from "./service-prices.ts";
import { nextReceivableReminder } from "./net30-receivables.ts";
import { revisionWindowState, MAX_REVISION_SUBMISSIONS } from "./revision-window.ts";
import { expectedPaymentTestBypassCode } from "./payment-test-bypass.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// LAUNCH_TEST_PRICE_ILS: the 5 ₪ flat price is retired (19.11.2026), so no value of the env var sets a price any more.
assert(launchTestPriceIls({ LAUNCH_TEST_PRICE_ILS: "5" }) === null, "5 is ignored");
assert(launchTestPriceIls({ LAUNCH_TEST_PRICE_ILS: " 5 " }) === null, "trimmed 5 is ignored");
assert(launchTestPriceIls({}) === null, "unset → list prices");
assert(launchTestPriceIls({ LAUNCH_TEST_PRICE_ILS: "" }) === null, "empty → list prices");
assert(launchTestPriceIls({ LAUNCH_TEST_PRICE_ILS: "0" }) === null, "0 is never a price");
assert(launchTestPriceIls({ LAUNCH_TEST_PRICE_ILS: "abc" }) === null, "garbage ignored");

// Test bypass: no code in the repo, unset secret = disabled.
assert(expectedPaymentTestBypassCode({}) === "", "no fallback bypass code");
assert(expectedPaymentTestBypassCode({ PAYMENT_TEST_BYPASS_CODE: "x1" }) === "x1", "secret used");

// Net+30 ladder counted from issue day 0 (due = day 30).
const day = 24 * 60 * 60 * 1000;
const issued = Date.parse("2026-10-01T09:00:00Z");
const open = {
  status: "open_net30" as const,
  due_at: new Date(issued + 30 * day).toISOString(),
  reminder_5d_sent_at: null,
  reminder_due_sent_at: null,
  reminder_overdue_sent_at: null,
};
assert(nextReceivableReminder(open, issued + 19 * day) === null, "nothing before day 20");
assert(nextReceivableReminder(open, issued + 20 * day) === "friendly_day20", "day 20 friendly");
assert(nextReceivableReminder({ ...open, reminder_5d_sent_at: "x" }, issued + 25 * day) === null, "friendly sent once");
assert(nextReceivableReminder(open, issued + 30 * day) === "due_day", "day 30 due");
assert(nextReceivableReminder({ ...open, reminder_due_sent_at: "x" }, issued + 34 * day) === null, "quiet 31-34");
assert(nextReceivableReminder(open, issued + 35 * day) === "lock_day35", "day 35 lock");
assert(nextReceivableReminder({ ...open, status: "paid" as never }, issued + 40 * day) === null, "paid never nags");

// 72h revision window.
const now = Date.parse("2026-10-01T09:00:00Z");
const expires = new Date(now + 72 * 60 * 60 * 1000).toISOString();
assert(revisionWindowState({ expires_at: expires, submission_count: 0 }, now) === "open", "fresh window open");
assert(revisionWindowState({ expires_at: expires, submission_count: 0 }, now + 72 * 60 * 60 * 1000) === "expired", "closes at 72h");
assert(
  revisionWindowState({ expires_at: expires, submission_count: MAX_REVISION_SUBMISSIONS }, now) === "exhausted",
  "capped submissions",
);
