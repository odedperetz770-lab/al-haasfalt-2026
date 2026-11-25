# al-haasfalt.com — Master Plan

Last verified accurate: 2026-08-09, against live site + git history (`git log --oneline`) + direct curl/browser checks — not from memory. Update this file whenever a task's status genuinely changes; don't let it drift from reality.

Live counts as of this date (both derived dynamically in code, not hardcoded): **156 blog posts**, **7 service pages** (`src/content/blog-posts/*.md`, `src/data/services.ts`).

## Done (verified live, not just committed)

- robots.txt sitemap domain fixed (was pointing at dead `.co.il`)
- On-page SEO pass: titles/meta descriptions/H1s across main pages
- Person schema (Oded Peretz) + Organization schema — confirmed present in `/about` page source
- FAQPage schema on service pages with FAQ content
- Breadcrumb schema, reading time, related-articles block on blog posts
- Contact form: real AJAX submit with inline success/error (was a plain POST redirecting off-site)
- Blog search: fetches a build-time full-text index (`search-index.json.ts`), not just the current pagination page — verified live with a real query
- Micro-interactions: button hover/press, card image hover, scroll-reveal, stat count-up — all verified live
- Footer slogan
- Email obfuscation on all visible mailto links (reversed-string + JS reconstruction) — note: the Organization JSON-LD schema and a hidden Formspree form field still contain the plain address, which is normal/expected for those specific mechanisms, not an oversight
- `llms.txt` and Google Search Console verification file — both live (the GSC file 307-redirects internally on Cloudflare before resolving 200; that's fine, GSC's verifier follows redirects)
- `/services/lectures` page
- `/services/recruitment` renamed to `/services/candidate-assessment` with a 301 redirect
- Deploy pipeline fully fixed end-to-end (see `DEPLOYMENT.md`) — `git push` now reliably auto-deploys via Cloudflare
- Two candidate-facing paid services added: `/services/cv-polish`, `/services/interview-prep` (250₪ each), with a real PayPal Smart Buttons checkout wired up in **Sandbox mode**
- Homepage stat counters made fully dynamic: services count reads `allServices.length` from `src/data/services.ts` (currently 7), articles count reads `getAllPosts().length` (currently 156) — neither is hardcoded
- Services nav dropdown removed — "השרותים שלי" is now a plain link to `/services`, same styling as other nav items, on desktop nav + mobile menu + footer
- Internal linking regression found and fixed: 130 blog→services links had been silently wiped by an earlier Blogger re-sync commit; restored all 131 (verified live, sampled + spot-checked)
- Bulk missing-image audit: found and fixed 2 posts with no featured image (`2026-08-04-blog-post`, `2024-11-13-blog-post`) via licensed Adobe Stock photos
- Tools & Skills installed & verified: Context7 MCP (`upstash/context7`), Playwright CLI, Frontend-Design, UI/UX Pro Max, Claude-SEO, Superpowers.
- Agent Diagnostics: Legal refresh agent and Database crawler agent verified against public APIs, cron schedules and Cloudflare Worker endpoints.
- Unified Service Wizard Engine: Schema-driven wizard with live preview, template switcher, rule-based ATS matcher, and draft autosave implemented in `src/lib/wizard/` and `src/components/wizard/ServiceWizard.astro`.

## 2026-10-15 field-tools pass (local, verified in dev; not yet pushed)

- `/tools/new-client/` rewritten (was a 500: unbalanced markup). Org code login (demo `1234` = אבני סלע, in `src/data/field-orgs.ts`; client-side only, not security), agent locked as witness, full payment/order/invoice options, dynamic owners with camera ID photo, two signature pads, preview, clean A4 print, WhatsApp summary. Agreement + indemnity wording now follows the owners agreement PDF the user supplied (`field-orgs.ts`); clause 4ג was unreadable in the scan and is omitted, jurisdiction city is configurable per org.
- WhatsApp assistant + digital card rewritten compact; card has profile photo (also embedded in the vCard), Waze/site/areas, stays on screen after submit.
- Homepage: field/B2B tools first (desktop HelpChooser + mobile portal order); traffic ticket moved off the first screen. Nav: field tools added under סוכני שטח / מעסיקים.
- GoReady: every "ניתוח משפטי / ניתוח ראיות" wording replaced with hearing-prep framing; `/goready/` title/description fixed.
- Site assistant: "שכר דירה" was routed to wage claims; fixed with intent guard (also applied to the AI pick) + new catalog entries; tests in `site-catalog.test.ts`.
- 3 new CV designs: field, corporate, monochrome. Upsells added for CV polish and contract check.
- Open: internal links without trailing slash cost a 307 hop sitewide; new document templates need real generators; live payment test must be done by Oded.

## Published blog content (all live, all counted in the 156)

- Original HR-companies article + its 2 follow-ups (interview questions, commission plans) — 3-part series
- 2 more posts published in a later batch: professionalism throughout the sale, and the "I'll call you back" reliability post

## Open / not done — real gaps, not guesses

- **PayPal**: Sandbox Client ID is wired and confirmed rendering real checkout buttons on both service pages. Not yet done: an actual test purchase with a PayPal sandbox buyer account to confirm the full approve→capture flow, then swap `PAYPAL.sandbox` to `false` and the Client ID to the Live one in `src/consts.ts`.
- **GA4**: not installed. `ANALYTICS.gaMeasurementId` in `src/consts.ts` is intentionally empty. The `data-event` attributes on the new PayPal CTAs are inert until GA4 (or GTM) is actually wired in.
- **DMARC/SPF DNS records**: don't exist (`nslookup -type=TXT` returns nothing, `_dmarc` subdomain is NXDOMAIN). This needs direct Cloudflare DNS zone access — can't be done from the repo.
- **HTTP → HTTPS redirect**: `http://al-haasfalt.com` currently serves 200 directly instead of redirecting. Needs Cloudflare's "Always Use HTTPS" toggle (SSL/TLS → Edge Certificates) — DNS/dashboard-level, not repo-level.
- **Blog post URL shortening**: deliberately deferred as a large, separate effort (149+ long Blogger-style slugs). Not started.
- **"פיטורים" in the homepage hero copy**: flagged during a negative-wording sweep. This is deliberate problem-agitation copywriting ("an imprecise hire doesn't end in firing — it snowballs into...") that was explicitly approved as hero copy, not an oversight — but it's still the kind of word the sweep was built to catch. Needs an explicit decision: keep as intentional, or rephrase.
- **services → blog links (reverse direction)**: still zero. Only blog → services links exist. Never built; would be new work, not a restoration.
- **New article "ההבדל הקריטי בין אנשי מכירות שטח לאנשי מכירות משרדיים"**: full draft was written and shown for review in chat. Not saved as a file, not published, not approved yet.
- **mapping_table.md / posts_final_categorized.json**: referenced in the project skill docs as if they exist in this folder. They don't, and never did (checked full repo + git history). Fixed the skill docs to stop claiming this instead of recreating static snapshot files that would just go stale again — the real, always-current sources are `src/content/blog-posts/*.md` and `src/data/services.ts`.

## Standing rules for whoever works on this next

- Never stage/commit `package.json`, `package-lock.json`, or `.gitignore` — a separate, concurrent process modifies these independently.
- Never touch `.claude_backup/`, `claude-files.txt`, `doctor.txt`, `OmniRoute/`, `headroom/`, `strart-services.cmd` — not part of this project.
- Local builds on this machine intermittently crash with a native memory-allocation error under memory pressure (multiple Claude sessions + browser running at once) — this is an environment issue, not a code bug. Retry 2-3 times; if it keeps failing, push and let Cloudflare's build (separate resources) be the real verification, then check the live site.
