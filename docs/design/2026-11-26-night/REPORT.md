# דוח ריצת לילה — 2026-11-26

ריצה רצופה בתיקייה `E:\al-haasfalt-visual-life-20261122` בלבד (ללא `git push` וללא `deploy`).

---

## 0. משימות קדם-ריצה (בוצעו, אומתו והוקומו מקומית)

| משימה | קומיט | סטטוס | פרטים ואימות |
|---|---|---|---|
| הסרת "קריאות גבוהה" / "readability" | `580f66f` | נעשה | הוחלף בכל הקבצים (`index.astro`, `CvEntryHero.astro`, `services-config.ts`, `ats-check.astro`, `resume-builder.astro`) בעברית, ערבית ואנגלית. |
| הוספת קידומת "הרצאה:" לכותרת ההרצאה | `4d13b66` | נעשה | עודכן ב-`src/pages/services/lectures.astro` וב-`src/pages/index.astro` בכל מופע עצמאי (ללא כפילות, ללא מחיר). |
| סנכרון מונה נקודות מכירה B2B | `0bcde33` | נעשה | סונכרן יעד `/api/database-stats` (`7,837`) עם `animateCount` ב-`BaseLayout.astro` ו-`index.astro`. אומת בדפדפן ב-390px ו-1280px (`ALL DB COUNTERS MATCH 7,837`). |
| צבעי קטגוריות בתפריט השירותים (mega-menu + mobile) | `63f01bb`, `100f758` | נעשה | רקע עדין, מסגרת עליונה, אריחי אייקון בגרדיאנט, תגיות, קישורי גישה מהירה ו-hover של 2px ב-`Header.astro` ו-`MobileMenu.astro` (ללא שינוי תוכן/סדר/קישורים). אומת בדפדפן ב-1280px ו-390px. |

---

## 1. קורות חיים (`/services/cv/`) — פס התקדמות ומצב ממוקד

**קומיט:** `746f49d`

- **סטטוס:** נעשה
- **מה בוצע:**
  - נוסף פס התקדמות גלוי `.cve-prog-track[role="progressbar"]` + `#cve-prog-label` בתוך `#cve-continuation-view` ב-`src/components/CvEntryHero.astro`, כך שמיד עם בחירת מסלול/שפה הפס גלוי בממדים `>= 350x6` ומציג `"שלב X מתוך Y"` (מתורגם גם לערבית ואנגלית).
  - נוסף `:global(html.cve-chosen ...)` שמסתיר מיד עם בחירת מסלול את הבאנר העליון, ה-Header (`#main-site-header`), סרגל התחתון במובייל, ה-footer וה-crumbs כך שהשירות תופס את כל המסך.
  - בלחיצה על "מתחילים" (`#cve-cta-start`), `ServiceStartShell` ממשיך להציג פס התקדמות ושומר על מצב ממוקד מלא.
- **אימות בדפדפן (Chromium, 390px ו-1280px, עברית / ערבית / אנגלית):**
  - `he`, `ar`, `en` ב-390px וב-1280px: `headerH: 0`, `bannerH: 0`, `role="progressbar"` במימדים `>= 350x6` עם טקסט שלב מתורגם, הן מיד לאחר בחירת מסלול והן לאחר לחיצה על "מתחילים".
- **צילומי מסך:**
  - `docs/design/2026-11-26-night/shots/cv-chosen-*.png`
  - `docs/design/2026-11-26-night/shots/cv-started-*.png`

---

## 2. החלת שפת הצבע של הקטגוריות על 11 דפי השירות

בכל דף הוחלה שפת הקטגוריה (כותרת עליונה בגוון עדין + פס עליון, כפתור ראשי בצבע הקטגוריה, ואריחי אייקון בגרדיאנט עדין), בקומיט מקומי נפרד לכל דף.
כל 11 הדפים אומתו בדפדפן (Chromium) ב-`390x844` וב-`1280x800` עם אפס גלישה אופקית (`scrollWidth === innerWidth`).

| # | דף / שירות | צבע קטגוריה | קומיט | סטטוס | תוצאת בדיקת דפדפן (390 / 1280) | צילום מסך |
|---|---|---|---|---|---|---|
| 1 | קורות חיים (`/services/cv/`) | ירוק קריירה `#2E7D4F` | `7cbe8ba` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-cv-1280.png` |
| 2 | תביעה קטנה (`/services/small-claim-filing/`) | כחול משפטי `#1A52A6` (`rgb(26, 82, 166)`) | `a7a4122` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-small-claim-1280.png` |
| 3 | כתב הגנה (`/services/statement-of-defense/`) | כחול משפטי `#1A52A6` (`rgb(26, 82, 166)`) | `173ea27` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-defense-1280.png` |
| 4 | הגהה (`/documents/proofreading/`) | טורקיז מסמכים `#0E7C86` (`rgb(14, 124, 134)`) | `cffc485` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-proofreading-1280.png` |
| 5 | מאמרים (`/documents/articles/`) | טורקיז מסמכים `#0E7C86` (`rgb(14, 124, 134)`) | `099fcee` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-articles-1280.png` |
| 6 | הסכמים (`/documents/agreements/lease/`) | טורקיז מסמכים `#0E7C86` (`rgb(14, 124, 134)`) | `160209e` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-agreements-1280.png` |
| 7 | מכתבים (`/documents/letters/demand/`) | טורקיז מסמכים `#0E7C86` (`rgb(14, 124, 134)`) | `34cff35` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-letters-1280.png` |
| 8 | מגן נהג (`/services/driver-shield/`) | זהב/ענבר `#A16207` (`rgb(161, 98, 7)`) | `831e29e` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-driver-shield-1280.png` |
| 9 | הזמן הנכון (`/services/right-timing/`) | סגול `#6D4AAF` (`rgb(109, 74, 175)`) | `4fc45fe` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-right-timing-1280.png` |
| 10 | מגיעים מוכנים (`/goready/`) | טרקוטה `#C2410C` | `2d23aaf` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-goready-1280.png` |
| 11 | מאגר B2B (`/database/`) | בורדו B2B `#6E3226` | `011cdd6` | נעשה | `sw=390/390`, `sw=1280/1280` | `docs/design/2026-11-26-night/shots/svc-database-390.png`, `docs/design/2026-11-26-night/shots/svc-database-1280.png` |

---

## 3. דף ההרצאות (`/services/lectures/`)

- **קומיט:** `b7ba955`
- **סטטוס:** נעשה
- **פרטים:**
  - הוחלה פלטת בורדו B2B (`data-pilot-family="database"`, כפתור CTA `#6E3226` / `rgb(110, 50, 38)`, רקע גרדיאנט `#FBF2F0`, מסגרות `#DFBEB7`, אריחי נתונים בגרדיאנט עדין).
  - ללא הצגת מחיר, קריאה לפעולה `"צור קשר"` בלבד.
  - תמונת המרצה (`oded-lecture`) מופיעה בדף זה בלבד ולא מחוצה לו.
- **אימות בדפדפן:** `sw=390/390`, `sw=1280/1280`, CTA `rgb(110, 50, 38)`.
- **צילומי מסך:** `docs/design/2026-11-26-night/shots/svc-lectures-390.png`, `docs/design/2026-11-26-night/shots/svc-lectures-1280.png`

---

## 4. בדיקות סופיות (Typecheck & Tests)

- `npm run typecheck` (`astro sync && tsc --noEmit -p tsconfig.json`): **עבר בהצלחה** (יציאה 0).
- `npm test` (`node scripts/run-tests.mjs`): **עבר בהצלחה** (`all tests passed`).

---

## 5. מה נכלל ומה נדחה

- **נכלל במלואו:**
  - כל משימות הקדם-ריצה (הסרת "קריאות גבוהה", קידומת "הרצאה:", סנכרון מונה B2B ל-`7,837`, צביעת mega-menu ותפריט נייד).
  - תיקון פס ההתקדמות והסתרת באנר/כותרת ב-`/services/cv/` מיד לאחר בחירת מסלול (וגם לאחר "מתחילים") ב-3 שפות ובשתי הרזולוציות (390 ו-1280).
  - החלת שפת הצבע של הקטגוריות על כל 11 דפי השירות בקומיטים נפרדים + עיצוב דף ההרצאות בבורדו B2B ללא מחיר ועם "צור קשר" בלבד.
  - אימות דפדפן מלא לכל 12 הדפים ב-390px וב-1280px, `npm run typecheck`, ו-`npm test`.
- **נדחה / לא בוצע:**
  - `git push` ו-`deploy` — נמנענו במכוון בהתאם להנחיה להישאר בקומיטים מקומיים בלבד.
  - תת-דפים נוספים שאינם ברשימת 11 דפי השירות + ההרצאות (כגון דפי בלוג או דפי אדמין) — לא שונו בריצה זו.
