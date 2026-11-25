# X4 stage 8: legal completions for the X3 tools (plan)

Oded: "מאשר להמשיך לשלב 8" (31.10.2026). Command: [`X4_COMMAND.md`](X4_COMMAND.md) stage 8. Oded stressed: "חשוב להיות מוגן משפטית בניסוחים".
Baseline: tag `x3-complete` = `5aef1e1c`; tag `x4-baseline` = `5bad7491`. No open BLOCKER in PROGRESS.
Untouched: payment (PayPal Live), prices, submit/release/delivery flows except the footer line, `selfHelpAck` names and server checks.

## Exists / missing (scout, 31.10.2026)
| Item | Status | Where |
|---|---|---|
| Lock 1, notice before each service | PARTIAL: `LegalDisclaimer.astro` on 11 service pages, other wording | add the X4 sentence to the component |
| Lock 2, fixed notice in every delivered Word/PDF | PARTIAL: notice block at the END of the body (`withLegalNotice`); file footers carry only the business line | add a footer line in `blocksToDocx` / `blocksToPdf` + printed PDFs |
| Lock 3, required checkbox at payment | EXISTS: `SelfHelpAck` (required, server-checked on 4 endpoints) | not touched |
| `src/content/disclaimers.ts` | MISSING | new, one file for Oded |
| Small claims: venue select | PARTIAL: court branch select + free text; no basis choice | basis select, shown only once the venue rule is verified |
| Small claims: s. 63 representation notice | MISSING | new fact (verified from nevo) + notice |
| Driver shield: "בקשה להישפט" | EXISTS (`be_tried`) | deadline label from legal-facts |
| Driver shield: "הסבת דוח לנהג אחר" | MISSING | new route, hidden until Oded approves the letter wording |
| Driver shield: filing guide in the output | EXISTS (`driver-shield-report.ts` "מדריך הגשה צעד-אחר-צעד") | one line for the transfer route |
| Rule 5 on `/documents/` (approved) | 2 strings | replace |
| 39,900 ₪ in the assistant catalog (approved) | hard-coded `site-catalog.ts:40` | read from legal-facts |

## Legal facts checked (31.10.2026, primary sources)
- `small-claims-representation-s63`: חוק בתי המשפט [נוסח משולב], התשמ"ד-1984, s. 63(א), nevo `law01/055_002.htm`, version 01-09-2026, verbatim. **verified: true.**
- `traffic-owner-transfer-days`: חוק סדר הדין הפלילי, s. 229(א)(1) (owner proving who drove / had possession, s. 27ב of the Traffic Ordinance: within 90 days of service), nevo `law00/74903.htm`, version 04-08-2026, verbatim. **verified: true.**
- `small-claims-venue-rule`: תקנות שיפוט בתביעות קטנות (סדרי דין), התשל"ז-1976, reg. 2. Only secondary sources found (court rulings quoting it). **verified: false**, so the venue-basis select stays hidden.

## Build
1. `src/content/disclaimers.ts`: `SERVICE_START_NOTICE` (lock 1, X4 wording verbatim), `FILE_FOOTER_NOTICE` (lock 2, verbatim), `SELF_HELP_ACK_TEXT` moved here (same text; `self-help.ts` re-exports), the new UI copy of this stage. Every entry tagged `TODO: תוכן ממתין לאישור עודד`.
2. Lock 1: first visible line of `LegalDisclaimer.astro` (both variants).
3. Lock 2: footer line in `blocksToDocx` + `blocksToPdf` (legal deliveries only, not `right-timing`); a fixed print footer in the Arabic printed delivery PDF and the free draft PDF.
   Not added: the exhibits bundle (the customer's own evidence), CV files (not legal).
4. Small claims: `SmallClaimsRepresentationNotice.astro` (fact text) on small claim + statement of defense; venue-basis select (3 options from the command) rendered only when `small-claims-venue-rule` is verified, server whitelists it, the claim gets one line when set.
5. Driver shield: `DRIVER_TRANSFER_LIVE = false`; route `driver_transfer` (police) with the actual driver's name / ID (check digit) / address; server whitelist + ID check; letter lines + guide line; deadline from `traffic-owner-transfer-days`. Existing 30/90 labels read from legal-facts.
6. `/documents/`: "לשירות המתאים", "לכל השירותים".
7. `site-catalog.ts`: ceiling from `SMALL_CLAIMS_CEILING_ILS`.
8. Tests: legal-facts ids, disclaimers in docx/pdf footer, driver transfer (options, ID validation, letter), catalog text.
