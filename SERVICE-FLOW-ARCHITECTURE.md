# SERVICE-FLOW-ARCHITECTURE.md

Planning + as-built document for turning "אספלט" into a unified platform managing live services, databases, and client workflows.

**Status as of 2026-10-07:**
- **Infrastructure:** Real Cloudflare D1 (`al-haasfalt-services`, ID `27e124cb-4d89-4e6c-9ae6-a983dec7562b`), R2 Buckets (`al-haasfalt-cv-files`, `al-haasfalt-evidence`), Browser Rendering (`BROWSER`), Workers AI (`AI`), and Secrets (`ADMIN_SECRET`, `ANTHROPIC_API_KEY`, `GOOGLE_PLACES_API_KEY`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `RESEND_API_KEY`) are fully provisioned and live.
- **Unified Service Wizard Engine:** Built in `src/lib/wizard/` (schemas, types, config) and `src/components/wizard/ServiceWizard.astro` (RTL split-screen form/live preview, template switcher, rule-based ATS check, draft autosave).
- **Service Schemas:** `cv-polish` live pilot schema configured; legal services (`before-you-sign`, `small-claim`, `driver-shield`) configured as draft schemas with `status: 'disabled'` awaiting Oded's legal approval.
- **Automated Agents:** Legal Database Refresh Agent (`.github/workflows/legal-refresh.yml` + Worker endpoint) and Database Crawler Agent (`.github/workflows/database-crawler.yml` + `src/lib/business-database/crawler-agent.ts`) are wired and operational.

---

## 0. Audit — current state (as of this writing)

1. **Project structure**: Astro (`src/pages`, `src/components`, `src/lib`, `src/layouts`), static output to `dist/`, deployed to Cloudflare Pages/Workers. Content collections for blog posts (`src/content/blog-posts`). `src/data/services.ts` holds the existing static service-page metadata.
2. **Framework/stack**: Astro 7 (static build) + Tailwind v4 + TypeScript. No React/Vue/Svelte — all interactivity is vanilla `<script>` in `.astro` files. Deployment: Cloudflare Pages serving `dist/` as static assets, with **one custom Worker entry point** (`src/worker.ts`, wired via `wrangler.jsonc`'s `main` field) that intercepts specific API routes and falls through to static-asset serving for everything else. This is a hand-built alternative to Astro's Cloudflare SSR adapter (chosen because that adapter previously broke the build — documented in `DEPLOYMENT.md`).
3. **Existing forms system**: no shared "forms framework." Two independent, unrelated mechanisms exist today:
   - `ContactForm.astro` → POSTs directly to an external **Formspree** endpoint (SaaS, zero backend code, no Astro/Worker involvement).
   - `ResumeUploadForm.astro` → POSTs JSON to `/api/submit-resume`, handled entirely by hand-written logic in `src/worker.ts`.
4. **Current form/email handling**: Formspree handles its own delivery for the contact form. The resume form's Worker code calls the **Resend** API directly (`https://api.resend.com/emails`) with the file as a base64 email attachment. This is exactly the pattern your new instructions say to stop using for resumes/CVs.
5. **Backend/database/serverless infra**: Only Cloudflare Workers compute exists. **No database of any kind is provisioned** — `wrangler.jsonc` declares just the `assets` binding, nothing else (no D1, no KV, no R2, no Durable Objects).
6. **How user data is stored today**: it isn't. Resume submissions are validated, mailed, and forgotten — no row is ever written anywhere. Rate-limiting in `worker.ts` is an in-memory `Map`, which resets on every redeploy and doesn't work across Cloudflare's distributed edge isolates (documented as a known limitation in the code's own comments).
7. **File upload system**: exists but minimal — `ResumeUploadForm.astro` extracts text client-side (see #10) and base64-encodes the file itself, sending both as JSON to the Worker, which forwards the file as a raw email attachment. **No storage layer exists** — the file is never written to disk, R2, or anywhere else; it only ever exists transiently in the request payload and the outgoing email. Good news: nothing is currently exposed at a public/guessable URL. Bad news: there is nothing to build the "admin uploads a revision, client gets a secure link" flow on top of yet.
8. **Auth/admin system**: **none exists.** No login, no sessions, no admin routes, no user accounts anywhere in the codebase.
9. **Email sending system**: Formspree (contact form, SaaS-managed) and Resend (resume form, custom code, currently non-functional in production because `RESEND_API_KEY` was never set as a Cloudflare secret — flagged in an earlier session, still unresolved).
10. **Existing infra reusable for the new services**: the Worker entry point and its routing pattern (`if (url.pathname === "/api/x" && method === "POST")`) is reusable and worth keeping — I'll extend it rather than replace it. `mammoth` + `pdfjs-dist` (browser-safe PDF/DOCX text extraction, already installed and used in `ResumeUploadForm.astro`) directly solves the "Workers can't run Node-dependent PDF parsers" problem — client-side extraction is already the working pattern and should carry over to the new services unchanged.

**Conclusion: nothing to reuse for storage, files, or admin — those three have to be built from scratch.** The Worker routing pattern and client-side text-extraction pattern carry over as-is.

---

## 1. Proposed stack additions

| Need | Proposed tool | Why |
|---|---|---|
| Structured records (requests, candidates, files, revisions, billing, meetings) | **Cloudflare D1** (serverless SQLite) | The workflows are genuinely relational (a request has N candidates, a candidate has files, a request has a revision history) — a flat KV store would make "all requests with status=NEW" or "all files for candidate X" awkward. D1 gives real SQL for this at effectively no operational cost on Cloudflare's stack. |
| CV/résumé file storage | **Cloudflare R2** (private object storage) | Files are private by default — no bucket-level public access, no predictable keys (`cv/{random-uuid}.pdf`). Matches "no public folder, no open URL" directly. |
| Secure delivery to client/admin | Random token row in D1 (`secure_links`), resolved by a Worker route that streams the matching R2 object | Avoids needing real user accounts. A leaked/guessed URL is infeasible (128-bit random token), and links can expire. This is "secure by capability," not "secure by login" — matches the brief's "קישור מאובטח," not a request for a client portal. |
| Admin gating | A single shared secret (`ADMIN_SECRET`, new Cloudflare secret) behind `/admin/login`, setting a signed session cookie | You explicitly said not to build a full auth system or a giant dashboard yet. A shared-secret gate is the minimum that still keeps candidate/client data away from the public internet. Real per-user login can replace this later without changing the data model. |
| Email notifications | Keep **Resend** (already coded) | No reason to replace it — just change *what* gets emailed (a secure link, not a raw attachment). |

No new frontend framework, no new animation library, no payment processor — nothing added beyond what's needed for storage/files/admin-gating.

---

## 2. Data model

### 2a. Implemented (`cv_polish` only) — `migrations/0001_cv_polish.sql`, applied only to local `wrangler dev` emulation so far, **not yet run against a real D1 database** (see Section 12).

```sql
-- Scoped to cv_polish only, deliberately - service_type exists so the same
-- table can carry candidate_assessment/interview_prep rows later without a
-- schema change, but no other service writes to it yet.
service_requests (
  id              TEXT PRIMARY KEY,
  service_type    TEXT NOT NULL DEFAULT 'cv_polish',
  status          TEXT NOT NULL DEFAULT 'NEW', -- NEW | IN_REVIEW | IN_PROGRESS | WAITING_FOR_CLIENT | COMPLETED | CLOSED
  contact_name    TEXT NOT NULL,
  contact_email   TEXT NOT NULL,
  contact_phone   TEXT NOT NULL,
  payload_json    TEXT NOT NULL, -- { salesDomain, desiredRole, workArea, experience, freeText }
  revision_count  INTEGER NOT NULL DEFAULT 0, -- 0..MAX_REVISIONS (2), enforced atomically in cv-polish-db.ts
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

cv_files (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  version_number      INTEGER NOT NULL, -- 0 = client original, 1 = first improved version, 2/3 = after revision 1/2
  uploaded_by         TEXT NOT NULL,    -- 'client' | 'admin'
  storage_key         TEXT NOT NULL,    -- R2 object key, cv/{uuid}.{ext} - never derived from filename/id
  original_filename   TEXT NOT NULL,
  mime_type           TEXT NOT NULL,
  file_size           INTEGER NOT NULL,
  created_at          TEXT NOT NULL
);

-- Scoped to the whole service request, not one file - the same portal link
-- keeps working across versions (always resolves to the latest cv_files row).
-- This differs from the original proposal below, which scoped the link to
-- a single cv_file_id; that shape was dropped because a client would need a
-- new link every time a revision shipped, which defeats "one link to bookmark."
secure_links (
  id                  TEXT PRIMARY KEY,
  token               TEXT NOT NULL UNIQUE, -- 256-bit random hex (secure-token.ts), no expiry column - open-ended by design for now
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  created_at          TEXT NOT NULL,
  last_accessed_at    TEXT
);

-- Client's free-text revision request, submitted from the portal page.
revision_requests (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  revision_number     INTEGER NOT NULL, -- 1 or 2
  message             TEXT NOT NULL,
  created_at          TEXT NOT NULL
);

-- Shared-secret admin gate: one row per active login (not per-user accounts).
admin_sessions (
  token       TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL
);
```

`payload_json` for `cv_polish` in the **real, implemented** form (differs from what was originally proposed — see below): `{ salesDomain, desiredRole, workArea, experience, freeText }`.

### 2b. Not yet built — original proposal, still the plan for `candidate_assessment` / `interview_prep` when those are picked up

```sql
-- Only used by candidate_assessment requests. NOT CREATED.
candidates (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  candidate_name       TEXT NOT NULL,
  notes_json          TEXT,
  created_at          TEXT NOT NULL
);

-- Manual billing tracking only. NOT CREATED.
billing_requests (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  candidate_count     INTEGER,
  amount_before_vat   INTEGER NOT NULL,
  status              TEXT NOT NULL DEFAULT 'PENDING',
  created_at          TEXT NOT NULL
);

-- Placeholder schema for future Zoom/Google Calendar wiring. NOT CREATED.
meetings (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  meeting_date        TEXT,
  meeting_time        TEXT,
  timezone            TEXT,
  meeting_url         TEXT,
  meeting_id          TEXT,
  meeting_status      TEXT NOT NULL DEFAULT 'PENDING',
  calendar_event_id   TEXT,
  created_at          TEXT NOT NULL
);
```

Original proposed `payload_json` shape for the other two services (unchanged, not yet implemented):

- **candidate_assessment**: `{ companyName, contactRole, companyWebsite, roleTitle, roleDescription, roleDomain, roleExtraInfo }` (candidate-level detail would live in the `candidates` table)
- **interview_prep**: `{ roleAppliedFor, roleDomain, roleType, jobPostingUrl, companyName, companyWebsite, interviewerName, interviewerType, interviewerTypeOther, freeText }`

---

## 3. `MAX_CANDIDATES` — deliberately not decided

Per your instruction, this is **not hardcoded**. It will be a single named constant:

```ts
// src/lib/service-config.ts
export const MAX_CANDIDATES = 3; // TODO(Oded): confirm — brief said both "up to 3" and "up to 2", unresolved
```

Every place that needs the candidate cap (the dynamic form's "+ הוסף מועמד" button, any server-side validation) reads this one constant. Changing the number later is a one-line edit, not a hunt through the codebase. I have not picked 2 or 3 — that's explicitly your call for the next message.

---

## 4. Secure file access — how it actually works for `cv_polish` (implemented)

1. Client submits the form → the Worker writes the CV straight to R2 under a random key (`cv/{uuid}.{ext}`) — never `public/`, never a predictable path. A `cv_files` row (version 0, `uploaded_by='client'`) is written to D1 with that key and metadata.
2. A `secure_links` row is created immediately, scoped to the **service request** (not a single file) with a 256-bit random hex `token` (`secure-token.ts`) — **no expiry column exists**; links don't expire yet (differs from the original 30-day-expiry proposal below — deferred, not decided against).
3. Admin gets notified by email (Resend) with a link to `/admin/requests/{id}` — not the client-facing portal link.
4. When the admin uploads a revised CV via `/admin/requests/:id/upload-revision`, a new `cv_files` row is written (next `version_number`), and the **client** is emailed `https://al-haasfalt.com/cv-polish/portal/{token}` via Resend — this is the first point the client receives their portal link.
5. `GET /cv-polish/portal/{token}` — Worker resolves the token to a `service_request_id`, looks up the latest `cv_files` row for that request, and renders a portal page (current version + download button + revision-request form if revisions remain). Same token keeps working across every future version, so the client only ever gets one link. `GET /cv-polish/portal/{token}/download` streams the actual R2 object. No login required — the token itself is the credential, matching "קישור מאובטח."

**Original proposal (not what was built, kept for reference / for `candidate_assessment`):** a `cv_file_id`-scoped link with an `expires_at`, delivered via a generic `/api/files/{token}` route. The implemented version is request-scoped instead of file-scoped, and has no expiry — worth deciding on an expiry policy before this goes to production.

---

## 5. Admin actions — implemented for `cv_polish`

Server-rendered HTML from the Worker (`cv-polish-html.ts`), not Astro pages (see the comment at the top of that file for why) — deliberately minimal, no framework, matches the original "don't build a giant dashboard" instruction:

- `GET /admin/login`, `POST /admin/login` — enter `ADMIN_SECRET`, get an HttpOnly session cookie backed by an `admin_sessions` row (not a JWT). `POST /admin/logout` clears it.
- `GET /admin` — read-only table of `cv_polish` requests: name, requested role, status, revision count, date.
- `GET /admin/requests/:id` — full detail: contact info, form answers, version history table, upload-revision form, status-change form.
- `POST /admin/requests/:id/upload-revision` — admin uploads a revised CV. Writes the next `cv_files` version (capped at original + `MAX_REVISIONS` (2), enforced in `worker.ts`), reuses the existing `secure_links` token if one exists (creates one if not), sets status to `WAITING_FOR_CLIENT`, emails the client the portal link.
- `POST /admin/requests/:id/status` — move a request between the six status values (`NEW | IN_REVIEW | IN_PROGRESS | WAITING_FOR_CLIENT | COMPLETED | CLOSED` — differs from the originally proposed set below, which had `BILLING_REQUESTED` instead of `WAITING_FOR_CLIENT`; `cv_polish` has no billing step, so that status didn't apply here).
- `GET /admin/files/:fileId` — view/download any specific historical version inline, for the admin's own reference.

**Not implemented (proposed for `candidate_assessment`, not built):** `POST /api/admin/requests/:id/complete` for the `candidate_count × 600` billing-reminder flow — there is no billing step in `cv_polish`, and `candidate_assessment` hasn't been started.

---

## 6. Workflow — Service 1: שדרוג קורות חיים (cv_polish) — IMPLEMENTED

```
לקוח → טופס (פרטים + CV, version 0, + חילוץ טקסט בצד לקוח לצורך ATS) →
     POST /api/submit-cv-polish → service_requests row (status=NEW) +
     cv_files row (version 0) + secure_links row (ללא תוקף) +
     email ל-Oded עם פרטי הטופס, תוצאת ATS (מכירות שטח), וקישור ל-/admin/requests/:id

     → Oded עובד מול הלקוח (מחוץ למערכת - טלפון/וואטסאפ) → מעלה גרסה משודרגת
       (version 1) דרך /admin/requests/:id/upload-revision
     → status=WAITING_FOR_CLIENT → email ללקוח עם קישור לפורטל (/cv-polish/portal/:token)

     → [אופציונלי, עד 2 פעמים] לקוח פותח את הפורטל → בקשת תיקון (טופס טקסט חופשי)
       → revision_requests row + revision_count++ (חסום בשרת ובלקוח מעל 2)
       → status=IN_PROGRESS → email ל-Oded
       → Oded מעלה גרסה נוספת (version 2/3) → שוב status=WAITING_FOR_CLIENT + email ללקוח

     → Oded מעדכן סטטוס ל-COMPLETED ידנית דרך /admin/requests/:id/status
```

No payment gateway involved in this section — the existing `PaymentGate`/`ServicePaymentBox` flow from the earlier round stays as-is; this covers only the *service fulfillment* side (form → files → revisions), not checkout. The two-step page layout (upload form, then payment box) is unchanged from the original design.

### 6a. ATS keyword matching for `cv_polish` — IMPLEMENTED

`ats-keywords.ts` (a plain keyword-presence check, not AI/ML — see the comment at the top of that file) already existed for the `interview_prep`/legacy `/api/submit-resume` flow but was **not connected** to `cv_polish` until now. As of this update:

- `CvPolishForm.astro` runs the same client-side text extraction used by the legacy flow (`resume-extract-client.ts`, pdfjs-dist/mammoth — Workers can't run the Node-dependent server-side parsers) and adds the extracted text as an `extractedText` field on the multipart submission. Best-effort: if extraction fails (e.g. a scanned/image-only PDF), the submission still goes through with no ATS result.
- `handleSubmitCvPolish` in `worker.ts` calls `matchKeywords(extractedText, "field-sales")` — the domain is **hardcoded to `"field-sales"`**, not asked on the form, because `cv-polish.astro`'s own copy states the service exists specifically for field-sales CVs ("מתאים במיוחד ל... פחות מתאים ל..." explicitly excludes non-field-sales roles).
- The match result (percent + matched/missing keyword lists) is appended to the **admin notification email only**. It is never written to D1, never shown on the client portal, and never exposed to the client in any form — matching the instruction that this is an internal aid for Oded, not a client-facing feature.

## 7. Workflow — Service 2: בחירת מועמדים סופיים (candidate_assessment)

```
חברה → דף הסבר (לא גיוס ראשוני, מחיר 600₪+מע"מ/מועמד, ללא תשלום באתר)
     → טופס: פרטי חברה + פרטי תפקיד + 1..MAX_CANDIDATES מועמדים (שם + CV each)
     → service_requests row (status=NEW, payload_json) + candidates rows + cv_files rows (version 0, per candidate)
     → email to Oded עם secure links לכל קורות חיים
     → Oded בודק, status→IN_REVIEW→IN_PROGRESS
     → Oded מסמן COMPLETED → billing_requests row (candidate_count × 600) → email תזכורת חיוב ל-Oded בלבד
     → status=BILLING_REQUESTED → (טיפול ידני בחשבונית, מחוץ למערכת) → CLOSED
```
Copy note: per your instruction, before writing the actual page copy in the next phase I'll check the site's existing language before settling on "בחינת המועמדים הסופיים" vs. alternatives — not deciding that wording now, just flagging it's pending.

## 8. Workflow — Service 3: הכנה אישית לראיון עבודה (interview_prep)

```
מועמד → טופס: פרטיו + פרטי המשרה + פרטי החברה + CV שהוגש + פרטי הראיון (מראיין/תפקיד/סוג)
      → service_requests row (status=NEW, payload_json) + cv_files row (version 0)
      → email to Oded עם secure link לקורות החיים
      → Oded קובע פגישה → meetings row (date/time/timezone) — meeting_url/meeting_id ריקים עד לחיבור Zoom בפועל
      → status מתקדם ידנית: IN_REVIEW → IN_PROGRESS → COMPLETED
```

## 9. Zoom / Google Calendar

No API integration in this phase. The `meetings` table (§2) has the fields both integrations will eventually need. When credentials exist, wiring Zoom = filling `meeting_url`/`meeting_id` via their API after a meeting row is created; wiring Google Calendar = writing `calendar_event_id` via their API using the same row's date/time. Neither is invented or stubbed with fake values — the fields simply stay `NULL` until real integration work happens.

---

## 10. Components / routes / endpoints

**Implemented (`cv_polish`), all served directly from `src/worker.ts` (no Astro SSR routes — the admin/portal pages are hand-rendered HTML strings from `cv-polish-html.ts`, since the site builds fully static):**
- `POST /api/submit-cv-polish`
- `GET /cv-polish/portal/:token`, `GET /cv-polish/portal/:token/download`, `POST /cv-polish/portal/:token/revision`
- `GET /admin/login`, `POST /admin/login`, `POST /admin/logout`
- `GET /admin`
- `GET /admin/requests/:id`, `POST /admin/requests/:id/upload-revision`, `POST /admin/requests/:id/status`
- `GET /admin/files/:fileId`
- `POST /api/submit-resume` (unchanged, legacy flow — still used by `interview-prep.astro` via `ResumeUploadForm.astro`, raw email attachment, no D1/R2)

**Component:** `src/components/CvPolishForm.astro` (used by `services/cv-polish.astro`).

**Not yet built (still the plan for later commands):**
- `POST /api/submit-candidate-assessment`, `POST /api/submit-interview-prep` — no such routes exist; `interview_prep` still posts to `/api/submit-resume`, and `candidate_assessment` has no submission endpoint at all.
- `CandidateAssessmentForm.astro` (dynamic 1..MAX_CANDIDATES fields) — does not exist; `candidate-assessment.astro` has no form.
- `InterviewPrepForm.astro` — does not exist; the page still uses the generic `ResumeUploadForm.astro`.
- Migrating `/api/submit-resume`/`interview_prep` to the D1/R2/secure-link pattern used by `cv_polish`.

---

## 11. Build status

**Command 2 — DONE (code-complete, committed locally, not deployed):** Service 1 — `cv_polish` end to end: D1 schema migration, R2 wiring, the intake form's fields (domain/role/area/experience/free-text), secure-link delivery, 2-revision tracking, minimal admin upload-revision action, and (as of this update) ATS keyword matching wired into the admin notification email. Remaining before this is live in production: real Cloudflare provisioning (Section 12) and a push/deploy.

**Later phases (not started):** `candidate_assessment` and `interview_prep` full workflows (D1/R2/secure-link, matching the `cv_polish` pattern), the fuller admin drill-down view, Zoom API integration, Google Calendar API integration, real invoicing.

---

## 12. Cloudflare provisioning — still pending, needs Oded

`wrangler.jsonc` already declares the bindings (`DB` → D1, `CV_FILES` → R2), but `database_id` is still the placeholder `00000000-0000-0000-0000-000000000000` — the code works today only under local `wrangler dev` emulation, **not against a real Cloudflare account.** Nothing here can be done by Claude — it requires Oded's Cloudflare account access. Exact commands are in the separate provisioning instructions given alongside this update; in short, still needed:
- Create a real D1 database and put its id into `wrangler.jsonc`.
- Create a real R2 bucket (`al-haasfalt-cv-files`).
- Run `migrations/0001_cv_polish.sql` against the real (remote) D1 database.
- Set `ADMIN_SECRET` as a Cloudflare secret (a password Oded chooses for `/admin/login`).
- Set `RESEND_API_KEY` (still pending from before this document existed) and ideally `RESEND_FROM_EMAIL` once a sending domain is verified in Resend.

Until all of this is done, do not `git push` — per DEPLOYMENT.md, a push triggers Cloudflare's auto-deploy, which would ship code that expects bindings/secrets that don't exist yet in production.
