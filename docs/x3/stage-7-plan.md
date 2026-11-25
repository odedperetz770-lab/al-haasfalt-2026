# X3 stage 7: home page + smart assistant (gaps only)

Oded: "מאשר מעבר לשלב 7" (31.10.2026). Focus he gave: the assistant ("עוזר חכם — במה לעזור?") must know every service that was added
and send each customer to the right one fast. Source of truth = `src/data/services.ts` + `src/consts.ts` (+ `src/lib/documents-hub.ts`,
which is the header's own source for the documents menu). A hidden service (flag off) is never offered.

## Exists / missing (scout, 31.10)
| Command item | State | Decision |
|---|---|---|
| 4 navigation cards on the home page | **exists**: `HelpChooser.astro` "במה אפשר לעזור?" (6 tiles) | keep; add the documents tile (stage 4 has no tile on home), move "לכל השירותים" to a row under the grid |
| 5 cards of the field / commerce division linked to stages 3–6 | **exists**: `MainServicesBand.astro` (6 flagship cards: CV, database, right timing, driver shield, small claim + defense, GoReady) | no change |
| Intent Triage Router, Haiku on the server, keyword mock | **exists**: `/api/concierge/route` → `concierge-agent.ts` (keywords + `generateText(email_routing)` = Haiku, cheap tier) | keep; own task `concierge_routing` (cheap) |
| One clarifying question for a vague request | **missing** | build (server + widget + home free-text box) |
| Assistant knows every service | **partial**: `SITE_CATALOG` is a hand list (19 rows); no documents items, no worsened-terms / deal-cancellation / ats-check / employee contract; still routes to paused interview-prep | derive from the sources; keep keyword rows as routing data |
| Home free-text router reachable | **partial**: the "אחר — כתיבה חופשית" box exists in HelpChooser but its only opener (chip row) is commented out; the floating assistant is hidden on mobile < 768 | add a visible opener button on HelpChooser (existing label) |
| Fixed rule 5 in the widget | "עניין משפטי" button + "משפטי" in the dialog subtitle | replace with the existing nav label "חוזים, זכויות ותביעות" |

Colours: `blue-*` / `amber-*` classes are already remapped to the warm palette in `global.css`, so no recolouring.

## Build
1. **`src/lib/ai-agents/catalog-match.ts` (new, pure, no data imports):** `CatalogEntry`, `Audience`, `norm`, `contractIntent`, `isExcluded`,
   `rankCatalog(text, audience, catalog)`, `matchCatalog(text, audience, catalog)` and
   `triage(text, audience, catalog)` → `{kind:"match", entry} | {kind:"clarify", options} | {kind:"none"}`.
   - match = one URL holds the top score. Same-URL rows (database agent/employer) count as one.
   - clarify = 2+ different URLs share the top score (max 4), or nothing matched and a generic word did:
     חוזה/הסכם, מכתב, תביעה, מסמך/טופס → a fixed option set per word (only categories present in the catalog, audience first, max 4).
2. **`src/lib/ai-agents/service-sources.ts` (new):** every visible service from `allServices` (title, purpose), `NAV_LINKS` children
   (label, description), the live `DOC_MODULES` items (label, module description) + the hub (`DOCS_HUB_HREF`, `DOCS_SECTION_LABEL`).
   Drops `isPausedRoute` and routes hidden by a flag (`HIDDEN_BY_FLAG`: `/services/evidence-transcript/` while `EVIDENCE_TRANSCRIPT_LIVE` is false). MATCH is already dropped by `dropMatch`.
   Dedupe by href without hash / with trailing slash; first source wins.
3. **`site-catalog.ts`:** `ROUTING` rows keyed by href (category, audience, keywords, optional existing `name`/`why`, `standalone` for the
   few real pages outside the menus: executive-resume, employer-claim, evidence-transcript). `SITE_CATALOG` = visible sources joined with
   ROUTING (name/why: the existing catalog text if the row had one, else the source's own title + purpose/description; no new wording),
   plus standalone rows that pass the paused/flag filter. Keeps exports `SITE_CATALOG`, `matchCatalog(text, audience)`, `catalogEntry`,
   `isExcluded`, `contractIntent`, `DEFAULT_ROUTE_BY_AUDIENCE`, adds `triageCatalog(text, audience)`, `assistantCatalog()` (minimal fields for the browser).
   Residential lease now goes to `/documents/agreements/lease/` (the stage 4 product). New rows: worsened-terms, deal-cancellation, ats-check,
   contract-construction (plain + employee), documents items (MOU, NDA, demand, hearing, termination, conditions, proofreading, articles).
4. **Server (`concierge-agent.ts`):** uses `triageCatalog`; AI prompt may answer `"clarify"` with 2–4 catalog categories (validated, else ignored);
   response adds `clarify?: {question, options:[{category,name,url,why}]}` while `target_service_route` stays filled (old callers keep working).
   New task `concierge_routing: "cheap"` in `ai-models.ts`.
5. **Widget (`LegalConciergeWidget.astro`):** client imports only `catalog-match.ts`; the catalog comes from the frontmatter as JSON (no services.ts SVG strings in the bundle).
   Clarify → question + option links (name + why, 44 px). One question only: an option is a direct link.
   One new chip "📂 מסמכים וחוזים" (label exists in `indexable-site.ts`) → generic → clarify. Rule 5 wording fix.
6. **Home (`HelpChooser.astro`):** documents tile (title `DOCS_SECTION_LABEL`, line TODO), the 6-tile grid stays 6, a row under it with
   "לכל השירותים והפתרונות ←" and "✍️ אחר — כתיבה חופשית" (opens the existing free-text box). The box renders clarify options.
7. Shared DOM helper `src/lib/concierge-clarify-dom.ts` for the options list (widget + home box).

## New wording (TODO: תוכן ממתין לאישור עודד)
- Clarify question: "כדי לכוון נכון: מה מהאפשרויות האלה הכי קרוב?"
- Documents tile line: "חוזה שכירות, מכתבים ליחסי עבודה, הגהה ומאמרים".
- Widget subtitle "חוזים, זכויות ותביעות · סוכני שטח · מעסיקים" and audience button "חוזים, זכויות ותביעות" (existing nav label, replaces "משפטי").

## Tests
`site-catalog.test.ts`: existing cases (interview prep → not the paused page), every visible source href has a catalog row,
no catalog URL is paused / MATCH / flag-hidden, new services routed (documents items, worsened-terms, deal-cancellation, ats-check),
clarify cases ("צריך חוזה", "צריך מכתב", "תביעה"), transcript never offered while the flag is off, server response carries `clarify` without keys.

## Not touched
Payment, prices, PayPal, `index.astro` text, MainServicesBand, the floating button's mobile visibility, `scripts/`, `src/lib/business-database/`.
