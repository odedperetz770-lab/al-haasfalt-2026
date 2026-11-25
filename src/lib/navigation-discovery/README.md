# Navigation & Product Discovery Foundation v1

This module helps visitors choose a relevant product world before seeing individual offers. Its hierarchy is Site → Product World → Product Group → Product → CTA/Destination, keeping Asphalt usable as the catalog grows.

It provides separate primary and utility/footer navigation, four Product Hub worlds sourced from Product Platform groups, configurable exposure tiers and density limits, prominent entry CTAs, a bounded desktop mega menu, and a mobile-first accordion contract with progressive disclosure.

The discovery engine asks two required and one optional question, evaluates declarative rules without AI, and returns ranked products, existing CTAs, explanations, availability, and a fallback group. Search uses a small Hebrew-aware in-memory index and supports Product Hub filters.

Business Database discovery adapts `BuiltDatabasePack` read-only into category/region selectors, quality and freshness summaries, sellability, pricing, related packs, pack filters, and contact-oriented purchased-record filters.

`PackBusinessRow` currently has category IDs but no distinct sub-category field, so the filter contract reserves `subCategoryIds` without applying it. Verified-only, verification date range, minimum source count, and conflict/review filters should be added when pack rows expose the corresponding provenance and review state; they must not be inferred.

The module also defines breadcrumbs, stable route descriptors for unknown routes, semantic badges, empty states, cross-navigation, analytics and attribution contracts, accessibility and interaction semantics, and structured validation for density, references, hierarchy, routes, priorities, and legal separation.

No UI, CSS, components, live routes, analytics transport, external search, payments, waitlists, database access controls, or production URL generation are implemented here. Those remain deliberately deferred.
