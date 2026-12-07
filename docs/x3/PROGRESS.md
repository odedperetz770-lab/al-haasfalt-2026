# X3: progress

Context for every stage: [`README.md`](README.md) (Oded's decisions, override the command),
[`X3_COMMAND_ORIGINAL.md`](X3_COMMAND_ORIGINAL.md), `docs/SYSTEM_BOOK/CURRENT_STATE.md`,
CLAUDE.md fixed rules. Dashboard: [`dashboard.json`](dashboard.json). Legal facts:
[`LEGAL_VERIFY.md`](LEGAL_VERIFY.md).

## Stage 0: infrastructure (no visible change) - done 30.10.2026
- Tag `x3-baseline` = `b8a0f134` (local + origin).
- `.claude/agents/`: `scout` (haiku, read-only), `implementer` (sonnet), `tester` (haiku:
  `npm test` + `npm run check`, build only when asked), `reviewer` (opus: diff + fixed rules 1-5).
- CLAUDE.md: "X3" section at the end (agent cycle, legal-facts rule, pointer to README).
  No Navy/Gold rule (cancelled by Oded).
- `src/content/legal-facts.json`: 7 entries, all `verified: false` (ceiling 39,900 ₪ +
  appendix B §8). Listed in LEGAL_VERIFY. JSON under `src/content/` doesn't break the
  content collections (`npm run check` passes), so it stays there.
- No vitest: `npm test` already exists.
- Tests: `npm test` 136 test files ok, 0 fail. `npm run check` ok. Build not run (no code change).
- Graphify: **skipped.** `graphifyy` 0.9.48 installed and `graphify install` ran, but
  `/graphify .` found 2,170 files / ~8.2M words (968 code, 277 docs, 925 images) and asks
  which subfolder to narrow to. Per the stage rules: skipped, not blocking. Option for later:
  `/graphify src` (code only, no LLM cost).
- Commit `d580fd30`, pushed to main. GitHub Actions: Deploy to Production run 41012340757
  success, CI run 41012340801 success. https://al-haasfalt.com/ returns 200. No visible change,
  so no screenshots for this stage.

## Open decisions for Oded
- Approve the legal facts in LEGAL_VERIFY (all `verified: false`).
- 39,900 ₪ is hardcoded today in several site files (list in LEGAL_VERIFY); moving them
  to legal-facts is for the stage that touches those files.
- Graphify: run on `src` only, or leave it.

## Stage 1: form labels follow the document language - done 30.10.2026
- Plan: [`stage-1-plan.md`](stage-1-plan.md). The picker (he | ar | bi) now also switches the form labels.
  Arabic: scope `lang="ar" dir="rtl"`; bilingual: "שם מלא / الاسم الكامل *". The document language
  (hidden `documentLanguage`, localStorage, preview, delivery) is unchanged. CV pages skipped (CvUiLanguage).
- New: `src/i18n/ar.json` (504 entries: 7 appendix A verbatim + 497 machine translations),
  `index.ts` (`t`, `composeBi`, `isolateSegments`), `doc-ui.ts` (text-node swap + restore, `<bdi>` for
  numbers/₪/Latin), `doc-forms.ts` (existing agreement/letter Arabic labels, by Hebrew label).
  No he.json / bilingual.json: the key is the Hebrew text and bilingual is composed, so no key can be missing.
- Sheets/previews marked `data-ui-keep` (stay Hebrew). Unverified legal facts (39,900 ₪, fee formula,
  30-day defence, representation rule) left out of ar.json, so they stay Hebrew.
- Review: 1 BLOCKER (selector `data-ui-keep` broke CV Arabic UI) fixed; SHOULDs fixed (lang="he" on kept
  sheets/inputs in ar mode, observer skips kept areas, legal facts). Open NITs: FormWizard summary shows
  Arabic titles in ar mode; validation messages mix languages ("חסר: الاسم الكامل").
- Tests: `npm test` 137 files ok (new `src/i18n/i18n.test.ts`), `npm run check` ok, build ok (343 pages).
- Commit `c1fa4fc9`, pushed. Deploy to Production run 41015552085 success, CI 41015552070 success.
  Live: clicking العربية switches labels on small claims + lease agreement, no page errors.
  Screenshots 390/1280 he/ar/bi: `docs/design/x3-stage-1/local/` and `live/` (`scripts/x3-stage1-screenshots.mjs`).

**For an Arabic speaker before launch:** every non-appendix-A entry in
[`stage-1-machine-translations.md`](stage-1-machine-translations.md) (497, grouped by page). Terms to check
first: "نت همشباط" (נט המשפט), court branch names, month names, "رقم بطاقة الهوية" (ת.ז.).
The existing agreement/letter Arabic labels (`documents-*-ar.ts`) were already machine-drafted, waiting for Oded.

## Stage 2: shared foundations (gaps only, nothing wired into pages) - done 30.10.2026
- Plan + exists/missing table: [`stage-2-plan.md`](stage-2-plan.md). The site doesn't change.
- Built: `israeli-id.test.ts` (the command's cases on the 4 check-digit copies: empty, letters, 10 digits,
  valid, invalid; all pass, so the "000000000" bug doesn't exist); `legal-facts.ts` (`verifiedFactText` = null
  until `verified: true`) + test; `draftPdfDocument` opt-in `watermark` + `DRAFT_WATERMARK_TEXT`
  ("טיוטה לסקירה — על האספלט", off, the endpoint is unchanged); `SelfHelpAck.astro` (required checkbox, wording TODO).
- Skipped (already exists / no gain): idValidation.ts merge (input handling differs per flow), zod (hand-written
  validation in browser + Worker works), documentEngine.ts, MilestonesBar (FormWizard + step-wizard.ts), A4 preview
  + field highlight (DocumentPreviewModal), RedlineDiff (documents-proofread.ts), ToneSwitcher (one user).
  Not built: the lease deposit check (no verified ceiling), Smart Blur (Oded's decision).
- Review: no BLOCKER. SHOULDs fixed: watermark 40pt + lang="he", checkbox accent + focus outline in the brand colour.
  Watermark size still needs a real PDF check before stage 6 turns it on.
- Tests: `npm test` 139 files ok, `npm run check` ok, build ok (343 pages).
- Commit `b60699e4`, pushed. Deploy to Production run 41017313996 success, CI 41017314023 success.
  Live: home, /documents/, small claims at 390/1280, all 200, no console errors, no visible change.
  Screenshots: `docs/design/x3-stage-2/live/` (`scripts/x3-stage2-screenshots.mjs`).

**Waits for Oded:** Self-Help checkbox wording (and which services); Smart Blur, yes/no and how much;
turning the watermark on in the free small-claim/defence PDF (stage 6).

## Stage 3: the CV system (gaps only) - done 30.10.2026
- Plan + exists/missing table: [`stage-3-plan.md`](stage-3-plan.md). Payment, submit flows, existing names and wording untouched.
- Built:
  - `cv-ats-score.ts`: 0-100 with 5 indicators (keywords 30, sections 20, contact 15, measurable 20, length 15). Rule-based on `matchKeywords` + `checkAts`, never called AI.
  - `CvAtsPanel.astro`: score + indicators + Job Matcher (✓ olive present / ✗ rust missing, reuses `parseJobAd`/`matchCvToJob`). On `/services/cv/` and executive in the preview column. On cv-custom without the matcher (it already has one, now recoloured olive/rust, same wording).
  - Mobile: a sticky ATS bar above the site's bottom menu (`data-float-stack-item`, additive in `mobile-float-stack.ts`); its button opens the existing preview tab (= the drawer).
  - Drop & Parse: `cv-parse-fields.ts` fills name/phone/email from the uploaded file only when empty (pick + real drop).
  - "✨ שדרג להישג מדיד": `POST /api/cv/achievement-variants` → 3 variants. LLM (cheap tier) marked as LLM; fixed sample marked as sample when there's no key or `DOC_AI_FIXTURE`. Numbers the customer didn't give become `[__]`; the guard rejects invented digits and number words (falls back to the sample). Rate limit 6/min/IP, 4 KB body, 10-600 chars.
  - Share: 4 lines built only from the customer's own fields + WhatsApp (`wa.me/?text=`, no number) + email (`mailto:?`, no address), in the success box.
  - Templates: **ג'וניור** (one column, skills/education first) and **Hybrid** (two columns, every heading with an English mirror line). Existing templates map: B2B & Field Sales = `field`/`classic`, Executive P&L = `executive`/`boardroom`, Pure Israeli ATS = `ats`. Not renamed.
  - Oded's request (10:10): the sample person "יואב כהן" / "Yoav Cohen" / "يوآف كوهين" + `yoav.sample@` → "ישראלי ישראלי" / "Israel Israeli" / "يسرائيل يسرائيلي" + `israel.sample@example.com` (`cv-sample.ts`, all template previews; also the employee in `doc-samples.ts`). No template removed. `public/cv-samples/*.jpg` (classic/clean/executive) show another sample name ("נועה ברק"), aren't referenced in code, and were not touched.
- Changed from the command: the English Mirror **switch** was dropped. cv-polish ignores the document language and the "bi" option sends the customer to cv-custom, so Hybrid always shows the English mirror. A per-order switch needs a submit-handler change (Oded's call). No split screen added on cv-custom (paste + modal flow works).
- Review: 1 BLOCKER (mobile ATS bar under the bottom menu) fixed and verified at 390 (bar 720-781, menu 781-844); all SHOULDs fixed (mirror switch, drop parse, TODO tags, number words, aria-live); re-review clean.
- Tests: `npm test` 144 files ok, `npm run check` ok, build ok (343 pages).
- Commits `28f594f6`, `0d769b9c`, `60edc878`, pushed. Deploy to Production run 41028827389 success, CI 41028827308 success.
  Live: the 3 CV pages at 390/1280 + `/cv-preview/junior|hybrid`, all 200, 0 console errors, ATS panel + payment box on all 3, sample name live.
  Screenshots: `docs/design/x3-stage-3/local/` (incl. the upgrade button and sticky bar) and `live/` (`scripts/x3-stage3-screenshots.mjs`).

**Waits for Oded (wording, all tagged `TODO: תוכן ממתין לאישור עודד`):** `CV_ATS_COPY` (indicator titles/details), `COPY` in `CvAtsPanel.astro`, `STAGE3_COPY` in `CvPolishForm.astro` (LLM/sample marks, hints, parse status, sticky bar, share labels), the 3 sample sentences in `cv-achievement-variants.ts`, the worker's 400/413 messages, Junior/Hybrid tagline/badge/description/bestFor (empty until approved). The `ats-keywords.ts` lists are now visible to customers and are still a DRAFT he never reviewed.
**AI checks still to run live:** one real "✨ שדרג להישג מדיד" click on production (checks the key, the cheap model, that 3 variants pass the no-invention guard and show the LLM mark; not run, to avoid a live model call without approval).
**Follow-ups (not done):** older templates still use navy (`sidebar`, `compact`, `corporate`, catalog badges); the stale `CV_POLISH_PRICE = 65` constant; `CvDesignChoice.astro` is an orphan.

## Stage 4: /documents/ (gaps only) - done 30.10.2026
- Plan + exists/missing table: [`stage-4-plan.md`](stage-4-plan.md). Payment, release, delivery, proofreading and articles untouched.
- Already existed (not rebuilt): proofreading (6 tones, redline, the server sends only counts + 3 fixes before payment), NDA, MOU by niche,
  hearing grounds (required + risk alert) and the right-to-representation clause, live A4 preview + modal on every form.
- Built:
  - **SelfHelpAck** (README §4 wording) on agreements + letters, replacing the old "קראתי ואני מאשר/ת כי המערכת הינה כלי עזר טכני..." box
    (same id, same check). The worker now requires `selfHelpAck` and stores `selfHelpAckAt`. Not added to proofreading/articles (README §4 lists agreements and letters).
  - **Smart Blur 70% + watermark** "טיוטה לסקירה — על האספלט" on the free draft: inline preview and the A4 modal (the 7 agreement/letter kinds only), also in print.
    **Note:** the full text is in the browser by design (the templates build the document client-side from the customer's own fields), so the blur is visual only.
    Watermark size checked on a real PDF (modal print → `page.pdf` → pdfjs): `docs/design/x3-stage-4/local/demand-free-draft-pdf-p2.png`, 40pt, readable.
    The delivered document (after payment and release) is a separate page with no watermark.
  - Read-only milestones bar (3 steps), demand quick picks 7 / 14 days, commissions + work car fields on the conditions letter (existing labels from the field-agent format).
  - `advance-notice.ts` reads the bands from legal-facts `advance-notice-table`; the termination calculator box is rendered only when it's verified (today: not rendered).
    New fact `hearing-prep-days` (value null) gates a minimum-days alert on the hearing summons (today: hidden).
  - Built but **hidden until Oded approves the wording** (`PENDING_WORDING_LIVE = false` in `src/lib/documents-pending.ts`; forms don't show them, the server drops them):
    lease landlord/balanced/tenant switch, lease handover annex + meter readings, MOU binding / Subject to Contract, fuel card on the conditions letter.
- Review: 2 BLOCKERs (modal guard leaked to proofreading/articles; TODO clauses could reach paid documents) fixed; SHOULD contrast fixed; re-review clean.
- Tests: `npm test` all pass (146 files), `npm run check` ok, build ok (343 pages).
- Commit `18b5aedb`, pushed. Deploy to Production run 41038952967 success, CI 41038952992 success.
  Live at 390/1280: /documents/, lease, MOU, demand, termination, proofreading: all 200, 0 console errors, payment box on every form, Self-Help box + milestones + blur/watermark on agreements and letters, calculator absent.
  Screenshots: `docs/design/x3-stage-4/local/` (incl. a local test submit → payment box) and `live/` (`scripts/x3-stage4-screenshots.mjs`).

**Wording for approval (TODO: תוכן ממתין לאישור עודד).** Turning `PENDING_WORDING_LIVE` to true shows items 1-5:
1. Lease "מותאם למשכיר": (a) "השוכר לא יעביר את המושכר או חלק ממנו לאחר, ולא ישכיר אותו בשכירות משנה, בלי הסכמת המשכיר מראש ובכתב." (b) "איחור בתשלום דמי השכירות, שלא תוקן לאחר התראה בכתב מהמשכיר, ייחשב הפרה יסודית של החוזה." (c) "בתום השכירות ימסור השוכר את המושכר נקי ופנוי, במצב שבו קיבל אותו, למעט בלאי סביר משימוש רגיל."
2. Lease "מותאם לשוכר": (a) "המשכיר יתקן על חשבונו כל ליקוי שאינו נובע משימוש לא סביר של השוכר, בתוך זמן סביר מהודעת השוכר, וליקוי דחוף בהקדם האפשרי." (b) "המשכיר ייכנס למושכר רק בתיאום מראש עם השוכר ובמועד סביר, למעט במקרה חירום." (c) "השוכר רשאי להציע שוכר חלופי מתאים, והמשכיר לא יסרב לו מטעם בלתי סביר. משנכנס השוכר החלופי, ישוחרר השוכר מהתחייבויותיו מאותו מועד." (d) "הביטחונות יוחזרו לשוכר בתום השכירות, לאחר שהציג אישורים על תשלום החשבונות שבאחריותו."
3. Handover annex: clause "קריאות המונים ורשימת הציוד שבנספח המסירה, שייחתם על ידי שני הצדדים במועד המסירה, ישמשו בסיס לחלוקת החשבונות ולבדיקת מצב המושכר בתום השכירות." + title "נספח מסירה — קריאת מונים וציוד שנמסר" + field labels (מועד מסירת המושכר, קריאת מונה מים/חשמל/גז, מפתחות שנמסרו, ציוד ומכשירים שנמסרו עם הדירה).
4. MOU Subject to Contract: opening "זיכרון דברים זה משקף הסכמות עקרוניות בלבד, בכפוף לחוזה (Subject to Contract). הוא אינו מחייב את הצדדים, ואף צד לא יהיה מחויב לעסקה עד שייחתם ביניהם חוזה מפורט."; subject "זיכרון דברים — בכפוף לחוזה (Subject to Contract)"; footnote "זיכרון דברים זה אינו מחייב עד לחתימה על חוזה מפורט. במקרה של עסקה במקרקעין או עסקה מורכבת, מומלץ להיוועץ בעורך דין." In this mode the "תוקף משפטי:" line and the "פיצוי מוסכם: צד שיסרב לחתום..." line are dropped (they say the memo binds).
5. Fuel card: "לעובד/ת יינתן דלקן (כרטיס דלק) לרכב העבודה, לשימוש לצורכי העבודה לפי נוהלי המעסיק. השימוש בו לצרכים פרטיים, אם הותר, ייעשה לפי מה שנקבע בין הצדדים בכתב." Labels "איזון החוזה" (מותאם למשכיר / מאוזן / מותאם לשוכר), "תוקף זיכרון הדברים" (מחייב / בכפוף לחוזה), "דלקן / כרטיס דלק לרכב העבודה".
6. Shown now (UI): blur note "שאר הטיוטה ייפתח אחרי התשלום והבדיקה"; milestones "פרטי המסמך" · "פרטי משלוח" · "אישור ותשלום"; buttons "7 ימים" / "14 ימים" (`src/lib/doc-draft-guard.ts`, letters page).
7. Arabic labels for the new fields in `documents-*-ar.ts` are machine-drafted.

**Legal facts for Oded:** `advance-notice-table` (calculator text in LEGAL_VERIFY), `hearing-prep-days` (needs the number). Open question: the termination letter's
existing footnote and risk alert already compute the notice from the hard-coded `noticePeriod()` table (live before X3) — keep, or hide until verified?
**AI checks still to run live:** none new in this stage (proofreading/article live AI checks from 29.10 are still open).
**Follow-ups (not done):** the A4 modal's print leaves a blank first page and top space (existing print CSS, shared by every service); old open tabs from before the deploy get a 400 on submit until reloaded (new selfHelpAck requirement).

## Stage 5: driver shield (gaps only) - done 30.10.2026
- Plan + exists/missing table: [`stage-5-plan.md`](stage-5-plan.md). Payment (5 ₪), submit payload, post-payment OCR/letter, admin approval and delivery untouched.
- Already existed (not rebuilt): ticket upload, server LLM OCR after payment (`driver-shield-ocr.ts`, task `ticket_ocr`), cancellation request,
  the warning-conversion check (`DriverShieldWarningCheck.astro`), points notes 12/24/36 inside the letter (`knowledge-match.ts`), offence labels bus lane / sign,
  the 30/90-day texts (`DriverShieldEssentials.astro:20`, `driver-shield.astro:78`, `driver-shield-track.ts:59-63`, live before X3, not from legal-facts).
- Built, **live**: SelfHelpAck (README §4 wording) on the form, required by the worker (400 without it), stored as `selfHelpAckAt`, excluded from autosave
  (also on /documents/, the component is shared); Canvas compression of the ticket image (`clientCompressor.js`, 1600 px JPEG, original on failure, PDFs untouched).
- Built, **hidden** (`DRIVER_SHIELD_STAGE5_LIVE = false` in `src/lib/driver-shield-pending.ts`):
  OCR preview `POST /api/driver-shield/ocr-preview` (404 in production while the flag is off; images only, 450 KB, rate limit, nothing stored; fixed sample
  when there's no key or `DOC_AI_FIXTURE`) that prefills ticket number / date / amount only when empty; the 3-route chooser (cancel → existing request,
  warning → existing check, section change → new `section_change` request + one letter line); the points radar (12/36 from legal-facts); grounds + deadline dates.
  Radar, grounds and deadlines also need their legal facts `verified: true`.
- Not built: **Tesseract.js** (about 2 MB of wasm + Hebrew data, hurts LCP; the command allowed skipping it).
- Review: no BLOCKER. SHOULDs fixed: shared rate limit + byte cap on the preview, route reset, Self-Help excluded from autosave, radar aria label.
- Tests: `npm test` all pass (148 files), `npm run check` ok, build ok (343 pages).
- Local (worker + `DOC_AI_FIXTURE`): one OCR preview run → 200 `{ticketNumber:"12345678", date:"2026-10-01", amount:250, sample:true}`;
  compression of a 2400×3200 synthetic noise PNG 416 KB → 342 KB JPEG (noise is the worst case; real photos come out smaller, not measured).
- Commit `e9844bf1`, pushed. Deploy to Production run 41062020525 success, CI 41062020539 success.
  Live at 390/1280: 200, 0 console errors, payment box + Self-Help box, nothing from stage 5 visible, `/api/driver-shield/ocr-preview` → 404.
  Screenshots: `docs/design/x3-stage-5/local/` and `live/` (`scripts/x3-stage5-screenshots.mjs`).

**Wording for approval (TODO: תוכן ממתין לאישור עודד).** Turning the flag to true shows them:
1. Routes: "איך רוצים לטפל בדוח?", "ביטול", "המרה לאזהרה", "הסבת סעיף", "נבחר המסלול:".
2. OCR status: "קוראים את הצילום…", "מילאנו מהצילום את מה שהיה ריק. בדקו שהכול נכון.", "זו דוגמה בלבד (מצב בדיקה), לא הפרטים מהצילום שלכם."
3. Radar: "מד הנקודות", "מתחת לסף הראשון", "הגעתם לסף הראשון", "הגעתם לסף השני".
4. Grounds/deadlines: "טענות שכדאי לבדוק מול הדוח", "מועדים לפי תאריך הדוח שהזנתם", "בקשה לביטול עד", "בקשה להישפט עד", "המועד המחייב כתוב על גבי הדוח."
5. Letter (section change): subject "בקשה להסבת הסעיף שבו נרשמה העבירה"; line "הבקשה: להעביר את הסעיף שבו נרשמה העבירה לסעיף קל יותר, אם הנסיבות והראיות מצדיקות זאת."
**Legal facts for Oded** (LEGAL_VERIFY.md, stage 5 table): `traffic-points-table` (points per offence are null, Oded fills them), `traffic-points-thresholds` (12/36),
`traffic-cancel-request-days` (30, s. 229(ח1)), `traffic-trial-request-days` (90, s. 229(א)(2)), `ground-lpr-camera`, `ground-bus-lane-100m` (no source found for 100 m),
`ground-amendment-137` (found: amendment 137 changes the fine ceiling in s. 77; which ground was meant?), `ground-sign`.
Open question: keep the existing live 30/90 + "סעיף 229" texts, or hide them until the facts are verified? The letter also carries the 24-point band.
**AI checks still to run live:** the OCR preview with the real model (after the flag is on); real-photo compression size.
**Before turning the flag on:** the preview is an unauthenticated model call; it has a shared rate limit but no Turnstile. Consider adding one. `DOC_AI_FIXTURE` must never be set in production.
**Follow-ups (not done):** browsers holding the old page get a 400 on submit until reloaded (new selfHelpAck requirement); SelfHelpAck min height is 44 px (shared component).

**Oded approved the 5 wording items (30.10.2026, 15:23): live.** Commit `78f7e490`: `DRIVER_SHIELD_STAGE5_LIVE = true`, TODO markers removed.
- Turnstile: **there is no Turnstile in the project** (no site key, no verification). The OCR preview keeps the shared `isRateLimited`
  + its own 6/min/IP limit + the 450 KB byte cap. Adding Turnstile needs a site key from Oded (Cloudflare dashboard).
- `DOC_AI_FIXTURE` is not in `wrangler.jsonc`. Confirmed live: the real preview returns no `sample` flag.
- Deploy to Production run 41064638625 success, CI 41064638792 success.
- Live at 390/1280: 200, 0 console errors, the 3 routes show, payment box + Self-Help box.
  **Real OCR preview** on a fake ticket image (generated, "ישראל ישראלי (דוגמה)"): 200 → `{ticketNumber:"98765432", date:"2026-10-15", amount:250}`,
  the fields filled, and the status "מילאנו מהצילום את מה שהיה ריק. בדקו שהכול נכון.".
  Screenshots: `docs/design/x3-stage-5/approved/` (live) and `approved-local/` (local before the push, with the fixed sample).
- Still hidden: the points radar, grounds and deadlines (their 8 legal facts are `verified:false`, LEGAL_VERIFY.md).

**Legal facts checked against primary sources (30.10.2026, Oded asked: he doesn't know how to answer them).** Commit `86a8fa65`, table in LEGAL_VERIFY.md.
- Confirmed (`verified: true`, `verifiedBy: "Claude, primary source, 30.10.2026"`): `traffic-cancel-request-days` (30, Criminal Procedure Law s. 229(א)(1)),
  `traffic-trial-request-days` (90, s. 229(א)(2)), `traffic-points-thresholds` (12/36, Traffic Regulations reg. 549(א)/(ג)). Text read word for word on nevo.
- Still hidden (no primary source): `traffic-points-table` (so the radar stays hidden), LPR, bus lane 100 m, amendment 137, sign.
- Deploy run 41066476095 success, CI 41066476063 success. Live at 390/1280: with a ticket date of 15.10.2026, "בקשה לביטול עד: 14.11.2026" and
  "בקשה להישפט עד: 13.01.2027" show; the radar and grounds are absent; 0 console errors. Screenshots `docs/design/x3-stage-5/approved/driver-shield-deadlines-*.png`.

## Stage 6: small claims + evidence transcript + articles (gaps only) - done 31.10.2026
Oded: "מאשר ניסוחים ושלב 6" (30.10, 15:23). Plan + exists/missing table: [`stage-6-plan.md`](stage-6-plan.md). The 5-hour limit stopped the work once after item 1 (30.10); resumed 31.10.
Payment (PayPal Live, untouched), delivery, Oded's release and the existing small-claim/defense flow untouched.
- Already existed (not rebuilt): the fee calculator (`smallClaimFee`, `SmallClaimsTools`), the numbered evidence index + exhibits PDF
  (`exhibits-bundle.ts`: cover "ספר נספחים", TOC, "נספח N" dividers, merges PDF/JPG/PNG) = item 3 has no gap; Whisper (`whisper.ts`); the one-shot public article generator.
- **Legal facts confirmed from primary sources** (`verifiedBy: "Claude, primary source, 30.10.2026"`, LEGAL_VERIFY.md):
  `small-claims-ceiling-2026` = 39,900 ₪ from 1.1.2026 (Director of Courts notice of 22.12.2025, s. 2(ג) of the Courts Order (change of the small-claims amount) 2008);
  `small-claims-fee-formula` = 1%, min 50 ₪, rounded **up** to a multiple of 5 ₪ (Small Claims Regulations (Procedure) 1976, reg. 6(א)(1)-(3), nevo 14.04.2025).
  The rounding to 5 was missing in the code before (6,010 ₪ gave 60, now 65).
- Item 1, **live** (commits `6ac6ecbe`, `38474530`): ceiling + fee read from legal-facts in `small-claim-rules.ts` (the wizard, the ceiling texts on the claim page and the fee tool on both pages);
  SelfHelpAck (README §4) on small claim + statement of defense, worker 400 without it, `selfHelpAckAt` stored (one shared handler);
  watermark "טיוטה לסקירה — על האספלט" on the free draft PDF (`/api/documents/draft-pdf`, its only caller is the pre-payment button) — checked on a real live PDF: `docs/design/x3-stage-6/live/small-claim-free-draft-pdf.jpg`, 40pt, readable;
  Smart Blur 70% + marks in the A4 modal for `small_claims` / `statement_of_defense`. **Note:** the draft is built client-side from the customer's own fields, so the blur is visual only (as in stage 4).
- Item 1, **hidden** (`SMALL_CLAIM_TOPICS_LIVE = false`, `src/lib/small-claim-topics.ts`): topic chips spam / aviation / consumer / rental with evidence hints.
- Item 2, **hidden** (`EVIDENCE_TRANSCRIPT_LIVE = false`, commit `bd5aab2f`): `/services/evidence-transcript/` (stub "העמוד אינו זמין כרגע", noindex, not in nav or sitemap),
  `POST /api/evidence-transcript/prepare` (text or audio ≤ 8 MB, rate limit, Whisper, nothing stored) and `POST /api/submit-evidence-transcript` (Self-Help required) — both 404 live.
  A4 sheet: numbered lines, times, key-line highlight (tap the line number), affidavit annex; free draft with watermark + blur; payment box `evidence_transcript`, price from the new `src/config/prices.ts` (5 ₪).
- Item 4, **live for admin only** (commit `bd5aab2f`): `/admin/article-studio` behind `requireAdmin` (outline → editable outline → article + meta + image prompt). Stores and publishes nothing. Linked from the admin home ("סטודיו מאמרים").
- Review: item 1 no BLOCKER (SHOULDs fixed: the fee tool's old formula, the ledger). Items 2+4: 1 BLOCKER (the hidden page was in the sitemap) fixed; NITs fixed (fixture flag `=== "1"`, line numbering, neutral stub title, missing content-length refused).
- Tests: `npm test` all pass (152 files), `npm run check` ok, build ok (344 pages, evidence-transcript not in the sitemap).
- Deploy run 41218412279 success. Live at 390/1280: small claim + defense 200, 0 console errors, Self-Help box before the payment button, the fee tool 6,010 ₪ → 65 ₪;
  transcript stub 200 noindex, both transcript APIs 404, `/admin/article-studio` → 302 login. Screenshots `docs/design/x3-stage-6/live/` (the pane timed out on the defense page; checked by DOM).

**Wording for approval (TODO: תוכן ממתין לאישור עודד):**
1. Topic chips: "הודעות פרסומת (ספאם)", "טיסה שבוטלה או התעכבה", "מוצר או שירות שלא סופק כראוי", "שכירות (פיקדון / תיקונים)" + evidence hints in `src/lib/small-claim-topics.ts`.
2. Transcript service name "תמליל הקלטה כנספח"; intro "מדביקים טקסט או מעלים הקלטה, מקבלים תמליל ממוספר עם זמנים, מסמנים את השורות החשובות ומוסיפים תצהיר של עורך/ת התמלול.";
   labels "כותרת התמליל", "מספר תיק (לא חובה)", "שם עורך/ת התמלול", "הדבקת טקסט", "או הקלטה (עד 8 MB)"; buttons "הכנת תמליל", "המשך לתשלום"; box "תמליל ממוספר עם תצהיר — 5 ₪", "התמליל נערך מתוך מה שהועלה, בלי תוספות."
3. **The affidavit** (annex "נספח: תצהיר עורך/ת התמלול"): "אני הח״מ, {name}, מצהיר/ה כי התמליל המצורף נערך על ידי מתוך ההקלטה שנמסרה לי, וכי הוא משקף את תוכן ההקלטה כפי ששמעתי אותו, למיטב הבנתי ויכולתי. קטעים שלא נשמעו בבירור סומנו בתמליל." + "חתימה / שם מלא / תאריך / ת״ז".
4. The fee hint still says "1%, מינימום 50 ₪" (the amount is now rounded up to 5 ₪; adding "מעוגל כלפי מעלה ל-5 ₪" is wording).
5. Exhibits are numbered "נספח 1, 2…" — the command said א', ב'. Changing it changes working output: Oded's call.

**Before turning `EVIDENCE_TRANSCRIPT_LIVE` on (not done):** a release/delivery path for `evidence_transcript` (approve handler + switch case + `QUICK_APPROVABLE_TYPES` + a customer page
rendering `transcriptHtml`; today a paid request would stay PAID — safe: quick-approve answers "לא נמצא"); real audio has no times (`transcribeWithWhisper` returns a string; pass the raw segments);
a global/daily cap on Whisper calls (today 6/min/IP per isolate); the Whisper fallback copies the bytes into a JS array (cap it ~1 MB); `evidence_transcript` is already a valid PayPal serviceId.
**AI checks still to run live:** the article studio with the real model (needs an admin login), Whisper on real audio (after the flag). Not checked in a browser: the transcript page with the flag on, the studio page (admin).
**Follow-ups (not done):** other "39,900" texts outside the small-claim pages (legal-tech, before-you-sign, rag-store, concierge, site-catalog) are correct today but hard-coded; browsers holding the old page get a 400 on submit until reloaded (new selfHelpAck).

## Stage 7: home page + smart assistant (gaps only) - done 31.10.2026
Oded: "מאשר מעבר לשלב 7". Plan + exists/missing table: [`stage-7-plan.md`](stage-7-plan.md). Payment, prices, PayPal, `index.astro` text and MainServicesBand untouched.
- Already existed (not rebuilt): the navigation cards (HelpChooser "במה אפשר לעזור?", 6 tiles), the flagship cards of the field / commerce division (MainServicesBand, 6 cards linked to stages 3-6),
  the triage router `/api/concierge/route` (keywords + Haiku).
- Built, **live**:
  - The assistant's catalog is now built from the site's own lists: `services.ts`, the `consts.ts` menu and `documents-hub.ts` (`service-sources.ts`). Keyword rows (`ROUTING` in `site-catalog.ts`) are matching data only;
    a test fails if a visible service has no row. Paused (interview prep), MATCH and flag-hidden (`EVIDENCE_TRANSCRIPT_LIVE`) routes are never offered by the server, the AI or the browser fallback.
  - New routes (31 entries in all): every live document (lease, MOU, NDA, demand, hearing, termination, conditions, proofreading, articles) and the hub, worsened terms, deal cancellation, the free ATS check,
    the employee contract. "חוזה שכירות" now goes to `/documents/agreements/lease/` (was the old template page).
  - **One clarifying question** for a vague request ("צריך חוזה", "צריך מכתב", "תביעה"): 2-4 options as direct links, so there is never a second question. Shown in the floating assistant,
    the home free-text box, the `/documents/` free-text box and the services window. Haiku (own cheap task `concierge_routing`) may also ask, but never over a clear keyword match.
    Old callers (`/ask/`, `/appeal/`) ignore `clarify` and keep the neutral sentence.
  - Home "במה אפשר לעזור?": a documents tile ("כל מסמך ומסמך (5 ₪)") and, under the grid, "לכל השירותים והפתרונות" + "✍️ אחר — כתיבה חופשית" (opens the existing free-text box, which had no opener).
  - Rule 5: "עניין משפטי" / "משפטי" removed from the assistant's audience button and subtitle (now the existing menu label "חוזים, זכויות ותביעות").
  - The widget's browser bundle gets the catalog as JSON from the page (8.6 KB chunk, no services.ts icons).
- Review: no BLOCKER. SHOULDs fixed: clarify text leaking to old callers without options; repeated reasons in the options (a reason shared by several options is left out). NIT fixed: options accept only site paths.
- Live check found Haiku turning a clear match ("צריך זיכרון דברים לעסקה") into a question that left out the MOU: fixed (commit `850614f1`).
- Tests: `npm test` all pass (154 files), `npm run check` ok, build ok (344 pages).
- Commits `95a190e9`, `850614f1`, pushed. Deploy to Production runs 41236393339 + 41236650184 success, CI 41236393351 success.
  Live at 390/1280: home + /documents/ 200, 0 console errors, no horizontal scroll; the home box asks one question for "צריך מכתב" (4 letters); the assistant asks for "צריך חוזה" and goes straight to the MOU for "צריך זיכרון דברים לעסקה".
  Live API samples: parking ticket → driver shield, deposit → deposit recovery, proofreading → proofreading, worsened terms, deal cancellation; transcript and interview prep → never their hidden pages.
  Screenshots: `docs/design/x3-stage-7/local/` and `live/` (`scripts/x3-stage7-screenshots.mjs`).

**Wording for approval (TODO: תוכן ממתין לאישור עודד):**
1. The clarifying question: "כדי לכוון נכון: מה מהאפשרויות האלה הכי קרוב?"
2. The documents tile line: "חוזה שכירות, מכתבים ליחסי עבודה, הגהה ומאמרים" (the title is the existing menu name).
3. The assistant subtitle "חוזים, זכויות ותביעות · סוכני שטח · מעסיקים", the audience button "חוזים, זכויות ותביעות" and the chip "📂 מסמכים וחוזים" (labels taken from the site, replacing "משפטי").
4. Options for documents show the module's description (e.g. letters share one), so where several options share it the reason is hidden. Own one-line reasons per document would be new wording.
**Follow-ups (not done):** `/documents/` result button still says "לשירות המשפטי המתאים" / "לכל השירותים המשפטיים" (rule 5, from before X3); the small-claim reason in the catalog hard-codes 39,900 ₪ (verified, not read from legal-facts);
the "contract_construction" option is named from services.ts "(מעסיק)"; ServicesPortalModal renders the options with its own inline copy (its script is `is:inline`).
**Observed locally, not from this stage:** the local worker shows older prices (29/30/65/99 ₪) on the home cards; live shows 5 ₪.

## X3 complete - tag `x3-complete`. Next: X4 (`X4_COMMAND.md`, stages 8-12) - waits for "מאשר מעבר לשלב 8"

## Stage 8 (X4): legal completions for the X3 tools (gaps only) - done 01.11.2026
Oded: "מאשר להמשיך לשלב 8" ("חשוב להיות מוגן משפטית בניסוחים"). Plan + exists/missing table: [`stage-8-plan.md`](stage-8-plan.md).
Tag `x4-baseline` = `5bad7491` (pushed). `x3-complete` existed, no open BLOCKER. Payment (PayPal Live), prices, `selfHelpAck` and the submit/release flows untouched.
- **One file for the wordings:** `src/content/disclaimers.ts` (every entry tagged `TODO: תוכן ממתין לאישור עודד`). `SELF_HELP_ACK_TEXT` moved there unchanged (`self-help.ts` re-exports).
- **Lock 1, live:** the X4 sentence is now the first line of `LegalDisclaimer` (both variants), so it shows before every service that has it: small claims, defense, driver shield, agreements, letters, contract-construction, employer claim, demand letters, before-you-sign, GoReady, contract-check.
- **Lock 2, live:** the X4 sentence in the footer of every page of the delivered Word and PDF (`blocksToDocx` / `blocksToPdf`), the printed Arabic/bilingual PDF and the free draft PDF (`@page` margin box). Not on `right-timing` (non-legal), CV files, or the exhibits bundle (the customer's own evidence).
  Review BLOCKER: the first version (a `position:fixed` footer) painted over the last lines of each printed page. Fixed and checked on a real 3-page Chrome PDF (lines run on 27→28, 56→57). Screenshots `docs/design/x4-stage-8/local/`.
- **Lock 3:** EXISTS (`SelfHelpAck`, required, checked on the server). Not touched.
- **Small claims:** s. 63 notice, **live** on small claim + defense (fact `small-claims-representation-s63`, verbatim from nevo, 01-09-2026). Venue-basis choice (defendant's home/business / place of the event / property): **built, hidden** until `small-claims-venue-rule` is verified (only secondary sources found for reg. 2; the server and the generate endpoint drop it meanwhile).
- **Driver shield:** "בקשה להישפט" EXISTS. "הסבת דוח לנהג אחר" **built, hidden** (`DRIVER_TRANSFER_LIVE = false`): police only, the actual driver's name / ID (check digit) / address, letter lines, a filing guide line with the deadline (fact `traffic-owner-transfer-days` = 90, s. 229(א)(1), verbatim from nevo 04-08-2026). The 30/90 texts now read from legal-facts (same text). Filing guide in the output: EXISTS.
- **Approved by Oded:** `/documents/` "לשירות המתאים" / "לכל השירותים" (rule 5); the assistant catalog reads the 39,900 ₪ ceiling from legal-facts.
- Tests: `npm test` all pass (155 files, new `x4-stage8.test.ts`), `npm run check` ok, build ok (344 pages).
- Commit `21789f3c`, pushed. Deploy to Production run 41253136505 success, CI 41253136461 success.
  Live at 390/1280: the 5 service pages 200, 0 console errors, no horizontal scroll, lock 1 on all 5, s. 63 on small claim + defense, no venue select and no transfer option; `/documents/` scripts carry the new strings only;
  a real free draft PDF from `/api/documents/draft-pdf` (3 pages) has the footer. Screenshots `docs/design/x4-stage-8/live/` (`scripts/x4-stage8-screenshots.mjs`).

**Wording for approval (TODO: תוכן ממתין לאישור עודד), all in `src/content/disclaimers.ts`:**
1. Live: lock 1 "הפורטל 'על האספלט' מספק מערכת טכנולוגית לניתוח מסמכים ואוטומציה של טפסים. המערכת אינה מספקת ייעוץ משפטי, ואינה מחליפה ייעוץ מקצועי על ידי עורך דין." and lock 2 "הממצאים, הטיוטות והטפסים מבוססים אך ורק על הנתונים והמסמכים שהועלו על ידך. התוכן אינו מהווה ייעוץ משפטי או קביעה משפטית מוסמכת." (both word for word from X4_COMMAND).
2. Live: the s. 63 notice title "ייצוג בתביעות קטנות" (the body is the law's text).
3. Hidden: venue "על מה מבוססת בחירת בית המשפט?", "בחרו (לא חובה)", "מקום המגורים או העסק של הנתבע", "המקום שבו קרה האירוע", "מקום הנכס", claim line "הסמכות המקומית".
4. Hidden: transfer "הסבת דוח לנהג אחר (בעלי ציים ומעסיקים)", subject "בקשה לביטול הודעת תשלום קנס והסבתה לנוהג ברכב", fields "שם הנוהג ברכב בעת העבירה" / "ת״ז של הנוהג" / "מען הנוהג",
   letter "הבקשה: לבטל את הודעת תשלום הקנס שנשלחה אליי כבעל/ת הרכב, מאחר שבעת ביצוע העבירה נהג ברכב (או החזיק בו) {שם}, ת״ז {ת״ז}, מען {מען}.",
   guide "בהסבת דוח לנהג אחר: מצרפים את פרטי הנוהג (שם, ת״ז ומען) וצילום של הדוח, ומגישים את הבקשה בתוך המועד שבחוק." + "המועד להגשת בקשה כזו:" + the fact text; errors "בהסבת דוח לנהג אחר יש למלא את שם הנוהג, מספר הזהות והמען שלו." / "מספר הזהות של הנוהג אינו תקין. בדקו שהקלדתם את כל הספרות.".
**Legal facts for Oded:** `small-claims-venue-rule` (needs reg. 2 of the Small Claims Regulations from nevo; then the venue choice can go live).
**Before turning the venue choice on:** the paid small-claim document (`handleSmallClaimsReportPage`, self-authored body) does not print the venue line yet; only the free generator and the admin email do.
**Open (Oded's call):** Arabic pages show lock 1 in Hebrew (an Arabic version is new wording); lock 2 is not on the exhibits bundle; contract-construction has its own checkbox, not checked on the server (lock 3 untouched as the command says);
`/documents/` still has "משפטי" in "ארגז כלים וחוזים · נשק מסחרי ומשפטי" / "חנות הנשק המסחרית והמשפטית" (rule 5, wording).

**For stage 12 (mobile polish), Oded: "נמתין לשלב 12":** `src/components/MobileMenu.astro` shows a fixed list of 6 service cards (`flagshipCards`), so new services (contract check, contract construction, letters, the documents) appear only as a link at the bottom. Build the menu from `src/data/services.ts` like the assistant (stage 7), with a test that fails when a visible service is missing from the menu.

## Stage 8 done. Next: stage 9 (PayPal for the X3 services + prices) - waits for "מאשר מעבר לשלב 9"

## Stage 9 (X4): X3 services on the real PayPal flow + prices - done 01.11.2026
Oded: "מאשר מעבר לשלב 9". Plan + exists/missing table: [`stage-9-plan.md`](stage-9-plan.md). PayPal Live untouched: no change to `paypal.ts`, `PAYPAL_MODE`, keys, create-order, confirm-capture, webhook, order-return or the verifier.
- **Already existed (not rebuilt):** the amount is set on the server only (`quoteCheckout`: catalog × qty − coupon, flat 5 ₪; the client amount is ignored). Release only after a server-checked capture:
  COMPLETED + ILS + the service in `custom_id` matches the request + amount within 0.05 (`verifyCapturedPayment`, in confirm-capture, the webhook and order-return). No double release:
  `captureReplayState` (already processed / bound to another request), `activatePaidServiceRequest` skips PAID/COMPLETED, atomic claim PAID→IN_PROGRESS in `deliverDocument`. Orders in D1 (`payments`, `service_requests`, `lt_cases`).
  `test_bypass` and the 100% coupon are refused while PayPal is live (`paymentBypassAllowed`, fails closed); `free` is only MATCH candidate (not X3); `bit` only by Oded in admin.
  Customer email after payment (Resend) and the download link on release: EXISTS.
- **Services on the flow (all through `ServicePaymentBox` → create-order, checked live):** small claim, statement of defense, driver shield, employer claim, demand letters (worsened terms, deposit, deal cancellation),
  the documents section (agreements, letters, proofreading, articles = `doc_document`), legal-tech cases. Automatic release after payment: articles (`finishArticleJob`). The others: Oded's quick-approve link (kept; removing it is Oded's call per service).
- **Built:**
  - `src/config/prices.ts` is the single source: `LAUNCH_PRICE_ILS = 5` and `PRICES` for all 23 catalog services (values unchanged). `service-prices.ts`, `legal-demand.ts`, the worker fallbacks and the `amount` prop on 18 pages read from it. Copy text ("5 ₪" in sentences) unchanged: wording, swapped live by `LivePrices`.
  - `handleAdminLegalDemandApprove` refuses before payment (PAID / WAITING_FOR_CLIENT / COMPLETED, as the letter page).
  - legal-tech activation: no hard-coded 5.0; the duplicate Morning call under the fixed id `DIRECT_PAYMENT` removed (the worker invoices the real PayPal order). The worker does not pass the order there, so `lt_case_payments` records the list price; the real amount and order id stay in `payments`.
  - `x4-stage9.test.ts`: fake PayPal (`fetch`, any other URL throws) + node:sqlite D1: paid (ok), failed (APPROVED / VOIDED / PayPal 500), wrong amount, wrong service, double release (second confirm `already_processed`, other request `bound_to_other_request`, claim changes 0 rows), prices single source, source checks of the gates.
  - `scripts/deploy-guard.mjs` reads the MATCH prices from `prices.ts` (the first deploy stopped on it; nothing went out until the fix).
- Review: no BLOCKER. SHOULD 1 (legal-tech "amount from the order" never runs) fixed in the plan text; SHOULD 2 below.
- Tests: `npm test` all pass (156 files), `npm run check` ok, build ok (344 pages).
- Commits `4f4e5f6d`, `d5148f1d`, pushed. Deploy to Production run 41274019206 failed on the guard (not deployed), 41274146571 success; CI 41274146594 success.
  Live at 390/1280, no money: 8 service pages 200, 0 console errors, no horizontal scroll, every pay box shows 5 ₪ with its own serviceId; `/api/prices` all 5; a fake delivery token on `/documents/view/` and `/legal-demand/letter/` → 404; test-bypass → 403; confirm-capture without an order → 400.
  Screenshots + `report.json`: `docs/design/x4-stage-9/live/` (`scripts/x4-stage9-screenshots.mjs`).

**Missing (not code):** Morning tax invoice is a mock until the key (`issueTaxInvoiceReceipt` returns `not_configured`; once the key is set, PayPal payments are invoiced automatically). Bit payments are never invoiced automatically (all services): manual invoice once Morning is live.
**For Oded:**
1. One real purchase of 5 ₪ by Oded himself (e.g. a short article in `/documents/articles/`, the only fully automatic one): check the PayPal charge, the confirmation email, the delivery email with the link, and that the order shows in admin. Refund from PayPal if wanted.
2. `/services/legal-tech/contract-check/` has a pay box with serviceId `contract_check`, not in the catalog: create-order answers 400 and no order is linked, so nobody can pay there today. Oded's call: remove the box, or point it to before-you-sign (the same "בדיקת חוזה עבודה").
3. Automatic release (no quick-approve) for more services, like the articles: per service, Oded's call.
**Follow-ups (not done):** `verify-dist` (local only, after a build) fails on `/services/evidence-transcript/` because the pay box is hidden behind `EVIDENCE_TRANSCRIPT_LIVE` (stage 6); CI runs the guard before the build, so it does not block deploys.

## Stage 9 done. Next: stage 10 (72-hour revision window) - waits for "מאשר מעבר לשלב 10"

## Stage 10 (X4): 72-hour revision window - done 01.11.2026
Oded: "מאשר מעבר לשלב 10". Plan + exists/missing table: [`stage-10-plan.md`](stage-10-plan.md).
- **Refund policy (stop condition):** `/refund-policy/` and `/terms/` promise "תיקון ללא עלות נוספת" with no hours and no count, so nothing contradicts 72h / 3 and the stage went on. The policy never states 72h / 3 (the pay box, FAQ and order page do). Adding it is wording, Oded's call.
- **Already existed (not rebuilt):** window of 72h with 3 submissions (`revision-window.ts`, table `revision_windows`, only token hashes in D1, one window per order, atomic shared quota), the link in the payment email and in every delivery email, `/revise/<token>` with a file upload, order back to Oded's queue.
- **No migration:** nothing new in D1 (no column, no table). `wrangler d1 migrations list --remote` returns 7403 here and in CI anyway.
- **Built:**
  - Download page `/documents/view/<token>`: a panel "נשארו X מתוך 3 תיקונים בחינם", a live countdown ("41 שעות ו-16 דקות") and a "בקשת תיקון" button. Used up / expired: one quiet line. Screen only: not in the Word / PDF files (`__nopanel` on the inner export request, tested through `htmlToBlocks`), hidden in print.
  - `/documents/view/<token>/revise`: the same form and the same quota as `/revise/<token>` (shared code path). `/revise/` behaves as before.
  - **Automatic re-production** for articles and proofreading (the AI kinds): the note goes into `revisionNotes`, a `doc_revision` job runs in `runDeferredAiJobs`, writes the text again with the note (fenced block, the rules still apply), and re-sends the same link through `deliverDocument` (claim PAID→IN_PROGRESS, no double send). Oded gets an info mail only. Agreements / letters, a revision with a file, or an order never delivered yet: Oded's one-tap link, as before.
  - Guards: the automatic re-send only joins the open window (never a fresh 72h, so no quota reset); a reopened order keeps showing the delivered version ("גרסה מתוקנת בהכנה...") and nothing is shown before a real delivery (`deliveredAt` / delivery event); a note while a job is pending is refused before the quota; approve answers 409 while a job is pending; on the 3rd failure ops get the one-tap link.
- Review: round 1 had 2 BLOCKERs (panel in the Word/PDF; quota reset by the late re-send), round 2 had 2 BLOCKERs (a paid order viewable before release through the order-page token; the quota fix closed windows for every service). All fixed, final review: no BLOCKER, 4 rare NITs (rollback races, a stuck IN_PROGRESS if the `deliveredAt` write fails after the email, Hebrew countdown on Arabic pages).
- Tests: `npm test` all pass (157 files, new `x4-stage10.test.ts` on node:sqlite), `npm run check` ok, build ok (344 pages). Not covered end to end: `deliverDocument` → COMPLETED inside the worker.
- Commit `d46a2284`, pushed. Deploy to Production run 41276126964 success.
  Live at 390/1280: `/documents/`, `/documents/articles/`, `/documents/proofreading/` 200, 0 console errors, no horizontal scroll; fake tokens on `/documents/view/`, `/documents/view/<t>/revise` (GET + POST) and `/revise/` → 404.
  The panel itself needs a paid delivered order (no money moved), so it is shown on local samples built from the real render code: `docs/design/x4-stage-10/local/` (`scripts/x4-stage10-panel-samples.ts`, `scripts/x4-stage10-screenshots.mjs`), live report `docs/design/x4-stage-10/live/`.

**Wording for approval (TODO: תוכן ממתין לאישור עודד):** "נשארו X מתוך 3 תיקונים בחינם", "הזמן שנותר:", "בקשת תיקון", "חלון 72 השעות לתיקון בחינם נסגר.", "נוצלו כל התיקונים בחינם.", "גרסה מתוקנת בהכנה. הגרסה הנוכחית נשארת זמינה עד שהחדשה תישלח.", "העדכון נקלט. הגרסה המתוקנת תיכתב מחדש ותישלח אליכם במייל בדקות הקרובות.", "תיקון קודם עדיין בהכנה. נסו שוב בעוד כמה דקות.", admin "המסמך בהכנה אוטומטית. נסו שוב בעוד כמה דקות.".
**For Oded:** (1) add "תוך 72 שעות, עד 3 תיקונים" to the refund policy / terms? (2) the first real check: in the 5 ₪ article purchase from stage 9, send one revision from the link on the download page and see the corrected article arrive by mail. (3) Automatic re-production for more services (driver shield, small claims...) is possible per service, Oded's call.
**Follow-ups (not done):** the revision link is not issued for cv_polish / cv_custom / contract generation / screening (they have their own revision systems or none), while the FAQ promises it for CV; the email revision block still uses #f4a236 / #1a2a4a (Oded's email, existing).

## Stage 10 done. Next: stage 11 (refund request form) - waits for "מאשר מעבר לשלב 11"

## Stage 11 (X4): refund request form - done 03.12.2026
Oded: approved keeping the E:\ implementation (optional order number + separate optional `revisionToken` field). Plan + exists/missing table: [`stage-11-plan.md`](stage-11-plan.md). No money action anywhere; PayPal untouched.
- **Already existed (not rebuilt):** `/refund-request/` linked from the refund policy, pay box and order page (`?order=AS-…` prefill), saved in D1 (`refund_requests` + `refund_request` service request), mail to Oded (Resend), customer confirmation mail, rate limit.
- **Built (E:\ version):**
  - `src/lib/refund-lookup.ts`: matches an order by `AS-######` (`service_requests`, `lt_cases`) or by revision token / pasted `/revise/<token>` link (`revision_windows`), verifies case-insensitive email match; returns one unified 400 error for not-found / malformed / email-mismatch without saving anything; allows unlinked submission when both fields are left blank (flagged as "לא מקושרת להזמנה" in Oded's mail).
  - `src/pages/refund-request.astro`: keeps `orderNo` optional and adds an optional `revisionToken` input field below it (`dir="ltr"`).
  - Oded's mail (`src/worker.ts` + `refundOrderBlockHtml`): includes linked order number, status, paid amount, PayPal order ID, and a PayPal activity link (`paypal.com/activity/payment/<captureId>` or activities page — URL only, no API call). Linked order metadata is stored in `service_requests.payload_json` (`linkedOrder`). No migration.
  - `src/lib/x4-stage11.test.ts` (node:sqlite D1): found, email mismatch, not found, malformed, refund rows excluded, `lt_cases`, revision token & pasted link, unlinked submission, PayPal URL with/without capture, handler returns before INSERT on failed lookup.
- Tests: `npm test` all pass (233 files, including `x4-stage11.test.ts`).

**Wording for approval (TODO: תוכן ממתין לאישור עודד):** optional `revisionToken` label & hint in `src/pages/refund-request.astro`, unified lookup error message in `src/worker.ts`.

## Stage 11 done. Next: stage 12 (mobile polish) - waits for "מאשר מעבר לשלב 12"
