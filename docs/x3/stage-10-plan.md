# X4 stage 10: 72-hour revision window - plan

Oded: "מאשר מעבר לשלב 10". Command: `docs/x3/X4_COMMAND.md` stage 10 (revisionToken in D1, 3 free re-productions
within 72 hours, a timer with a counter on the download page; a migration number only from
`wrangler d1 migrations list --remote`; stop if the refund-policy wording contradicts 72h / 3).

## Refund policy check (stop condition)
`/refund-policy/` §"שירותי תוכנה..." and `/terms/` promise "תיקון ללא עלות נוספת" with **no** hours or count, plus
cancellation within 14 days. No number contradicts 72h / 3, so we go on. The policy just never says 72h / 3,
while the pay box, the FAQ and the order page already do. Oded's call (wording, rule 4): add "תוך 72 שעות, עד 3 תיקונים" to the policy. Not changed here.

## Already exists (not rebuilt)
| What | Where |
|---|---|
| Window 72h, 3 submissions, only hashes of the token in D1 (`revision_windows`, runtime `CREATE TABLE IF NOT EXISTS`, migration 0046) | `src/lib/revision-window.ts` |
| One window per order: later emails join it (same expiry, same count) | `openRevisionWindow` |
| Atomic quota shared by all tokens of the window | `recordRevisionSubmission` |
| Link in the payment email and in every delivery email | `issueRevisionLink` (worker) |
| `/revise/<token>` page + submit (message + evidence file to R2, order back to PAID / IN_PROGRESS, mail to Oded with the one-tap link) | `handleRevisionPage`, `handleRevisionSubmit` |
| Copy "תיקון חינם תוך 72 שעות" on the pay box, FAQ, order page | `ServicePaymentBox`, `faq.astro`, `order-page.ts` |

## Missing (the gap built here)
1. **Timer + counter on the download page** `/documents/view/<token>` (the documents section: agreements, letters,
   proofreading, articles). Nothing on it about the window today.
2. **Automatic re-production.** Today every revision waits for Oded. For the two AI kinds of the documents section
   (article, proofread) the fix can run alone, like the article release (`finishArticleJob`).

## Design
- **No migration.** The window table already exists and is ensured at runtime; we add no column.
  (`wrangler d1 migrations list --remote` returns 7403 here and in CI, so no number could be checked anyway.)
- **Download page panel** (`revision-window.ts`: `findRevisionWindowForRequest(db, srId)` = the latest window of the order, read
  only, never opens one; `revisionPanelHtml(...)`). Shown when a window exists: "נשארו X מתוך 3 תיקונים", a live countdown
  (hh:mm, small inline script, `data-expires`, no external code), a button to `/documents/view/<token>/revise`.
  Expired / used up: one quiet line, no button. Same light colors as the page (no dark mode, no AI colors, rule 2/3).
- **`/documents/view/<token>/revise` GET + POST.** The delivery token proves the customer. It resolves the order's current
  window and reuses `renderRevisionPage` / the submit logic (refactor `loadRevisionContext` + `handleRevisionSubmit` to take the
  window row; the form action is a parameter). `/revise/<token>` behaves exactly as before.
- **Automatic re-production** (`doc_document` with `docKind` article or proofread, order COMPLETED or PAID):
  on submit the note goes into `payload.revisionNotes[]` and `payload.aiJob = {kind:"doc_revision", requirePaid:true, origin}`, status → PAID.
  `runDeferredAiJobs` → `finishDocRevisionJob`: writes the article again (`articlePrompt(input)` + the customer's note as a
  marked block: a correction request, the system rules still apply) or proofreads `proofread.original` again with the note;
  stores the new result; the article image stays as it is (no second image cost);
  then `deliverDocument(..., "system")` re-sends the same secure link (claim PAID→IN_PROGRESS, so no double send with Oded's link).
  Oded gets an info mail (no approval needed). Failures: the runner's 3 tries, then the existing ops alert.
  Agreements / letters (template from form fields): unchanged, they stay with Oded's one-tap link.
- **Copy:** new customer lines are marked `TODO: תוכן ממתין לאישור עודד` in code.

## Files
`src/lib/revision-window.ts`, `src/lib/documents-articles.ts` (note param), `src/lib/documents-proofread.ts` (note param),
`src/lib/documents-registry.ts` (panel slot in the delivered page, not in Word / PDF), `src/worker.ts`
(routes, refactor, `finishDocRevisionJob`, `DeferredAiJob.kind`), new `src/lib/x4-stage10.test.ts`.

## Tests
Panel: open / expired / used up, counter text, no window → no panel. Route: bad token 404, open window form, POST counts
against the same quota as `/revise/`. Auto job: article and proofread re-made with the note in the prompt (fake AI fixture),
delivered once, status COMPLETED, quota 3 then refused. Agreements: no aiJob, back to PAID as before.
