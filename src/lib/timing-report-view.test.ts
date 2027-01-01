import assert from "node:assert/strict";
import { avoidRange, computeTimingReport, parseTimingAsk, renderTimingReportBlock, timingReportEmailHtml, timingReportForPrompt } from "./timing-report-view.ts";

const now = new Date("2026-10-02T09:00:00Z");
assert.deepEqual(parseTimingAsk({ targetAction: "sign_contract" }, now), { decision: "contract", from: "2026-10-02", to: "2026-12-01", excludedWeekdays: [] }, "default: next 60 days, decision from the chosen move");
const mars = { start: "2027-01-10T14:30:00.000Z", end: "2027-04-01T10:00:00.000Z" };
assert.equal(avoidRange(mars), "10.1.2027–1.4.2027");
assert.equal(avoidRange(mars, [{ start: "2027-01-10T06:00:00.000Z" }]), "10.1.2027 (16:30)–1.4.2027", "window on the first day: the hour is shown");
assert.equal(parseTimingAsk({}, now).decision, "other");
assert.equal(parseTimingAsk({ rangeFrom: "2020-01-01" }, now).from, "2026-10-02", "never in the past");
assert.equal(parseTimingAsk({ rangeFrom: "2026-11-01", rangeTo: "2027-06-01" }, now).to, "2027-01-30", "at most 90 days");
assert.equal(parseTimingAsk({ excludedWeekdays: [5, 6, 9] }, now).excludedWeekdays?.join(), "5,6");

const ask = parseTimingAsk({ targetAction: "sign_contract" }, now);
const t0 = performance.now();
const report = computeTimingReport(ask, "לחתום על חוזה", 100);
assert.ok(performance.now() - t0 < 300);
const stored = JSON.parse(JSON.stringify(report));
assert.ok(stored.windows.length > 0 && stored.windows.length <= 3);
// Mercury retrograde (24.10–13.11.2026) blocks contract windows.
for (const w of stored.windows) assert.ok(!(w.start >= "2026-10-24" && w.start <= "2026-11-14"), "no contract window during Mercury retrograde");
for (const w of stored.windows) {
  const wd = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short" }).format(new Date(w.start));
  const hr = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", hour: "2-digit", hourCycle: "h23" }).format(new Date(w.start)));
  assert.ok(wd !== "Sat" && !(wd === "Fri" && hr >= 14), `no window on Shabbat (${w.start})`);
}
const html = renderTimingReportBlock(stored);
assert.ok(html.includes("3 חלונות זמן מומלצים לחתימה על חוזה") || html.includes("חלונות זמן מומלצים"));
assert.ok(html.includes("בנסיגה") && html.includes("תקופות שעדיף להימנע מהן"), "avoid list shown");
assert.ok(timingReportForPrompt(stored).includes("להשתמש רק בתאריכים האלה"));
assert.ok(!/<script/i.test(renderTimingReportBlock({ ...stored, decisionHe: "<script>x</script>" })), "escaped");
assert.equal(parseTimingAsk({ targetAction: "resignation" }, now).decision, "job");
assert.equal(parseTimingAsk({ targetAction: "business_move" }, now).decision, "business");

const mail = timingReportEmailHtml(stored);
assert.ok(mail.includes("חלונות זמן מומלצים") && mail.includes("תקופות שעדיף להימנע מהן"), "email carries windows and avoid list");
assert.equal((mail.match(/<li /g) ?? []).length, stored.windows.length + stored.avoid.length);
assert.ok(mail.includes(stored.disclaimer.slice(0, 30)));
assert.ok(!/<details|class=/.test(mail), "inline styles only, mail clients drop classes");
assert.ok(!/<script/i.test(timingReportEmailHtml({ ...stored, decisionHe: "<script>x</script>" })), "escaped");
console.log("timing-report-view ok");
