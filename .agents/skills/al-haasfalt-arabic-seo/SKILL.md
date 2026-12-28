---
name: al-haasfalt-arabic-seo
description: Use when creating, translating, or upgrading Arabic guide articles or service pages under /ar/ on al-haasfalt.com, ensuring natural Israeli-Arabic phrasing, full RTL, reciprocal hreflang, sitemap inclusion, and Arabic CTA alignment.
---

# יצירה ושדרוג תוכן SEO בערבית (`/ar/`) — על האספלט

## עקרונות יסוד
- **שפה טבעית לקהל בישראל:** לכתוב בערבית בהירה, תקנית ומובנת לציבור הערבי בישראל (כולל שימוש מדויק במונחים מקומיים מוכרים כמו `نت همشباط` / `נט המשפט`, `ATS`, `Word`, `PDF`), ולא תרגום מילולי אוטומטי מעברית.
- **אותנטיות והבהרות:** לשמור על טון פרקטי ומכבד, בלי להמציא המלצות ובלי להציג ייעוץ משפטי — תמיד לציין בבירור שמדובר בכלי עזר בשירות עצמי (أداة مساعدة ذاتية وليست استشارة قانونية).
- **תמונות (כלל נעול):** כל עמוד שירות בערבית חייב לכלול תמונה (`ArPhotoBand.astro` או `<img>` רלוונטי בתוך `#main-content`) — נבדק אוטומטית ב-`scripts/locked-features.mjs`.

## תהליך העבודה
1. **RTL ותגיות שפה:**
   - ודא `lang="ar"` ו-`dir="rtl"` על העמוד/הרכיב.
   - עטוף מונחים באנגלית, סיומות קבצים ומספרים ב-`<bdi dir="ltr">` (`PDF`, `Word`, `ATS`, `49 ₪`).
2. **SEO דו-לשוני (`hreflang` ו-Sitemap):**
   - הוסף זוגות `hreflang` הדדיים (`he`, `ar`, `x-default`) בין הגרסה העברית לגרסה הערבית ב-`BaseLayout.astro`.
   - בדוק אם העמוד מיועד לאינדוקס: אם כן, ודא שהוא אינו מסומן `noIndex={true}` ונכלל ב-Sitemap (ושאין חסימה ב-`scripts/pre-deploy-seo-check.mjs`).
3. **מבנה כותרות ונגישות (ת״י 5568 AA):**
   - `<h1>` אחד גלוי בערבית מלאה, `0` כותרות `<h2>`/`<h3>` ריקות, `alt` בערבית לתמונות, וכפתורים בגובה מינימלי `44px`.
4. **חיבור CTA לשירות הערבי המקביל:**
   - קשר תמיד לכלי הערבי המתאים (למשל `/ar/services/cv-polish/`, `/ar/services/small-claim-filing/`, `/ar/services/driver-shield/`, `/ar/services/employer-claim/`, `/ar/services/before-you-sign/`) ולא לעמוד עברי כשקיימת מקבילה בערבית.
5. **אימות:**
   - בדוק בדפדפן ב-`1440×900` וב-`390×844` שאין גלישה אופקית, שהניווט התחתון והעליון מוצגים בערבית, ושהרצת `npm run build` + `npm run deploy-guard` עוברת ללא שגיאות.
