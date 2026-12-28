# Website orders (business-website, stage 2): connecting it

Everything lives in `src/lib/site-orders/`, `src/data/site-order.ts`, `src/scripts/site-order-project.ts` and
`src/pages/services/business-website/{start,project,terms}.astro`. The Worker entry file was not read or changed.

## 1. Two hooks in the Worker entry file

```ts
import { handleSiteOrders, runSiteOrdersDaily } from "./lib/site-orders";

// `send` must use the site's existing mail sender.
// to === "oded" means the owner's own alert inbox, taken from the existing env setting. Never hardcode an address.
const siteOrderDeps = (env) => ({ send: async ({ to, subject, html }) => { /* existing sender */ } });

// fetch(): before the static assets fallback and before the generic /admin and /api handlers
const site = await handleSiteOrders(request, env, siteOrderDeps(env));
if (site) return site;

// scheduled(): once a day only (the cron fires every minute), e.g. at 08:00 UTC
ctx.waitUntil(runSiteOrdersDaily(env, siteOrderDeps(env)));
```

`send` must throw when a mail was not accepted: the order's log then shows it.
Routes: `/api/site-orders*` (client) and `/admin/site-orders*` (Oded, existing `admin_session` cookie; check that the login
page honours `?next=`, or drop it). If `run_worker_first` is a list, add both.
Tables are created on first use in `DB`. Client files go to `EVIDENCE_FILES` under `site-orders/<order>/`.
**Check that no other clean-up job deletes unknown keys from that bucket.**

## 2. Payments: closed until the card + Bit provider is connected

No provider is connected. The three buttons are shown; pressing one stores the client's approval and says that
online payment is not open yet and that nothing was charged. Oded can record money he received on the admin screen.

`SITE_ORDERS_PAYMENTS=simulation` walks the whole flow without money. It is ignored on al-haasfalt.com and its
subdomains; use it only on a preview host. Do not set it in production.

To connect the provider: write one `PaymentProvider` (`src/lib/site-orders/payments.ts`) and return it from `activeProvider()`.

- `start`: the amount comes from the stored order. `confirm`: ask the provider's server, never trust the return URL.
- A server notice (webhook) should load the order and call `settle()`, then send the same mails as `afterPayment()`.
  Without it, a client who pays and closes the tab stays on the payment stage.
- Tax documents (`tax-invoice.ts`) are NOT issued by this flow yet. Decide the document type with the accountant first.
- Refunds are not automatic: the admin screen shows what to return and records that it was returned.

## 3. Before it goes public

- [ ] Oded approves the text of `/services/business-website/terms/` and a lawyer reads it (it replaces the general
      refund clauses for this service). Then remove `noIndex` and link it from `/refund-policy/`.
- [ ] VAT wording: the sales page says "כולל מע״מ". Confirm with the accountant that it fits the registration.
      The new pages say "מחיר סופי".
- [ ] One real order on the preview host with real mail, a photo from an iPhone (HEIC) and a video.
- [ ] `ANTHROPIC_API_KEY` present: without it the questionnaire still works, with rule-based advice only.
