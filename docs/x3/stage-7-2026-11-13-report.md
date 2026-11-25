# שלב 7: ניקיון קוד, מיפוי בלבד, ופערים משלבים 4–6 (13.11.2026)

לפי הפקודה (`docs/x3/command-2026-11-12.md`, שלב 7): **מיפוי בלבד, בלי מחיקה.** מוחקים רק אחרי שעודד מאשר את הרשימה, ובשלב נפרד. אין commit, אין push ואין deploy.

## א. פערים משלבים 4–6 (תוקנו מקומית)

### א1. "5 ₪" בפסקת המאגר ובכפתור "לרכישת טריטוריה"
- `src/pages/index.astro`: הוסר תג המחיר מהפסקה. הנוסח עכשיו "...מחולקות לחמש טריטוריות. בכל טריטוריה: שם, כתובת, טלפון וניווט ל־30 יום — צפייה וחיוג מתוך האתר."
  - "בכל טריטוריה" מחליף את "5 ₪ לטריטוריה". **ממתין לאישור הנוסח של עודד.**
- `src/components/RelatedServices.astro`: "לרכישת טריטוריה · 5 ₪" הפך ל"לרכישת טריטוריה". הכפתור מופיע בצד כל פוסט.
- המחיר נשאר במסך התשלום ובדף `/database/` ("רכישת אזור · …"). זה לא היה בבקשה.
- צילומים: `before|after/home-db-paragraph-*.png` ו-`before|after/post-related-services-*.png`.

### א2. סעיפים 6 ו-8 בדף ההתפטרות: אומתו מול החוק
- **אימות:** נבדק מול נוסח חוק פיצויי פיטורים, התשכ"ג-1963 בוויקיטקסט, מעודכן עד ס"ח תשפ"ו 470 (חוק 2001162 במאגר החקיקה):
  - **סעיף 6, "התפטרות לרגל מצב בריאות לקוי":** מצב בריאותו של העובד או של בן משפחתו. רואים את ההתפטרות כפיטורים. תואם.
  - **סעיף 7, "התפטרות של הורה":** בתוך 9 חודשים מהלידה. תואם, וכבר היה מאומת.
  - **סעיף 8, "התפטרות לרגל העתקת מגורים":** נישואין, יישוב חקלאי או יישוב באזור פיתוח, ועוד עילות שנקבעו בתקנות. תואם.
- **`src/content/legal-facts.json`:** `severance-health-s6` ו-`severance-relocation-s8` עברו ל-`verified: true`, עם מקור. ב-`verifiedBy` נכתב "ממתין לאישור עודד", וגם ב-`LEGAL_VERIFY.md`.
  - **התוצאה:** "(סעיף 6)" ו"(סעיף 8)" מוצגים שוב גם בדף עצמו, דרך `showS6` ו-`showS8`.
- **`src/data/answer-first.ts`:** מספרי הסעיפים נשלפים עכשיו מהעובדה המאומתת ולא כתובים קשיח. אם עודד יחזיר עובדה ל-`false`, הסעיף ייעלם מכל המקומות יחד. נוספה בדיקה ב-`legal-facts-stage5.test.ts`.
- **ממצא נוסף:** ב-`/services/labor/` כתוב "אישור על תקופת העבודה לפי סעיף 8 לחוק". הסעיף הנכון הוא סעיף 8 ל**חוק הודעה מוקדמת לפיטורים ולהתפטרות**, התשס"א-2001, "אישור לעובד על תקופת עבודתו". הוא לא שייך לחוק פיצויי פיטורים, ו"לחוק" בלי שם מטעה. **לא שונה, כי עודד מחליט על ניסוח.** הצעה: "לפי סעיף 8 לחוק הודעה מוקדמת לפיטורים ולהתפטרות".

### א3. קישורי ניווט ופקדים מתחת ל-44px
- הוגבה רק גובה אזור הלחיצה (`min-h-11` = 44px, עם יישור לאמצע). צבעים, גופנים, ריפוד צדדי וטקסט לא שונו.
- **קבצים:**
  - `Breadcrumbs.astro`
  - פירורי הלחם בדפי labor, ב-contract-check, ב-goready וב-b2b
  - `BlogLayout.astro` (חזרה, תגית נושא, "לקריאת הסיפור המלא")
  - `RelatedArticles`, `RelatedServices`, `BlogCard`, `blog/[...page]` (צ'יפים, "הבא", "קרא את המאמר")
  - `SemanticSearchInput` (צ'יפים ו"איתור כלי"), `about`, `SocialLinks`, `ask`
  - לשוניות קורות החיים ב-`/services/`
  - כפתורי ההדפסה בכלים
  - `/database/` (אזורים, "צירוף העסק" ובחירת ענף)
  - `GoogleSignInButton`, `PasswordRevealField`
- **בדיקה:** worker מקומי, 24 דפים × 390/1280, אחרי build.
  - הבדיקה רצה עם reduced-motion. בלעדיו אנימציית ה-reveal (`scale(0.985)`) מקטינה את המדידה ל-43px. גם 43 שנמדד באתר החי נבע מהאנימציה הזו.
  - **התוצאה:** 0 פקדים מתחת ל-44px, מלבד הממצאים בהמשך הסעיף.
  - אין שגיאות JS, ואין `{{fact`, TODO או `[`.
- **נשאר, מחוץ לבקשה:**
  - בכרטיסי העסקים ב-`/database/`, כפתורי "Waze", "חיוג" ו"שיתוף" בגובה 24–28px.
  - הכרטיסים מוצגים רק עם נתונים, ולכן נראו רק מקומית. אלה כפתורי פעולה בכרטיס, לא ניווט.
  - "שירותים למעסיקים" ב-`/about/` בגובה 43.9px (עיגול תת-פיקסלי).
- צילומים: `before/` (האתר החי) ו-`after/` (מקומי), `*-390.png` ו-`*-1280.png`.
- **הערה, לא טופלה:** כפתור "איתור כלי" צבוע `bg-amber-600`, כתום. ייתכן שזה מתנגש בכלל 3. לא שונה.

## ב. מיפוי קוד שלא בשימוש (שלב 7.1)

**אין כאן המלצה למחוק. זו רשימה עם הוכחות, לאישור עודד.** כל פריט נבדק בחיפוש מחרוזת על `src/` (ועל `astro.config.mjs`, `scripts/`, `.github/`, `package.json` ו-`docs/` לפי הקטגוריה).
- **אין ב-`src/` `import.meta.glob`,** כך שאין ייבוא דינמי שמסתיר שימוש.
- **רכיבים:** שמות רכיבי ה-Astro (סעיף ב1) נבדקו שוב בחיפוש ייבוא.

### ב1. רכיבים שאף קובץ לא מייבא (סיכון נמוך)
- `ArticleCard`, `BusinessCard`, `CommercialBusinessCard`, `BusinessCardsList`, `BusinessCardEnriched`
- `EmailLink`, `FieldStory`, `AsphaltProtectedTable`, `CvDesignChoice`, `AiPrivacyNotice`
- `ClearStorageButton`, `LoadingSplash`, `ServiceWhatsAppShare`, `ServiceCard`, `InquiryForm`, `Navigation`
- `icons/ContactIcon`, `icons/WhatsAppIcon`, `forms/index.ts`, `ui/DropDrawer.astro`
- **שרשראות:** הקבצים האלה מיובאים רק מקבצים שאיש לא מייבא:
  - `ui/dropdrawer.tsx` ← `ui/drawer.tsx` ו-`ui/dropdown-menu.tsx`
  - `ServicesPortalContent.astro` ← `AgentQuickActions.astro`
  - `MatchCircularButton.astro` ← `ServiceOrb.astro`
  - `WhatsAppFieldAssistantCard.astro` ו-`DigitalFieldCardWizard.astro` ← `src/styles/field-cards.css`

### ב2. רכיבים שרק בדיקות מזכירות (מחיקה דורשת לעדכן את הבדיקה)
- `MatchComparisonTable`, `OptionalMediaUrlField` (`optional-media-url.test.ts`)
- `HeroOrb` (`anti-ai-look.test.ts`)
- `wizard/ServiceWizard` (`analytics.test.ts`)
- `EligibilityCalculators.tsx` (`eligibility-engine.test.ts`)
- `PrePaymentWaiver.tsx` (`qa-validation-suite.test.ts`)

### ב3. lib ו-data
- `src/lib/hebrew-timing-engine.ts`: 0 הפניות בכל הריפו.
- **קובצי JSON שרק סקריפטים קוראים או כותבים, ושום קוד באתר לא מייבא:**
  - `owner_export_build_summary.json`, `owner_export_review_queue.json`
  - `industrial_cnc_catalog.json`, `technical_supplies_catalog.json`, `ceramics_full_catalog.json`
  - `google_places_discovered.json`
  - **סיכון:** אלה נתוני הזנה ל-D1. למחוק רק אם לא יטענו אותם שוב.
- **הכיסוי חלקי:** נבדקו כ-75 מתוך כ-220 מודולים ב-`src/lib`, בלי תתי-תיקיות.

### ב4. דפים ש-301 מסתיר (הדף נבנה, אבל ה-worker מפנה לפני שהוא מוגש)
`PERMANENT_ROUTER_REDIRECTS` ב-`src/worker.ts`. נבדק חי: כולם מחזירים 301, ואף אחד מהם לא במפת האתר.
- `services/contract-check.astro` ו-`services/contract-review.astro` → `/services/before-you-sign/`
- `services/timing-analysis.astro` → `/services/right-timing/`
- `services/tviat-maavid.astro` → `/services/employer-claim/`
- `services/cv-senior.astro` → `/services/executive-resume/`. **סיכון:** `indexable-site.test.ts` מזכיר אותו.
- `services/cv-polish.astro` → `/services/cv/`
- `services/small-claims-claim.astro` → `/services/small-claim-filing/`
- `legal-ai.astro` → `/services/legal-tech/`

### ב5. דפים בלי קישור פנימי (יתומים, לא בהכרח מיותרים)
- **מופיעים רק ב-`share-cards.ts`:**
  - `services/consumer/aviation`
  - `services/labor/hearing-notice`, `services/labor/terms-of-employment`
  - `services/rent/index`
  - `services/{report-transfer,driver-report,driver-nomination,fine-transfer,traffic-report-conversion}`
- **מופיעים רק במפת האתר (`indexable-site.ts`):**
  - `services/{course,screening,candidate-assessment,employer-circles,onboarding,consulting,circle,circles}`
  - `services/legal-tech/driver-shield`
  - `database/{cnc-machining,technical-supplies}`
  - `goready/secure-upload`
- **החלטה עסקית:** דף בלי קישור יכול להיות דף נחיתה מכוון. זו החלטה של עודד, לא של הקוד.
- **הכיסוי חלקי:** נבדקו כ-70 מתוך 141 דפים סטטיים, בלי דפים דינמיים.

### ב6. CSS
- `src/styles/field-cards.css`: רק שני הרכיבים מ-ב1 מייבאים אותו.
- **מחלקות ב-`global.css` בלי שימוש ב-`src/`** (מדגם של כ-130 מתוך 249):
  - `service-card`, `card-interactive`, `interactive-card`, `btn-interactive`, `input-interactive`
  - `price-tag`, `badge-numeric`
  - `theme-legal-card`, `theme-timing-*`, `b2b-metric-tag`
  - `hero-title-shadow`, `surface-light-glow`, `hero-exec-surface`
  - `btn-asphalt-dark`, `btn-orange-buy`, `btn-shimmer`, `btn-call`
  - `pulse-beacon`, `home-pulse-dot`, `logo-car`, `route-line`, `content-grid-cards`, `was-validated`, `beacon-legal`
  - המשפחות `smm-*`, `site-mobile-*` ו-`site-nav-mega*`
  - `service-orb*`: רק `ServiceOrb` משתמש בה, ואף קובץ לא מייבא אותו.
- נבדק שאף אחת מהמחלקות לא נבנית דינמית.

### ב7. סקריפטים שאין להם הפניה (package.json, workflows, docs או סקריפט אחר)
- **הזנת D1 ידנית:**
  - `assert_locality_queue`, `generate_migration_0040`
  - `enrich_database_places`, `apply_places_json_to_d1`
  - `sync_all_database_categories`, `fill_catalogs_into_d1`
  - `sync_to_local_businesses.py`, `seed-initial-database.ts`
  - **סיכון:** הם הדרך היחידה המתועדת לטעינות האלה.
- **קרמיקה, בלוג וייבוא עסקים:**
  - `import_ceramics_blog`, `inspect_ceramics_images`, `assign_unique_ceramics_images`, `clean_all_blog_posts`
  - `fix_business_regions`, `enrich_from_osm`
  - `ingest-{dental,motorcycle-parts,remaining-categories,industrial-suppliers}`
- **צילומים, ביקורות ובדיקות QA חד-פעמיות:**
  - `audit_links_and_buttons`, `playwright_button_audit`, `playwright_live_e2e`, `ux-audit`
  - `stage2-2026-11-12-shots`, `take-*`
  - `shoot-share-cards`, `make-fb-profile-kit`, `social-queue-export`, `make-og-images`, `images-to-webp`
  - `generate_setup_ads_and_database`, `stage3-e2e-verification`, `verify-small-claim-5steps`
  - `cv-templates-more-*`, `cv-stage3-*`
  - `verify-live-*`, `verify-ui-fixes`
- **לא ברשימה, לא נגעתי:**
  - כ-30 סקריפטים מסוג `test-stage*`, `sniper_*`, `odeon_*` ו-booster/dashboard.
  - ייתכן שהם שייכים ל-Odeon. צריך החלטה של עודד למי הם שייכים.

### ב8. public
- **קובצי אימות ופרוטוקול:** `googleca8537fd225573e5.html`, `BingSiteAuth.xml`, קובץ המפתח של IndexNow, `llms.txt`, `favicon.ico`.
  - אין להם הפניה בקוד, אבל הם בשימוש לפי מוסכמה. **לא למחוק.**
- **`a5579ee0bcef224b9b3281326190deae.txt`:** לא ידוע מה הוא. צריך לברר לפני כל החלטה.

## ג. מה נבדק / לא נבדק
- **נבדק:**
  - `npm test`, `npm run check` ו-`npm run build`.
  - מעבר כלקוח על worker מקומי, 24 דפים × 390/1280.
  - צילומי לפני ואחרי של כל אזור ששונה, ב-`docs/design/stage7-2026-11-13/`.
- **לא נבדק:**
  - הבלוק "בקצרה" ב-`resignation-special` לא נמצא כטקסט גלוי בדף. הוא ב-meta או ב-JSON-LD, ולכן אין לו צילום. הטקסט עצמו לא השתנה.
  - המיפוי חלקי ב-lib, בדפים וב-CSS, כמפורט בכל סעיף.
- **באג חדש / באג שחזר:** אין.
- **ממתין לעודד:**
  - נוסח "בכל טריטוריה".
  - אישור העובדות של סעיפים 6 ו-8.
  - ניסוח "סעיף 8 לחוק" ב-`/services/labor/`.
  - אישור רשימת המחיקה (סעיף ב), ולמי שייכים הסקריפטים מ-ב7.

## ד. מחיקה (13.11, באישור עודד: "רק רכיבים בלי שום ייבוא, בלי Odeon ובלי דפים")
נמחקו 26 קבצים מ-`src/components/`. לכל אחד מהם בדקתי שאף קובץ ב-`src/`, ב-`scripts/`, ב-`tests/`, ב-`.github/`, ב-`package.json` וב-`astro.config.mjs` לא מייבא אותו.
- `ArticleCard.astro`, `BusinessCard.astro`, `CommercialBusinessCard.astro`, `BusinessCardsList.astro`, `BusinessCardEnriched.astro`
- `EmailLink.astro`, `FieldStory.astro`, `AsphaltProtectedTable.astro`, `CvDesignChoice.astro`, `AiPrivacyNotice.astro`
- `ClearStorageButton.astro`, `LoadingSplash.astro`, `ServiceWhatsAppShare.astro`, `ServiceCard.astro`, `InquiryForm.astro`
- `Navigation.astro`, `PrePaymentWaiver.astro` (ה-`.tsx` נשאר, כי בדיקה קוראת אותו)
- `icons/ContactIcon.astro`, `icons/WhatsAppIcon.astro`, `forms/index.ts` (התיקייה `forms/` התרוקנה והוסרה)
- `ui/DropDrawer.astro`, `ui/dropdrawer.tsx`
- `ServicesPortalContent.astro`, `MatchCircularButton.astro`, `WhatsAppFieldAssistantCard.astro`, `DigitalFieldCardWizard.astro`

**שמות שנשארו בטקסט, בלי ייבוא:**
- הערות ב-`src/lib/form-ux.ts:2` (InquiryForm), ב-`BaseLayout.astro` וב-`BlogLayout.astro` (Navigation).
- `scripts/mobile1-setup.sh` (הוראת התקנה של DropDrawer).
- `scripts/verify_whatsapp_card_and_nav.mjs` (בודק טקסט בדף, לא מייבא; לא נגעתי בו).

**לא נמחק:**
- **שרשראות:** הקבצים האלה מיובאים רק מקבצים שנמחקו עכשיו. מעכשיו אין להם שום ייבוא, והם מוכנים לסבב הבא באישור:
  - `AgentQuickActions.astro`, `ServiceOrb.astro`, `ui/drawer.tsx`, `ui/dropdown-menu.tsx`
  - `src/styles/field-cards.css`
- רכיבים שבדיקות מזכירות (סעיף ב2).
- דפים, lib, CSS, סקריפטים ו-public.

**בדיקת רגרסיה אחרי המחיקה:**
- `npm test`: כל הבדיקות עברו. `npm run check`: עבר. `npm run build`: עבר, 361 דפים, כמו לפני המחיקה.
- מעבר כלקוח על worker מקומי, עם reduced-motion: 20 דפים × 390/1280.
  - **הדפים:** `/`, `/services/`, `/blog/`, פוסט החורף, `/ask/`, `/about/`, `/contact/`, `/register/`, `/database/`, `/database/ceramics/`, `/services/cv/`, `/services/small-claim-filing/`, `resignation-special`, `before-you-sign`, `/goready/`, `/b2b/`, `/trainings/`, `/documents/proofreading/`, `/match/portal/`, `/tools/interview-questions/`.
  - כל הדפים נטענו עם הכותרת הנכונה. אין שגיאות JS, ואין `{{fact`, TODO או `[`.
  - התוצאות ב-`docs/design/stage7-2026-11-13/walk-after-delete-{a,b}.json`.
- **פקדים קטנים שקיימים מקודם (לא קשורים למחיקה):**
  - `/goready/`: כותרות ה-FAQ בגובה 28px, ו"العربية" בגובה 34px.
  - `/database/`: בכרטיסי העסקים "Waze", "חיוג" ו"שיתוף" בגובה 24–28px, ו"לרשימת העסקים←" בגובה 16px ב-1280.
- **לא נבדק:** ה-worker המקומי קרס פעמיים תחת עומס (שגיאת ProxyController של wrangler). הריצה הסופית רצה בשתי מנות, ושתיהן הושלמו.

## ה. סבב מחיקה שני (13.11, באישור עודד: "כן, למחוק את ה-5")
נמחקו 5 קבצים. אחרי סבב ד לא נשאר להם שום ייבוא, וגם `src/`, `scripts/`, `tests/`, `.github/`, `package.json` ו-`astro.config.mjs` לא מייבאים אותם:
- `src/components/AgentQuickActions.astro`
- `src/components/ServiceOrb.astro`
- `src/components/ui/drawer.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/styles/field-cards.css`

**בדיקת רגרסיה:**
- `npm test` עבר. `npm run check` עבר. `npm run build` עבר, 361 דפים.
- מעבר כלקוח על worker מקומי: 16 דפים × 390/1280, ביניהם `/match/portal/` ו-`/match/dashboard/`.
  - אין שגיאות JS, ואין `{{fact`, TODO או `[`.
  - מספר הפקדים הקטנים זהה לסבב הקודם, ב-`/about/`, ב-`/database/` וב-`/goready/`.
  - התוצאות ב-`docs/design/stage7-2026-11-13/walk-after-delete2-{a,b}.json`.

**נשאר:**
- החבילות `vaul` ו-`@radix-ui/react-dropdown-menu` ב-`package.json` שימשו רק את `drawer` ואת `dropdown-menu`. לא הוסרו, כי הסרת חבילה דורשת אישור נפרד.
- המחלקות `service-orb*` ב-`global.css` כבר לא בשימוש. לא נגעתי ב-CSS.

## ו. הסרת חבילות (13.11, באישור עודד: "כן, להסיר")
- **מה הוסר:** `npm uninstall vaul @radix-ui/react-dropdown-menu`.
- **package.json:** ירדו שתי השורות.
- **package-lock.json:** ירדו רק החבילות האלה והתלויות שלהן, 40 רשומות: `vaul`, 27 חבילות `@radix-ui/*`, 4 חבילות `@floating-ui/*`, `react-remove-scroll*`, `aria-hidden`, `get-nonce`, `use-callback-ref`, `use-sidecar`, `react-style-singleton` ו-`detect-node-es`. אף גרסה של חבילה אחרת לא השתנתה.
- **אין שימוש:** לפני ההסרה ואחריה, שום קוד ב-`src/`, ב-`scripts/` או ב-`tests/` לא מייבא את החבילות שהוסרו.
- **`pnpm-lock.yaml` לא עודכן.** ה-CI משתמש ב-`npm ci` עם `package-lock.json`, ו-`node_modules` הותקן ב-npm. הקובץ `pnpm-lock.yaml` לא עודכן מאז 27.9 ואינו בשימוש.

**בדיקת רגרסיה:**
- `npm test` עבר. `npm run check` עבר. `npm run build` עבר, 361 דפים.
- מעבר כלקוח על worker מקומי: 15 דפים × 390/1280.
  - אין שגיאות JS. התוצאות זהות לסבב הקודם.
  - התוצאות ב-`docs/design/stage7-2026-11-13/walk-after-deps-{a,b}.json`.
