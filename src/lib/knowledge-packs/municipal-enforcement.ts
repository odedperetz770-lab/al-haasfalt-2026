/**
 * Municipal / urban-enforcement checklist for Driver Shield.
 * Named public statutes only. Not a scrape of 257 city bylaws.
 * The Knesset PDF linked by Oded is environmental inspector powers (2008),
 * not a parking-ticket code — that distinction must stay in the prompt.
 */

export const KNESSET_INSPECTORS_PDF =
  "https://fs.knesset.gov.il/17/law/17_lsr_300698.pdf";

export const TAU_ISRAELI_LAW_DATABASES = "https://lawlib.tau.ac.il/israeli_databases";

export const WIKISOURCE_MUNICIPALITIES_ORDINANCE =
  "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%A2%D7%99%D7%A8%D7%99%D7%95%D7%AA";

export const WIKISOURCE_TRAFFIC_ORDINANCE =
  "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94";

export const KOL_ZCHUT_TRAFFIC_FINE_APPEAL =
  "https://www.kolzchut.org.il/he/%D7%A2%D7%A8%D7%A2%D7%95%D7%A8_%D7%A2%D7%9C_%D7%93%D7%95%D7%97_%D7%AA%D7%A0%D7%95%D7%A2%D7%94_%D7%9C%D7%AA%D7%A9%D7%9C%D7%95%D7%9D_%D7%A7%D7%A0%D7%A1";

/** Knesset Book of Laws: Administrative Traffic Offenses Law, 2024. */
export const KNESSET_ADMIN_TRAFFIC_OFFENSES_PDF =
  "https://fs.knesset.gov.il/25/law/25_lsr_4765655.pdf";

export const DATA_GOV_BYLAWS =
  "https://data.gov.il/api/3/action/package_search?q=%D7%97%D7%95%D7%A7%D7%99%20%D7%A2%D7%96%D7%A8";

/** Injected into Gemini + shown as LED ping targets. */
export const MUNICIPAL_ENFORCEMENT_BRIEF = `מסלול אכיפה עירונית (נפרד ממשטרת ישראל):
- ה-PDF של הכנסת (17_lsr_300698) הוא חוק הרשויות המקומיות (אכיפה סביבתית – סמכויות פקחים), התשס"ח-2008: הסמכת פקחים לחיקוקי סביבה. זה לא חוק עזר לחניה ואין בו סעיפי אדום-לבן.
- חניה / פריקה / העמדת רכב ברשות: חוק עזר של אותה רשות (בדרך כלל «העמדת רכב וחנייתו»), מכוח פקודת העיריות (סמכות מועצה להתקין חוקי עזר) ופקודת התעבורה. אל תמציא מספר סעיף של חוק עזר לעיר שלא הועלה.
- דוח חניה עירוני: השגה לרשות המנפיקה (פורטל העירייה שעל הדוח). בית הדין לתעבורה אינו מוסמך לדוחות חניה עירוניים (חוק הפרות תעבורה מינהליות, תשפ״ד-2024). אם ההשגה נדחתה — בקשה להישפט מול הרשות, לא מפנ״א ולא בית הדין.
- דוח עירוני שאינו חניה (למשל נת״צ / דו-גלגלי חשמלי, אם מצוין על הדוח השגה/ערר): לפי חוק הפרות תעבורה מינהליות אפשר להגיש ערר לבית הדין לתעבורה אם המסלול מצוין על הדוח. אל תערבב עם חניה.
- רשות שדות התעופה: גוף נפרד. חניה ברש״ת — לפי החוק וההוראות שעל הדוח ייתכן ערר לבית הדין, בניגוד לחניה עירונית.
- נקודות רישוי: בדרך כלל בדוח עירוני של חניה אין ניקוד; אל תחיל רפי 12/24/36 אלא אם הדוח עצמו נוקב נקודות.
- ספריית המשפט באונ׳ ת״א (lawlib) היא מדריך למאגרי חקיקה — לא מנוי נבו ולא טקסט שנסרק לכאן.
- חיפוש גוגל אינו מקור. חבר רק URL ציבורי רשמי מאומת (כנסת / ויקיטקסט / data.gov.il / gov.il).`;
