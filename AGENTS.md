## Agent continuity (read first)

Before coding or asking Oded to re-explain the product, read
[`docs/SYSTEM_BOOK/CURRENT_STATE.md`](docs/SYSTEM_BOOK/CURRENT_STATE.md)
(Hebrew handoff: what is live vs not built, design freeze, deploy truth).
Index: [`docs/SYSTEM_BOOK/README.md`](docs/SYSTEM_BOOK/README.md).

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Brand, SEO, Accessibility & Languages (`al-haasfalt.com`)

### טון ומותג
- שפה ישירה, פרקטית ומבוססת שטח (עודד פרץ, 25+ שנות ניסיון במכירות וניהול שטח).
- ללא קלישאות AI, ללא הבטחות סרק, וללא המצאת המלצות, לוגואים או נתוני לקוחות פיקטיביים.
- שמירה על פלטת המותג הקיימת (שמנת `#FFFBF4`, חום כהה `#222120`, זית `#3F4A28` / `#5B6B3A`), בלי מצב כהה ובלי המילה "משפטי" בכותרות/כפתורים בולטים (כפוף לכללי `CLAUDE.md`).
- אין להציג טלפון, וואטסאפ אישי או מייל Gmail פרטי באתר — יצירת קשר דרך `/contact/` (והחריגים המאושרים ב-`CLAUDE.md`).

### SEO טכני ו-RTL
- חובה בדיוק `<h1>` אחד גלוי עם טקסט מלא בכל עמוד.
- `0` כותרות `<h2>`/`<h3>` ריקות או מוסתרות (`display: none` / `innerText === ""`) בשלבים או טאבים לא פעילים.
- עטיפת מונחים באנגלית, סיומות קבצים, מספרים וטלפונים בתוך טקסט עברי ב-`<bdi dir="ltr">` (למשל `PDF`, `Word`, `ATS`, `B2B`, `CRM`).
- `JSON-LD` תקין (Schema.org) ללא כפילויות וללא שדות פיקטיביים.

### נגישות ומובייל (ת״י 5568 AA)
- ניגודיות טקסט AA לפחות (`4.5:1` לטקסט רגיל, `3:1` לכותרות/רכיבים), `alt` תיאורי לתמונות, וקישור `for`/`id` לכל שדה טופס.
- אזורי לחיצה בגובה/רוחב מינימלי `44px` במובייל.
- `0` גלישה אופקית ב-`390px` ואפס חפיפות עם סרגל `"ניווט מהיר"` ובועת הצ׳אט הצפה.

### שפות (עברית / ערבית)
- בכל עמוד דו-לשוני (עברית `/...` וערבית `/ar/...`) לוודא תגיות `hreflang` הדדיות (`he`, `ar`, `x-default`) והכללה תקינה ב-Sitemap (למעט דפי מערכת `noindex` כמו `/feedback/` ו-`/account/`).

