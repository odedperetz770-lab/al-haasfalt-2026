# E2E report: five core services (2026-11-06)

Local Worker http://127.0.0.1:8797 (wrangler dev --local, real Anthropic AI, local D1/R2). Never run against production.

## Result table

| Service | Viewport | Result | Final screen | Files | API checks | Slowest request |
|---|---|---|---|---|---|---|
| driver-shield | mobile | PASS | `ai-driver-shield-letter-mobile.png` | 1 (text) | - | 870 ms /api/system/sources-status |

## Per service detail

### driver-shield / mobile: PASS

Steps:
- opened /services/driver-shield/, chose the police track
- uploaded ticket PDF + photo + document
- request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי
- driver_shield: deferred job finished after ~23 s (1 cron tick(s), cron HTTP 200), status PAID
- download/print controls on the letter page: [["📄 הורדה כ-PDF","?format=pdf"],["📝 הורדה ב-Word (לעריכה)","?format=docx"],["🖨️ הדפסה",null],["חוק הרשויות המקומיות (אכיפה סביבתית – סמ","https://fs.knesset.gov.il/17/law/17_lsr_300698.pdf"],["חוק הפרות תעבורה מינהליות, תשפ״ד-2024 — ","https://fs.knesset.gov.il/25/law/25_lsr_4765655.pdf"]]

Files:
- appealDraft (stored letter text): text, 1461 B, text check ok

Side effects (local D1/R2):
- D1 service_requests: {"id":"4cbbf1f3-1a2d-4c6b-a5fb-f0d792684ae1","service_type":"driver_shield","status":"PAID","ai_job":"driver_shield"}
- R2 CV_FILES ticket object: {"key":"driver_shield/99d1e4e6-427e-4b3c-bd42-d1522eeded7f.png","bytes":29291}

Notes:
- the letter does not mention "אלפא הפצה" (plate/employer from the form)

## Bugs and findings

- F1 [BUG (fixed)] src/components/ServicePaymentBox.astro: After a verified test-bypass / 100% coupon payment the click handler referenced an undeclared variable (freeButton). The server had already recorded the payment, but the catch branch showed 'could not verify' and the success screen never appeared.
- F2 [NOTE] /services/cv-polish/: The 301 to /services/cv/ drops the query string (static build, Astro.url.search is empty at build time), so ?track= / ?mode= links through the old address lose their parameter.
- F3 [NIT] SmallClaimWizard.astro (PDF button): When the PDF service is unavailable the message repeats the print-button suggestion twice (server text + client suffix). Wording belongs to Oded, left unchanged.
- F4 [ENV] worker: No post-payment deliverable can be produced locally: every core service queues a deferred AI job (runDeferredAiJobs) that needs ANTHROPIC_API_KEY and the cron trigger; DOC_AI_FIXTURE only covers the documents flows. Designed PDFs also need the BROWSER binding.

## Re-run

```
npm run build   # only if source changed
node tests/e2e/setup-local-db.mjs --fresh   # optional fresh local D1 (stop wrangler first)
npm run e2e:core
```
