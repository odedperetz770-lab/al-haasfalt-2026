# Deployment — al-haasfalt.com

Verified accurate 2026-08-09 by directly diagnosing a real production outage (deploys silently failing for days) and confirming the fix end-to-end. This is not a guess or a copy of generic Cloudflare docs.

## Actual hosting

**Cloudflare Workers** (the unified Workers + static-assets product), project name `al-haasfalt-com`, account ID `34a219a0e962444ff2459514b1929f3c`. **Not** Netlify, **not** Cloudflare Pages as a separate product — an earlier session spent significant time on a decoy Netlify project (`lively-choux-86ccfc`) that has zero connection to this domain. If in doubt, check the `Server:` response header on the live domain (`cloudflare`, not `Netlify`).

## Go-live checklist

See `docs/GO_LIVE.md`. Production deploys when `main` is updated (GitHub Actions + Workers Builds). A red `Workers Builds` check on a **feature-branch PR** is often the production-only git integration, not a failed Astro compile — confirm with `npm run build` and `npx wrangler deploy --dry-run`. Node for builds: `22.12.0` (`.nvmrc`).

## How a deploy actually happens

1. `git push` to `main` on GitHub (`odedperetz770-lab/-al-haasfalt.com`).
2. Cloudflare's git integration ("Workers Builds") detects the push and runs a build in its own container.
3. Build step runs whatever command is configured in the Cloudflare dashboard under **Settings → Build → Build configuration**. This must be `npm run build` — it does **not** default to that; if it's set to "None," nothing builds and the deploy step fails with "dist not found."
4. Deploy step runs `npx wrangler deploy`, which reads `wrangler.jsonc` at the repo root and uploads `./dist` as static assets.

## Required repo-level config (already in place, don't remove)

- **`wrangler.jsonc`** at the repo root:
  ```jsonc
  {
    "name": "al-haasfalt-com",
    "compatibility_date": "2026-08-07",
    "assets": {
      "directory": "./dist",
      "not_found_handling": "404-page",
      "run_worker_first": ["/api/*", "/admin/*", "/cv-polish/portal/*", "/goready/api/*", "/services/contract-construction/api/*", "..."]
    }
  }
  ```
  `not_found_handling: "404-page"` serves `404.html` for missing **assets**. Without `run_worker_first` on `/api/*` (and admin/portals), those paths never reach `src/worker.ts` and look like a static 404. Keep the Worker-first list in `wrangler.jsonc` in sync with live Worker routes. (`wrangler.jsonc` is the source of truth for the full list; `src/worker-routing.test.ts` fails `npm test` when `src/worker.ts` routes a non-`/api` path that the list does not cover.)
  Without this file, `wrangler deploy` runs an auto-config wizard that tries to turn the site into an Astro Cloudflare *Worker* (SSR adapter) — this site is 100% static and doesn't need or want that. The auto-config previously crashed builds outright (`@astrojs/cloudflare` version mismatch with the installed Astro version).
- **`public/_redirects`**: only plain Cloudflare-compatible syntax (`/from /to 301`). Netlify-only syntax like a trailing `!` force-flag will make Cloudflare reject the *entire* file and fail the deploy step, even after a successful build. (This exact bug shipped once — `301!` on an old HTTP→HTTPS rule that was never actually needed, since Cloudflare's own "Always Use HTTPS" toggle handles that at the edge, not the app layer.)

## Required dashboard-level config (can't be set from the repo)

- Settings → Build → **Build command** = `npm run build`. If this ever silently reverts to "None," deploys will start failing again with no code change to blame.
- SSL/TLS → Edge Certificates → "Always Use HTTPS" — not yet enabled as of this writing (see MASTER_PLAN.md open items).
- DNS zone (SPF/DMARC TXT records) — not yet configured.

## Manual deploy / emergency bypass

If the git-triggered pipeline is broken and needs to be bypassed to get a fix live immediately:
```bash
npm run build
CLOUDFLARE_API_TOKEN="<token>" npx wrangler deploy
```
Requires a Cloudflare API token with **Account → Workers Scripts → Edit** and **Account → Cloudflare Pages → Edit** permissions (created at dash.cloudflare.com/profile/api-tokens → Create Token → Custom Token). This bypasses the dashboard Build command setting entirely, so it works even if that's misconfigured — but doesn't fix the underlying pipeline, only that one deploy.

## Pay-box regression guards (2026-10-07 incident)

Commit `c704322` truncated `src/components/PaymentGate.astro` and `src/pages/services/cv-custom.astro` to 0 bytes. Astro then dropped the `ServicePaymentBox` from 11 paid pages with no build error. Two guards now stop this:

- **Before build** (`npm run deploy-guard`, runs in CI): fails if any `src/**/*.{astro,ts,tsx,mjs,css}` is empty or whitespace-only, or if `PaymentGate.astro` lacks `<slot`.
- **After build**: run `node scripts/verify-dist.mjs` after `npm run build`. It asserts that every page built from `src/pages/services/**` or `src/pages/goready*` that imports `ServicePaymentBox` contains the `data-coupon-apply` marker, and that no `dist/**/*.html` is under 500 bytes unless it is a meta-refresh redirect or a verbatim `public/` file (e.g. the Google verification stub). `deploy-guard` calls this automatically when `dist/` exists, so a local `npm run build && npm run deploy-guard` covers both.

Logic lives in `scripts/lib/guard-checks.mjs`; tests in `src/lib/guard-checks.test.ts` (run by `npm test`).

## Verifying a deploy actually landed

The Cloudflare deployments API can be polled directly:
```bash
curl -s "https://api.cloudflare.com/client/v4/accounts/34a219a0e962444ff2459514b1929f3c/workers/scripts/al-haasfalt-com/deployments" \
  -H "Authorization: Bearer <token>"
```
Compare the latest `version_id` against a known baseline. Note: the live site sits behind Cloudflare's edge cache — `curl` right after a deploy can show stale content; add `-H "Cache-Control: no-cache"` or follow up with `-L` to be sure you're not looking at a cached response.

## Local build reliability (separate issue, not deploy-related)

`npm run build` on the local dev machine intermittently crashes with a native `memory allocation ... failed` error (a Rust-level panic in esbuild/rolldown) under memory pressure — unrelated to code correctness. Retrying 2-3 times almost always succeeds. Cloudflare's build runs in a separate, unaffected environment, so a local build failure is never a reason to doubt a push — verify against Cloudflare's build result instead.
