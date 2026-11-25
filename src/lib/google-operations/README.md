# Google Operations

Provider boundary for Asphalt Gmail and Google Calendar operations. It uses REST/fetch so Customer Communication never imports Google wire types.

## Safety and flow

- OAuth uses authorization-code + PKCE, state consumption, offline access and minimal operational scopes. Tokens are never logs; the persistence contract stores AES-GCM envelopes encrypted with a versioned key supplied through a Cloudflare secret.
- Gmail ingestion is accepted only through a known thread/provider/request reference or a unique exact email. Names never establish identity. Unknown or ambiguous mail is manual review.
- Provider notifications are hints. A durable receipt deduplicates them, then workers re-fetch authoritative history/events. Gmail history `404` and Calendar sync `410` force full reconciliation. Watches are renewed before expiration.
- Sends, timeline events, labels and bookings require durable idempotency records. Gmail does not accept a provider idempotency key; Calendar can additionally use a stable valid event ID.
- Complaints, legal/privacy messages, payment disputes, unknown classifications and explicit human requests cannot receive an automatic substantive reply.
- Calendar is authoritative: proposed slots are filtered by rules, checked with free/busy, and checked again immediately before creation. Timezones remain explicit. Recurring instances are consumed via `singleEvents` for conflict checks.

## Configuration required later

Cloudflare secrets: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and a versioned AES-GCM key (for example `GOOGLE_TOKEN_KEY_V1`). Non-secret configuration: redirect URI (must be the apex HTTPS callback registered in Google Cloud — MATCH `https://al-haasfalt.com/api/match/auth/google/callback`, admin Gmail `https://al-haasfalt.com/admin/google/callback`; JS origin `https://al-haasfalt.com`), Gmail Pub/Sub topic, operational Gmail account/label scope, operational calendar ID, timezone, and webhook origins. Google Cloud must enable Gmail and Calendar APIs, configure the OAuth consent screen and redirect URI, grant Pub/Sub publish rights to Gmail's service account, and configure verified domains.

No route, deployment, credential, production migration, scheduler or live webhook handler is included. A runtime composition layer must implement the repositories, verify callback/webhook transport context, schedule renewal/retries, and expose operator controls.

## Official operational basis

See Google Identity OAuth, Gmail API scopes/history/watch/push, and Calendar scopes/events/sync/push documentation. Restricted Gmail scopes may require OAuth verification and a security assessment when server-side data is stored or transmitted.
