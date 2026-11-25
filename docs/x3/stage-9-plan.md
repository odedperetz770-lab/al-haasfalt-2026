# X4 stage 9: X3 services on the real PayPal flow + prices (plan)

Oded: "מאשר מעבר לשלב 9" (01.11.2026). PayPal Live stays as is: no change to `PAYPAL_MODE`, URL, keys, `paypal.ts` or the create-order / confirm-capture / webhook handlers' logic.

## Exists / missing (scout, checked against the code)
| Item | State |
|---|---|
| Amount set on the server only (`quoteCheckout`, catalog × qty − coupon, flat 5 ₪); the client amount is ignored | EXISTS |
| Release only after a server-checked capture: COMPLETED + ILS + service matches the request (`custom_id`) + amount within 0.05 (`verifyCapturedPayment`) | EXISTS (confirm-capture, webhook, order-return) |
| No double release: `captureReplayState` (already processed / bound to another request) + `activatePaidServiceRequest` skips PAID/COMPLETED + atomic claim PAID→IN_PROGRESS in `deliverDocument` | EXISTS |
| Orders stored in D1 (`payments`, `service_requests`, `lt_cases`) | EXISTS |
| `test_bypass` and the 100% coupon refused while PayPal is live (`paymentBypassAllowed`); `free` only for MATCH candidate (not X3); `bit` only by Oded (admin) | EXISTS |
| Customer email after payment (Resend, `buildBrandedCaseEmail`) + the download link on release (`deliverDocument`, per-service approve) | EXISTS. Automatic release only for articles; the other services wait for Oded's quick-approve (removing that is Oded's call, not done here) |
| Morning tax invoice: `issueTaxInvoiceReceipt` returns `not_configured` with no key | EXISTS as a mock until the key. Missing: the key |
| X3 services on the shared flow: small claim, defense, driver shield, employer claim, demand letters ×3, documents (agreements, letters, proofreading, articles), legal-tech | EXISTS (all use `ServicePaymentBox` → create-order) |
| Prices in `src/config/prices.ts` | MISSING: the list lives in `service-prices.ts` |
| Release gate on `handleAdminLegalDemandApprove` | MISSING (the letter page itself checks the status; the approve does not) |
| `activatePaidLegalTechCase`: hard-coded 5.0 + a second Morning invoice under the fixed id `DIRECT_PAYMENT` (the worker already invoices the real order) | BUG (no effect today: Morning not configured) |
| Fallbacks `?? 199` / `?? 30` in worker, `amount="5"` props on pages, `amountIls: 5` in `legal-demand.ts` | hard-coded |
| Tests with a mocked PayPal for success / failure / wrong amount / double release | MISSING (unit tests of the verifier exist) |
| `contract_check` (`/services/legal-tech/contract-check/`): pay box with a serviceId not in the catalog, so create-order answers 400; no request is linked | NOT FIXED: paying there would buy nothing. Oded's call (remove the box, or point it to before-you-sign) |
| `evidence_transcript`: hidden behind a flag, no release path | Unchanged (stage 6 notes) |

## Build
1. `src/config/prices.ts`: `LAUNCH_PRICE_ILS = 5` and `PRICES` with every catalog service (same values as today). `service-prices.ts` reads amounts from `PRICES`, `SITE_FLAT_PRICE_ILS = LAUNCH_PRICE_ILS`. Labels, D1 overrides, flat switch unchanged.
2. Hard-coded prices → `prices.ts`: worker fallbacks use `defaultAmountIls`; `legal-demand.ts` amounts = `LAUNCH_PRICE_ILS`; page `amount="5"` props = `String(LAUNCH_PRICE_ILS)`. Copy text ("5 ₪" in sentences) unchanged: it is wording, and `LivePrices` swaps it live.
3. `handleAdminLegalDemandApprove`: refuse unless PAID / WAITING_FOR_CLIENT / COMPLETED (same set as the letter page).
4. `activatePaidLegalTechCase`: the amount reads the order when one is passed, else `PRICES.legal_tech_case`; drop the duplicate Morning call. The worker does not pass the order today (that would touch the live payment path), so `lt_case_payments` records the list price and `DIRECT_PAYMENT`; the real amount and order id stay in `payments`.
5. `src/lib/x4-stage9.test.ts`: fake PayPal (`fetch`) + node:sqlite D1: success, failed (not COMPLETED / PayPal error), wrong amount, double release; prices single source; source checks of the gates.
