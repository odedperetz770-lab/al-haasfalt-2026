# דוח שיפורים — 2026-11-26

בסיס: `a100db8` (ריצה מקומית, ללא push וללא deploy).

## שלב 1 — קורות חיים: זהות תצוגה מול קובץ + בדיקת דפדפן
- **סטטוס:** נעשה ונבדק בדפדפן
- **קומיט:** `d1ce68f`
- **מה נעשה:**
  - נוספה בדיקת דפדפן לנתיב מלא (`tests/e2e/cv-parity.e2e.mjs` + `tests/e2e/cv-parity-build.ts`) בעברית ובאנגלית: פתיחת `/services/cv-custom/`, בחירת שפה, התחלת מסלול, מילוי נתוני דמה, שמירה (`#cv-submit` עם יירוט מקומי של `/api/submit-cv-custom` ללא תשלום/מייל אמיתי), פתיחת תצוגה מלאה, הדמיית `payment:success`, לחיצה על הורדה/הדפסה (`[data-cfp-print]`), והשוואת הטקסט והכיוון מול ה-HTML של השרת, PDF מעוצב, PDF של ATS ו-Word (`.docx`).
  - **נבדק בדפדפן:** עברית (506 תווים, 17/17 עובדות) ואנגלית (627 תווים, 17/17 עובדות) עברו עם זהות מלאה בין התצוגה המקדימה, ה-Blob להורדה, פלט השרת, ה-Word וה-PDF.
  - **לא נבדק:** שלב שכתוב AI אחרי תשלום אמיתי (דורש `ANTHROPIC_API_KEY` ואינו חלק מבדיקת נתוני הדמה).

## שלב 2 — מצב ממוקד בשירותים (קומיט נפרד לכל שירות)
- **סטטוס:** נעשה ונבדק בדפדפן
- **מה נעשה:**
  - הוסף פס התקדמות מובנה (`שלב X מתוך Y` + `role="progressbar"`) והסתרת `.svc-family-banner-wrap` בתוך `src/components/ServiceStartShell.astro`, כך שכל השירותים המשתמשים במעטפת מקבלים מצב ממוקד מלא (הסתרת כותרת/breadcrumb/באנר, כפתור חזרה ופס התקדמות, כשכל האפשרויות נשמרות בטופס).
  - הוחל מצב ממוקד אחד-אחד בקומיטים נפרדים על הדפים שלא היו עטופים:
    1. **הגהה** (`src/pages/documents/proofreading.astro` + `ServiceStartShell.astro`) — קומיט `a9d2960` — **נבדק בדפדפן** (`/documents/proofreading/`, 15 שדות, פס התקדמות, חזרה).
    2. **מאמרים** (`src/pages/documents/articles.astro`) — קומיט `03ac530` — **נבדק בדפדפן** (`/documents/articles/`, 17 שדות).
    3. **הסכמים** (`src/pages/documents/agreements/[kind].astro`) — קומיט `ef54f90` — **נבדק בדפדפן** (`/documents/agreements/nda/`, 25 שדות).
    4. **מכתבים** (`src/pages/documents/letters/[kind].astro`) — קומיט `4643375` — **נבדק בדפדפן** (`/documents/letters/demand/`, 26 שדות).
    5. **פיצוי ספאם** (`src/pages/services/consumer/spam.astro`) — קומיט `db7dfb3` — **נבדק בדפדפן** (`/services/consumer/spam/`, 4 שדות).
    6. **פיצוי איחור טכנאי** (`src/pages/services/consumer/technician.astro`) — קומיט `803e30e` — **נבדק בדפדפן** (`/services/consumer/technician/`, 8 שדות).
  - **שירותים קיימים שנבדקו בדפדפן עם פס ההתקדמות החדש:** `/services/driver-shield/`, `/services/before-you-sign/`, `/services/employer-claim/`, `/services/deposit-recovery/`, `/services/right-timing/`, `/services/legal-tech/goready/`, `/services/legal-tech/contract-check/` — כולם עברו.
  - **מה נדחה / לא שונה בשלב זה:** דפים שיווקיים/מפנים או אשפים ייעודיים ארוכים שכבר יש להם גרסה ממוקדת תחת `/services/legal-tech/*` או מבנה Hero שונה (`services/goready.astro`, `services/contract-construction.astro`, `services/field-agent-calculator.astro`, דפי הסברה כמו `services/labor/index.astro`, `services/index.astro`, `services/match*.astro`, `services/consulting.astro`, `services/lectures.astro`).

## שלב 3 — טופס "עזרו לנו להשתפר" פרטי למייל
- **סטטוס:** נעשה ונבדק בדפדפן
- **קומיט:** `18187cf`
- **מה נעשה:**
  - ב-`src/components/ServiceFeedback.astro` עודכנה ההודעה ללקוח להבהיר שהמשוב אנונימי, נשלח ישירות למייל פרטי ואינו מתפרסם באתר.
  - ב-`src/worker.ts` (`/api/service-feedback`) נוסף HTML escaping לכל השדות הנכנסים (`serviceName`, `servicePath`, `comment`, `submittedAt`) לפני שליחת המייל ל-`TO_EMAIL` (ללא שמירה ב-D1 וללא פרסום באתר).
  - **נבדק בדפדפן:** פתיחת `/services/before-you-sign/`, דירוג 5 כוכבים, הקלדת הערה, ושליחה עם יירוט מקומי של `POST /api/service-feedback` (ללא שליחת מייל אמיתי) — התקבל payload תקין והוצגה הודעת `"תודה! המשוב נשמר ונשלח."`.

## שלב 4 — תיקון חפיפה רגעית בדף הבית + הסרת קבצי העזר
- **סטטוס:** נעשה ונבדק בדפדפן
- **מה נעשה:**
  - ב-`src/components/PilotServiceStrip.astro` נוסף `@media (max-width: 600px) { .pilot-marquee-viewport { margin-left: 52px; } }` כך שהצ'יפים ברצועה הנעה (כולל "קורות חיים 49 ₪ / חינם") לא עוברים מאחורי כפתור העוזר בפינה השמאלית התחתונה.
  - **נבדק בדפדפן:** סריקה מלאה של `/` ב-390px עם סגירת באנר העוגיות — `vpLeft: 84`, `scrollWidth: 390 === innerWidth: 390`, `hits: []` (אפס חפיפות).
  - שלושת קבצי העזר הזמניים (`scripts/_audit-float.mjs`, `scripts/_verify.mjs`, `scripts/_withdev.ps1`) הוסרו כבר בקומיט `d1ce68f` ואינם קיימים בריפוזיטורי.

## בדיקות סופיות
- `npm run typecheck` + `npm test` (מורצים לפני הקומיט הסופי של שלב 4).
- **לא בוצע push ולא בוצע deploy** כנדרש.
