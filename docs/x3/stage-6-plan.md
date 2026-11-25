# X3 stage 6: small claims + evidence transcript + articles (plan, 30.10.2026)

Oded: "מאשר ניסוחים ושלב 6" (30.10, 15:23). Build only the gaps (SCOUT, haiku).

## Exists / partial / missing

| Item | Status | Where |
|---|---|---|
| Fee calculator (1%, min 50) | exists | `small-claim-rules.ts:35` `smallClaimFee`, `SmallClaimCheck.astro`. Gap: no rounding up to 5 ₪, not read from legal-facts |
| Ceiling 39,900 | exists, hard-coded | `small-claim-rules.ts:8`, `small-claims-ceiling.ts:11`, ~15 page/text copies |
| Numbered evidence index + exhibits PDF (cover, TOC, "נספח N" dividers, merge PDF/JPG/PNG) | exists | `exhibits-bundle.ts`, `EvidenceIndexTool.astro`, route `/…/report/<token>/exhibits` |
| Topic templates (spam, aviation, consumer, rental) | missing | – |
| SelfHelpAck on small claim / defense | missing | worker `handleSubmitSmallClaims` has no gate |
| Watermark on the free draft PDF | missing | `handleDraftPdf` passes no `watermark` |
| Smart Blur 70% in the A4 modal | missing for small claim / defense | `DocumentPreviewModal.astro:338` (agreement kinds only) |
| Evidence transcript service | missing | Whisper exists: `whisper.ts` `transcribeWithWhisper` (`env.AI`) |
| CoT article tool (outline → writing → image prompt), admin | missing | one-shot public article exists (`documents-articles.ts`); admin is worker HTML behind `requireAdmin` |

## Legal facts (primary sources, `verifiedBy: "Claude, primary source, 30.10.2026"`)
- `small-claims-ceiling-2026` → **verified**, value 39900: Director of Courts notice of 22.12.2025 under s. 2(ג) of the Courts Order (change of the small-claims amount) 2008.
- `small-claims-fee-formula` → **verified**, value `{percent:1,min:50,roundTo:5}`: Small Claims Regulations (Procedure) 1976, reg. 6(א)(1)-(3), nevo text as of 14.04.2025.

## Steps (commit + push after each that passes test + review)
1. **Small claims** — `SMALL_CLAIM_RULES` ceiling/fee read from legal-facts (fallback to today's numbers only for the build; facts are verified); fee rounds up to 5; the ceiling text on the small-claim pages comes from the shared constant. SelfHelpAck on both forms + worker gate (400 without it, `selfHelpAckAt` stored, autosave skip). Watermark `DRAFT_WATERMARK_TEXT` on `/api/documents/draft-pdf` (only small claim / defense use it). Blur 70% + marks in the A4 modal for `small_claims` / `statement_of_defense`. Topic templates: a 4-chip picker (spam / aviation / consumer / rental) that prefills the claim type and an evidence checklist hint — wording is new, so **hidden** behind `SMALL_CLAIM_TOPICS_LIVE = false` with TODO.
2. **Evidence transcript** — page `/services/evidence-transcript/` (noindex, not in nav/sitemap, rendered only when `EVIDENCE_TRANSCRIPT_LIVE`; otherwise a hidden stub), paste text or upload audio → `POST /api/evidence-transcript/prepare` (404 while the flag is off; audio ≤ 8 MB, rate limit; Whisper via `env.AI`, fixed sample under `DOC_AI_FIXTURE` or no binding) → client A4: numbered lines, timestamps, key-sentence highlight (customer ticks lines), affidavit annex (TODO wording). Free draft = watermark + blur 70%. Payment: existing `ServicePaymentBox` with service id `evidence_transcript` (5 ₪), registered in the price/catalog maps; release/delivery through the generic admin approve path.
3. **Exhibits** — exists; no gap built (numbering stays numeric "נספח 1"; letters א/ב would change working output → Oded's call).
4. **CoT article tool** — `/admin/article-studio` behind `requireAdmin`: step 1 outline (AI), step 2 article from the edited outline (AI), step 3 image prompt (text only). Nothing is published or stored publicly. Fixture under `DOC_AI_FIXTURE`.

## Not touched
Payment, release/approve, delivery, the existing small-claim/defense AI flow, proofreading, public articles.
