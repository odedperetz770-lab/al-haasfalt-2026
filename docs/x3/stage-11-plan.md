# X4 stage 11: refund request form - plan (03.12.2026)

Source: `docs/x3/X4_COMMAND.md` stage 11. The fixed rules in `CLAUDE.md` win.

## What already exists (not rebuilt)
| Requirement | Where |
|---|---|
| Form in the refund-policy flow | `src/pages/refund-request.astro`, linked from `/refund-policy/`, the pay box and the order page (`?order=AS-…` prefill) |
| Saved in D1 | `refund_requests` (`migrations/0048`) + a `service_requests` row `refund_request` + `REFUND_REQUESTED` event |
| Mail to Oded (Resend) | `notifyOpsRecipients` in `handleSubmitRefundRequest` (`src/worker.ts`) |
| Confirmation to the customer | `sendEmail` in the same handler |
| Rate limit | `isRateLimited(ip)` → 429 |
| No money moves | the handler never calls PayPal |

## Gaps (built in this stage)
1. **Order check.** New `src/lib/refund-lookup.ts`:
   - `AS-######` → `service_requests.order_no` (not `refund_request` rows), then `lt_cases.order_no`.
   - revisionToken (64 hex, or a pasted `/revise/<token>` link) → `resolveRevisionWindow` → `service_requests` by id. Any window, open or expired: it is only an identifier.
   - Email: case-insensitive match on `contact_email` (`lt_cases.customer_email` or `lt_case_payments.payer_email` for legal-tech).
   - Order number or token given and not found, malformed, or email does not match → 400 with one message, nothing saved. One message for "not found" and "wrong email" so the form cannot be used to probe which order numbers exist.
   - Neither given → saved as today, and the mail to Oded says "לא מקושרת להזמנה".
2. **PayPal link in Oded's mail.** Latest `payments` row for the order (fallback `lt_case_payments`): with a capture id → `https://www.paypal.com/activity/payment/<captureId>`, otherwise the general activity page `https://www.paypal.com/myaccount/activities/`. The mail also shows the linked order number, status, paid amount and PayPal order id. Link only, no API call.
3. **revisionToken field.** One optional field under the order number field. Wording marked `TODO: תוכן ממתין לאישור עודד`.
4. The linked order is stored in the refund's own `service_requests.payload_json` (`linkedOrder`). No migration.

## Not changed
Existing wording on the page and in both mails; the customer mail; the table schema.

## Tests
`src/lib/x4-stage11.test.ts` on node:sqlite: order found + email ok, wrong email, not found, malformed, refund rows ignored, lt_cases, token ok / bad / unknown, unlinked, PayPal URL with and without capture. Source check that the handler returns before the INSERT on a failed lookup.
