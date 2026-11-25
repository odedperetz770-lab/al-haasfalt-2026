# Search Operations foundation

Provider-neutral Search Console contracts cover property discovery, Search Analytics, URL Inspection, and sitemap reads/writes. Google writes are blocked unless an explicit `writesEnabled: true` capability is injected; production configuration remains disconnected.

## Official API findings (verified 2026-08-17)

- Properties retain their API identifier: URL-prefix values include protocol/trailing prefix; domain properties use `sc-domain:example.com`.
- Search Analytics supports query, page, country, device and search-appearance filters and returns clicks, impressions, CTR and average position. Empty results are valid and never mean indexed/not indexed.
- Response row limit is 25,000; exhaustive daily extraction pages by `startRow`, while the API exposes at most 50,000 rows/day/search type sorted by clicks. Page/query grouping can omit data and raises load cost.
- URL Inspection reports the indexed Google view, not a live crawl. It must be recorded as `performed: false` when no call occurred. Per-property quota is 2,000/day and 600/minute.
- Sitemap list/get accept read-only scope. Submit/delete require the full webmasters scope and remain disabled here.
- Least privilege starts with `https://www.googleapis.com/auth/webmasters.readonly`; full `webmasters` requires a separate explicit consent decision.
- A service account is a distinct Google identity and only sees a property after that identity is explicitly granted access. User OAuth reflects the consenting user's existing property permissions.

OAuth recommendation: share Google Operations' hardened vault, callback, encryption, token-health and audit primitives, but use a separate Search Console domain connection record. Reuse one Google identity/grant only through explicit incremental consent; never silently broaden Gmail/Calendar or Search Console scopes.
