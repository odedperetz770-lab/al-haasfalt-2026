# מועמד לפריסה: זהות ומוכנות (20.11.2026)

אישור זהות ומוכנות בלבד. הוא לא מאשר commit, push או פריסה. לא שונו הגדרות, ולא נקראו ערכים מהחי.

## זהות
- **העץ:** `C:\Users\USER\al-haasfalt-cvpolish-rebuild-20261118-1938`.
  - העץ אינו מאגר git, ולכן אין לו SHA של commit.
- **נקודת בסיס:** הגיבוי `C:\Users\USER\al-haasfalt-cvpolish-rebuild-20261118-1938_backup_s0_20261119-1810`, מ-19.11 18:10, לפני סשן 0.
  - הפריסה האחרונה הידועה של העץ היא גרסה `db1a58fe`, מ-18.11 21:18, לפי לוגים מקומיים.
  - **לא אומת** שהגיבוי זהה לגרסה הזו, ולא אומת מול Cloudflare.
- **קבצים לפריסה:** `candidate-files.txt`. 139 קבצים מול הבסיס: 128 שונו (M), 11 חדשים (A), 0 נמחקו.
  - הרשימה כוללת את סשנים 0, 1 ו-2.
  - 12 מהקבצים הם תמונות `public/og`.
- **פריסה בפועל:** פריסת Worker מעלה את כל הצרור (`src/worker.ts` וכל הקבצים שהוא מייבא) ואת כל `dist`. הרשימה מתארת את מה שהשתנה, לא את גבולות ההעלאה.

### תוספת 20.11, 08:30: התאמה לגרסה החיה (ראיות מקומיות בלבד)
- **ראיה:** לוג wrangler מקומי `wrangler-2026-11-18_19-17-46_648.log`.
  - הפריסה `deploy` בוצעה מהעץ המבודד ל-`al-haasfalt-com`, עם `Current Version ID: db1a58fe-225f-4fa9-96db-7aaa0ce61232`, ב-18.11 בשעה 21:18.
  - ב-91 לוגי wrangler מאוחרים יותר אין פריסה, rollback או secret. כולם הרצות מקומיות.
- **פער:** הגיבוי שלפני סשן 0 **אינו** המקור של `db1a58fe`.
  - 22 קבצים בגיבוי שונו אחרי 18.11 21:18: עבודת הלילה של 18–19.11, בין 23:05 ל-19.11 15:33. ביניהם `src/worker.ts`.
  - הם לא נפרסו ולא מופיעים ב-`candidate-files.txt`. הרשימה ממעיטה בשינויים מול החי.
  - תיקיית הראיות `Downloads\cv_polish_rebuild_dists_20261118_2026` כבר לא נמצאת בדיסק.
- **לא אומת:**
  - אם אחרי 19.11 18:02 (ה-fetch האחרון) נדחף ל-main commit שהפעיל את `deploy-production.yml`.
  - אם הייתה פריסה ממכונה אחרת או מהדשבורד.
  - מה בדיוק רץ בחי עכשיו.

## קבצים רגישים: SHA-256 עכשיו, מול סשן 1 הסופי
- **הגרסה הסופית של סשן 1** נלקחה מהיסטוריית העריכה של Claude Code בסשן `ae95eb12`.
  - זה התיעוד שנשמר ב-19.11 בשעה 17:39:28Z (19:39 בשעון ישראל), ברגע שהתחיל סשן 2.
  - זה ההשוואה, ולא רק "לא מופיע ב-diff".

| קובץ | SHA-256 עכשיו | מול סשן 1 הסופי |
|---|---|---|
| `src/lib/retention.ts` | `9099ddc1b08e256b5564899867bfdb27125cd668e16d3b8716a2fa88dc8634ad` | זהה |
| `src/lib/retention-purge.ts` | `43e60b96ee8c2d2c07b897279ea63a7ce576977c776dce9a1d0db104973050e7` | זהה |
| `src/lib/retention.test.ts` | `3c65c95b833a222da5ebaef2b2b465a1d842649e2546a820eb2a5b4f8bac9807` | זהה |
| `src/lib/retention-purge.test.ts` | `0f1d42ebfadab7c9f043002a82f929e9323bbc77f607bdd24e17c14922df6fe2` | זהה |
| `src/pages/privacy.astro` | `80d66f058defda1ea501f7bfe2de41916761f31edacc08e6d5477f02a6efbd2b` | זהה |
| `src/content/consent-archive.ts` | `b605ba16a1a86c921641cd3ebbbf4babade898bf7465369edbddc8b15c654b26` | זהה |
| `src/content/consent-archive.test.ts` | `c4117c6a9f49000b16f9e2e34fba9356c5507e46775502e4891f06e929d970fb` | זהה |
| `src/worker.ts` | `4fac44fb999f58c6bef3143cebbcf540d0b54c2b858b856c3dd23ef753f037fe` | **שונה.** בסשן 1 הסופי: `f0f15a77be42e5b3d286282c3c36e6b63cdac65bc21c5bbed8e51c6014956d53` |

**מה השתנה ב-`worker.ts` מאז סשן 1:**
- 22 מקטעים, 151 שורות.
- כל השינויים במחירים ובתשלום: `quoteCheckout`, `resolveCheckoutProduct`, `requiredPaymentTypeForRequest`, `handlePaymentQuote`, הצעות שמורות (`saveCheckoutQuote`/`getCheckoutQuote`/`expectedAmountForCapture`), אימות הלכידה, קטגוריות המאגר, עמוד מחירי הניהול ונושא המייל.
- **אין** שורה שנוספה או נמחקה שנוגעת ב-retention, purge, `PENDING_APPROVAL`, `RETENTION_ENFORCE`, פרטיות, הסכמה או המשימה המתוזמנת.

## מתגי מחיקה
**בקובץ הנוכחי `src/lib/retention.ts`:**
- `PENDING_APPROVAL`: כל ששת המתגים `false`. המתגים: `fullQueueScan`, `purgeDeliveredAwaitingClient`, `purgeDocImages`, `clearUnpaidContact`, `purgeRevisionMessages`, `earlyDeletionTool`.
- `RETENTION_ENFORCE = true`. זה מנגנון השמירה הבסיסי, כמו בגרסת סשן 1 שנבדקה, והקובץ זהה לה ב-hash.
  - **לא כל המחיקות כבויות:** המחיקה הבסיסית לפי מדיניות השמירה פעילה, כמו בסשן 1.
  - לא נגעתי בו.

**לא הוחלו:**
- הרחבות מחיקה.
- תקופות שמירה חדשות.
- נוסחי פרטיות שלא אושרו. `privacy.astro` זהה לסשן 1.

## בנייה ודגלים
- **הבנייה ב-`dist`:** בנייה רגילה מ-20.11 03:33, בלי `PUBLIC_DESIGN_PREVIEW`.
  - 0 קבצים עם `data-cvs`, כלומר הדגמת ה-CV החדשה לא פעילה.
  - 0 קבצים עם `PUBLIC_DESIGN_PREVIEW`.
- `DATABASE_MULTI_CATEGORY_LIVE = false` (`src/lib/checkout-pricing.ts:21`).
- `FLAT_PRICE_RETIRED = true` (`src/lib/service-prices.ts:10`).

## הגדרות (שמות בלבד, בלי ערכים)
- **`wrangler.jsonc`:**
  - זהה לגיבוי שלפני סשן 0. לא שונה מאז 04.11.
  - **אין בו:** `PAYPAL_API_BASE_OVERRIDE`, `DOC_AI_FIXTURE`, `TEST_COUPONS`/`LOCALTEST`, `PAYMENT_TEST_BYPASS*`, כתובת `127.0.0.1`/`localhost` או פורט 8899/8814.
  - **מוגדר בו:** `"keep_vars": true`. משתני הדשבורד נשמרים בפריסה.
  - `LAUNCH_TEST_PRICE_ILS` מופיע בו רק בהערה.
- **אין** בעץ `.dev.vars` או `.env*`.
- **ב-`dist`:** 0 מופעים של `PAYPAL_API_BASE_OVERRIDE`, `DOC_AI_FIXTURE`, `LOCALTEST`, `127.0.0.1:8899` או `localhost:8814`.
- **הגדרות הבדיקה:** היו רק בפקודות `--var` של תצורות ההרצה המקומיות (`.claude/launch.json` בריפו הישן). הן לא חלק מהמועמד.
- **PayPal:** `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` ו-`PAYPAL_MODE` לא מוגדרים בקובץ. הם בדשבורד או בסודות, ונשמרים בזכות `keep_vars`. לא נבדקו בחי ולא שונו.
- **הגנה בקוד:** `PAYPAL_API_BASE_OVERRIDE`, גם אם יוגדר בחי, מתקבל רק לכתובת `localhost`/`127.0.0.1`. אחרת נשארת כתובת PayPal הרגילה.
- **לא אומת בחי:** האם בדשבורד מוגדרים `LAUNCH_TEST_PRICE_ILS` או `TEST_COUPONS`. `LAUNCH_TEST_PRICE_ILS` מנוטרל בקוד (`FLAT_PRICE_RETIRED`). את `TEST_COUPONS` לא שיניתי.

## תיקון בסיכום המסלולים
- **`/documents/letters/conditions/`:** "הודעה לעובד על תנאי עבודה" (כך בכרטיס), `doc_document`, 25 ₪.
- **"הרעת תנאים" (`worsened_terms`):** שירות נפרד, 35 ₪.
- המחירים לא השתנו.
