# דוח תיקון התראות Google Search Console — 24.12.2026 (`fix/search-console-2412`)

## 1. טבלת קבלה מלאה — כל הכתובות משני הייצואים (+ Soft 404)

| # | URL מהדוח | סוג הבעיה בדוח | מה גוגל בחר / סטטוס חי לפני | מה נעשה | תוצאה צפויה / חיה אחרי הפריסה |
|---|---|---|---|---|---|
| 1 | `https://al-haasfalt.com/blog/2024-11-19-blog-post_90/` | Duplicate (Google chose different canonical) | גוגל בחר גרסה בלי לוכסן (`...blog-post_90`) מול user canonical עם לוכסן (`...blog-post_90/`) | נבדק חי: הגרסה בלי לוכסן כבר מחזירה **`301` ישיר** ל־`...blog-post_90/`. Canonical עצמי תקין + ב־sitemap | `301` ישיר → `200` (לבקש אינדוקס מחדש ב-GSC) |
| 2 | `https://al-haasfalt.com/blog/2026-06-28-blog-post_35/` | Duplicate (Google chose different canonical) | גוגל בחר גרסה בלי לוכסן (`...blog-post_35`) מול user canonical עם לוכסן (`...blog-post_35/`) | נבדק חי: הגרסה בלי לוכסן כבר מחזירה **`301` ישיר** ל־`...blog-post_35/`. Canonical עצמי תקין + ב־sitemap | `301` ישיר → `200` (לבקש אינדוקס מחדש ב-GSC) |
| 3 | `https://al-haasfalt.com/googleca8537fd225573e5.html` | Soft 404 | קובץ אימות בעלות של Google Search Console | נשמר ללא שינוי (קובץ אימות חיוני, אינו ב־sitemap) | תקין (נשאר ללא שינוי) |
| 4 | `https://al-haasfalt.com/blog/pension-and-study-fund-rights` | Not found (404) | `404` (נסרק 27.10.2026) | נוסף **`301` ישיר** ל־`/services/labor/` (ב־`worker.ts` ו־`_redirects`, עם ובלי לוכסן) | `301` → `200` (`/services/labor/`) |
| 5 | `https://al-haasfalt.com/blog/12/` | Not found (404) | `404` (עימוד בלוג ישן מעל עמוד 11) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 6 | `https://al-haasfalt.com/blog/13/` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 7 | `https://al-haasfalt.com/blog/14` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 8 | `https://al-haasfalt.com/blog/14/` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 9 | `https://al-haasfalt.com/blog/15` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 10 | `https://al-haasfalt.com/blog/15/` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 11 | `https://al-haasfalt.com/blog/16` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 12 | `https://al-haasfalt.com/blog/16/` | Not found (404) | `404` (עימוד בלוג ישן) | נוסף **`301` ישיר** ל־`/blog/` | `301` → `200` (`/blog/`) |
| 13 | `https://al-haasfalt.com/services/tviat-maavid/` | Not found (404) | היה כבר תקין (`301` → `/services/employer-claim/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 14 | `https://al-haasfalt.com/services/contract-review/` | Not found (404) | היה כבר תקין (`301` → `/services/before-you-sign/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 15 | `https://al-haasfalt.com/services/timing-analysis/` | Not found (404) | היה כבר תקין (`301` → `/services/right-timing/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 16 | `https://al-haasfalt.com/tools/ceramics-list/` | Not found (404) | היה כבר תקין (`301` → `/database/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 17 | `https://al-haasfalt.com/services/catalog/` | Not found (404) | היה כבר תקין (`301` → `/services/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 18 | `https://al-haasfalt.com/services/catalog` | Not found (404) | היה כבר תקין (`301` → `/services/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 19 | `https://al-haasfalt.com/for-employers` | Not found (404) | היה כבר תקין (`301` → `/services/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 20 | `https://al-haasfalt.com/for-field-sales` | Not found (404) | היה כבר תקין (`301` → `/services/` → `200`) | כבר תקין (1-hop 301) | `301` → `200` |
| 21 | `https://al-haasfalt.com/blog/11/` | Not found (404) | היה כבר תקין (`200 OK`) | כבר תקין (עמוד 11 קיים בבלוג) | `200 OK` |
| 22 | `https://al-haasfalt.com/https://imidefense.co.il` | Not found (404) | כתובת שגויה היסטורית (אין קישור פנימי בקוד) | נשאר `404` אמיתי (אין מקביל, לא ב־sitemap) | `404` אמיתי |
| 23 | `https://al-haasfalt.com/blog/${e.slug}` | Not found (404) | מחרוזת JS היסטורית מ־08.2026 (אין קישור פנימי) | נשאר `404` אמיתי (אין מקביל, לא ב־sitemap) | `404` אמיתי |

## 2. בדיקת 6 עמודי כסף ב־URL Inspection חי (Google Search Console API, 24.12.2026)

| עמוד כסף | סטטוס אינדוקס | User-declared canonical | Google-selected canonical | Rich Results |
|---|---|---|---|---|
| `https://al-haasfalt.com/` | `Submitted and indexed` | `https://al-haasfalt.com/` | `https://al-haasfalt.com/` (זהה ✅) | NEUTRAL |
| `https://al-haasfalt.com/services/lectures/` | `Submitted and indexed` | `https://al-haasfalt.com/services/lectures/` | `https://al-haasfalt.com/services/lectures/` (זהה ✅) | PASS ✅ |
| `https://al-haasfalt.com/services/cv/` | `Submitted and indexed` | `https://al-haasfalt.com/services/cv/` | `https://al-haasfalt.com/services/cv/` (זהה ✅) | PASS ✅ |
| `https://al-haasfalt.com/services/driver-shield/` | `Submitted and indexed` | `https://al-haasfalt.com/services/driver-shield/` | `https://al-haasfalt.com/services/driver-shield/` (זהה ✅) | PASS ✅ |
| `https://al-haasfalt.com/services/small-claim-filing/` | `Submitted and indexed` | `https://al-haasfalt.com/services/small-claim-filing/` | `https://al-haasfalt.com/services/small-claim-filing/` (זהה ✅) | PASS ✅ |
| `https://al-haasfalt.com/documents/agreements/nda/` | `Submitted and indexed` | `https://al-haasfalt.com/documents/agreements/nda/` | `https://al-haasfalt.com/documents/agreements/nda/` (זהה ✅) | PASS ✅ |

## 3. בדיקת כלל 6 (קרמיקה `noindex`) וכלל 7 (כתובות ישנות)
- **כלל 6:** PR #62 מוזג כבר ב־23.12 — עמודי `ceramics-blog-post_*` הישנים מסומנים `noindex, follow` ו־**0 מהם** נמצאים ב־`sitemap-0.xml`.
- **כלל 7:** `/services/cv-polish/` ו־`/services/cv-polish` מחזירים `301` ישיר (`1-hop`) ל־`https://al-haasfalt.com/services/cv/`; `/lectures/` ו־`/lectures` מחזירים `301` ישיר ל־`https://al-haasfalt.com/services/lectures/`.
