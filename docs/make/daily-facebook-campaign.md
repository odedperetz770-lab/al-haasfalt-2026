# קמפיין פייסבוק יומי דרך Make

פוסט אחד ביום לדף העסקי, בלי אישור ידני (החלטת עודד, 22.10.2026).
Claude כותב את הטקסט, Make מעלה אותו לדף עם תמונה מתיקיית Google Drive.
הקמפיין מחליף את הסוכן היומי הקיים (`src/lib/marketing/facebook-agent.ts`).

## מה האתר עושה (קוד: `src/lib/marketing/campaign-brief.ts`)

| נקודת קצה | מה היא עושה |
|---|---|
| `POST /api/marketing/campaign-brief` | בודקת שבת ואם כבר פורסם היום. תופסת את הפוסט של היום. בוחרת את השירות שהכי ביקשו בפניות של 14 הימים האחרונים (ובתיקו לפי סבב). מחזירה `post`, `service` ו-`claude_body`: בקשה מוכנה ל-Claude. |
| `POST /api/marketing/campaign-check` | בודקת את הטקסט ש-Claude כתב. דוחה טלפון, וואטסאפ, מייל, "משפטי", מחיר, מספר שלא מופיע בעובדות של השירות, ופוסט בלי הקישור. |

שתיהן דורשות את הכותרת `x-campaign-token` עם הסוד `CAMPAIGN_TOKEN`. בלי הסוד הן מחזירות 503.
לשום שלב לא נשלחים שם, טלפון, מייל או תוכן של פונה. רק שם השירות והטקסט המאושר שלו.

## צעדים שעודד עושה פעם אחת

1. **סוד משותף.** ליצור מחרוזת אקראית ארוכה (למשל במנהל הסיסמאות) ולשמור אותה באתר:
   ```bash
   npx wrangler secret put CAMPAIGN_TOKEN
   ```
   ואת אותה מחרוזת לשמור ב-Make כ-Custom variable או ב-Keychain בשם `CAMPAIGN_TOKEN`.
2. **מפתח Claude.** ליצור מפתח ב-console.anthropic.com ולשמור אותו ב-Make (Keychain / API key), לא בתוך המודול.
3. **תיקיות ב-Google Drive.** תיקיית התמונות: `1bPk54IgZoVO6EuSXD5L1omxWU5AedREN` (קיימת, יש בה תמונות). צריך ליצור בתוכה תת-תיקייה `פורסם`. מעלים לתיקייה הראשית תמונות JPG/PNG (גם `.jfif` עובד, זה JPEG).
4. **חיבורים ב-Make.** Google Drive ו-Facebook Pages (הדף 61568478185680).

## הסנריו ב-Make (לפי הסדר)

1. **Schedule:** כל יום ב-12:00 (Asia/Jerusalem).
2. **HTTP > Make a request:** `POST https://al-haasfalt.com/api/marketing/campaign-brief`
   כותרת `x-campaign-token: {{CAMPAIGN_TOKEN}}`. Parse response: כן.
3. **Filter:** `{{2.data.post}}` שווה `true` (בשבת, או אם כבר פורסם היום, הסנריו נעצר כאן).
4. **Google Drive > Search for files/folders:** בתיקייה `1bPk54IgZoVO6EuSXD5L1omxWU5AedREN`, רק קבצים, מיון לפי תאריך יצירה עולה, Limit 1.
5. **Filter:** נמצא קובץ.
6. **HTTP > Make a request:** `POST https://api.anthropic.com/v1/messages`
   כותרות: `x-api-key` (מה-Keychain), `anthropic-version: 2023-06-01`, `anthropic-beta: server-side-fallback-2026-07-01`, `content-type: application/json`.
   Body type: Raw, content type JSON, request content: `{{2.data.claude_body}}` (כמו שהוא, בלי שינוי). Parse response: כן.
7. **Filter:** `{{6.data.stop_reason}}` שווה `end_turn`.
8. **JSON > Parse JSON:** על `{{first(map(6.data.content; "text"; "type"; "text"))}}`. התוצאה: `post_text`.
9. **HTTP > Make a request:** `POST https://al-haasfalt.com/api/marketing/campaign-check`
   כותרת `x-campaign-token`. גוף JSON: `{"text": <post_text>, "service": <2.data.service>}` (במצב "Data structure" כדי ש-Make יבצע escaping).
10. **Filter:** `{{9.data.ok}}` שווה `true`. אם לא, אין פוסט היום (הסיבה ב-`9.data.problems`).
11. **Google Drive > Download a file:** הקובץ משלב 4.
12. **Facebook Pages > Upload a photo:** הדף, הנתונים משלב 11, שם קובץ `{{replace(4.name; ".jfif"; ".jpg")}}`, Message = `post_text`.
13. **Google Drive > Move a file:** הקובץ משלב 4 לתת-התיקייה `פורסם`, כדי שאותה תמונה לא תעלה פעמיים.

## הפעלה

1. להריץ את הסנריו פעם אחת ידנית ולבדוק את הפוסט בדף.
2. רק אחרי שהפוסט הראשון עלה תקין, לכבות את הסוכן הישן:
   ```bash
   npx wrangler secret put FB_CAMPAIGN_MODE
   ```
   עם הערך `make`. בלי זה שני הסוכנים מתחרים על אותו פוסט יומי (הראשון שתופס את היום מפרסם).

## הערות

- תמונות נגמרו בתיקייה: אין פוסט באותו יום (שלב 5 עוצר).
- טקסט נדחה בבדיקה: אין פוסט באותו יום. היום כבר נתפס, אז אין ניסיון שני עד מחר.
- המודל: `claude-sonnet-5-5`. החלפה: `CAMPAIGN_MODEL` בקוד.

## מאמרים מהבלוג (פעיל מ-23.10.2026)

הקוד באתר יודע לסירוגין: יום זוגי שירות עם תמונה מ-Drive, יום אי-זוגי מאמר מכירות שטח מהבלוג
(פוסט קישור; פייסבוק מציג את תמונת המאמר). כל מאמר יוצא פעם אחת לפני שחוזרים, מאמרי קרמיקה לא נכנסים.
הופעל לבקשת עודד ב-23.10.2026: `CAMPAIGN_ARTICLES=on` באתר, ובסנריו router (מודול 14) אחרי בדיקת הטקסט:
מסלול 0 שירות (11 הורדת תמונה, 12 פוסט תמונה, 13 העברה ל"פורסם"), מסלול 1 מאמר (15 Create a Post עם link).
לכיבוי: `CAMPAIGN_ARTICLES` לערך אחר מ-`on`; הסנריו עובד בלי שינוי (כל יום יהיה שירות).

להפעלה:
1. `npx wrangler secret put CAMPAIGN_ARTICLES` עם הערך `on`, ופריסה.
2. בסנריו ב-Make: router אחרי בדיקת הטקסט (מודול 9). מסלול `{{2.data.kind}} = service` נשאר כמו היום
   (הורדת תמונה, Upload a photo, העברה ל"פורסם"); מסלול `{{2.data.kind}} = article` מפרסם עם
   Facebook Pages "Create a post" עם `message = post_text` ו-`link = {{2.data.service.url}}`.
   ובשלב התמונה (מודול 4) והפילטר שלפני Claude: לא לדרוש תמונה ביום מאמר.
