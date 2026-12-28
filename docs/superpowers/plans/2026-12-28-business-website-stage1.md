# אתר תדמית, שלב 1: תוכנית ביצוע

**Goal:** דף מכירה ב-`/services/business-website/` ו-5 אתרי דמו, עם פנייה דרך טופס האתר ובלי תשלום.
**Spec:** https://claude.ai/artifact/XL9vsXjvVXHC39uqqws17r
**Stack:** Astro, CSS בתוך הדף, `node:test`-style assert (scripts/run-tests.mjs), Playwright לצילום.

## Global Constraints
- אין טלפון, מייל או wa.me. אין המלצות, מספרי לקוחות או תעודות מומצאים.
- דף המכירה בצבעי האתר (`#3F4A28`, `#FFFBF4`, `#222120`, `#B5533C`). זהב וכהה רק בדמואים ובצילום זיכרון באבן.
- לא נוגעים ב-prices.ts, service-prices.ts, worker.ts, PayPal, קופונים. אין push.
- 390/1280/1440: אפס גלישה, אפס שגיאות קונסול, כפתורים 44px+, prefers-reduced-motion.

## Review Focus (כל שורה עם בדיקה)
1. עיגול הפעימות: הסכום תמיד שווה לסה"כ (business-website.test.ts).
2. פרמטר סגנון לא מוכר בקישור לדף: מתעלמים ממנו (בדיקת דפדפן).
3. דמואים לא במפת האתר ולא בגוגל (business-website.test.ts + dist).
4. בחירות הלקוח מגיעות לשדה ההודעה בטופס (בדיקת דפדפן).
5. JavaScript כבוי: המחירים, הדמואים והקישור לטופס עדיין שם (תוכן סטטי).

## Tasks
- [x] 1. `src/data/business-website.ts` + test: `pulses(total)`, `orderTotal(ids)`, `contactHref(style, ids)`, `DEMOS`, `OFFER`.
- [x] 2. `src/layouts/DemoSite.astro` + 5 דמואים (מודל בינוני כותב, המודל הראשי מכוון ובודק).
- [x] 3. דף המכירה, כולל צילומי הדמואים ב-`public/images/business-website/`.
- [x] 4. חיבורים: טופס, תפריט מחשב, תפריט נייד, `/services/`, מפת אתר, הפניה מ-`/demo/business-website/`.
- [x] 5. בדיקות: `npm test`, `npm run check`, build, deploy-guard, דפדפן (מודל קטן מריץ).
