# Business Database Engine v1

## Architecture and data flow

`RawResearchRecord` is the provider-neutral boundary. Source adapters convert public-source payloads into raw records and field evidence. The engine then normalizes values, maps category hints, assigns an editable locality/region, evaluates duplicate candidates, proposes one evidence-resolved master business, scores quality/freshness, and emits manual-review items where confidence is insufficient.

Accepted masters form one knowledge base. Category relationships let the same business appear in several category × region packs without duplicating the business entity.

## Evidence and resolution

Evidence attaches a source and timestamp to a specific field/value. Independent corroboration raises confidence. Master resolution prefers the best-supported value while retaining alternate names, contacts, websites, evidence, and meaningful conflicts. It never treats one provider as absolute truth.

## Deduplication

Strong identifiers—public business number, normalized mobile, and canonical domain—carry the most weight. Names, locality, address, and landline provide supporting evidence. `probable_duplicate`, `possible_duplicate`, and contradictory matches require review; uncertain records are never auto-merged.

## Quality and freshness

Quality remains multi-dimensional: identity, contact, location, category, evidence, freshness, and duplicate risk. The practical level is `excellent`, `good`, `usable`, `weak`, or `review_required`. Freshness uses configurable collected/verified age thresholds and returns `fresh`, `aging`, `stale`, or `unknown`.

## Pilot and packs

`NORTH_CERAMICS_SANITARYWARE_PILOT` targets North-region ceramics/porcelain and sanitaryware businesses, including businesses in both categories. Locality mappings are geographic, multilingual, editable, and designed for systematic expansion across all communities.

The in-memory pack builder selects active, quality-qualified masters by category and region, excludes unresolved reviews/duplicates, fixes the price at 2,000 agorot ILS, and produces contact rows plus aggregate completeness and freshness metrics.

## Adapters and persistence

The source registry describes future integrations. Google, Meta, Easy, Dapei Zahav, official-site, and manufacturer-directory adapters are deliberately offline stubs. Real integrations implement `ResearchIngestionAdapter` without leaking provider SDK types into the domain.

Domain models contain no database-specific behavior. Proposed normalized tables can be implemented later in Cloudflare D1 or Postgres/Supabase.

## Intentionally deferred

- external API calls, scraping, OAuth, credentials, and SDKs
- database migrations and repositories
- automatic merge, scheduling, refresh, or retry jobs
- admin/customer UI, file uploads, payments, and downloadable files
- AI category mapping, transliteration, and deduplication
