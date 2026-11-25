# X3 stage 2 plan: shared foundations (gaps only)

Scout: 30.10.2026 (haiku). Rule: build only what's missing, nothing hooked into pages, the site does not change.

## Scout result, item by item

| Command item | Status | Decision |
|---|---|---|
| `idValidation.ts`, the empty-string bug | **Doesn't exist.** 5 copies of the check digit, every one rejects an empty string (`/^\d{5,9}$/` or a 5-9 length check before `padStart`): `documents-signature.ts`, `field-validation.ts`, `database-access.ts`, `company-registry.ts`, `src/scripts/new-client-form.ts` | **No new file.** Add the command's tests (empty, letters, 10 digits, valid, invalid) on the 4 `src/lib` copies. Not merged into one: their input handling differs on purpose (`field-validation` strips spaces/dashes and rejects all-zeros; `database-access`/`company-registry` strip every non-digit; `documents-signature` takes digits only and is re-checked in `worker.ts:8848`). Merging touches 4 live flows (signature block, form guard, database access, company registry) for no user gain. |
| zod schemas (ticket, smallClaims, lease, checkout) | **No zod, no `default("ישראלי ישראלי")`, no `refine(()=>true)`.** Validation is hand-written: `field-validation.ts` (browser + Worker), `validateSmallClaimPayload` (`small-claim-generator.ts:60`, Worker), native `required`/`pattern`, `DocumentPreviewModal` missing-field gate | **Skipped.** zod would be a second validation layer next to the working one, plus Worker bundle weight. The real gaps are values, not a schema library: |
| lease: deposit vs rent | Fact `rental-deposit-ceiling` exists, `verified:false`, no number in it, no code reads `legal-facts.json` | **Build the reader** (`src/lib/legal-facts.ts`): `verifiedFactText(id)` returns null until `verified: true`. The deposit check itself is **not built**: there is no approved ceiling to compare to. Not enforced and not shown. |
| small claims: 39,900 ₪, fee formula | Exists (`small-claim-generator.ts:117`, `small-claim-rules.ts`, wizard). Fee formula hard-coded in several places | No change here. Moving them onto `legal-facts` is for stage 6 (the stage that touches those files). Fee stays `verified:false`. |
| `documentEngine.ts`, watermark "טיוטה לסקירה — על האספלט" | PDF/Word engine exists (`doc-render.ts`, `draft-pdf.ts`, `delivery-document.ts`). The free draft PDF (`/api/documents/draft-pdf`, `draftPdfDocument`) has **no watermark**. Previews have `LegalDraftWatermark.astro` (a notice box, not a watermark) | **No new engine.** Add an optional `watermark` to `draftPdfDocument` (+ `DRAFT_WATERMARK_TEXT`, the command's text). Off by default, the endpoint isn't changed (wired in stage 6). "Removed after payment" already holds: the paid file is rendered by `delivery-document.ts`, which never gets the option. |
| checkout Triple-Lock | Disclaimer list in `ServicePaymentBox` (exists). Disclaimer injected into the produced document: `withLegalNotice` (`delivery-document.ts:71`, exists). **No terms / Self-Help checkbox** in `PaymentGate` / `ServicePaymentBox` | **Build `SelfHelpAck.astro`**: a required checkbox, `name="selfHelpAck"`. The label comes from a prop; without one it shows `TODO: תוכן ממתין לאישור עודד`. Not hooked (stage 4). |
| MilestonesBar | Shared state logic exists (`step-wizard.ts` + `FormWizard.astro`); 4 visual variants (FormWizard, ServiceWizard, CvPolishForm, BeforeSignIntake) | **Skipped.** A fifth component that no page uses saves no duplication. |
| LiveA4Preview | Exists: `DocumentPreviewModal.astro` (global, A4 sheet, missing-field highlight `.pv-missing`, follows `documentLanguage`) | Field Highlight and the language switch exist. **Smart Blur 70%** doesn't, and it decides how much of a free draft a customer sees: a product decision for Oded (open). |
| RedlineDiff | Exists: word-level diff in `documents-proofread.ts:132-216` (+ test) | Skipped. |
| ToneSwitcher | Exists inline in `proofreading.astro`, one user | Skipped. |

## Files
- `src/lib/israeli-id.test.ts` (new): the 5 cases on the 4 copies.
- `src/lib/legal-facts.ts` + `legal-facts.test.ts` (new).
- `src/lib/draft-pdf.ts` (optional `watermark`, `DRAFT_WATERMARK_TEXT`) + `draft-pdf.test.ts`.
- `src/components/SelfHelpAck.astro` (new, not imported anywhere).

## Not changed
Any page, the Worker, `PaymentGate`, `ServicePaymentBox`, Hebrew wording on the site, D1/R2.

## Open for Oded
1. The Self-Help checkbox wording (and where: every paid service, or documents only).
2. Smart Blur: how much of a free draft is blurred before payment, if at all.
3. Turn on the watermark in the free small-claim / defense PDF (stage 6).
