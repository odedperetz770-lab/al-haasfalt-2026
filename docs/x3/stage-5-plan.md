# X3 stage 5: driver shield (`/services/driver-shield/`), gaps only

Oded approved the stage on 30.10.2026 at 14:46. The fixed rules in CLAUDE.md and the decisions in `docs/x3/README.md` override this plan.

## What already exists (scout, haiku)
| Stage item | Status | Where |
|---|---|---|
| Ticket upload | exists | `driver-shield.astro` `#ticketFile`, base64 JSON to `/api/submit-driver-shield` |
| Client Canvas compression | partial | `src/lib/clientCompressor.js` (`compressImageFile`), used only by `SecureDropzone` |
| Tesseract.js | missing | **Not built**: about 2 MB of wasm plus Hebrew trained data. It hurts LCP and mobile data, and the LLM step already reads the ticket. The command allows skipping it. |
| LLM Vision OCR (JSON) | partial | `driver-shield-ocr.ts` `processDriverShieldTicket` → `generateText(env,"ticket_ocr",{json,attachments})`. It runs only **after payment** (`finishDriverShieldJob`). There is no `DOC_AI_FIXTURE` path. |
| Route: cancel | exists | requestType `cancel` ("בקשה לביטול דוח (תוך 30 יום)") |
| Route: convert to a warning | exists | `DriverShieldWarningCheck.astro` (4 questions → `warningRequestSummary`) |
| Route: transfer the offence | missing | — |
| Points radar | partial | `knowledge-match.ts` `matchTrafficPoints` (12/24/36, inside the letter only). No UI. Points chips max 10. Not in legal-facts. |
| Grounds | partial | offence labels `bus_lane` and `sign` exist. LPR, 100 m and amendment 137 are missing. |
| Deadlines 30/90 | exists, unverified | `DriverShieldEssentials.astro:20`, `driver-shield-track.ts:59-63`, `driver-shield.astro:78`. These were live before X3 and are not from legal-facts. |
| SelfHelpAck | missing | used only on documents letters/agreements |

## What gets built
1. **Client compression (live, invisible).** `#ticketFile`: images (jpeg/png/webp/heic where the browser decodes them) go through `compressImageFile` to a long side of about 1600 px, JPEG, target 100–300 KB. If compression fails or the result is larger, the original file is used. PDFs are untouched. The submitted payload keeps the same field names and shape.
2. **OCR preview endpoint** `POST /api/driver-shield/ocr-preview` (new, in `worker.ts` near the driver-shield routes):
   - body `{ mimeType, data(base64) }`, images only, ≤ 450 KB of base64 → 413. Rate limit 6/min/IP (same helper as `/api/cv/achievement-variants`).
   - No key, or `DOC_AI_FIXTURE` set → a fixed sample `{ticketNumber:"12345678", date:"2026-10-01", amount:250, sample:true}`.
   - Otherwise `generateText(env,"ticket_ocr",{json:true,attachments})` with a short prompt that returns only `{ticketNumber,date(YYYY-MM-DD),amount}`. Parsed by a pure `parseTicketPreview()` in the new `src/lib/driver-shield-preview.ts` (validates digits, dates and amount range; invalid → null fields). On error → `{ok:false}`, and the form continues normally.
   - Nothing is stored. The image isn't logged.
3. **Prefill** (behind the flag): after the upload, the client calls the preview and fills `ticketNumberHint`, `ticketDateTimeHint` and `fineAmountHint` **only when empty**. It shows a small status line (aria-live). With the sample it says it's a sample.
4. **3 routes** (behind the flag): a chooser with 3 large cards (thumb zone, ≥ 48 px): "ביטול" | "המרה לאזהרה" | "הסבת סעיף" (names from the command).
   - cancel → sets the existing requestType `cancel`.
   - warning → opens/scrolls to the existing `DriverShieldWarningCheck`.
   - section → new requestType `section_change`. `normalizeDriverShieldSubmission` accepts it only when the flag is live (otherwise it falls back to `cancel`). The letter prompt gets one TODO-tagged line asking for the charge to be moved to a lighter section.
5. **Points radar** `DriverShieldPointsRadar.astro`: reads the legal-facts `traffic-points-table` (offence → points) and `traffic-points-thresholds` (`{course:12, suspension:36}`) through `verifiedFactValue`. It renders **nothing** unless both are verified and the flag is live. Input: the existing points chip + this offence's points → a bar with the 12/36 marks. Pure logic in `src/lib/driver-shield-points.ts` (+ test).
6. **Grounds + deadlines** `DriverShieldGrounds.astro`: shows the verified texts of `ground-lpr-camera`, `ground-bus-lane-100m`, `ground-amendment-137` and `ground-sign` for the matching offence, plus the deadline dates computed from the ticket date with `traffic-cancel-request-days` (30) and `traffic-trial-request-days` (90). Every text comes from legal-facts; unverified = not rendered.
7. **SelfHelpAck** (live: README §4 wording is approved): on the driver-shield form before submit, `selfHelpAck:true` in the payload. `handleSubmitDriverShield` rejects without it (400) and stores `selfHelpAckAt`. If the page already has a "technical tool" disclaimer checkbox, it gets replaced (same pattern as stage 4).

## Flag
`src/lib/driver-shield-pending.ts`: `export const DRIVER_SHIELD_STAGE5_LIVE = false;` (`TODO: תוכן ממתין לאישור עודד`).
For a local check only: `import.meta.env.DEV && import.meta.env.PUBLIC_X3_PREVIEW === "1"` also turns it on. This is never true in a production build.

## Not touched
Payment (5 ₪, PaymentGate, ServicePaymentBox), `finishDriverShieldJob`, the letter page, admin approval, email delivery, the DB, the existing texts and labels (including the existing 30/90 and "סעיף 229" lines: Oded's call, listed in PROGRESS).

## Files
New: `src/lib/driver-shield-pending.ts`, `src/lib/driver-shield-preview.ts` (+test), `src/lib/driver-shield-points.ts` (+test), `src/components/DriverShieldPointsRadar.astro`, `src/components/DriverShieldGrounds.astro`, `src/components/DriverShieldRoutes.astro`.
Edited: `src/pages/services/driver-shield.astro` (compression, preview call, components, SelfHelpAck), `src/lib/driver-shield-track.ts` (+ `section_change`), `src/lib/driver-shield-letter.ts` (one line), `src/worker.ts` (route + selfHelpAck only), `src/content/legal-facts.json`, `docs/x3/LEGAL_VERIFY.md`.
