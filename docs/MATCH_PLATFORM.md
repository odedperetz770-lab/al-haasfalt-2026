# שכבת MATCH Platform (מודולרית)

שכבה חדשה בלבד. לא מחליפה את `match_agent_profiles` / הטפסים ב-`/services/match-candidate` ו-`/services/match-employer`.

## מה נוסף

- טבלאות D1 ב-`migrations/0030_match_platform.sql` + `0031_match_legal_car_policy.sql`
- API תחת `/api/match/*` בלי לגעת ב-`/api/match/public-listings` וב-`/api/match/status/:token`
- לוח אישי: `/match/portal/`
- תור חשבוניות לשלי: `/admin/match-finance`
- בדיקת חוזה + נספח רכב (29 ₪): `/api/match/legal/reviews` — **לא** מחליף את `/services/before-you-sign/`

מחירים בשכבה: **35 ₪** סוכן, **50 ₪** מעסיק שוטף+30, **29 ₪** בדיקת חוזה (כמו השירות החי).

## פריסת סכמה (D1)

דיפלוי האתר (`wrangler deploy`) כבר רץ ב-GitHub על `main`. מיגרציית D1 מה-CI היא **best-effort** (טוקן הפריסה לעיתים 7403).

אם הטבלאות חסרות, ה-Worker עצמו יוצר אותן בבקשת `/api/match/*` הראשונה (`ensureMatchPlatformSchema`) — בלי לגעת בטבלאות MATCH הקיימות.

## כניסת גוגל — Console + Cloudflare (חובה ל-Error 400)

הרשמה באימייל וסיסמה **עובדת בלי גוגל**. כניסת גוגל היא אופציונלית.

בלי רשימת ה-URI ב-Console הקוד לא יכול לתקן Error 400 `redirect_uri_mismatch`.

**לקוח OAuth באתר:** `329926956205-sr57du2h80b6lrh42u13tnmro480chc9.apps.googleusercontent.com`  
(זה Client ID, לא סוד. מפתח שמתחיל ב-`AIza` הוא API key — **לא** `GOOGLE_CLIENT_SECRET`.)

**Cloudflare Worker secret `GOOGLE_CLIENT_SECRET`:** חייב להיות Client secret של **אותו** לקוח, בדרך כלל מתחיל ב-`GOCSPX-`. אל תדביקו אותו בגיט.

### להדביק ב-Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client

Authorized JavaScript origins:

```
https://al-haasfalt.com
https://www.al-haasfalt.com
```

Authorized redirect URIs (שתי השורות; גוגל משווה מחרוזת מדויקת):

```
https://al-haasfalt.com/api/match/auth/google/callback
https://al-haasfalt.com/api/match/auth/google/callback/
https://al-haasfalt.com/admin/google/callback
```

בלי `www` ב-redirect URIs של MATCH. הקוד שולח תמיד  
`https://al-haasfalt.com/api/match/auth/google/callback`  
(בלי סלאש בסוף). הכפתור באתר: `GET /api/match/auth/google/start` (לא `/api/match/auth/google`).

ב-Astro מקומי הנתיב הזה 404 — הוא רק ב-Worker. אחרי Save ב-Console מחכים כדקה.

הקוד שולח תמיד את ה-apex מ-`SITE_URL`. בקשת `www` מקבלת 301 ל-apex ב-Worker.
