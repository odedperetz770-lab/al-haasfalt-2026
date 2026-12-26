# HANDOFF מפורט לסנכרון עם Claude — 27.12.2026

> **חלוקת אחריות (הנחיית עודד):** אנטיגרוויטי אחראי על המיזוגים והפריסות ל-Cloudflare. מסמך זה מיועד ל-Claude (ולכל סוכן בדיקה/תכנון) כדי לדעת בדיוק מה חי באוויר, אילו קומיטים וקבצים השתנו, איפה לבדוק כל שינוי, ומה נשאר כמשימות המשך.

---

## 1. מצב אמת (Source of Truth) — 27.12.2026 01:26
- **אתר חי:** `https://al-haasfalt.com`
- **ריפו GitHub:** `odedperetz770-lab/al-haasfalt-2026`
- **תיקייה מקומית:** `E:\al-haasfalt-visual-life-20261122`
- **ענף פעיל:** `master`
- **Commit פרוס חי:** `8780533`
- **Cloudflare Version ID חי:** `b943a0e9-58e3-40d5-a39f-7838986a8088`
- **Build חי (`/version.json`):** `{"build":"20261226232047"}`
- **סך מאמרים חיים בבלוג:** `226` (כולל כל 14 מאמרי סדרת הקרמיקה)
- **Gmail/Calendar OAuth:** חובר מחדש בהצלחה ב-27.12 (`odedperetz770@gmail.com`) לאחר העברת האפליקציה ל-Production ב-Google Cloud Console.

---

## 2. רצף הקומיטים וה-PRs האחרונים ב-`master` (מהחדש לישן)
| Commit | PR / מקור | מה בוצע | מצב באתר החי |
|---|---|---|---|
| `8780533` | `master` | פרסום מאמרי סדרת הקרמיקה #2–#14 (`draft: false`) עם קישורים פנימיים דו-כיווניים וניקוי הערות הפקה | **חי (14/14 = HTTP 200)** |
| `78bdaac` | `master` | `src/components/home-v2/HomeHeader.astro`: הוספת `data-ui-keep` לכפתור `"עברית"` ב-`/ar/` כדי שלא יתורגם ל-`العبرية` | **חי (`AR_HAS_DATA_UI_KEEP_HE=true`)** |
| `970dc55` | `master` | פרסום מאמר קרמיקה #1 (`ceramic-vs-porcelain`) + תיעוד משימת Nano Banana ב-`docs/ceramics-missing-images-todo.md` ו-`docs/SYSTEM_BOOK/CURRENT_STATE.md` | **חי** |
| `4ab25a1` | `master` | תיקון מירכאה פותחת ב-`description` של `2026-08-07-blog-post_592.md` שעצרה את `pre-deploy-seo-check` | **חי** |
| `9344cbe` | `master` | `scripts/pre-deploy-seo-check.mjs`: הוספת `decodeURIComponent` ב-`resolveInternalTarget` לתמיכה בקישורי `/blog/topic/<עברית>/` | **חי** |
| `421fd35` | **PR #98** | הקמת 14 טיוטות סדרת הקרמיקה (`feature/ceramics-blog-series-14`) | **מוזג וחי** |
| `7713fa6` | **PR #97** | הפקודה המשולבת 27.12 (`feature/combined-2712`, 43 סעיפים) + `a84e7a6` (תיקון ניגודיות כפתורי `/admin`) | **מוזג וחי** |

---

## 3. מפת בדיקות מומלצת ל-Claude (מה לבדוק ואיפה)

### א. באגים דחופים מ-27.12 שתוקנו ועלו לאוויר
1. **`/documents/` (`src/pages/documents.astro`):**
   - לבדוק שאין `undefined ₪` / `NaN ₪` / `null ₪`.
   - לבדוק ש-"הכנת חוזה עבודה מסודר" מציג `37 ₪ כולל מע״מ` (`contract_check`), "זיכרון דברים" מפנה ל-`/documents/agreements/mou/` ב-`35 ₪`, ו-"תביעת ספאם" מפנה ל-`/services/consumer/spam/` ב-`25 ₪`.
   - לבדוק שהוסרו `"הפקה ועריכה מקוונת"` וכפילות חוזה השכירות החינמי.
   - לבדוק ש-`/services/legal-tech/?case=spam_lawsuit` מפנה אוטומטית ל-`/services/consumer/spam/`.
2. **`/services/right-timing/` (`src/pages/services/right-timing.astro`):**
   - לבדוק שאין `"הזמן הנכון"` באזור התשלום או באזור התוצאה — רק `"בצומת החלטות"`.
3. **דף הבית `/` (`src/pages/index.astro`):**
   - לבדוק ש-"בצומת החלטות" מופיע פעם אחת בלבד (רק הבאנר הרחב `#home-crossroads-banner`).
   - לבדוק כרטיס ההרצאה: `"על האספלט · מכירות שטח שבונות יחסים. לכל מי שעובד מול לקוחות."` + 2 כפתורים (`"מה יש בהרצאה"`, `"להזמנת הרצאה"`).
   - לבדוק שהצ'אט לא נפתח אוטומטית בטעינה.
4. **`/database/` (`src/pages/database/index.astro`):**
   - לבדוק בפאנל הצד (1280px): תמונה נפרדת `public/images/services/db-side-panel.jpg`, מספר מטושטש `04-872-****` (`blur-[5px]`) ותווית `"דוגמה"`.
5. **כותרת עליונה מאוחדת, פוטר וחץ חזרה למעלה (`HomeHeader.astro`, `Footer.astro`, `BaseLayout.astro`, `global.css`):**
   - לבדוק כותרת אחידה בכל האתר (`/`, `/services/`, `/documents/`, `/blog/`, `/legal/`, `/services/lectures/`).
   - לבדוק ב-`1280px` ש-`#back-to-top` עולה מעל הפוטר ולא מכסה `"ההזמנות שלי"`.
6. **ערבית ואנגלית (`HomeHeader.astro`, `CvUiLanguage.astro`, `CvEntryHero.astro`, `cv.astro`, `Breadcrumbs.astro`, `ShareBar.astro`, `MobileBottomBar.astro`, `ar/services/driver-shield.astro`):**
   - לבדוק ב-`/ar/services/` וב-`/ar/services/driver-shield/` שהכפתור בראש העמוד כתוב **`עברית`** (באותיות עבריות, לא `العبرية`) ומחזיר לעברית.
   - לבדוק ב-`/ar/services/driver-shield/` סימון `(النموذج بالعبرية)`, פירורי לחם בערבית (`الصفحة الرئيسية › الخدمات`), וקישורי פוטר מסומנים `(بالعبرية)`.
   - לבדוק כניסה ל-`/ar/cv/` ואז מעבר ל-`/services/cv/?lang=en` — האנגלית גוברת על `localStorage`.
7. **טפסים, נגישות, פרטיות ולוח משרות:**
   - `/services/driver-shield/`: כוכבית `*` על `"מספר טלפון נייד *"` ו-`"אימייל למשלוח הדוח *"`.
   - `/services/small-claim-filing/`: בלחיצה על "המשך" עם שדות ריקים — רק קונוס פעיל ללא שורות שגיאה אדומות כפולות (`FormHelper.astro`, `SmallClaimWizard.astro`), ומונה שלב יחיד.
   - `/services/cv-custom/?mode=file&job=test`: פירור הלחם הוא `"שדרוג קורות חיים"`, וכפתור `"מה לכתוב כאן?"` נמצא מחוץ ל-`<label>` עם `aria-describedby`.
   - `/privacy/`: סעיף Microsoft Clarity מופיע בספקי השירות, `0` בקשות ל-`clarity.ms` לפני הסכמה לעוגיות, ותוקנו דילוגי כותרות (`H2→H3`).
   - `/shetach/jobs/`: כפתור `"עוד משרות"` (`#jobs-load-more`) בתצוגת `"הכל"` טוען את כל המשרות הפעילות.
   - `/admin`: כפתורי הזית הכהים עם טקסט לבן (`src/lib/admin-shell.ts`), וכפתור התוויות הצהוב עם טקסט כהה (`src/lib/cv-polish-html.ts`).
8. **בלוג וקישורים פנימיים (`BlogLayout.astro`, `auto-internal-links.ts`, `blog-topics.ts`, `RelatedServices.astro`):**
   - `0` פוסטים יתומים מתוך ה-31 (89 קישורים פנימיים חדשים נוספו), `0` טבלאות `| |` שבורות, `174` תיאורי `meta` נוספו, `17` עמודי `/blog/topic/<נושא>/` ב-`sitemap-0.xml` ותגיות `#` ממופות אליהם.
   - במאמרי שטח: פס `"מעבר מהיר בין השירותים"` מציג שירותי שטח (לא משפטיים), ו-`"ליווי ובדיקת הסכמים"` מוביל ל-`/services/before-you-sign/`.
   - `0` הופעות של `"למעלה מ-25"` (מחוץ לבלוג), `"מערכות הליבה"`, `"35 שנ"`.

---

### ב. 14 מאמרי סדרת הקרמיקה החיים (כולם `HTTP 200`)
1. `https://al-haasfalt.com/blog/ceramic-vs-porcelain/`
2. `https://al-haasfalt.com/blog/finishes-rustic-matt-gloss-satin-lappato/`
3. `https://al-haasfalt.com/blog/finishes-relief-antislip-fullbody-glazed-pei/`
4. `https://al-haasfalt.com/blog/anti-slip-r9-r13-barefoot/`
5. `https://al-haasfalt.com/blog/bevel-rectified-non-rectified/`
6. `https://al-haasfalt.com/blog/thin-gauged-porcelain/`
7. `https://al-haasfalt.com/blog/full-body-vs-20mm/`
8. `https://al-haasfalt.com/blog/variation-faces/`
9. `https://al-haasfalt.com/blog/tone-batch-caliber/`
10. `https://al-haasfalt.com/blog/quantity-waste-calculation/`
11. `https://al-haasfalt.com/blog/delivery-date-stock/`
12. `https://al-haasfalt.com/blog/pool-tiles/`
13. `https://al-haasfalt.com/blog/country-of-origin/`
14. `https://al-haasfalt.com/blog/tile-names/`

---

## 4. מה פתוח להמשך (לא שכחנו!)
1. **השלמת תמונות Nano Banana לסדרת הקרמיקה (צפי: 29.12.2026 עם חידוש המכסה):**
   - רשום ומפורט במלואו ב-`docs/ceramics-missing-images-todo.md` ובראש `docs/SYSTEM_BOOK/CURRENT_STATE.md`.
   - מאמר #8 (`variation-faces`) כבר מלא (2 תמונות מותרות). בשאר המאמרים חסרות תמונות הסבר/כותרת — **לא** שולבו תמונות צד ג' או `taj-mahal-1/2` ללא אישור יצרן.
2. **בדיקות אסטרציות ישנות ב-`npm test` (6 קובצי טסט ישנים קדם-PR #96 ב-`master`):**
   - `anti-ai-look.test.ts`, `mobile-section-gaps-12-12.test.ts`, `quick-4-2026-12-19.test.ts`, `stage2-3-ai-guards.test.ts`, `ux-buttons-spacing-27-11.test.ts` (כולם בודקים ניסוחים/CSS שהוחלפו בהחלטות מאושרות של עודד; `npm run build` + `npm run deploy-guard` עוברים ב-0 שגיאות).
3. **כללים שאסור לשבור:**
   - לא לגעת ב-`prices.ts`, `service-prices.ts`, `PAYPAL_MODE`, קופונים, crons, canonical, www או תרחישי Make.
   - לא לעשות commit ל-`JULES_REPORT.md`, `.agents/`, `docs/lecture/deck/` או קובצי לוג זמניים.
   - צילומי ההוכחה של הסבב שמורים ב-`docs/proofs/2026-12-27/`.
