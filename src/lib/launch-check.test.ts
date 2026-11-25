import { renderLaunchCheckPage, summarize, type LaunchCheck } from "./launch-check.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const ok: LaunchCheck = { area: "תשלום", label: "PayPal", level: "ok", detail: "live" };
const warn: LaunchCheck = { area: "תשלום", label: "מחיר בדיקה", level: "warn", detail: "5 ₪" };
const fail: LaunchCheck = { area: "מייל", label: "Resend", level: "fail", detail: "<missing>" };

assert(summarize([ok]) === "ok", "all ok");
assert(summarize([ok, warn]) === "warn", "warn wins over ok");
assert(summarize([ok, warn, fail]) === "fail", "fail wins");
const html = renderLaunchCheckPage([ok, warn, fail], "now");
assert(html.includes("יש פריטים חסרים לפני השקה"), "fail headline");
assert(html.includes("&lt;missing&gt;") && !html.includes("<missing>"), "details escaped");
assert(html.includes('name="robots" content="noindex"'), "noindex");
console.log("launch-check tests passed");
