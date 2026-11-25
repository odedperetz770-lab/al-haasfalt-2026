/**
 * Public Israeli guidance for rewriting field-sales CVs.
 * Ping URLs only — we do not scrape Campus IL or CBS into D1.
 * MOD page fetched 2026-09-10; Campus IL catalog URL is ping-only (405 from some clients).
 */

export const CAMPUS_IL_CV_COURSE =
  "https://campus.gov.il/course/taasuka-gov-career-cvbuilding101-he/";

/** Open edX course shell (שירות התעסוקה / קמפוס IL). Support page, not a scrape of the modules. */
export const CAMPUS_IL_CV_COURSE_OPENEDX =
  "https://courses.campus.gov.il/courses/course-v1:Taasuka+GOV_Career_CVBuilding101_HE+2022_1/c753a399b4dd427293412c4099b02abb/";

export const CBS_OCCUPATION_CLASSIFICATION =
  "https://www.cbs.gov.il/he/publications/Pages/2015/%D7%94%D7%A1%D7%99%D7%95%D7%95%D7%92-%D7%94%D7%90%D7%97%D7%99%D7%93-%D7%A9%D7%9C-%D7%9E%D7%A9%D7%9C%D7%97%D7%99-%D7%94%D7%99%D7%93-2011.aspx";

export const MOD_CV_WRITING =
  "https://www.hachvana.mod.gov.il/ConsultationAndDirection/Employment/Pages/cv-writing.aspx";

/** Injected into Gemini + listed on /services/cv-polish. */
export const CV_WRITING_BRIEF = `כתיבת קו״ח מקצועיים (מקורות ציבוריים — לא המצאת הישגים):
- קמפוס IL / שירות התעסוקה: קו״ח הוא תעודת זהות תעסוקתית שמותאמת למשרה. המסמך עובר סינון אצל המעסיק לפני ראיון. אין להעתיק תבנית קו״ח אקדמית (מינויים, פרסומים, ועדות) לסוכן שטח.
- הכוונה לחיילים משוחררים (hachvana.mod.gov.il, נבדק): מטרת המסמך — לתפוס את תשומת המעסיק. עברית RTL, יישור לימין, גופן אחיד, מרווחים זהים, איות ופיסוק, פרטי קשר מדויקים.
- סדר מקובל לפי אותו מדריך: פרטים אישיים → תמצית קצרה → השכלה → ניסיון תעסוקתי → ניסיון לא פורמלי (שירות לאומי/התנדבות) → קורסים/סדנאות → פירוט שירות צבאי → יישומי מחשב → שפות → תחביבים רק אם הופיעו בקלט.
- לפני הגשה למשרה: ללמוד את דרישות התפקיד והארגון מהמודעה שהלקוח סיפק, ולהבליט כישורים שכבר כתובים אצלו — לא להוסיף ארגון או תפקיד שלא הועלה.
- שירות צבאי/לאומי/הדרכה בתנועת נוער: ניסיון רק אם מופיע בקלט. מותר לתרגם תפקיד צבאי לכישורי אזרחות (לחץ, ממשקים, סדר) בלי להמציא יחידה או דרגה.
- הלמ״ס, הסיווג האחיד של משלחי היד 2011 (מבוסס ISCO-08): 3322 סוכני מכירות במסחר כללי; 2433/2434 סוכן מכירות טכני / מוצרי ICT אם זה כתוב בטקסט; מנהל מכירות — סדר מנהלים, לא 3322. אל תמציא קוד סיווג שלא מתאים לניסיון שהועלה.
- מילות מפתח ATS: רק מונחים שכבר מופיעים בטקסט או בטופס (טריטוריה, פתיחת נקודות, יעד, CRM/פריוריטי, רישיון נהיגה). אין O*NET ואין ESCO.
- STAR רק כשהמספר/התוצאה כתובים אצל הלקוח. עמוד אחד עדיף אם הניסיון מאפשר — אל תקצר עובדות כדי «לייפות».`;
