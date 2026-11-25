# על האספלט

אתר תדמית + בלוג לעודד פרץ - מנהל מכירות ומנהל מסחרי, ליווי סוכני וארגוני מכירות שטח.

נבנה עם [Astro](https://astro.build) + TypeScript + Tailwind CSS.

## התקנה

```bash
npm install
```

## פיתוח מקומי

```bash
npm run dev
```

האתר יעלה בכתובת `http://localhost:4321`.

## בנייה לפרודקשן

```bash
npm run build
npm run preview   # תצוגה מקדימה של הבנייה לפני deployment
```

## מבנה הפרויקט

```
src/
├── components/       # קומפוננטות לשימוש חוזר (Header, Footer, Hero, כרטיסים...)
├── layouts/          # BaseLayout + BlogLayout
├── pages/            # דפי האתר (ניתוב מבוסס-קבצים)
│   ├── blog/         # אינדקס בלוג מדופדף + עמוד פוסט דינמי
│   └── services/     # 4 עמודי שירות + עמוד שירותים כללי
├── content/blog-posts/  # פוסטי הבלוג (Markdown) + תמונות מקור + index.json
├── content.config.ts # הגדרת אוסף התוכן (Content Collection) של הבלוג
├── consts.ts          # פרטי מותג, ניווט ופרטי קשר משותפים
└── lib/posts.ts        # פונקציות עזר לשליפת/עיבוד פוסטים
```

## ייבוא תוכן הבלוג

תוכן הבלוג יובא מ-`https://builtforthefield.blogspot.com` באמצעות `import_blog.py`,
שמושך את כל הפוסטים דרך ה-JSON feed של Blogger (לא scraping של HTML), מוריד את
כל התמונות, וכותב Markdown + `index.json` לתוך `src/content/blog-posts/`.

להרצה מחדש (למשל אם נוספו פוסטים חדשים לבלוג):

```bash
python import_blog.py
```

לאחר ריצה, יש להריץ גם:

```bash
python scripts/fix_image_paths.py
```

וכן להעתיק את התמונות החדשות מ-`src/content/blog-posts/images/` אל `public/images/blog/`.

**דרישות:** Python 3.12+, עם `requests`, `beautifulsoup4`, `markdownify` מותקנים
(`pip install requests beautifulsoup4 markdownify`).

## נקודות פתוחות (TODO) לפני עלייה לאוויר

- **ערוצי קשר**: פניות דרך טופס צור קשר בלבד באתר (/contact/).
- **תוכן עמוד "אודותי"**: 3–4 ערכים/עקרונות מרכזיים - אין מקור מאושר, מסומן כ-TODO בעמוד עצמו.
- **תיאורי השירותים** (4 עמודי שירות + עמוד כללי): תיאור מלא (100–150 מילה) ו-3–4
  יתרונות מרכזיים לכל שירות - אין מקור מאושר, מסומן כ-TODO בכל עמוד.
- **טופס יצירת קשר**: מוגדר לשלוח דרך Formspree, אך נדרש להחליף את
  `FORMSPREE_ENDPOINT` ב-`src/components/ContactForm.astro` במזהה טופס אמיתי.
- **דומיין**: `SITE_URL` ב-`src/consts.ts` וה-`site` ב-`astro.config.mjs` מוגדרים
  לדומיין placeholder (`al-haasfalt.co.il`) - יש לעדכן לדומיין הסופי לפני deployment
  (משפיע על sitemap, canonical URLs, ותגי Open Graph).
- **לינקדאין**: קישור בעמוד "אודותי" מסומן כ"בקרוב" - יש להוסיף קישור אמיתי.
- **תמונות**: hero/services/about images הם placeholders (אימוג'י/רקעים) - ניתן
  להחליף בתמונות אמיתיות תחת `public/images/{hero,services,about}/`.

## עדכון נתוני הגרלות צ'אנס (ScraperAPI)

משיכת הנתונים האוטומטית מבוצעת על ידי הסקריפט `scripts/fetch_draws.py` ומתוזמנת ב-GitHub Actions (`.github/workflows/update-draws.yml`).

כדי להבטיח עבודה יציבה ב-100% ללא חסימות בוטים, הסקריפט תומך ב-**ScraperAPI**.

### הגדרת ה-Secret ב-GitHub:
1. היכנס למאגר הפרויקט ב-GitHub: `odedperetz770-lab/-al-haasfalt.com`
2. לחץ על **Settings** בתפריט העליון של המאגר.
3. בתפריט הצדדי בחר: **Secrets and variables** -> **Actions**.
4. לחץ על כפתור **New repository secret**.
5. בשדה **Name** הזן בדיוק:
   ```text
   SCRAPER_API_KEY
   ```
6. בשדה **Secret** הדבק את מפתח ה-API שקיבלת מ-ScraperAPI (מתוך ה-Dashboard באתר [scraperapi.com](https://www.scraperapi.com/)).
7. לחץ על **Add secret** לשמירה.

> **הערה:** אם `SCRAPER_API_KEY` אינו מוגדר, הסקריפט יבצע משיכה ישירה רגילה (Fallback).

## Deployment

הפרויקט מוגדר ל-Netlify (`netlify.toml`): build command `npm run build`,
תיקיית פלט `dist/`, Node 22.

## פרטי קשר

- פניות ושירות לקוחות: דרך טופס יצירת קשר בלבד באתר https://al-haasfalt.com/contact/
