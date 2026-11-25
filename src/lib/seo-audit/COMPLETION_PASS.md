# Google Operations / SEO completion pass

Date: 2026-08-17. This is read-only analysis plus local reporting; no Search Console, Bing or IndexNow write occurred.

## Search Console and Bing evidence

No Search Console API implementation was found in any branch or commit. Commit `58d7b63` added `ALASPHALT/GOOGLE_BING.md` and `ALASPHALT/SEO_MASTER.md`: these are manual setup/checklist documents and explicitly say credentials are required. `public/googleca8537fd225573e5.html` (visible from `981ca57`) is an ownership-verification file, not an API credential. No Search Console service-account, OAuth token, refresh token, Application Default Credentials file, or Search Console API client exists locally.

Cloudflare's read-only secret-name listing succeeds and reports `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Wrangler does not reveal their values. Those secrets can support the new Google Operations OAuth flow after a callback is deployed, but they do not prove Search Console scopes, a user grant, property access or an authenticated Search Console session. Therefore:

- integration code exists: **no** for Search Console API;
- configuration references exist: **yes** (verification file, manuals, OAuth client secret names);
- usable Search Console runtime credential is locally available: **no**;
- authenticated Search Console API access succeeds: **no attempt was possible without a user/service-account grant**.

The likely URL-prefix property is `https://al-haasfalt.com/`, inferred from the canonical origin and verification file; this is not confirmation that the property exists or that the current OAuth client can access it. Real Search Analytics, sitemap submission state and URL Inspection results are unavailable. No Google indexing problem is claimed from local output alone.

Bing history: `4bdd0c1` added `public/BingSiteAuth.xml`; `e2300c0` added Bing verification and metadata. `src/consts.ts` contains the public IndexNow key and instructions; its public verification file is present. This establishes verification/configuration artifacts, not an authenticated Bing Webmaster API access path. The canonical provider contract and disabled-by-default submission behavior live only in `src/lib/indexnow/`; SEO Audit does not own a second provider abstraction.

## Implementation queue

### Priority 1 — indexing integrity

1. Connect Search Console with read-only `webmasters.readonly`/Search Console scopes through a separately reviewed integration; confirm the exact property rather than inferring it.
2. Retrieve Search Analytics for 7/28/90 days, submitted sitemap state, and representative URL Inspection results. Store only aggregates and inspection metadata; never store OAuth secrets in reports.
3. Editorially compare the three duplicate-title pairs and choose keep/merge/distinguish/canonical actions:
   - `2026-07-20-blog-post_532` ↔ `2026-08-05-blog-post_532`
   - `2026-07-08-blog-post_80` ↔ `2026-08-06-blog-post_80`
   - `2026-07-25-blog-post_7` ↔ `2026-08-05-blog-post_7`
4. Verify live responses/canonicals/sitemap after the next production deployment; local build evidence does not prove live indexing.

### Priority 2 — discovery and topical authority

1. Add `/tools/interview-questions/` and `/tools/onboarding-checklist/` to a useful tools/knowledge hub and relevant service/article contexts.
2. Implement the reviewed article↔service/tool and related-article recommendations from `content-link-map.json`. Do not auto-apply the 53 review-needed records.
3. Create editorial specifications for justified pillars: `/academy/field-sales/`, `/academy/field-sales-management/`, `/academy/recruiting-field-sales/`, `/academy/field-sales-career/`, and `/tools/`. Avoid duplicating service conversion copy.
4. Make “על האספלט — האקדמיה למכירות שטח” the navigation/knowledge architecture, not a repeated keyword phrase.

### Priority 3 — metadata and structured data

1. Add `BreadcrumbList` to service, article, tool and future product hierarchies.
2. Remove or substantiate the schema-only Agent Circles `price="3000"`; visitors currently are not shown that same offer. Do not expose an unapproved price.
3. Review duplicate titles and pagination title quality. Do not mass-rewrite descriptions that already exist.
4. Validate BlogPosting publisher/author/image relationships and ensure every structured value is visible/accurate.

### Priority 4 — performance

1. Three.js comes exclusively from `src/components/HeroOrb.astro`, used on the homepage. It is a 724,461-byte production chunk. It is dynamically imported after `load`/idle and skipped for narrow viewports, reduced motion and absent WebGL, so mobile does not request it under the current width check. The decorative effect is in the above-the-fold hero but is not needed for content. Safest proposal: replace it with CSS/SVG or preserve the fallback; otherwise measure whether the desktop-only decoration justifies the transfer.
2. PDF.js and Mammoth come from `src/lib/resume-extract-client.ts`, called only by `CvPolishForm` and `ResumeUploadForm`. They are dynamically imported after a user selects a PDF/DOCX, so they are not initial global payloads. PDF.js is used on CV Polish and Interview Prep; Mammoth follows the same interaction-only path. Preserve this isolation and verify chunks are not preloaded by future template changes.

## Service → article map summary

The generated dataset returns up to five title/label-supported candidates per service. Candidate Assessment: 5; Consulting: 4; Agent Circles: 5; Interview Prep: 2; CV Polish: 1; Onboarding: 1; Lectures: 0. Low counts are evidence of content gaps, not permission to add weak links.

## Pillars

Title/label-supported counts: broad field sales 99, management 4, recruitment 13, career/interview 2, tools/onboarding 1. The broad pillar needs a curriculum/navigation role to avoid cannibalizing articles. Narrow pillars should separate educational intent from transactional service pages. Career and tools need editorial expansion before becoming large hubs.

## Future database SEO

- Category hub: `/data/{category}/`
- Region hub: `/data/region/{region}/`
- Sellable pack: `/data/{category}/{region}/`

Only real, quality-approved, sufficiently populated, useful and sellable combinations may be indexable. Eligible pages use self-canonicals, category→pack and region→pack links, `BreadcrumbList`, and `Product`/`Offer` only for a genuine visible offer. Empty, preview-only, duplicated or unavailable combinations must not be indexable or included in the sitemap. Never manufacture category×region pages for coverage.

## Deferred frontend work

Claude/frontend should implement reviewed hub navigation, tool discovery, contextual link placements, breadcrumbs, the Agent Circles schema correction, duplicate-content editorial decisions, and any Three.js replacement. No frontend file was changed in this pass.
