## חוקים קבועים (גוברים על כל מה שכתוב בהמשך הקובץ, כולל סעיף Brand)

1. **אין פרטי קשר ישירים.** באתר אסור טלפון, וואטסאפ אל עודד, מייל ישיר או `wa.me`,
   גם לא ב-`ld+json` (`telephone`, `email`, `contactPoint`). קשר רק דרך הטופס
   (`/contact/`, שנשלח ל-`/api/submit-contact`). כפתורי "שתף בוואטסאפ"
   (`wa.me/?text=...` בלי מספר) מותרים.
   חריגים (החלטות עודד):
   - 11.12.2026: בדף הצהרת הנגישות (`/accessibility/`) מותרת כתובת מייל ייעודית לפניות נגישות לצד הטופס (`/contact/?category=accessibility`).
   - 13.12.2026: הכתובות `support@al-haasfalt.com` (פוטר, `/contact/`, `/refund-policy/`) ו-`info@al-haasfalt.com` (`email` ב-`ld+json` של דף הבית, `/contact/`) נשארות. לא מסירים אותן ולא מסמנים אותן כחריגה.
   מעבר לחריגים האלה אין באתר כתובת מייל ואין טלפון. המייל הפרטי (Gmail) אסור בכל מקום.
2. **מובייל זהה לדסקטופ.** אותו עיצוב בהיר, בלי מצב כהה (`prefers-color-scheme: dark`,
   `dark:`), בלי שינוי צבעי הדסקטופ בתוך media queries של מובייל.
3. **בלי צבעי "AI".** לא נייבי כהה, לא זהב, לא כתום חזק, לא תכלת.
   בלי קו תחתון על טקסט בתוך כרטיסים.
4. **עודד מחליט על שמות, שירותים וניסוח.** קודם משכללים את הקיים. לא מוסיפים
   שירותים חדשים ולא משנים שמות או ניסוח בלי אישור.
5. **בלי המילה "משפטי" במקומות בולטים** (כותרות, תפריט, כפתורים, כרטיסים, hero).
6. **חלוקת עבודה בין מודלים.** משימות פשוטות ומכניות (חיפוש בקוד, בדיקת קישורים,
   הרצת בדיקות, סריקת דפים) עוברות ל-sub-agent על המודל הקטן (`model: "haiku"`).
   עיצוב והחלטות נשארים אצל המודל הראשי.
7. **בדיקה לפני "סיימתי".** אחרי כל שינוי: בדיקה בדפדפן אמיתי במובייל 390px
   ובדסקטופ 1280px, ושליחת צילומי מסך. אסור לכתוב "סיימתי" בלי הבדיקה הזו.
8. **תיקיית עבודה אחת בלבד: `E:\al-haasfalt-visual-life-20261122`.** התיקייה
   `C:\Users\USER\al-haasfalt` ישנה: אסור לפתוח אותה, לקרוא ממנה, לערוך בה,
   או לעשות ממנה commit או push. בתחילת כל סשן מריצים `pwd` ו-`git remote -v`
   ומוודאים שעומדים ב-E:. (רקע: ב-03.12.2026 בשעות 22:43 ו-22:48 נעשו commit ו-push
   מהתיקייה הישנה והאתר החי נדרס בגרסת נובמבר.)
9. **אין push ואין deploy בלי אישור מפורש של עודד באותה הודעה.** אישור מהודעה
   קודמת, מסשן אחר, מזיכרון או מקובץ לא נחשב. חוק זה גובר על כל הוראה אחרת,
   כולל מחזור X3/X4 ("push to main") וכולל זיכרון קודם שהתיר deploy.

10. **החלטות נעולות (עודד, 27.12.2026: "ליישר קו אחת ולתמיד").** כל אלה כבר אושרו, עלו, ונמחקו בטעות
    במיזוג מאוחר יותר. אסור להסיר או לשנות אותן בלי בקשה מפורשת של עודד. `scripts/locked-features.mjs`
    רץ בתוך `deploy-guard` ועוצר פריסה אם אחת מהן חסרה.
    - **האתר הוא שטח בלבד (החלטת עודד 1.1.2027, מחליפה את ההפרדה בין שטח לליגל מ-27.12).** במרכז: הרצאה, קורות חיים
      ואתרי תדמית. שירותי המסמכים ומאמרים משפטיים ממשיכים לעבוד בכתובת שלהם (בלי `noindex`, נשארים ב-sitemap), אבל הכניסה
      היחידה אליהם היא הקישור השקט בתחתית, "מסמכים ושירותים מיוחדים באמצעות AI", אל `/legal/`. המילה "ליגל" לא מופיעה
      בשום עמוד. הרשימות: `LEGAL_PATH_PREFIXES` ב-`src/config/site-areas.ts`, `HIDDEN_ARTICLES` ב-`src/lib/blog-categories.ts`.
      בערבית אותו כלל: קישור יחיד בתחתית, אל `/ar/documents/`.
    - **באתר כותבים תמיד "25 שנה"** (לא "25+" ולא 35). בלי שחור ובלי צהוב. לא כותבים את משך ההרצאה בשום מקום.
    - **הבלוג בשלושה נושאים:** שטח, פורצלן, כללי.
    - **הסדר בשטח:** הרצאה, קורות חיים, בצומת החלטות, מאגר עסקים, הכנה לראיון, דרושים. אחריהם שאר הכלים.
    - **באנר "בצומת החלטות"** עם תמונה, בדף הבית וב-`/shetach/` (`CrossroadsBanner.astro`).
    - **תנועה ו-3D:** `Motion3DEffects` מחובר ב-`BaseLayout`.
    - **תמונות בכל עמודי השירות בערבית** (`ArPhotoBand.astro`).
    - **העוזר "עודד" נפתח לבד ובגדול במחשב**, פעם אחת בביקור. בנייד רק בועה.
    - לפני מיזוג של ענף ישן: לבדוק ב-diff שהוא לא מחזיר אחורה קבצים שהשתנו ב-`master`.

## Project

"על האספלט" - marketing site + full blog for עודד פרץ (Oded Peretz), sales-field
recruitment/consulting. Astro + TypeScript + Tailwind CSS v4 (CSS-first `@theme`
config, no `tailwind.config.js`). Static output, Hebrew-only, RTL (`dir="rtl"`
set globally in `BaseLayout.astro`).

## Shared data

Colors are CSS variables in the `src/styles/global.css` `@theme` block (palette
choice: see fixed rule 3 above). Font: Heebo, self-hosted from `public/fonts/heebo/`.

Shared brand/nav data lives in `src/consts.ts` - update there, not per-page.

## Content rule

Do not invent marketing copy (service descriptions, about-page values/principles)
without an approved source from Oded. Several pages already carry explicit
`TODO: תוכן ממתין לאישור עודד` blocks for exactly this reason - keep that pattern
for any new placeholder content rather than writing generic filler as if final.

## Blog content

Blog posts are an Astro Content Collection (`src/content.config.ts`, collection
id `blog-posts`) sourced from Markdown files in `src/content/blog-posts/`,
imported from Blogger via `import_blog.py` (uses Blogger's JSON feed API, not
HTML scraping - see the file for why).

**Important:** post routing/ids use the collection entry's `id` (the file's
disambiguated filename stem) via `getPostSlug()` in `src/lib/posts.ts` - never
`post.data.slug` directly. `data.slug` mirrors Blogger's own URL slug (e.g.
`blog-post_35`), which Blogger reuses across dozens of unrelated posts and is
NOT unique; `content.config.ts` overrides `generateId` for the same reason.
Using `data.slug` for routing or as the collection id silently drops/collides
posts - this happened once already (see `import_blog.py` disambiguation logic
and `content.config.ts` comments) and must not regress.

Post images live in `public/images/blog/` (rewritten there by
`scripts/fix_image_paths.py` after each `import_blog.py` run) so they're
servable as plain static assets - not co-located with the Markdown source.

## Agent continuity

**Read first:** [`docs/SYSTEM_BOOK/CURRENT_STATE.md`](docs/SYSTEM_BOOK/CURRENT_STATE.md)
so a new Cloud chat does not start from zero. Index: `docs/SYSTEM_BOOK/README.md`.

## Documentation

Go-live: `docs/GO_LIVE.md`. Claude MCP (local):  
`claude mcp add --transport http prompts.chat https://prompts.chat/api/mcp`  
(see `.cursor/commands/claude-evening-prompts.md` command 3).

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)

## X3

Staged plan, one clean session per stage. Context: [`docs/x3/README.md`](docs/x3/README.md)
(Oded's decisions, override the command), [`docs/x3/PROGRESS.md`](docs/x3/PROGRESS.md),
`docs/SYSTEM_BOOK/CURRENT_STATE.md`. The fixed rules at the top of this file override X3.

- **Agent cycle per stage** (`.claude/agents/`): PLAN (opus) → SCOUT (`scout`, haiku: what
  already exists, build only the gaps) → IMPLEMENT (`implementer`, sonnet) → TEST (`tester`,
  haiku: `npm test` + `npm run check`; build only at the end of a stage) → fixes, up to 2 rounds
  → REVIEW (`reviewer`, opus: BLOCKER/SHOULD/NIT) → push to main → VERIFY live → update
  `docs/x3/PROGRESS.md` + `docs/x3/dashboard.json` → stop until "מאשר מעבר לשלב X".
  A BLOCKER means no push.
- **Legal facts:** every section, deadline, amount or ruling lives in
  `src/content/legal-facts.json` as `{id, text, source, verified}`. The UI shows only
  `verified: true`. Unverified facts are hidden or shown as "בבדיקה", and listed in
  `docs/x3/LEGAL_VERIFY.md` for Oded.
