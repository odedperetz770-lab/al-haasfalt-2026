---
name: al-haasfalt-prelaunch-audit
description: Use before publishing any new page, landing page, or UI change on al-haasfalt.com to run a standardized pre-launch audit covering Lighthouse, headings, RTL, AA contrast, mobile 390x844 layout, and deploy-guard checks.
---

# צ׳קליסט בקרת איכות לפני עלייה לאוויר — על האספלט

## שלב 1 — בנייה ושומרי סף אוטומטיים
הרץ בטרמינל מתוך `E:\al-haasfalt-visual-life-20261122`:
1. `npm run build` — ודא `0` שגיאות בנייה.
2. `npm run deploy-guard` — מוודא אוטומטית `verify-stack`, `verify-dist`, `locked-features`, `pre-deploy-seo-check` ו-`Hallmark Guard` (1280 / 390 / 360).
3. הרץ בדיקות יחידה רלוונטיות (`npx vitest run ...`).

## שלב 2 — בדיקת דפדפן אמיתי (`/browser` / Chrome DevTools / Playwright)
בדוק כל עמוד שנוצר או שונה בשני גדלי מסך: **דסקטופ (`1440×900`)** ו**מובייל (`390×844`)**:

1. **כותרות ו-SEO טכני:**
   - בדיוק **`<h1>` אחד גלוי** עם טקסט מלא (`innerText.trim().length > 0`).
   - **`0` תגיות `<h2>`/`<h3>` ריקות** או מוסתרות (`display: none` / `innerText === ""`).
   - `title`, `meta description`, `canonical`, `og:image`, ו-`hreflang` (בעמודים דו-לשוניים).
2. **נגישות ת״י 5568 AA:**
   - ניגודיות טקסט >= `4.5:1` (ללא טקסט בהיר על רקע בהיר).
   - אזורי לחיצה בגובה מינימלי `44px` במובייל.
   - כל תמונה בעלת `alt` תקין, וכל שדה טופס מקושר ב-`for`/`id`.
3. **RTL ותצוגת טקסט:**
   - מונחים באנגלית, סיומות קבצים (`PDF`, `Word`, `ATS`) ומספרים/טלפונים עטופים ב-`<bdi dir="ltr">` ולא מתהפכים או נשברים בין שורות.
4. **מובייל `390×844` ופריסה:**
   - **`0` גלישה אופקית** (`document.documentElement.scrollWidth <= window.innerWidth`).
   - **`0` חפיפות** בתחתית המסך עם סרגל `"ניווט מהיר"`, באנר העוגיות ובועת הצ׳אט הצפה.
   - שמירה על פלטת המותג הבהירה (זהה לדסקטופ, ללא מצב כהה).
5. **ביצועים וקונסול (Lighthouse / DevTools):**
   - `0` שגיאות Console ו-`0` בקשות רשת שבורות (`404`/`500`).
   - בדיקת Lighthouse (Performance / SEO / Accessibility) בעמודי מפתח.

## שלב 3 — צילומי מסך ואישור
- צלם מסך בדסקטופ (`1440×900`) ובמובייל (`390×844`) והצג לעודד.
- **אין לבצע `git push` או `deploy` ללא אישור מפורש של עודד באותה הודעה** (חוק 9 ב-`CLAUDE.md`).
