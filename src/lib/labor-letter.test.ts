import assert from "node:assert/strict";
import { cleanLetterHtml, laborLetterRefusal, maskEmail, validEmail } from "./labor-letter.ts";
import { isAnswerNotRewrite } from "./konus-guard.ts";
import { windowsTitle } from "./timing-report-view.ts";

const clean = cleanLetterHtml(`<p class="x" onclick="a()">שלום</p><script>alert(1)</script><a href="https://evil.example">קישור</a><img src=x onerror=1><style>p{}</style>2 < 3`);
assert.equal(clean, "<p>שלום</p>קישור2 &lt; 3");
assert.ok(!/<(script|img|a)\b/i.test(cleanLetterHtml(`<scr<script></script>ipt>x</script><img src="a>b" onerror=1>`)));

const now = Date.parse("2026-12-28T18:00:00Z");
const row = (service: string, status = "COMPLETED", created_at = "2026-12-28T17:00:00Z") => ({ status, created_at, raw_event_json: JSON.stringify({ customId: `${service}:1::::p1` }) });
const letter = `<p>${"אני מודיע על התפטרותי מהעבודה. ".repeat(6)}</p>`;
assert.equal(laborLetterRefusal(row("labor_resignation_standard"), "labor_resignation_standard", letter, now), null);
assert.ok(laborLetterRefusal(null, "labor_resignation_standard", letter, now));
assert.ok(laborLetterRefusal(row("labor_resignation_standard", "FAILED"), "labor_resignation_standard", letter, now));
assert.ok(laborLetterRefusal(row("cv_polish"), "labor_resignation_standard", letter, now), "another service's payment does not send a letter");
assert.ok(laborLetterRefusal(row("cv_polish"), "cv_polish", letter, now), "only the labor letters");
assert.ok(laborLetterRefusal(row("labor_wage_demand"), "labor_wage_demand", "<p>הזן את הפרטים</p>", now), "an empty letter is not sent");
assert.ok(laborLetterRefusal(row("labor_wage_demand", "COMPLETED", "2026-11-01T00:00:00Z"), "labor_wage_demand", letter, now));
assert.equal(validEmail(" Dana@Example.com "), "dana@example.com");
assert.equal(validEmail("a@b.co, c@d.co"), "");
assert.equal(maskEmail("dana@example.com"), "da***@example.com");

// The real answer that landed in a customer's form on 28.12.2026.
assert.ok(isAnswerNotRewrite("נא לספק טיוטה ברורה יותר. לא ניתן להבין את הטקסט הנוכחי."));
assert.ok(!isAnswerNotRewrite("קיבלתי הצעה מחברה אחרת ואני שוקל לעבור בשכר זהה."));
assert.ok(!isAnswerNotRewrite("הנתבע סירב לספק חשבונית, ולא ניתן היה להשתמש במוצר."));

assert.equal(windowsTitle(3), "3 חלונות זמן מומלצים");
assert.equal(windowsTitle(2), "2 חלונות זמן מומלצים");
assert.equal(windowsTitle(1), "חלון זמן מומלץ");
assert.equal(windowsTitle(0), "חלונות זמן מומלצים");
console.log("labor-letter tests passed");
