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

## 2. Payments: Invoice4U, closed until Oded opens them

`src/lib/invoice4u.ts` is a generic client (hosted page + lookup of the charge in Invoice4U's own log) for any paid service.
The website flow uses it through `src/lib/site-orders/payments.ts`. Nothing is charged unless BOTH are true:
the key is set, and Oded turned the switch on at `/admin/site-orders` (stored in D1, so closing needs no deploy).

| Cloudflare setting | Value |
|---|---|
| `I4U_API_KEY` (secret) | The API key. Entered straight into Cloudflare. Never in git, chat, mail or logs. |
| `I4U_ENV` | leave out = QA. `live` = the real terminal. |
| `I4U_METHODS` | leave out = card. `card,bit` only after Invoice4U confirmed Bit on this terminal. |
| `I4U_DOCS` | leave out = no document. `on` only after a QA charge produced a **receipt (type 2)**. |

- Oded is an exempt dealer (עוסק פטור): receipts only, never חשבונית מס or חשבונית מס/קבלה, and no "כולל מע״מ" anywhere on the site.
  With `I4U_DOCS=on`, a charge that produced another type, or none, sends Oded an alert.
- Notice address: `POST /api/site-orders/callback`. Its content is never trusted; it only triggers the lookup.
- A paid order whose notice was lost is found by the daily job.
- Refunds are not automatic: the admin screen shows what to return and records that it was returned.
- No American Express. The buttons do not promise "all cards".

`SITE_ORDERS_PAYMENTS=simulation` walks the flow without money. It is ignored on al-haasfalt.com and its subdomains.

## 3. Before it goes public

The service is live but unlisted: `BW_LISTED = false` in `src/data/business-website.ts` keeps it out of the menus, the
service lists and the sitemap, and noindex. When Oded says so, turn it to `true`.

- [ ] Oded approves the text of `/services/business-website/terms/` and a lawyer reads it (it replaces the general
      refund clauses for this service). Then remove `noIndex` and link it from `/refund-policy/`.
- [ ] One real order on the preview host with real mail, a photo from an iPhone (HEIC) and a video.
- [ ] `ANTHROPIC_API_KEY` present: without it the questionnaire still works, with rule-based advice only.
