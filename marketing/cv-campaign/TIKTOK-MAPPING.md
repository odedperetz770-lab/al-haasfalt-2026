# טיקטוק: מיפוי מסלול פרסום נתמך (20.11.2026, תיעוד בלבד)

**היעד שנמסר:** https://www.tiktok.com/@odedperetz770.
**לא אומתו:**
- חיבור;
- סוג החשבון;
- פרטי או ציבורי;
- כשירות לפרסום אוטומטי.

**מה לא נעשה:**
- לא נוצרה אפליקציה.
- לא אושר OAuth.
- לא הועלתה טיוטה.
- לא פורסם דבר.

## המסלול הרשמי: TikTok Content Posting API
| דרך | מה היא עושה | הרשאה (scope) | מגבלה עיקרית |
|---|---|---|---|
| **Direct Post** | מפרסם ישירות לחשבון | `video.publish` | **לקוח API שלא עבר ביקורת (audit):** התוכן מוגבל לצפייה פרטית (`SELF_ONLY`), ועד 5 משתמשים ב-24 שעות. ניסיון אחר נחסם בשגיאה `unaudited_client_can_only_post_to_private_accounts`. אחרי ביקורת: עד כ-15 פוסטים ביום לחשבון |
| **Upload (טיוטה)** | מעלה לתיבת הטיוטות. בעל החשבון משלים את הפרסום באפליקציה | `video.upload` | **לא אוטומציה מלאה:** נדרשת פעולה ידנית של בעל החשבון בכל פוסט |

**דרישות משותפות:**
1. **אפליקציה:** אפליקציית מפתחים ב-TikTok for Developers, עם המוצר Content Posting API.
2. **אישור scope:** TikTok צריכה לאשר את ה-scope לאפליקציה.
3. **אישור בעל החשבון:** בעל החשבון מאשר את האפליקציה ב-OAuth.
4. **Direct Post:**
   - **ביקורת:** נדרשת ביקורת כדי שהפוסטים יהיו ציבוריים.
   - **סיכון שלא אומת:** לפי ההנחיות, ביקורת מיועדת לשימוש לקהל רחב, ולא לכלי פנימי. כלי שמפרסם לחשבון אחד בלבד עלול לא לעבור. זה לא נבדק מול TikTok.
   - **Query Creator Info:** לפני כל פרסום. ההנחיות דורשות גם ממשק שמציג את החשבון ואת אפשרויות הפרטיות.
5. **העברת המדיה:**
   - **`FILE_UPLOAD`:** מ-PUT לכתובת שהתקבלה. הכתובת תקפה שעה.
   - **`PULL_FROM_URL`:** מכתובת https **בדומיין מאומת**, בלי הפניה.
   - **בשני המקרים:** הכתובות המתוכננות שלנו אינן הוכחה שהקובץ הועלה.
6. **מפרט וידאו:**
   - **פורמט:** MP4 ו-H.264 מומלצים.
   - **קצב:** 23–60fps.
   - **מידות:** כל צד 360–4096 פיקסלים.
   - **הקובץ שלנו:** `cv-reel-1080x1920.mp4` (H.264, ‏30fps, ‏1080×1920, ‏15 שניות) עומד בזה.

## Make
- **מודול פרסום:** בתיעוד הרשמי של Make מופיעה האפליקציה "TikTok Campaign Management" (פרסום ממומן). **לא מצאתי** בה מודול רשמי לפרסום אורגני לחשבון.
- **מקור לשאר:** דיווחי קהילה בלבד, לא תיעוד:
  - המודול הוסר.
  - משתמשים קוראים ל-API דרך מודול HTTP.
- **לפני תכנון:** לאמת ברשימת האפליקציות של Make בחיבור מורשה.

## התאמה לתור שלנו (תכנון, לא נבנה)
אותו חוזה כמו בפייסבוק:
- **מזהה:** `item_id`.
- **סדר:** תפיסה לפני פרסום, ואז `unconfirmed` ו-lookup לפני כל שליחה חוזרת.
- **lookup:** ב-TikTok אפשר לבדוק מצב פרסום לפי `publish_id` (Get Post Status).
- **סיכון:** אין חיפוש פוסט לפי טקסט או קישור. אם `publish_id` לא נשמר, אין דרך לאתר את הפוסט. לכן חובה לשמור את `publish_id` **לפני** שממתינים לתוצאה.

## החלטות והרשאות נדרשות (לא ניתנו)
1. ליצור אפליקציה ב-TikTok for Developers, ולבקש `video.publish` או `video.upload`.
2. אישור OAuth של בעל החשבון @odedperetz770.
3. להגיש לביקורת, אם רוצים פוסטים ציבוריים ב-Direct Post.
4. לאמת דומיין לכתובות המדיה, אם בוחרים `PULL_FROM_URL`.
5. איפה רץ המסלול: מודול HTTP ב-Make, או קוד באתר.

## מקורות
- [Content Posting API: Get started](https://developers.tiktok.com/docs/en/content-posting-api-get-started)
- [Direct Post reference](https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post)
- [Upload reference](https://developers.tiktok.com/docs/en/content-posting-api-reference-upload-video) · [Get started: Upload](https://developers.tiktok.com/docs/en/content-posting-api-get-started-upload-content)
- [Media Transfer Guide](https://developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide)
- [Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
- [Query Creator Info](https://developers.tiktok.com/docs/en/content-posting-api-reference-query-creator-info)
- [Scopes Reference](https://developers.tiktok.com/docs/en/tiktok-api-scopes)
- [Make: TikTok Campaign Management](https://www.make.com/en/help/app/tiktok)
- דיווח קהילה (לא רשמי): [Post video to TikTok from Make](https://community.make.com/t/post-video-to-tiktok-from-make/82296)
