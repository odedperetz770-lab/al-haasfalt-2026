# 301 redirects in effect (18.12.2026)

## New in this round

| From | To | How |
|---|---|---|
| every page without a trailing slash, e.g. `/shetach` | the same page with a slash, `/shetach/` | worker.ts: the asset layer's 307 becomes 301 |
| `http://` and `www.` on any page | `https://al-haasfalt.com` + the same path | worker.ts `wwwToApexRedirect` (already in place; the JavaScript redirect in BaseLayout was removed) |
| menu links `/documents/agreements/`, `/documents/letters/` | `/documents/#agreements`, `/documents/#letters` | links now point at the final address (the 301s stay for old links) |

## Existing rules (public/_redirects, checked live: 301 to a page that answers 200)

| From (with and without a trailing slash) | To |
|---|---|
| `/services/recruitment` | `/` |
| `/services/resume-builder` | `/services/cv/` |
| `/services/cv-executive` | `/services/executive-resume/` |
| `/services/goready` | `/goready/` |
| `/employers/business-consulting` | `/services/` |
| `/employers/flagship-lecture` | `/services/lectures/` |
| `/employers/agent-circles` | `/services/` |
| `/employers/pricing` | `/services/` |
| `/for-employers` | `/services/` |
| `/for-field-sales` | `/services/` |
| `/services/catalog` | `/services/` |
| `/tools` | `/services/` |
| `/tools/ceramics-list` | `/database/` |
| `/ar` | `/ar/goready/` |
| `/services/contract-check` | `/services/before-you-sign/` |
| `/services/contract-review` | `/services/before-you-sign/` |
| `/services/timing-analysis` | `/services/right-timing/` |
| `/services/tviat-maavid` | `/services/employer-claim/` |
| `/services/candidate-assessment` | `/services/match-employer/` |
| `/services/candidate-screening` | `/services/match-employer/` |
| `/services/screening` | `/services/match-employer/` |
| `/legal-ai` | `/services/legal-tech/` |
| `/services/commercial-database` | `/database/` |
| `/services/ticket-transfer` | `/services/driver-shield/` |
| `/services/ticket-nomination` | `/services/driver-shield/` |
| `/services/ticket-conversion` | `/services/driver-shield/` |
| `/services/hasava` | `/services/driver-shield/` |
| `/services/hasavat-dochot` | `/services/driver-shield/` |
| `/services/hasavat-duchot` | `/services/driver-shield/` |
| `/services/hasavat-doch` | `/services/driver-shield/` |
| `/services/legal-tech/driver-shield` | `/services/driver-shield/` |
| `/services/legal-tech/hasava` | `/services/driver-shield/` |
| `/services/legal-tech/ticket-transfer` | `/services/driver-shield/` |
| `/services/report-transfer` | `/services/driver-shield/` |
| `/services/driver-report` | `/services/driver-shield/` |
| `/services/fine-transfer` | `/services/driver-shield/` |
| `/services/traffic-report-conversion` | `/services/driver-shield/` |
| `/services/driver-nomination` | `/services/driver-shield/` |
| `/sitemap.xml` | `/sitemap-index.xml` |
| `/documents/agreements` | `/documents/#agreements` |
| `/documents/letters` | `/documents/#letters` |
| `/services/labor/hearing-notice` | `/documents/letters/hearing/` |
| `/services/labor/terms-of-employment` | `/documents/letters/conditions/` |
| `/services/consumer/aviation` | `/services/flight-compensation/` |
| `/services/rent` | `/services/deposit-recovery/` |
| `/services/demand-letters` | `/documents/letters/demand/` |
| `/services/cv-polish` | `/services/cv/` |
| `/cv-preview` | `/services/cv/` |
| `/services/small-claims-claim` | `/services/small-claim-filing/` |
| `/appeal/building_violations` | `/appeal/building_violations/` |
| `/appeal/parking` | `/appeal/parking/` |
| `/appeal/arnona` | `/appeal/arnona/` |
| `/appeal/business_license` | `/appeal/business_license/` |
| `/appeal/business_licensing` | `/appeal/business_licensing/` |
| `/appeal/building_inspection` | `/appeal/building_inspection/` |
| `/appeal/sanitation` | `/appeal/sanitation/` |
| `/appeal/noise` | `/appeal/noise/` |
| `/appeal/pikuah` | `/appeal/pikuah/` |
| `/appeal/supervision` | `/appeal/supervision/` |
| `/appeal/veterinary` | `/appeal/veterinary/` |
| `/appeal/tracker` | `/appeal/tracker/` |
| `/database/cnc-machining` | `/database/cnc_machining/` |
| `/services/legal-tech/goready` | `/goready/` |
| `/services/statement-of-defense` | `/services/statement-of-defense/` |
| `/legal/labor` | `/services/labor/` |
| `/terms` | `/terms/` |

MATCH pages (`/services/match*`, `/match/*`) answer 301 to `/services/` while MATCH is off (worker.ts).
