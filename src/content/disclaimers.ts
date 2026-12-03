/**
 * Every disclaimer / notice wording of the X4 legal locks, in ONE place for Oded to edit.
 * Change a sentence here and it changes everywhere (service pages, Word/PDF footers, forms).
 * Approved by Oded 03.12.2026 (change only with his approval).
 */

/** Lock 1: shown first in the notice before every service. */
export const SERVICE_START_NOTICE = "הפורטל 'על האספלט' מספק מערכת טכנולוגית לניתוח מסמכים ואוטומציה של טפסים. המערכת אינה מספקת ייעוץ משפטי, ואינה מחליפה ייעוץ מקצועי על ידי עורך דין.";

/** Arabic version of Lock 1 for /ar/ service pages. */
export const SERVICE_START_NOTICE_AR = "بوابة «على الأسفلت» توفر نظامًا تقنيًا لتحليل المستندات وأتمتة النماذج. لا يقدم النظام استشارة قانونية، ولا يغني عن الاستشارة المهنية لدى محامٍ.";

/** Lock 2: fixed line in the footer of every delivered legal Word / PDF file. */
export const FILE_FOOTER_NOTICE =
  "מסמך זה הופק כטיוטה לעיון ולשימוש עצמי בלבד באמצעות כלי עזר טכנולוגי (Self-Help) על בסיס הנתונים שהזין המשתמש. המסמך אינו מהווה ייעוץ משפטי, חוות דעת משפטית או תחליף לייצוג בידי עורך דין.";

/** Cancellation notice for generated documents. 14ג(ד)(3) = "מידע כהגדרתו בחוק המחשבים"; (4) is goods made to order (was cited before 2026-11-05). Matches /refund-policy/. */
export const DIGITAL_PRODUCT_CANCELLATION_NOTICE =
  "מסמך דיגיטלי שמופק עבורכם הוא מידע כהגדרתו בחוק המחשבים, ולכן זכות הביטול הכללית בעסקת מכר מרחוק אינה חלה עליו (סעיף 14ג(ד)(3) לחוק הגנת הצרכן). עם זאת, לפי מדיניות הביטולים של האתר אפשר לבקש החזר מלא בתוך 14 יום מהרכישה.";

/** AI processing disclosure under Amendment 13 to the Protection of Privacy Law. */
export const AI_PRIVACY_DISCLOSURE =
  "הטקסט שהזנתם והקבצים שצירפתם נשלחים לשירות בינה מלאכותית חיצוני (API) רק לצורך הפקת המסמך. אנחנו לא משתמשים במידע הזה לאימון מודלים, ולפי הצהרות הספקים שאנחנו עובדים איתם, הם לא עושים זאת במסלול השימוש שלנו. המחיקה אצלנו נעשית באופן תקופתי ובהיקף מוגבל, בלי מועד מובטח. חלק מהמידע לא נמחק אוטומטית, ועותקים עשויים להישאר לזמן מוגבל אצל ספקי התשתית. הפירוט במדיניות הפרטיות, סעיף 6.";

/** Immutable legal shield footer rendered across all pages of generated documents (Legal Tech Masterpiece). */
export const LEGAL_SHIELD_FOOTER_NOTICE =
  "הבהרה משפטית: מסמך זה הופק באופן אוטומטי על ידי המשתמש באמצעות כלי עזר טכנולוגי לעריכה ולמילוי עצמי (Self-Help) באתר 'על האספלט'. המסמך מתבסס אך ורק על העובדות, הנתונים והגרסה שהזין המשתמש. הפלטפורמה אינה משרד עורכי דין, אינה מפעילה שיקול דעת משפטי ואינה מעניקה ייעוץ, חוות דעת, אבחון סיכויי תביעה או ייצוג משפטי. האחריות המלאה לבדיקת תוכן המסמך, דיוקו, התאמתו המשפטית והגשתו לרשויות או לבית המשפט חלה על המשתמש בלבד.";

/** Oded's approved wording for the Self-Help checkbox (Legal-Tech Shield & Section 20 Bar Association Law). */
export const SELF_HELP_ACK_TEXT =
  "ידוע לי כי הטיוטה מופקת באופן אוטומטי באמצעות מערכת טכנולוגית לשימוש עצמי (Self-Help) על בסיס העובדות שהזנתי בלבד, ועלולה לכלול אי-דיוקים. המערכת אינה מעניקה ייעוץ משפטי או הערכת סיכויים, והאחריות המלאה לאימות העובדות, המועדים והתאמת המסמך חלה עליי בלבד.";

/** Title of the small-claims representation notice (the text itself is the verified fact small-claims-representation-s63). */
export const REPRESENTATION_NOTICE_TITLE = "ייצוג בתביעות קטנות";

/** Venue basis choice in the small claim form. Rendered only once the fact small-claims-venue-rule is verified. */
export const VENUE_BASIS_COPY = {
  label: "על מה מבוססת בחירת בית המשפט?",
  placeholder: "בחרו (לא חובה)",
  options: {
    defendant: "מקום המגורים או העסק של הנתבע",
    event: "המקום שבו קרה האירוע",
    property: "מקום הנכס",
  },
  claimLine: "הסמכות המקומית",
} as const;

/** Driver shield, "move the report to another driver". The route stays hidden while DRIVER_TRANSFER_LIVE is false. */
export const DRIVER_TRANSFER_COPY = {
  label: "הסבת דוח לנהג אחר (בעלי ציים ומעסיקים)",
  subject: "בקשה לביטול הודעת תשלום קנס והסבתה לנוהג ברכב",
  driverName: "שם הנוהג ברכב בעת העבירה",
  driverId: "ת״ז של הנוהג",
  driverAddress: "מען הנוהג",
  guideLine: "בהסבת דוח לנהג אחר: מצרפים את פרטי הנוהג (שם, ת״ז ומען) וצילום של הדוח, ומגישים את הבקשה בתוך המועד שבחוק.",
  /** Letter line; {name} {id} {address} are filled from the customer's form. */
  letterLine: "הבקשה: לבטל את הודעת תשלום הקנס שנשלחה אליי כבעל/ת הרכב, מאחר שבעת ביצוע העבירה נהג ברכב (או החזיק בו) {name}, ת״ז {id}, מען {address}.",
  /** Filing-guide line before the verified deadline fact text (the letter itself carries no deadline). */
  deadlinePrefix: "המועד להגשת בקשה כזו:",
} as const;
