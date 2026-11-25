# SEO, indexing and content-discovery audit

Audit date: 2026-08-17. Scope: generated local static site at `ea46a61` plus this isolated backend branch. No Search Console/Bing account data and no live-server crawl were available, so index status, selected canonical, last crawl, impressions, clicks, CTR and position are unknown.

## Generated-site facts

- Build produced 190 pages: 189 canonical HTML routes plus `/search-index.json`. Sitemap contains exactly 189 URLs and robots points to `https://al-haasfalt.com/sitemap-index.xml`.
- All 189 HTML pages have a non-empty description, canonical and exactly one H1. Generated internal links resolve locally after excluding the literal client-side `/blog/${e.slug}` template string. No redirect chains were found in the two configured 301 rules.
- True orphan routes (zero generated inbound links): `/tools/interview-questions/` and `/tools/onboarding-checklist/`. Legal pages are discoverable through footer/context and should remain utility/footer content.
- Three duplicate title pairs exist: `2026-07-20-blog-post_532` + `2026-08-05-blog-post_532`; `2026-07-08-blog-post_80` + `2026-08-06-blog-post_80`; `2026-07-25-blog-post_7` + `2026-08-05-blog-post_7`. They require editorial comparison/canonical decisions, not automatic rewriting.
- All 156 Markdown articles declare image and description metadata. Slugs are date/import identifiers rather than descriptive, but changing them now would require permanent redirects and evidence from Search Console; defer.
- Pagination pages are canonical and in the sitemap. Review whether pages 2–16 provide useful discovery and appropriate titles; do not canonicalize them all to page 1.

## Architecture and opportunities

The archive has real depth around field sales but lacks explicit pillar/hub structure. The positioning “על האספלט — האקדמיה למכירות שטח” is supported by article volume and service specialization, yet users cannot traverse topic clusters. Recommended hubs: field-sales practice; field-sales management; recruitment/assessment; CV/interview; onboarding; compensation/commission; objections; collections/customer service. Use actual title/body classification and manually review low/multi-match cases.

High-confidence article → destination examples:

- `2024-11-13-blog-post_1`, `2024-11-18-blog-post_10`, `2024-11-18-blog-post_32`, `2026-06-26-blog-post_89` → candidate assessment (recruitment decision support).
- `2026-07-01-blog-post_52` → CV Polish (CV preparation).
- `2024-11-20-blog-post_8`, `2026-08-05-blog-post_05` → Interview Prep and interview-questions tool.
- `2024-11-21-blog-post_94` → onboarding service and checklist.
- `2026-06-30-blog-post`, management/target articles → consulting; field-pressure/team articles → Agent Circles only after editorial relevance review.

Service → knowledge examples: candidate assessment should link to 3–5 recruitment/selection articles and interview tool; Interview Prep to interview articles/tool; CV Polish to CV article; onboarding to onboarding article/checklist; consulting to management/system articles; Circles to field-pressure/collections articles. These are frontend changes deferred to Claude.

## Metadata, schema and performance

Titles/descriptions exist sitewide; three title duplicates need review. Inspect BaseLayout templates for consistent brand suffix lengths rather than mass rewriting. JSON-LD types present include Person/ProfessionalService graph, Service, BlogPosting and tool schemas. BreadcrumbList is absent from the inspected templates. `ServiceSchema` accepts price; compare every rendered offer with visible copy, especially Agent Circles, and remove schema-only prices rather than revealing an unapproved price.

Largest production chunks: Three.js 724,461 bytes, Mammoth 491,845 bytes and PDF.js 427,548 bytes. The >500 kB warning is caused by Three.js. Safest next step is route/component-level dynamic loading for interactive hero/document tools and measuring field Core Web Vitals after deployment. Local output cannot establish LCP, CLS or INP.

## Search engines

For Google general pages: crawlable canonical links + sitemap + internal links, then Search Console sitemap/Page Indexing/URL Inspection/Search Analytics. Do not use Indexing API: Asphalt pages are not JobPosting or BroadcastEvent-in-VideoObject pages. For Bing and participating engines, IndexNow is suitable for publish/update/delete notifications once a key and durable idempotent delivery are configured; notification is not an indexing guarantee.

No frontend/template/content bodies were changed. Machine-readable inspection priorities, cluster rules, an IndexNow adapter contract and future database URL rules live in `index.ts`.
