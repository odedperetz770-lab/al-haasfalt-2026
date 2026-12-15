/**
 * Official Israel Police / gov.il channels. Three different procedures —
 * do not mix a parking ticket, a crash report, and a criminal complaint.
 * Kol Zchut pages fetched 2026-09-10 (gov.il HTML is often 403 from this environment).
 */

export const GOV_POLICE_COMPLAINT_REQUEST =
  "https://www.gov.il/he/service/request-file-complaint-online-during-emergency";

export const KOL_ZCHUT_POLICE_COMPLAINT =
  "https://www.kolzchut.org.il/he/%D7%91%D7%A7%D7%A9%D7%94_%D7%9C%D7%94%D7%92%D7%A9%D7%AA_%D7%AA%D7%9C%D7%95%D7%A0%D7%94_%D7%91%D7%9E%D7%A9%D7%98%D7%A8%D7%94_%D7%93%D7%A8%D7%9A_%D7%94%D7%90%D7%99%D7%A0%D7%98%D7%A8%D7%A0%D7%98";

export const GOV_TRAFFIC_ACCIDENT_NOTICE =
  "https://www.gov.il/he/service/traffic-accident-notice";

export const GOV_TRAFFIC_TICKET_APPEAL =
  "https://www.gov.il/he/service/appeal_traffic_report";

/** Injected into GoReady / Driver Shield. Not a police API — named procedures only. */
export const POLICE_CHANNELS_BRIEF = `ערוצי משטרת ישראל ורשויות האכיפה (gov.il / ספר החוקים) — שלושה מסלולים נפרדים. המועדים והכותרת שעל הדוח גוברים על הסיכום הזה.
- בקשה להגשת תלונה באינטרנט: הזדהות במערכת ההזדהות הלאומית. הטופס אינו תלונה רשמית עד שחוקר משלים את התהליך; הפנייה מועברת לתחנה לפי מקום העבירה; ייתכן SMS על פתיחת חקירה וזימון. חירום / שוטר במקום: מוקד 100, לא הטופס. אין הגשה אנונימית. תלונת שווא היא עבירה. הטופס בעברית וערבית; תקיעת הזדהות: מוקד משטרה 03-5677177 או מענה ממשלתי 1299.
- הטופס אינו לדיווח תאונת דרכים. תאונה קלה: gov.il/service/traffic-accident-notice — אישור משטרתי למייל, לביטוח / קופ״ח / ביטוח לאומי כתאונת עבודה כשזה מתאים. מקרים חמורים / נפגעים: 100 או תחנה.
- דוח קנס — למי מגישים (חוק הפרות תעבורה מינהליות, תשפ״ד-2024; מדריך gov.il/service/appeal_traffic_report):
  1) השגה לגורם שנתן את הדוח. משטרה → מפנ״א (gov.il/service/appeal_traffic_report, מוקד *9666). רשות מקומית → פורטל הרשות שעל הדוח. רשות שדות התעופה → אתר רש״ת.
  2) ערר לבית דין לתעבורה (משרד המשפטים, הליך מקוון, מוקד *2317) — רק אם מצוין על הדוח אפשרות ערר. זה אינו נט-המשפט ואינו בית המשפט לתעבורה הישן.
  3) דוח חניה עירוני: אין ערר לבית הדין לתעבורה. אחרי דחיית השגה — בקשה להישפט מול הרשות המנפיקה.
  4) חניה ברשות שדות התעופה: בהתאם להנחיות שעל הדוח ולתקנות רש״ת, הערעור/ערר מוגש לפי הערוץ המפורט בדוח (בשונה מחניה עירונית).
- אל תמלא טופס משטרה/עירייה בשם הלקוח ואל תמציא מספר תיק. ציין איזה מסלול מתאים לפי החומר שהועלה, ומה חסר (צילום, פרטי מעורבים, מסמך רפואי).`;
