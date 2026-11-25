# X3 stage 4 plan: /documents/ (gaps only)

Scout: 30.10.2026 (haiku). Rule: build only what's missing. Don't break the live 5 ₪ flow
(`/api/documents/submit`, PaymentGate, ServicePaymentBox, release, delivery). Never rename stored field names.

## Scout result, item by item

| Command item | Status | Decision |
|---|---|---|
| Proofreading: 6 tones, Redline, Tone Switcher | **Exists.** `PROOFREAD_TONES` (6), `wordDiff`/`proofreadDiffHtml` on the paid page; before payment the server sends only the counts + 3 fixes | Nothing to build. Already a partial reveal on the server (better than a blur). |
| Demand letter, 7/14 days | **Partial.** `paymentDays` free number, default 14 | Add quick picks "7 ימים" / "14 ימים" that fill the same field. Field and render unchanged. |
| Hearing: grounds, preparation time, representation | Grounds **exist** (required + risk alert). Representation **exists** (checkbox + approved clause). Preparation time **partial** (alert only if hearing ≤ letter date) | Add a minimum-days alert read from a new legal fact `hearing-prep-days` (`verified:false`, value null) = **hidden** until Oded sets and verifies a number. |
| Dismissal / resignation: advance notice calculator | **Partial.** `statutoryNotice` + `noticePeriod` (document-formats.ts) already compute it and print it in the live footnote and risk alert, from a **hard-coded** table | Build `advance-notice.ts` that reads the bands from legal-facts `advance-notice-table.value`, plus a calculator box on the termination form rendered **only if the fact is verified** (today: not rendered). The existing live footnote/alert are approved, live wording: **not changed**, flagged to Oded (they show an unverified table). |
| Notice to employee: commissions, car, fuel card | **Missing** in the section (exists in `b2b-field-agent-agreement`) | Add to the paid conditions letter only: `commissionTerms`, `vehicleClause` (reuse the existing labels/placeholders of the field-agent format) + `fuelCard` checkbox. Echo lines "label: value"; the fuel-card sentence is TODO. |
| Lease: landlord / balanced / tenant switch | **Missing** | New field `leaseBalance` (default `balanced` = today's text unchanged). Landlord / tenant add TODO clauses. |
| Lease: handover annex + meter readings | **Missing** (defects annex exists) | New fields `handoverDate`, `meterWater`, `meterElectricity`, `meterGas`, `handoverKeys`, `handoverItems`; a second annex "נספח מסירה" when any is filled + a TODO clause. `agreementBodyHtml` gets `annexes?` (extra annexes after `annex`). |
| NDA | **Exists** | Nothing. |
| Memorandum: binding / Subject to Contract | **Missing** (binding wording fixed) | New field `mouBinding` (`binding` default = unchanged; `stc` drops the binding line/subject/footnote and adds a TODO clause). |
| LiveA4Preview + MilestonesBar | Live preview + A4 modal **exist** on every form. No step bar | Use what exists. Add a small read-only milestones bar (3 steps, lights up as the form fills). No panel split, no new wizard. |
| SelfHelpAck (README §4) | Component **exists, not imported**; the forms have a similar client-only checkbox `ag-legal-confirm` | Agreements + letters: `SelfHelpAck` with the interim wording replaces the `ag-legal-confirm` box (same id, same check). Client sends `selfHelpAck: true`; the worker requires it and stores `selfHelpAckAt`. Proofreading/articles are not law-related (README §4 lists agreements and letters): not added. |
| Smart Blur 70% (README §5) | **Missing.** Agreements/letters build the full text in the browser (templates are in the JS bundle) | Visual blur over the lower 70% of the inline preview and of the modal sheet (doc-agreement only). Print keeps it covered. Noted in PROGRESS: the full text is in the browser by design. |
| Watermark (README §6) | `DRAFT_WATERMARK_TEXT` exists, unused. No free PDF on /documents/ (the free draft = preview + print) | Diagonal "טיוטה לסקירה — על האספלט" on the inline preview and the modal sheet (doc-agreement only), also in print. Delivered files (after payment and release) are a separate page: no watermark. Size checked on a real PDF (Playwright page.pdf → pdfjs → PNG). |

## Commits
1. **Libs + tests** (implementer A): `legal-facts.ts` (`value?`, `verifiedFactValue`), `legal-facts.json` (value on `advance-notice-table`, new `hearing-prep-days`), `advance-notice.ts`, `documents-letters.ts` (quick picks, conditions fields, hearing prep alert), `documents-agreements.ts` (lease balance, handover annex, `annexes`, mou STC), `self-help.ts` (`SELF_HELP_ACK_TEXT`).
2. **UI + worker** (implementer B): `SelfHelpAck.astro` default label, the 2 form pages, `DocDraftGuard` CSS/markup, `DocMilestones.astro`, modal hook, notice calculator box, quick-pick buttons, `handleSubmitDocument` ack check.

## Not changed
PaymentGate, ServicePaymentBox, prices, payment routes, release/delivery, `documentPageHtml` output for existing docs, proofreading/articles pages, `noticePeriod`/`statutoryNotice` and their live wording, existing approved clauses, D1/R2.

## Wording for approval (all `TODO: תוכן ממתין לאישור עודד`)
Listed with exact text in PROGRESS.md (stage 4).
