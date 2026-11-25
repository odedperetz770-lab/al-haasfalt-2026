# E2E report: five core services (2026-11-06)

Local Worker http://127.0.0.1:8797 (wrangler dev --local, DOC_AI_FIXTURE=1, local D1/R2). Never run against production.

## Result table

| Service | Viewport | Result | Final screen | Files | API checks | Slowest request |
|---|---|---|---|---|---|---|
| cv-custom | mobile | PASS (with ENV-LIMITED parts) | `cv-custom-mobile.png` | 0 | 6/6 | 531 ms /api/paypal/config |
| cv-custom | desktop | PASS (with ENV-LIMITED parts) | `cv-custom-desktop.png` | 0 | 6/6 | 1477 ms /api/paypal/config |
| cv-polish | mobile | PASS (with ENV-LIMITED parts) | `cv-polish-mobile.png` | 0 | 5/5 | 205 ms /api/payment/test-bypass |
| cv-polish | desktop | PASS (with ENV-LIMITED parts) | `cv-polish-desktop.png` | 0 | 5/5 | 151 ms /api/database-stats |
| small-claim | mobile | PASS (with ENV-LIMITED parts) | `small-claim-mobile.png` | 0 | 9/9 | 620 ms /api/system/sources-status |
| small-claim | desktop | PASS (with ENV-LIMITED parts) | `small-claim-desktop.png` | 0 | 9/9 | 522 ms /api/company/search |
| driver-shield | mobile | PASS (with ENV-LIMITED parts) | `driver-shield-mobile.png` | 0 | 6/6 | 2505 ms /api/system/sources-status |
| driver-shield | desktop | PASS (with ENV-LIMITED parts) | `driver-shield-desktop.png` | 0 | 6/6 | 396 ms /api/company/search |
| goready | mobile | PASS (with ENV-LIMITED parts) | `goready-mobile.png` | 1 (html) | 8/8 | 2122 ms /api/system/sources-status |
| goready | desktop | PASS (with ENV-LIMITED parts) | `goready-desktop.png` | 1 (html) | 8/8 | 364 ms /api/company/search |
| cv-files | n/a | PASS | - | 26 (docx/pdf) | - | - |

## Per service detail

### cv-custom / mobile: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/cv-custom/, chose 'from scratch'
- uploaded photo + consent
- filled scratch answers (3 jobs, education, service, skills)
- filled job ad + contact details + privacy
- submitted -> request created: ✓ הפרטים נקלטו. ממשיכים לתשלום למטה.
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"70b54494-6e4b-434e-b36c-74d8cbbce1d4","service_type":"cv_custom","status":"PAID","ai_job":"cv_custom","photo":"cvcustom/photo/77d146f9-93c6-463f-bead-3b2812c1d656.jpg"}
- D1 payments: {"rows":1,"status":"COMPLETED"}

API contract checks: 6/6 ok

ENV-LIMITED:
- Post-payment AI tailoring + approval page + PDF/Word files (runDeferredAiJobs -> finishCvCustomJob needs ANTHROPIC_API_KEY (aiConfigured checks only the key; DOC_AI_FIXTURE does not cover it) and the cron trigger; PDF needs the BROWSER binding (cvHtmlToPdf))

### cv-custom / desktop: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/cv-custom/, chose 'from scratch'
- uploaded photo + consent
- filled scratch answers (3 jobs, education, service, skills)
- filled job ad + contact details + privacy
- submitted -> request created: ✓ הפרטים נקלטו. ממשיכים לתשלום למטה.
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"fd2546d4-e78b-45c9-8a9e-c0c55fe3bdb3","service_type":"cv_custom","status":"PAID","ai_job":"cv_custom","photo":"cvcustom/photo/2f058a87-04c9-4db5-bd43-b07c21e8d767.jpg"}
- D1 payments: {"rows":1,"status":"COMPLETED"}

API contract checks: 6/6 ok

ENV-LIMITED:
- Post-payment AI tailoring + approval page + PDF/Word files (runDeferredAiJobs -> finishCvCustomJob needs ANTHROPIC_API_KEY (aiConfigured checks only the key; DOC_AI_FIXTURE does not cover it) and the cron trigger; PDF needs the BROWSER binding (cvHtmlToPdf))

### cv-polish / mobile: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/cv/
- uploaded PDF fixture
- parse status: מילאנו מהקובץ: שם
- step 1 done (file, contact, role, area)
- step 2 done (2 jobs, KPIs, education)
- submitted (קיבלנו. צוות על האספלט יחזור אליכם במענה מהיר – עד 2 ימי עסק)
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"41868331-09fd-44d1-b7f6-8225bc91b0bd","service_type":"cv_polish","status":"PAID","ai_job":"cv_polish"}
- D1 cv_files (R2 upload): {"rows":1,"first":{"original_filename":"fixture-cv.pdf","mime_type":"application/pdf","file_size":1163,"uploaded_by":"client"}}

API contract checks: 5/5 ok

ENV-LIMITED:
- Post-payment AI rewrite, ATS report and PDF/Word delivery (finishCvPolishJob needs ANTHROPIC_API_KEY + the cron trigger; PDF needs the BROWSER binding)

Notes:
- KNOWN: /services/cv-polish/?x=1 -> 301 /services/cv/ drops the query string (static build: Astro.url.search is empty at build time), so ?track= / ?mode= links through the old address lose their parameter

### cv-polish / desktop: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/cv/
- uploaded DOCX fixture
- parse status: מילאנו מהקובץ: שם, טלפון, מייל
- step 1 done (file, contact, role, area)
- step 2 done (2 jobs, KPIs, education)
- submitted (קיבלנו. צוות על האספלט יחזור אליכם במענה מהיר – עד 2 ימי עסק)
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"ec187bbb-4fa4-4b9a-8798-a522e30aa431","service_type":"cv_polish","status":"PAID","ai_job":"cv_polish"}
- D1 cv_files (R2 upload): {"rows":1,"first":{"original_filename":"fixture-cv.docx","mime_type":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","file_size":10076,"uploaded_by":"client"}}

API contract checks: 5/5 ok

ENV-LIMITED:
- Post-payment AI rewrite, ATS report and PDF/Word delivery (finishCvPolishJob needs ANTHROPIC_API_KEY + the cron trigger; PDF needs the BROWSER binding)

Notes:
- KNOWN: /services/cv-polish/?x=1 -> 301 /services/cv/ drops the query string (static build: Astro.url.search is empty at build time), so ?track= / ?mode= links through the old address lose their parameter

### small-claim / mobile: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/small-claim-filing/
- step 4: amount 8,500, live fee shown: 85 ₪
- wizard produced the on-screen claim draft (/api/services/small-claim/process)
- filing form: wizard data carried over = true
- (#sc-name is carried over from the wizard, not shown)
- (#sc-phone is carried over from the wizard, not shown)
- (#sc-email is carried over from the wizard, not shown)
- (#sc-amount-final is carried over from the wizard, not shown)
- (#sc-opp-name is carried over from the wizard, not shown)
- (#sc-free-text is carried over from the wizard, not shown)
- filing form accepted, request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"62cd388c-e7d9-44b0-80e9-2d7dd4d12f6d","service_type":"small_claim_filing","status":"PAID","ai_job":"small_claims"}
- D1 cv_files (R2 uploads): {"rows":3,"names":["fixture-cv.docx","fixture-cv.pdf","fixture-photo.png"]}

API contract checks: 9/9 ok

ENV-LIMITED:
- Draft PDF (/api/documents/draft-pdf -> cvHtmlToPdf) needs the Cloudflare BROWSER binding, which wrangler --local lacks; the UI answered: 'הפקת ה-PDF אינה זמינה כרגע. אפשר להשתמש בכפתור ההדפסה. אפשר לנסות שוב, או להשתמש בכפתור הה'
- Post-payment drafting + Word/PDF + exhibits book by email (finishSmallClaimsJob needs ANTHROPIC_API_KEY + cron; PDF needs BROWSER)

Ignored console noise (third party / sandbox): 1 message(s).

### small-claim / desktop: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/small-claim-filing/
- step 4: amount 8,500, live fee shown: 85 ₪
- wizard produced the on-screen claim draft (/api/services/small-claim/process)
- filing form: wizard data carried over = true
- (#sc-name is carried over from the wizard, not shown)
- (#sc-phone is carried over from the wizard, not shown)
- (#sc-email is carried over from the wizard, not shown)
- (#sc-amount-final is carried over from the wizard, not shown)
- (#sc-opp-name is carried over from the wizard, not shown)
- (#sc-free-text is carried over from the wizard, not shown)
- filing form accepted, request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"f81b205a-d80c-44ca-9081-7422a1dfac7a","service_type":"small_claim_filing","status":"PAID","ai_job":"small_claims"}
- D1 cv_files (R2 uploads): {"rows":3,"names":["fixture-cv.docx","fixture-cv.pdf","fixture-photo.png"]}

API contract checks: 9/9 ok

ENV-LIMITED:
- Draft PDF (/api/documents/draft-pdf -> cvHtmlToPdf) needs the Cloudflare BROWSER binding, which wrangler --local lacks; the UI answered: 'הפקת ה-PDF אינה זמינה כרגע. אפשר להשתמש בכפתור ההדפסה. אפשר לנסות שוב, או להשתמש בכפתור הה'
- Post-payment drafting + Word/PDF + exhibits book by email (finishSmallClaimsJob needs ANTHROPIC_API_KEY + cron; PDF needs BROWSER)

Ignored console noise (third party / sandbox): 1 message(s).

### driver-shield / mobile: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/driver-shield/, chose the police track
- uploaded ticket PDF + photo + document
- request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"8a0fa06d-4450-450a-a207-03de1765961c","service_type":"driver_shield","status":"PAID","ai_job":"driver_shield"}
- R2 CV_FILES ticket object: {"key":"driver_shield/5d15bc6b-9c75-44dc-b6be-5c8ca5406e20.pdf","bytes":1031}

API contract checks: 6/6 ok

ENV-LIMITED:
- Post-payment ticket reading + appeal letter drafting (finishDriverShieldJob needs ANTHROPIC_API_KEY + cron); the letter PDF/Word needs BROWSER

### driver-shield / desktop: PASS (with ENV-LIMITED parts)

Steps:
- opened /services/driver-shield/, chose the municipal track
- uploaded ticket PDF + photo + document
- request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי

Side effects (local D1/R2):
- D1 service_requests: {"id":"bd061806-f64f-481d-992f-efec1c93ae21","service_type":"driver_shield","status":"PAID","ai_job":"driver_shield"}
- R2 CV_FILES ticket object: {"key":"driver_shield/d24dcd06-6e7e-4745-9a0d-66055162d4f6.pdf","bytes":1031}

API contract checks: 6/6 ok

ENV-LIMITED:
- Post-payment ticket reading + appeal letter drafting (finishDriverShieldJob needs ANTHROPIC_API_KEY + cron); the letter PDF/Word needs BROWSER

### goready / mobile: PASS (with ENV-LIMITED parts)

Steps:
- opened /goready/
- evidence upload accepted, request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי
- opened /services/legal-tech/goready/ (analyzer)
- analysis done: 2 argument card(s), total gap ₪6,700
- analyzer payment via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישל

Files:
- ריכוז_ראיות_GoReady_1793931504932.html: html, 9392 B, text check ok

Side effects (local D1/R2):
- D1 service_requests: {"id":"b0137c9a-2336-438c-abed-05c8f6555b3d","service_type":"goready","status":"PAID","ai_job":"goready"}
- D1 cv_files (R2 uploads): {"rows":4,"names":["fixture-cv.docx","fixture-cv.pdf","fixture-photo.png","fixture-audio.wav"]}

API contract checks: 8/8 ok

ENV-LIMITED:
- /goready/ post-payment AI analysis + report email (finishGoReadyJob needs ANTHROPIC_API_KEY + cron)
- The report 'PDF' is the browser print dialog (window.print) of the HTML report; not automatable in headless Chromium, the HTML download is verified instead

### goready / desktop: PASS (with ENV-LIMITED parts)

Steps:
- opened /goready/
- evidence upload accepted, request created
- paid via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישלח אליך למי
- opened /services/legal-tech/goready/ (analyzer)
- analysis done: 2 argument card(s), total gap ₪6,700
- analyzer payment via test-bypass: התשלום התקבל בהצלחה! אישור נשלח למייל, והתוצר יישל

Files:
- ריכוז_ראיות_GoReady_1793931524402.html: html, 9392 B, text check ok

Side effects (local D1/R2):
- D1 service_requests: {"id":"fbe49879-5bb0-4a34-9941-3a9d1073ac50","service_type":"goready","status":"PAID","ai_job":"goready"}
- D1 cv_files (R2 uploads): {"rows":4,"names":["fixture-cv.docx","fixture-cv.pdf","fixture-photo.png","fixture-audio.wav"]}

API contract checks: 8/8 ok

ENV-LIMITED:
- /goready/ post-payment AI analysis + report email (finishGoReadyJob needs ANTHROPIC_API_KEY + cron)
- The report 'PDF' is the browser print dialog (window.print) of the HTML report; not automatable in headless Chromium, the HTML download is verified instead

### cv-files / n/a: PASS

Steps:
- generated 26 deliverable files with cvToDocx / renderCvHtml

Files:
- cv-he.docx: docx, 10743 B, text check ok
- cv-he-classic-designed.pdf: pdf, 116705 B, 1 page(s), text check ok
- cv-he-classic-ats.pdf: pdf, 71898 B, 1 page(s), text check ok
- cv-he-executive-designed.pdf: pdf, 119324 B, 1 page(s), text check ok
- cv-he-executive-ats.pdf: pdf, 71898 B, 1 page(s), text check ok
- cv-he-sidebar-designed.pdf: pdf, 108928 B, 1 page(s), text check ok
- cv-he-sidebar-ats.pdf: pdf, 71898 B, 1 page(s), text check ok
- cv-he-timeline-designed.pdf: pdf, 117689 B, 1 page(s), text check ok
- cv-he-timeline-ats.pdf: pdf, 71898 B, 1 page(s), text check ok
- cv-he-agency-designed.pdf: pdf, 109123 B, 1 page(s), text check ok
- cv-he-agency-ats.pdf: pdf, 71898 B, 1 page(s), text check ok
- cv-he-compact-designed.pdf: pdf, 109062 B, 1 page(s), text check ok
- cv-he-compact-ats.pdf: pdf, 71898 B, 1 page(s), text check ok
- cv-en.docx: docx, 10259 B, text check ok
- cv-en-classic-designed.pdf: pdf, 107878 B, 1 page(s), text check ok
- cv-en-classic-ats.pdf: pdf, 64349 B, 1 page(s), text check ok
- cv-en-executive-designed.pdf: pdf, 109338 B, 1 page(s), text check ok
- cv-en-executive-ats.pdf: pdf, 64349 B, 1 page(s), text check ok
- cv-en-sidebar-designed.pdf: pdf, 99719 B, 1 page(s), text check ok
- cv-en-sidebar-ats.pdf: pdf, 64349 B, 1 page(s), text check ok
- cv-en-timeline-designed.pdf: pdf, 112096 B, 1 page(s), text check ok
- cv-en-timeline-ats.pdf: pdf, 64349 B, 1 page(s), text check ok
- cv-en-agency-designed.pdf: pdf, 100335 B, 1 page(s), text check ok
- cv-en-agency-ats.pdf: pdf, 64349 B, 1 page(s), text check ok
- cv-en-compact-designed.pdf: pdf, 100009 B, 1 page(s), text check ok
- cv-en-compact-ats.pdf: pdf, 64349 B, 1 page(s), text check ok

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
