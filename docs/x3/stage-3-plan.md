# X3 stage 3 plan: the CV system (gaps only)

Scout: 30.10.2026 (haiku). Rule: build only what's missing. Don't break cv-polish, cv-custom or the live 5 ₪ payment.
Pages: `/services/cv/` and `/services/executive-resume/` use `CvPolishForm.astro`; `/services/cv-custom/` uses `CvServicePage.astro`.

## Scout result, item by item

| Command item | Status | Decision |
|---|---|---|
| Split screen, live A4, mobile sticky ATS bar + preview drawer | **Partial.** `CvPolishForm`: form + sticky live A4 preview on desktop (`:204`, `:691`, `updateCvPreview :900`); mobile has form/preview tabs (`:190-201`, `:1244-1265`). No ATS bar. `CvServicePage` has a preview modal, no split | **Build only the mobile sticky ATS bar** (bottom, thumb zone) on `CvPolishForm`. Its "preview" button opens the existing preview tab (that is the drawer). No new split on cv-custom (its flow is paste + modal, a split would rebuild a working page). |
| Drop & Parse (PDF/DOCX/text → fields) | **Partial.** Text extraction exists in the browser (`resume-extract-client.ts`, pdfjs + mammoth), used by the dropzone (`CvPolishForm :1305`) and cv-custom (`:660`). Nothing fills form fields before payment | **Build `cv-parse-fields.ts`**: rule-based name / email / phone from the extracted text. Fills only empty fields on `CvPolishForm`. No LLM, no upload. |
| 5 templates | B2B & Field Sales = `field` (results strip) + `classic`; Executive P&L = `executive` / `boardroom`; Pure Israeli ATS = `ats` (one column). **Missing: Junior, Hybrid** | **Add 2 templates** to `cv-template-catalog.ts` + `cv-templates.ts` THEMES (additive, warm palette only). Existing names are not renamed (no change to existing wording). Hybrid's "English Mirror" switch = reuse the existing bilingual output path if cv-polish delivers it; otherwise a mirror-headings option inside the Hybrid theme. |
| ATS score 0-100, 5 indicators, on `ats-keywords.ts` | **Partial.** `ats-check.ts` (pass/fail checks, `/tools/ats-check/`), `matchKeywords` (admin email only), `cv-job-match.ts` | **Build `cv-ats-score.ts`**: composes `matchKeywords` + `checkAts` into 0-100 with 5 indicators. No new engine, no "AI" wording. UI: `CvAtsPanel.astro`. |
| "✨ שדרג להישג מדיד", 3 variations, LLM marked, sample without key | **Missing** (one admin-only rewrite exists, `cv-polish-ai-draft.ts`) | **Build** `cv-achievement-variants.ts` (prompt, sample, parser, no-invented-numbers guard) + Worker route `POST /api/cv/achievement-variants` (own rate limit, short input, cheap tier). Numbers the customer didn't give become `[__]` placeholders, never invented. |
| Job Matcher green/red | **Partial.** Exists on cv-custom only (`CvServicePage :1069-1128`, amber text) | **Recolour** cv-custom present/missing (olive / rust from the palette). **Add** the matcher to `CvAtsPanel` for cv + executive, reusing `parseJobAd` / `matchCvToJob`. |
| Output PDF + DOCX + 4-line share text | PDF + DOCX **exist** (paid delivery, `produceCvCustomFiles`, `cv-docx.ts`). Share: copy-only pitch (`CvPolishForm :645-666`) | **Build `cv-share-text.ts`**: 4 lines built only from the customer's own fields (no fixed marketing copy, no Oded contact). WhatsApp (`wa.me/?text=` no number) + email (`mailto:` no address) buttons next to the existing copy button, reusing `buildWhatsAppUrl` / `buildMailtoUrl`. |
| Payment | **Exists, live, real 5 ₪** (PayPal) | **Not touched.** No new payment path. Local test only via the existing `PAYMENT_TEST_BYPASS_CODE`. |

## Commits
1. Libs + tests: `cv-ats-score.ts`, `cv-parse-fields.ts`, `cv-share-text.ts`, `cv-achievement-variants.ts` (+ `*.test.ts`), `ai-models.ts` task `cv_achievement_variants: "cheap"`.
2. Worker route `/api/cv/achievement-variants` (rate limit, sample when no key or `DOC_AI_FIXTURE`).
3. UI: `CvAtsPanel.astro`, wiring in `CvPolishForm` (score, sticky bar, parse, upgrade button, share), cv-custom recolour + score, Junior + Hybrid templates.

## Not changed
`ServicePaymentBox`, `PaymentGate`, `paypal.ts`, `service-prices.ts`, payment routes, `handleSubmitCvPolish` / `handleSubmitCvCustom` / `produceCvCustomFiles`, `checkNoInvention`, `resume-extract-client.ts`, existing template names and Hebrew wording, D1/R2. Existing navy colours in older templates stay (listed as a follow-up, not added to).

## New wording (TODO: תוכן ממתין לאישור עודד)
Kept in one place (`CV_STAGE3_COPY` in the panel / libs) and listed in PROGRESS: the 5 indicator titles that have no existing title in `ats-check.ts`, the LLM label on the variations, Junior/Hybrid descriptions (not shown until approved: the picker shows the name only), share/email button labels where no existing label fits. Template names (Junior, Hybrid) and "✨ שדרג להישג מדיד" are from Oded's command.
