# אינדוקס אחרי עלייה לאוויר

הפריסה לייצור היא רק אחרי מיזוג ל-`main`. בקשת אינדוקס בגוגל **לא זמינה מ-API כללי לדפי אתר רגילים**.

## מה כבר בקוד

- מפתח IndexNow: `public/ab05f1ce6052112f245383b2ca805625.txt`
- פינג: `node scripts/indexnow-ping.mjs` (בינג / IndexNow, כולל 4 עמודי העוגן)
- Sitemap: `https://al-haasfalt.com/sitemap-index.xml` (`robots.txt` מפנה אליו)

## מה עודד עושה ב-Search Console (אין API לזה כאן)

1. אחרי שהגרסה באוויר על `al-haasfalt.com`, נכנסים ל-Google Search Console.
2. **בדיקת כתובת אתר (URL Inspection)** לכל אחד מארבעת העוגנים, ואז **בקש יצירת אינדקס**:
   - `https://al-haasfalt.com/`
   - `https://al-haasfalt.com/services/match/`
   - `https://al-haasfalt.com/database/`
   - `https://al-haasfalt.com/services/before-you-sign/`
3. לשונית **Sitemaps** — הגשה מחדש של `https://al-haasfalt.com/sitemap-index.xml`.
4. אותו Sitemap ב-Bing Webmaster Tools. שם אפשר גם Submit URLs (עד כ-100 ביום).

## APIs — לא נדרשים לביצוע הנוכחי

| שירות | למה לא ביקשתי מפתח |
|---|---|
| **Google Indexing API** | מיועד ל-`JobPosting` / שידור חי בלבד — לא לדפי שיווק/בלוג. |
| **Google Search Console API** | יכול להגיש Sitemap; **לא** מחליף את כפתור Request Indexing ב-UI. דורש OAuth של בעל הנכס. |
| **Bing Webmaster API** | אופציונלי. IndexNow כבר מודיע לבינג בלי מפתח נוסף. |

אם תרצה הגשת Sitemap אוטומטית מ-CI: צריך **OAuth של Google Search Console** לנכס `al-haasfalt.com` (לא מספיק `google-site-verification` ב-HTML).
