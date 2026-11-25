# שלב 4: החלת התבנית על שאר השירותים (אושר ע"י עודד, 12.11, "מאושר")

הדוגמה המאושרת: `src/pages/services/small-claim-filing.astro` + `src/components/ServiceStartShell.astro`. קראו את שניהם לפני שמתחילים. אין commit, push או deploy.

## מה עושים בכל עמוד שירות
1. עוטפים את העמוד ב-`<ServiceStartShell>` בתוך ה-`<main>`/container הקיים (כמו בתביעה קטנה).
   - `title`: הכותרת הקיימת (h1 של ה-Hero או של העמוד), מילה במילה.
   - `gets`: 2–4 שורות קצרות **מתוך טקסט קיים בעמוד** (youGet של ServicePurposeBox, רשימת "מה מקבלים", subtitle). לא ממציאים ניסוח. מותר לקצר משפט קיים לשורה.
   - `price`: לפי ההגדרה הקיימת בעמוד (השתמשו ב-`SITE_FLAT_PRICE_ILS` מ-`src/lib/service-prices.ts`, לא "5" קשיח). שירות חינם: "חינם". אם יש תצוגה חלקית חינם, כמו בתביעה קטנה: `תצוגה חלקית חינם · המסמך המלא ${SITE_FLAT_PRICE_ILS} ₪`. אחרת: `${SITE_FLAT_PRICE_ILS} ₪, תשלום חד-פעמי` רק אם הניסוח הזה כבר מופיע באתר; אם לא, `${SITE_FLAT_PRICE_ILS} ₪`.
   - `note`: שורת הסתייגות קצרה שכבר קיימת בעמוד (למשל "אנחנו לא עורכי דין"), אם יש.
   - `flowTitle`: שם השירות הקצר (מה-eyebrow / breadcrumb).
   - `storageKey`: `"<slug>-started"`.
   - `slot="intro-extra"`: ArabicServiceCta או קישור שפה, אם יש בעמוד.
2. **מסלול (default slot):** רק מה שהלקוח עושה: אשף/טופס, תצוגה חלקית, טופס בתשלום, PaymentGate/ServicePaymentBox, FilingGuide/NextSteps אחרי תשלום. CustomerAccountGate נשאר כמו שהוא (לא משנים לוגיקה).
3. **תוספות (`<Fragment slot="extras">`):** כל השאר, באקורדיון `<details class="svc-acc"><summary>…</summary><div class="svc-acc-body">…</div></details>`, 3–6 נושאים. כותרות לפי מה שכבר כתוב בעמוד (h2 קיימים). סדר מועדף: "לפני שמתחילים" (בדיקות זכאות, תקרות, LegalDisclaimer), "שאלות נפוצות" (ServiceFaqShort/AnswerFirst/FAQ), "איך זה עובד" (ServicePurposeBox, ProcessSteps, ServiceProcessVisualizer, הסברים), "דוגמה" (DocSamplePreview/לפני-אחרי), "כלים ומקורות" (KnowledgeBaseWidget, ServiceStatusLed, כלים), "עוד שירותים ומאמרים" (ConversionOffers, NextStepBanner, RelatedArticles, EmptyColumnPromos, RelatedBlog…).
4. ה-Hero הישן יוצא (התוכן שלו במסך הפתיחה). רשימות שלבים כפולות (1/2/3) שהאשף כבר מציג יוצאות.
5. `LegalHeaderNotice`: אם האשף/הקומפוננטה כבר מציגים אותו, לא להוסיף שוב (בדקו כפילות).
6. מעל ה-ServiceStartShell: `{/* TODO: תוכן ממתין לאישור עודד: מסך הפתיחה, שורת המחיר וכותרות האקורדיון (שלב 4, 12.11) */}`.

## אסור
- לשנות id, name, class שסקריפטים קוראים (בדקו ב-grep את ה-`<script>` של העמוד ואת ה-lib שהוא מייבא), לוגיקת תשלום, שדות טופס, או CustomerAccountGate/PaymentGate/ServicePaymentBox.
- לגעת ב-`ServiceStartShell.astro` (משותף; בעיה בו → לדווח).
- לגעת בעמודים של קבוצה אחרת, ב-`public/odeon/`, `JULES_REPORT.md`.
- טקסט חדש מעבר למה שכתוב כאן. צבעים חדשים. קו תחתון בטקסט בכרטיס. "משפטי" בכותרות אקורדיון.
- קישורי `#עוגן` שמובילים לתוך המסלול עובדים לבד (ה-shell פותח את המסלול). אל תשנו אותם.

## עמוד בערבית
`lang="ar"`, ו-`startLabel="ابدأ"`, `backLabel="رجوع"`, `getsLabel="ماذا تحصل"`, כותרות אקורדיון בערבית (תרגום של הכותרות העבריות שבדוגמה: "قبل البدء", "أسئلة شائعة", "كيف يعمل", "نموذج", "أدوات ومصادر", "خدمات ومقالات أخرى"). title/gets/price מתוך טקסט ערבי קיים בעמוד.

## בדיקה
`npm run check` חייב לעבור. `npm test` בסוף. לא build (הראשי מריץ).
