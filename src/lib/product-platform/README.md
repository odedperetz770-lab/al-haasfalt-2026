# Asphalt Product Platform Foundation

This folder is the UI- and provider-neutral product domain for Asphalt. It describes what Asphalt offers, who each offer serves, how it is priced and fulfilled, its state, calls to action, relationships, readiness, and the views needed by future product-hub and admin interfaces.

## Boundaries

- No pages, components, payments, forms, APIs, database schema, or provider SDKs are implemented here.
- Prices use integer minor units (`amountMinor`); `25000` means ₪250.00.
- Unknown prices remain `not-defined`, `inquiry-only`, or `externally-invoiced`.
- Future offers remain explicit `coming-soon` records and cannot be purchased.
- The Business Database bridge reads the existing `BuiltDatabasePack` type and converts eligible packs into product records without changing the Business Database engine.
- The marketing bridge emits a provider-neutral context compatible with a future distribution asset; it does not import or mutate marketing infrastructure.

## Main entry point

Import `ProductPlatform` from `./index`. It exposes the initial catalog and named lookup, filtering, relationship, hub-view, admin-view, and validation operations. Lower-level functions remain independently reusable.

## Readiness and sellability

General readiness evaluates product configuration by type. Database-pack sellability separately evaluates record count, usable quality, freshness, unresolved review items, duplicate risk, contact completeness, and average quality against configurable thresholds. These checks are advisory domain results; they do not publish, charge, or fulfill anything.

## Extension pattern

Add a catalog product with stable identifiers, reference only registered audiences and groups, declare pricing and fulfillment honestly, then run `ProductPlatform.validate()`. Add relationships or future bundles only with valid product codes. Provider-specific checkout, publishing, analytics transport, and fulfillment adapters should live outside this core.
