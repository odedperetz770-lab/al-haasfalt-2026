# ביקורת Hallmark + נגישות/היררכיה ומסעות לקוח (דסקטופ ומובייל)

## 1. הרצת Hallmark Guard (פקודה ופלט)

```bash
node scripts/hallmark-button-overflow-guard.mjs
```

**פלט:**
```text
[Hallmark Guard] Server listening on http://localhost:4174

--- Testing Viewport: Desktop (1280px) ---
✓ / clean (no button overflows)
✓ /services/ clean (no button overflows)
✓ /database/ clean (no button overflows)
✓ /goready/ clean (no button overflows)
✓ /services/small-claim-filing/ clean (no button overflows)
✓ /services/driver-shield/ clean (no button overflows)
✓ /services/cv/ clean (no button overflows)
✓ /services/flight-compensation/ clean (no button overflows)

--- Testing Viewport: Mobile (390px - iPhone 12/13/14) ---
✓ / clean (no button overflows)
✓ /services/ clean (no button overflows)
✓ /database/ clean (no button overflows)
✓ /goready/ clean (no button overflows)
✓ /services/small-claim-filing/ clean (no button overflows)
✓ /services/driver-shield/ clean (no button overflows)
✓ /services/cv/ clean (no button overflows)
✓ /services/flight-compensation/ clean (no button overflows)

--- Testing Viewport: Mobile (360px - Small Android) ---
✓ / clean (no button overflows)
✓ /services/ clean (no button overflows)
✓ /database/ clean (no button overflows)
✓ /goready/ clean (no button overflows)
✓ /services/small-claim-filing/ clean (no button overflows)
✓ /services/driver-shield/ clean (no button overflows)
✓ /services/cv/ clean (no button overflows)
✓ /services/flight-compensation/ clean (no button overflows)

✅ Hallmark Guard check PASSED: All action buttons have 100% visible text across mobile and desktop.
```

## 2. ביקורת צבע, ריווח והיררכיה (`axe-core` + בדיקת גלילה)

**ממצאים שתוקנו ב-`src/components/ShareBar.astro`:**
- כפתור ווטסאפ (`.share-btn--wa`): רקע `#128C7E` מול טקסט לבן נכשל בניגודיות WCAG AA. עודכן ל-`#0F766E` (hover `#0D5E58`).
- כפתור פייסבוק (`.share-btn--fb`): רקע `#1877F2` מול טקסט לבן נכשל בניגודיות WCAG AA. עודכן ל-`#145DBF` (hover `#104CA0`).

**פלט אימות חוזר (`color-contrast`, `heading-order`, `page-has-heading-one`, `overflowX`):**
```text
Desktop 1280 / {"overflowX":false,"violations":[]}
Desktop 1280 /services/cv/ {"overflowX":false,"violations":[]}
Desktop 1280 /services/small-claim-filing/ {"overflowX":false,"violations":[]}
Desktop 1280 /services/flight-compensation/ {"overflowX":false,"violations":[]}
Mobile 390 / {"overflowX":false,"violations":[]}
Mobile 390 /services/cv/ {"overflowX":false,"violations":[]}
Mobile 390 /services/small-claim-filing/ {"overflowX":false,"violations":[]}
Mobile 390 /services/flight-compensation/ {"overflowX":false,"violations":[]}
```

## 3. משימה 4 — מסעות לקוח ב-390px עד שלב התשלום (אחרי ההנפשות)

כל 5 המסעות הורצו ב-Playwright ברוחב `390×844` עם נתוני דמה (עצירה לפני תשלום), לאחר הוספת ההנפשות ב-`src/styles/global.css`:

| שירות | נתיב | כרטיסים גלויים | תיבות אישור נראות | גלילה אופקית | מידות כרטיס תשלום |
| --- | --- | --- | --- | --- | --- |
| CV | `/services/cv/` | 1 | **1** (`ltConsentsVisible: 0`) | `false` | `290×1365` |
| cv-custom | `/services/cv-custom/` | 1 | **1** (`ltConsentsVisible: 0`) | `false` | `290×1426` |
| תביעות קטנות | `/services/small-claim-filing/` | 1 | **1** (`ltConsentsVisible: 0`) | `false` | `290×1453` |
| פיצוי טיסה | `/services/flight-compensation/` | 1 | **1** (`ltConsentsVisible: 0`) | `false` | `290×1399` |
| מכתב דרישה | `/documents/letters/demand/` | 1 | **1** (`ltConsentsVisible: 0`) | `false` | `290×1399` |
