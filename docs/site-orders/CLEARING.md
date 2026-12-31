# Card and Bit for the whole site, through Invoice4U

`src/lib/clearing.ts` replaces only the way money is taken. Product, price, coupon, activation, mails and the account
page stay in the existing routes. `paypal.ts` asks `clearing.ts` first whether an order was paid there.
PayPal stays as the second option, and as the fallback when a switch is off.

## Hooks in the Worker entry file

```ts
import { handleClearing, runClearingSweep } from "./lib/clearing";

// Same `send` as the website orders. `next` runs one of our own routes inside the Worker, without a network call.
const clearingDeps = (env, ctx) => ({ send: siteOrderDeps(env).send, next: (req) => worker.fetch(req, env, ctx) });

// fetch(): next to handleSiteOrders, before the generic /admin and /api handlers
const clearing = await handleClearing(request, env, clearingDeps(env, ctx));
if (clearing) return clearing;

// scheduled(): in the existing every-minute cron. Do not add a cron.
ctx.waitUntil(runClearingSweep(env, clearingDeps(env, ctx)));
```

`worker` is the default-exported object of that file. Check two things there:

1. `env` is passed whole to `createCheckoutOrder`, `capturePayPalOrder` and `fetchOrderDetails` (they need `env.DB`).
2. `GET /order/success?token=<id>` accepts the id and activates the order linked in `checkout_quotes`.

Replace the site's own price wording "כולל מע״מ" with "מחיר סופי" in that file too (Oded is an exempt dealer).
Do not touch wording inside documents that customers write for themselves.

## Switches: `/admin/clearing`

Everything starts closed. A service charges by card only when the main switch AND its own switch are on.
Closing works at once, without a deploy. An order already paid is still completed.

## Opening a service

1. Open the main switch and one cheap service. Pay once with a real card.
2. Check: right sum, one charge in Invoice4U, the service opened, mail to the customer, a receipt (not a tax invoice).
3. "אומת" appears beside the service. Then open the next one. Check cancelling on every service; it is free.

An alert goes to Oded when a sum is wrong, an order is paid twice, a document is not a receipt, or a paid service did
not open after five tries. Refunds are made by hand in Invoice4U.

Morning was removed on 29.12.2026. Invoice4U is the only automatic issuer: receipts only, Oded is an exempt dealer.

The document of every payment is read from Invoice4U itself (`src/lib/receipt-check.ts`, 31.12.2026): type, number and
total. Allowed types are in one place, `ALLOWED_DOCUMENTS`. The log field `CreateDocumentType` is never used. Results are
in the `receipt_checks` table and in the last column at `/admin/clearing`.
