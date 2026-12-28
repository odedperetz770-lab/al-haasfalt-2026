# מדריך חיבור Google Search Console ו-GA4 ל-Antigravity (MCP)

מדריך זה מרכז את השלבים לחיבור נתוני **Google Search Console (GSC)** ו-**Google Analytics 4 (GA4)** עבור `al-haasfalt.com`, מבלי לשנות אוטומטית את קובץ `mcp_config.json` שלך ללא אישור.

---

## 1. Google Search Console (GSC)

> **סטטוס נוכחי:** שרת ה-MCP `google-search-console` כבר מוגדר אצלך בסביבת Antigravity (כולל כלים כמו `get_search_analytics`, `compare_performance`, `inspect_url`, `get_sitemaps`).

### איך לוודא שהוא מחובר לנכס `al-haasfalt.com`:
1. הרץ בשיחה בקשה כמו: *"בדוק אילו אתרים מחוברים ב-Google Search Console"* (מפעיל `list_gsc_sites`).
2. אם חסרה הרשאת OAuth, הפעל את כלי ההגדרה `setup_gsc_access` ואשר את חשבון Google שמחזיק בהרשאת בעלים/מלאה לנכס `sc-domain:al-haasfalt.com` (או `https://al-haasfalt.com/`).
3. **שאילתות שימושיות אחרי החיבור:**
   - *"אילו מאמרים ב-al-haasfalt.com מדורגים במיקומים 8–20 (עמוד 2 בגוגל) עם מעל 200 חשיפות ב-90 הימים האחרונים?"*
   - *"אילו עמודים איבדו קליקים בחודש האחרון לעומת החודש הקודם?"*
   - *"בדוק סטטוס אינדוקס של `/services/lectures/` ושל דפי `/ar/`."*

---

## 2. Google Analytics 4 (GA4)

כדי לשלב גם נתוני התנהגות והמרות (שיעור נטישה, זמן שהייה, לחיצות CTA, המרות רכישה) לצד נתוני GSC:

### שלב א׳ — הכנת הרשאות ב-Google Cloud
1. היכנס ל-[Google Cloud Console](https://console.cloud.google.com/) ובחר (או צור) פרויקט עבור `al-haasfalt`.
2. הפעל את ה-API: **Google Analytics Data API** (`analyticsdata.googleapis.com`) ו-**Google Analytics Admin API**.
3. צור **Service Account** (למשל `agy-ga4-readonly`), הורד קובץ מפתח JSON ושמור אותו במיקום מאובטח מחוץ לריפו (למשל `C:\Users\USER\.secrets\ga4-service-account.json` — **לעולם לא בתוך תיקיית הפרויקט ולא ב-Git!**).
4. העתק את כתובת המייל של ה-Service Account, היכנס ל-**Google Analytics 4 → Admin → Property Access Management**, והוסף אותה בהרשאת **Viewer** (קריאה בלבד) על הנכס של `al-haasfalt.com`.
5. שמור את מספר ה-**Property ID** של GA4 (מספר בן 9 ספרות תחת *Property Settings*).

### שלב ב׳ — הוספת שרת ה-MCP ל-`mcp_config.json` (לאחר אישור שלך)
פתח ב-Antigravity את `… → MCP Servers → View raw config` והוסף תחת `mcpServers` (עם הנתיב ומזהה הנכס שלך):

```json
{
  "mcpServers": {
    "google-analytics-4": {
      "command": "npx",
      "args": ["-y", "analytics-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "C:\\Users\\USER\\.secrets\\ga4-service-account.json",
        "GA4_PROPERTY_ID": "YOUR_9_DIGIT_PROPERTY_ID"
      }
    }
  }
}
```

### שלב ג׳ — אימות ושימוש שוטף
1. שמור את `mcp_config.json` ורענן את רשימת שרתי ה-MCP ב-Antigravity.
2. שאל את הסוכן: *"השווה בין 20 מאמרי הבלוג עם הכי הרבה כניסות אורגניות ב-GA4 לבין שיעור ההקלקות על כפתורי ה-CTA, ודרג אילו 5 מאמרים כדאי לשדרג ראשונים."*

---

## אבטחה ופרטיות
- אין לשמור קובצי JSON של Service Account או מפתחות API בתוך `E:\al-haasfalt-visual-life-20261122`.
- תן ל-Service Account הרשאת **Viewer** בלבד (קריאה ללא עריכה).
