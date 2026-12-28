---
name: al-haasfalt-seo-article
description: Use when writing, rewriting, or upgrading blog articles (/blog/...) or service landing pages for al-haasfalt.com to ensure field-authentic tone, clean SEO structure, internal links, contextual CTA, and RTL/accessibility compliance.
---

# כתיבה ושדרוג מאמרי SEO ודפי שירות — על האספלט

## עקרונות יסוד
- **קול וטון:** עברית טבעית, ישירה ופרקטית מהשטח (עודד פרץ, 25+ שנות ניסיון). בלי קלישאות AI ("בעולם הדינמי של היום", "בעידן המודרני") ובלי להמציא סיפורי לקוחות, המלצות או מספרים לא מאומתים.
- **עובדות וחקיקה:** במאמרי אספלט ליגל — לאמת סכומים ומועדים מול `src/content/legal-facts.json` ולהוסיף הבהרה ברורה שמדובר במידע כללי ולא בייעוץ משפטי.
- **תמונות ופרטיות:** אין להטמיע קישורים חיצוניים של ספקים או Blogger; תמונות מאמרים נשמרות ב-`public/images/blog/` עם `imageAlt` תיאורי.

## תהליך העבודה
1. **מחקר כוונת חיפוש (Search Intent):**
   - זהה את שאלת המשתמש הראשית (מדריך מעשי, פתרון בעיה בשטח, או בחירת כלי) ונסח פתיחה של 2–3 משפטים שנותנת תשובה ישירה כבר בפסקה הראשונה.
2. **מבנה כותרות וסמנטיקה:**
   - `<h1>` אחד גלוי בלבד (הכותרת הראשית של המאמר/עמוד).
   - חלוקה ברורה ל-`<h2>` ו-`<h3>` לפי תתי-נושאים — בלי לדלג על רמות ובלי כותרות ריקות.
   - עטוף מונחים באנגלית וקבצים (`ATS`, `B2B`, `CRM`, `PDF`, `Word`, `Waze`) ב-`<bdi dir="ltr">` כשכותבים HTML/Astro.
3. **מטא-דאטה ו-Frontmatter (`src/content/blog-posts/`):**
   - `title`: ברור, ממוקד מילת מפתח, ללא מחיר בש״ח (למעט חריגים מאושרים).
   - `description`: 120–160 תווים, מניע לקריאה, ללא סימן ₪.
   - `labels` ו-`topics`: לפי הרשימה הסגורה ב-`src/lib/blog-topics.ts` והקטגוריות ב-`src/lib/blog-categories.ts`.
   - `cta`: אופציונלי (`"cv" | "lectures" | "database" | "small-claim" | "driver-shield" | "employer-claim" | "before-you-sign" | "none"`) כדי לכוון במדויק את תיבת ה-CTA האוטומטית ב-`ContextualCtaBox.astro` ולמנוע כפילות מול CTA ידני.
   - `faq`: מערך `{ q, a }` קצר (3–5 שאלות אמיתיות) כשיש כוונת שאלה-תשובה — מפיק אוטומטית `FAQPage` JSON-LD דרך `BlogLayout.astro`.
4. **קישורים פנימיים וחיבור לשירותים:**
   - שלב 2–3 קישורים פנימיים טבעיים למאמרים קשורים ולכלי הרלוונטי:
     - **אספלט שטח:** `/services/lectures/`, `/database/`, `/shetach/`, `/services/right-timing/`.
     - **קריירה וקו״ח:** `/services/cv/`, `/tools/ats-check/`, `/tools/interview-questions/`.
     - **אספלט ליגל:** `/services/small-claim-filing/`, `/services/driver-shield/`, `/services/employer-claim/`, `/services/before-you-sign/`.
5. **בדיקה לפני פרסום:**
   - ודא התאמת RTL, קריאות במובייל `390px`, `0` גלישה אופקית, והרצת `npm run build` + `npm run deploy-guard` (ללא push/deploy בלי אישור מפורש של עודד).
