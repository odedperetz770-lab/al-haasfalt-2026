/**
 * Questions and answers per service, shown as one collapsed "שאלות ותשובות" bar
 * at the bottom of each service page (ServiceFaqBar, placed by BaseLayout).
 *
 * Rules for every answer: only facts the site already states or that were checked
 * at the source (noted next to the item); point to the page that decides
 * (refund policy, calculator, official site) with a link; never say a person,
 * a team or a lawyer reviews a document — the service is automation and AI.
 */
import { PRICES } from "../config/prices";
import { lectureStatus } from "../config/navigation";
import { REVISION_WINDOW_HOURS } from "../lib/revision-window";
import { SMALL_CLAIMS_CEILING_ILS } from "../lib/small-claims-ceiling";
import { MATCH_ENABLED, dropMatch } from "../lib/match-visibility.ts";

export interface FaqLink { href: string; label: string }
export interface ServiceFaq { q: string; a: string; links?: FaqLink[] }

const REFUND_LINKS: FaqLink[] = [
  { href: "/refund-policy/", label: "מדיניות ההחזרים" },
  { href: "/refund-request/", label: "טופס בקשת החזר" },
];

const PAY: ServiceFaq = {
  q: "איך משלמים?",
  a: "רק באתר, בכרטיס אשראי או ב-PayPal, בתשלום מאובטח. אישור תשלום נשלח למייל לאחר אימות התשלום.",
};
const REFUND: ServiceFaq = {
  q: "אפשר לבטל ולקבל את הכסף בחזרה?",
  a: "כן, לפי מדיניות ההחזרים: בקשת ביטול תוך 14 יום, והזיכוי חוזר לאמצעי התשלום המקורי. כשהמסמך כבר הופק יש כללים מעט שונים, והכול כתוב בדף המדיניות.",
  links: REFUND_LINKS,
};
const WHEN: ServiceFaq = {
  q: "תוך כמה זמן מקבלים?",
  a: "הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל. אחרי התשלום מגיע מייל אישור, והקובץ מגיע למייל כשהוא מוכן.",
};
const REVISION: ServiceFaq = {
  q: "ומה אם משהו לא מדויק, או שהגיע מידע חדש?",
  a: "אם נפלה טעות בפרטים שהזנתם או שצריך להשלים מידע, פנו אלינו דרך דף יצירת הקשר עם מספר ההזמנה.",
  links: [{ href: "/contact/?category=support", label: "תמיכה ופנייה עם מספר הזמנה" }],
};
const HOW_MADE: ServiceFaq = {
  q: "מי כותב את המסמך?",
  a: "אתם. כותבים במילים שלכם מה קרה ומה אתם מבקשים, והמערכת (אוטומציה ובינה מלאכותית) מסדרת: מתקנת שפה, מסדרת לפי סדר הזמנים, ממספרת, מכינה נספחים ומציינת מה חסר. היא לא מוסיפה טענות, סעיפי חוק או בקשות משלה. מקבלים גם Word לעריכה.",
};
const HOW_REPORT: ServiceFaq = {
  q: "מי מכין את הדוח?",
  a: "המערכת: אוטומציה ובינה מלאכותית. היא מוציאה מהחוזה ציטוטים מדויקים ובודקת שכל ציטוט באמת מופיע בו. זה מידע לעזרה עצמית, לא ייעוץ משפטי.",
};
/** Bar Association Law, 1961, section 20 (text fetched from Hebrew Wikisource, 2.10.2026). */
const NOT_LAWYER: ServiceFaq = {
  q: "זה ייעוץ משפטי? יש עורך דין שבודק?",
  a: "לא. אנחנו לא עורכי דין. לפי סעיף 20 לחוק לשכת עורכי הדין, התשכ״א-1961, ייצוג וייעוץ משפטי שמורים לעורכי דין. השירות הוא כלי טכנולוגי לשירות עצמי. במקרה מורכב, או כשיש ספק, כדאי להתייעץ עם עורך דין.",
};
const NOT_FILING: ServiceFaq = {
  q: "אתם מגישים בשמי?",
  a: "לא. המערכת לא מחוברת לבתי המשפט או לרשויות (כמו נט המשפט) ולא מגישה דבר בשמכם. אתם בודקים את המסמך, מחליטים ומגישים בעצמכם. בקובץ יש הסבר לאן ואיך מגישים.",
};

const ceiling = SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL");
/** Services already on the "you write, the system organizes" model (small claims). */
const legalBase = [HOW_MADE, NOT_LAWYER, NOT_FILING, WHEN, REVISION, PAY, REFUND];
/** Legal services not yet moved to that model: the honest description of today's process. */
const HOW_AUTO: ServiceFaq = {
  q: "מי מכין את המסמך?",
  a: "המערכת: אוטומציה ובינה מלאכותית, לפי העובדות והבחירות שהזנתם, עם בדיקות איכות אוטומטיות. אתם קוראים, מתקנים ומחליטים אם להשתמש בו.",
};
const legalBaseAuto = [HOW_AUTO, NOT_LAWYER, NOT_FILING, WHEN, REVISION, PAY, REFUND];

const smallClaim: ServiceFaq[] = [
  {
    q: "איך ואיפה מגישים את כתב התביעה?",
    a: "בנט המשפט (אתר הרשות השופטת) או במזכירות בית משפט לתביעות קטנות. בקובץ מוסבר לאיזה בית משפט מגישים, לפי העיר של הצד השני, ומצורף ספר נספחים ממוספר שמוכן להעלאה.",
    links: [{ href: "https://www.gov.il/he/service/filing_a_small_claim", label: "הגשת תביעה קטנה (gov.il)" }],
  },
  {
    q: "כמה עולה האגרה?",
    a: "האגרה משולמת לבית המשפט, בנפרד מהשירות: 1% מסכום התביעה, ולא פחות מ-50 ₪. אפשר לחשב במחשבון שבעמוד, והסכום המדויק מחושב בנט המשפט.",
    links: [{ href: "/services/small-claim-filing/#sct-title", label: "מחשבון האגרה" }],
  },
  { q: "מה הסכום המקסימלי לתביעה קטנה?", a: `נכון ל-2026, עד ${ceiling} ₪. הסכום מתעדכן כל שנה, ולכן כדאי לוודא באתר הרשות השופטת לפני ההגשה.` },
  { q: "מי יכול להגיש תביעה קטנה?", a: "אדם פרטי. חברה לא יכולה להגיש תביעה קטנה, אבל אפשר לתבוע חברה. הגשת יותר מחמש תביעות בשנה באותו בית משפט עלולה להביא להעברת התביעה לבית משפט שלום (סעיף 60(ב) לחוק בתי המשפט)." },
  ...legalBase,
];

/** Small Claims Regulations (Procedure), 1976, reg. 4 — checked in the site's statute table, 2.10.2026. */
const defense: ServiceFaq[] = [
  {
    q: "תוך כמה זמן צריך להגיש כתב הגנה?",
    a: "המועד להגשת כתב הגנה תלוי בסוג ההליך ובהוראות שנמסרו בכתב התביעה ובהזמנה לדין, ויש לבדוק אותן במדויק. אם לא מגישים בזמן, בית המשפט עלול לתת פסק דין בהיעדר הגנה.",
  },
  {
    q: "איך ואיפה מגישים את כתב ההגנה?",
    a: "בנט המשפט, במזכירות בית המשפט שבו הוגשה התביעה, או בדואר. הכתובת ומספר התיק מופיעים בכתב התביעה שקיבלתם.",
    links: [{ href: "https://www.gov.il/he/service/statement_of_defense_in_small_claims", label: "הגשת כתב הגנה (gov.il)" }],
  },
  ...legalBase,
];

const driver: ServiceFaq[] = [
  {
    q: "איפה מגישים את הבקשה?",
    a: "למי שהוציא את הדוח: דוח משטרה (מצלמה או שוטר) למשטרה, ודוח חניה לרשות המקומית, בדרך כלל באתר שלה. בקובץ כתובה כתובת ההגשה המדויקת לדוח שלכם.",
  },
  {
    q: "עד מתי אפשר להגיש?",
    a: "המועד כתוב על הדוח עצמו, והוא הקובע. במסמך יש תזכורת לפי התאריכים שבדוח. כדאי לא לחכות לרגע האחרון.",
  },
  { q: "יש הבטחה שהדוח יבוטל?", a: "לא. ההחלטה של המשטרה או של הרשות. המסמך מסדר את הטענות בצורה מנומקת, אבל אין הבטחה לתוצאה." },
  ...legalBase,
];

const demand: ServiceFaq[] = [
  {
    q: "איך שולחים את מכתב ההתראה?",
    a: "אתם שולחים אותו בעצמכם: בדואר רשום, במייל או בהודעה, ושומרים אישור משלוח. המכתב כולל את פרטי החוב ומועד אחרון לתשלום.",
  },
  { q: "ואם לא משלמים גם אחרי המכתב?", a: "אפשר להמשיך לתביעה קטנה, אם הסכום עד התקרה.", links: [{ href: "/services/small-claim-filing/", label: "הכנת כתב תביעה קטנה" }] },
  ...legalBase,
];

const employerClaim: ServiceFaq[] = [
  { q: "למי השירות מתאים?", a: "לעובדים ולאנשי שטח בלבד, לא למעסיקים." },
  { q: "מה מקבלים?", a: "את החומר שהעליתם, מסודר: ציר זמן, סכומים שמופיעים במסמכים, סתירות בין מסמכים, מה חסר, ונספחים ממוספרים. את כתב התביעה אתם כותבים בעצמכם על בסיס זה, ומגישים בעצמכם." },
  ...legalBase,
];

const beforeSign: ServiceFaq[] = [
  { q: "מה מקבלים?", a: "השוואה: לכל נושא (שכר, עמלות, רכב, אי-תחרות, הודעה מוקדמת ועוד) מה כתוב בחוזה מילה במילה, מה כתבתם שסוכם, ואיפה יש פער. וגם אילו נושאים לא מופיעים בחוזה בכלל." },
  { q: "תגידו לי אם לחתום?", a: "לא. המערכת לא קובעת אם סעיף טוב או רע ולא ממליצה. היא מראה מה כתוב ואיפה יש פער, וההחלטה שלכם. אם יש ספק, כדאי להתייעץ עם עורך דין." },
  { q: "צריך לשלוח את כל החוזה?", a: "כן, כדי שהבדיקה תהיה מלאה. אפשר להעלות PDF, Word או צילום ברור." },
  HOW_REPORT, NOT_LAWYER, WHEN, PAY, REFUND,
];

const goready: ServiceFaq[] = [
  { q: "מה מעלים?", a: "מסמכים, צילומי מסך והקלטות. המערכת מתמללת הקלטות, מסדרת את החומר ומסמנת סתירות ופרטים שחסר להם תיעוד." },
  ...legalBase,
];

const CV_WHEN: ServiceFaq = {
  q: "תוך כמה זמן מקבלים?",
  a: "העיבוד מתחיל אחרי התשלום והקבצים נשלחים למייל עם השלמת ההפקה.",
};
const cv: ServiceFaq[] = [
  { q: "כמה זה עולה?", a: `מסלול רגיל או התאמה למשרה — ${PRICES.cv_polish} ₪ כולל מע״מ, מסלול בכירים — ${PRICES.cv_executive} ₪ כולל מע״מ.` },
  { q: "ממציאים לי ניסיון או מספרים?", a: "לא. רק מה שכתבתם. מה שחסר, המערכת שואלת ולא משלימה בעצמה." },
  { q: "מי כותב את קורות החיים?", a: "המערכת: אוטומציה ובינה מלאכותית, עם בדיקות איכות אוטומטיות, למשל שאין במסמך נתון שלא הופיע אצלכם." },
  { q: "באיזה פורמט מקבלים?", a: "PDF ו-Word לעריכה. בהתאמה למשרה מקבלים גם גרסת ATS לאתרי משרות." },
  CV_WHEN, REVISION, PAY, REFUND,
];

const timing: ServiceFaq[] = [
  { q: "מה מקבלים?", a: "דוח אישי: השוואת אפשרויות, המלצה מנומקת ותוכנית פעולה ל-14 יום ונספח פרשני לפי נתוני הלידה." },
  { q: "תוך כמה זמן מקבלים?", a: "הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל (הדוח נפתח לצפייה ונשלח למייל עם השלמת ההפקה)." },
  { q: "על מה זה מבוסס?", a: "ניתוח מובנה של הנתונים שהוזנו בשאלון, עם נספח פרשני לפי נתוני הלידה. זהו כלי עזר למחשבה ותכנון, לא תחזית ולא ייעוץ פיננסי, רפואי או משפטי." },
  PAY, REFUND,
];

/** Consumer Protection Law, ss. 14ג–14ה — same wording as the deal-cancellation submission guide (submission-guides.ts). */
const dealCancel: ServiceFaq[] = [
  {
    q: "עד מתי אפשר לבטל עסקה?",
    a: "בעסקת מכר מרחוק (אינטרנט, טלפון, קטלוג): מוצר — עד 14 יום מיום שקיבלתם את המוצר או את המסמך עם פרטי העסקה, המאוחר מביניהם; שירות — תוך 14 יום מיום העסקה או מיום קבלת המסמך, המאוחר (סעיף 14ג(ג) לחוק הגנת הצרכן). יש עסקאות שהזכות לא חלה עליהן, למשל מזון ומוצרים פסידים, ומוצרים שיוצרו במיוחד בשבילכם.",
    links: [{ href: "/tools/deadlines/", label: "מחשבון המועדים" }],
  },
  {
    q: "איך שולחים את הודעת הביטול?",
    a: "אתם שולחים אותה בעצמכם לעסק, בכתב ובדרך שאפשר להוכיח: מייל לכתובת השירות של העסק או דואר רשום. שומרים את המייל או את קבלת הדואר הרשום.",
  },
  {
    q: "תוך כמה זמן העסק צריך להחזיר את הכסף?",
    a: "תוך 14 יום מקבלת הודעת הביטול. כשאין פגם במוצר, העסק רשאי לגבות דמי ביטול של עד 5% מהמחיר או 100 ₪, הנמוך מביניהם (סעיף 14ה).",
  },
  { q: "מה כדאי לצרף?", a: "קבלות, חוזה, צילומים והתכתבויות. כל קובץ הופך לנספח ממוספר. עד 25MB לקובץ ועד 12 קבצים. לא חובה, אבל מחזק את המכתב." },
  { q: "ואם הכסף לא הוחזר?", a: "אפשר להמשיך לתביעה קטנה, אם הסכום עד התקרה.", links: [{ href: "/services/small-claim-filing/", label: "הכנת כתב תביעה קטנה" }] },
  ...legalBase,
];

const worsened: ServiceFaq[] = [
  { q: "על מה השירות?", a: "שינוי בתנאי העבודה בלי הסכמה, למשל הורדת שכר, ביטול רכב, שינוי שעות או תפקיד. מתארים מה השתנה ומתי, ומקבלים מכתב דרישה מסודר למעסיק." },
  {
    q: "איך שולחים את המכתב?",
    a: "אתם שולחים אותו בעצמכם למעסיק: בדואר רשום, במייל או בהודעה, ושומרים אישור משלוח. במכתב יש מועד למענה שבחרתם (7, 14 או 30 ימים).",
  },
  { q: "מה כדאי לצרף?", a: "קבלות, חוזה, צילומים והתכתבויות. כל קובץ הופך לנספח ממוספר. עד 25MB לקובץ ועד 12 קבצים. לא חובה, אבל מחזק את המכתב." },
  { q: "ואם המעסיק לא עונה עד המועד?", a: "אפשר להמשיך לסידור החומר לתביעה נגד המעסיק.", links: [{ href: "/services/employer-claim/", label: "תביעה נגד המעסיק" }] },
  ...legalBase,
];

const screening: ServiceFaq[] = [
  {
    q: "מה מקבלים?",
    a: "קישור הקלטה לכל מועמד, שנשלח אליו במייל מיד אחרי התשלום; שאלות ממאגר שטח לדקת וידאו לפחות; סיכום תוכן מכל הקלטה; ודוח השוואתי מנומק בין המועמדים, עם שאלות עומק לראיון הסופי.",
  },
  { q: "כמה מועמדים ומה המחיר?", a: `1 עד 3 מועמדים סופיים, ${PRICES.candidate_screening} ₪ כולל מע״מ למועמד. לכל מועמד חובה שם, נייד, מייל וקורות חיים (PDF או DOCX, עד 5MB).` },
  { q: "איך המועמד מקליט?", a: "המועמד מקבל קישור למייל ומקליט מהמחשב. המצלמה נפתחת בדפדפן, והמערכת מגרילה שאלות ממאגר שטח — ההגרלה שונה לכל מועמד. אין SMS אוטומטי." },
  { q: "מתי מקבלים את הדוח?", a: "כשכל המועמדים סיימו להקליט, הדוח נשלח אליכם אוטומטית במייל." },
  { q: "יש ניתוח שפת גוף או מיקרו-הבעות?", a: "לא. הסיכום מבוסס על תוכן התשובות בלבד." },
  { q: "מי מחליט אם לגייס?", a: "אתם. הדוח הוא חוות דעת נוספת על המועמדים, וההחלטה נשארת שלכם." },
  PAY, REFUND,
];

const MATCH_PRIVACY: ServiceFaq = {
  q: "אילו נתונים לא משמשים להתאמה?",
  a: "גיל, מגדר וכל נתון דמוגרפי אחר לא נאספים ולא משמשים להתאמה. שמות וטלפונים לא מוצגים באתר.",
};
const MATCH_PORTAL = [{ href: "/match/portal/", label: "לוח MATCH האישי" }];

const matchCandidate: ServiceFaq[] = [
  { q: "כמה זה עולה?", a: "ההצטרפות למאגר חינם בתקופת ההשקה, בלי עמלת תיווך מהשכר." },
  { q: "מי רואה את השם שלי?", a: "מעסיקים רואים ניסיון, ענף והישגים — בלי השם שלכם ובלי המעסיק הנוכחי, עד שתאשרו. הטלפון לא מוצג באתר." },
  { q: "זה לוח דרושים?", a: "לא. זה מאגר. כשיש חפיפה באזור ובענף, המערכת פונה קודם למעסיק. אין הבטחת זמן להתאמה." },
  { q: "איך יורדים מהמאגר?", a: "כשנסגרה עסקה, מעדכנים בלוח MATCH האישי ויורדים מהמאגר.", links: MATCH_PORTAL },
  MATCH_PRIVACY,
];

const matchEmployer: ServiceFaq[] = [
  {
    q: "כמה זה עולה?",
    a: "פרסום המשרה וזימון מועמדים לראיון — חינם בתקופת ההשקה.",
  },
  { q: "שם החברה יוצג?", a: "לא חייב. מסמנים «שם החברה חסוי», והשם לא מוצג בפיד הציבורי. איש הקשר והטלפון לא מוצגים בפיד." },
  { q: "איך נוצר חיבור לסוכן?", a: "כשיש חפיפה באזור ובענף, MATCH מחבר — קודם אליכם. שמות נחשפים רק באישור הדדי." },
  {
    q: "ומה אחרי שגייסתי?",
    a: "מעדכנים כדי שהמשרה תרד. אפשר גם לבנות חוזה עבודה לסוכן, כך שתנאי הרכב, האש״ל והעמלות שסימנתם יופיעו בחוזה.",
    links: [{ href: "/services/contract-construction/", label: "בניית חוזה עבודה" }],
  },
  MATCH_PRIVACY,
];

const matchHub: ServiceFaq[] = [
  { q: "איך זה עובד?", a: "שני מסלולים נפרדים: סוכן שטח פותח פרופיל דיסקרטי, ומעסיק מפרסם משרה. כשיש חפיפה באזור ובענף נשלחת הודעה, ושמות נחשפים רק באישור הדדי." },
  { q: "כמה זה עולה?", a: "בתקופת ההשקה: ההצטרפות לסוכנים חינם, ופרסום משרה למעסיקים חינם." },
  { q: "זה לוח דרושים?", a: "לא. אין לוח דרושים פתוח ואין שליחת קורות חיים לכל המדינה. אין הבטחת זמן להתאמה." },
  MATCH_PRIVACY,
];

const database: ServiceFaq[] = [
  { q: "מה מקבלים?", a: "לקטגוריה שבחרתם, בטריטוריה שנבחרה, ל-30 יום: שם עסק, עיר, כתובת, טלפון, אתר אינטרנט וניווט Waze." },
  { q: "כמה זה עולה?", a: `${PRICES.database_access} ₪ כולל מע״מ לקטגוריה, בטריטוריה אחת, בכרטיס אשראי או PayPal. הגישה נפתחת לאחר אימות התשלום, ואישור תשלום נשלח למייל. לכמה קטגוריות או טריטוריות — רוכשים כל אחת בנפרד.` },
  { q: "אפשר לראות לפני שקונים?", a: "כן. 3 העסקים הראשונים בכל קטגוריה ואזור מוצגים לדוגמה עם שם העסק, עיר וכתובת לפני הרכישה; מספרי הטלפון המאומתים נפתחים עם רכישת הגישה." },
  { q: "אפשר לייצא לאקסל?", a: "לא. אין ייצוא לאקסל, אין CSV ואין העתקה. המאגר לצפייה מתוך האתר בלבד." },
  { q: "כל העסקים בישראל נמצאים במאגר?", a: "לא. אין הבטחה שכל עסק נמצא כאן, ולא לכל עסק שמור טלפון." },
  { q: "יש לי חנות או נקודת מכירה. אפשר להצטרף?", a: "כן. צירוף העסק למפת הסוכנים בחינם." },
  {
    q: "אפשר לבטל?",
    a: "כן. רכישת גישה למאגר העסקים פותחת קטגוריה אחת בטריטוריה אחת ל-30 יום. בביטול הזיכוי יחסי לתקופה שלא נוצלה, או החזר מלא תוך 14 יום אם המאגר לא נפתח לשימוש מהותי.",
    links: REFUND_LINKS,
  },
];



const calculator: ServiceFaq[] = [
  { q: "כמה זה עולה?", a: "חינם. אין תשלום." },
  { q: "מה המחשבון מחשב?", a: "אומדן נטו לפי שכר בסיס, עמלות, הסדר הרכב ושווי השימוש ברכב." },
  { q: "איך מחושב שווי השימוש ברכב?", a: "לפי אומדן נפוץ בישראל: כ-2.48% משווי הרכב כחדש, בכל חודש." },
  {
    q: "התוצאה מדויקת?",
    a: "זה אומדן בלבד. הוא לא מחליף תלוש, רואה חשבון או בדיקת חוזה, ואינו ייעוץ מס.",
    links: [{ href: "/services/before-you-sign/", label: "בדיקת חוזה לפני חתימה" }],
  },
  {
    q: "למה הנטו יוצא נמוך ממה שציפיתי כשיש רכב צמוד?",
    a: "כי שווי השימוש ברכב מתווסף לשכר לצורך מס. משלמים מס על סכום גבוה יותר, אף שלא מקבלים אותו ביד. המחשבון מראה כמה זה מוריד מהנטו.",
  },
  {
    q: "מה ההבדל בין עמלה קבועה לעמלה מדורגת?",
    a: "בעמלה קבועה מקבלים אותו אחוז על כל שקל של מחזור. בעמלה מדורגת האחוז עולה כשעוברים יעד. כדאי לבדוק במחשבון חודש רגיל וחודש שבו עוברים את היעד, ולראות את ההבדל.",
  },
];

/** Path (without trailing slash) → questions. Pages not listed show no bar. */
export const SERVICE_FAQ: Record<string, ServiceFaq[]> = {
  "/services/small-claim-filing": smallClaim,
  "/services/statement-of-defense": defense,
  "/services/driver-shield": driver,
  "/services/demand-letters": demand,
  "/services/deposit-recovery": demand,
  "/services/employer-claim": employerClaim,
  "/services/before-you-sign": beforeSign,
  "/services/goready": goready,
  "/goready": goready,
  "/services/contract-construction": [HOW_AUTO, NOT_LAWYER, WHEN, REVISION, PAY, REFUND],
  "/services/cv-polish": cv,
  "/services/cv": cv,
  "/services/cv-custom": cv,
  "/services/executive-resume": cv,
  "/services/right-timing": timing,
  "/services/deal-cancellation": dealCancel,
  "/services/worsened-terms": worsened,
  "/services/candidate-screening": screening,
  "/services/match": matchHub,
  "/services/match-candidate": matchCandidate,
  "/services/match-employer": matchEmployer,
  "/database": database,
  "/services/field-agent-calculator": calculator,
  "/services/consumer/spam": demand,
  "/services/consumer/technician": demand,
  "/services/lectures":
    lectureStatus === "soon"
      ? [
          {
            q: "מתי ההרצאה תהיה זמינה?",
            a: "ההרצאה בשלבי סיום. השאירו פרטים בטופס שבעמוד, ונעדכן ברגע שאפשר יהיה להזמין.",
          },
          {
            q: "האם ההרצאה מותאמת לענף שלנו?",
            a: "כן. הדוגמאות והדגשים מותאמים מראש לענף ולאתגרי החברה, יחד עם מנהל המכירות או משאבי אנוש.",
          },
        ]
      : [
          {
            q: "למי מתאימה ההרצאה על מכירות שטח?",
            a: "לסוכני מכירות שטח ולמנהלים שלהם, יחד באותו חדר. ההרצאה עוסקת במכירות שטח בלבד.",
          },
          {
            q: "איך מזמינים הרצאה לחברה?",
            a: "משאירים פרטים בטופס שבעמוד וחוזרים אליכם לקביעת מועד. ההרצאה מתקיימת אצלכם בחברה.",
            links: [{ href: "/contact/", label: "יצירת קשר" }],
          },
          {
            q: "היכן מתקיימת ההרצאה ומה נדרש מצד החברה?",
            a: "עודד פרץ מגיע למשרדי החברה או לכנס הצוות בכל רחבי הארץ. נדרש חדר ישיבות או אולם עם מקרן ומיקרופון, לפי גודל הקבוצה.",
          },
        ],
  "/documents": [
    {
      q: "אילו מסמכים אפשר להפיק ב'כל מסמך ומסמך'?",
      a: "הסכמים, מכתבים רשמיים, הגהה לטקסטים קיימים ומאמרים לעסקים — כולם בשירות עצמי עם תצוגה מקדימה לפני תשלום.",
    },
    WHEN,
    PAY,
    REFUND,
  ],
};

export interface FaqCategory { title: string; services: { label: string; href: string; key: string }[] }

/** /faq/ groups: one bar per service, under its topic. `key` is the SERVICE_FAQ path. */
export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    title: "תביעות וכתבי טענות",
    services: [
      { label: "תביעה קטנה – טיוטת כתב תביעה", href: "/services/small-claim-filing/", key: "/services/small-claim-filing" },
      { label: "כתב הגנה בתביעה קטנה", href: "/services/statement-of-defense/", key: "/services/statement-of-defense" },
      { label: "זכויות סוכן שטח – תביעה נגד מעסיק", href: "/services/employer-claim/", key: "/services/employer-claim" },
      { label: "מגיעים מוכנים – הכנה לדיון", href: "/goready/", key: "/services/goready" },
    ],
  },
  {
    title: "מכתבי דרישה",
    services: [
      { label: "מכתבי התראה מסחריים", href: "/documents/letters/demand/", key: "/services/demand-letters" },
      { label: "השבת פיקדון", href: "/services/deposit-recovery/", key: "/services/deposit-recovery" },
      { label: "ביטול עסקה", href: "/services/deal-cancellation/", key: "/services/deal-cancellation" },
      { label: "הרעת תנאים", href: "/services/worsened-terms/", key: "/services/worsened-terms" },
    ],
  },
  {
    title: "חוזי עבודה",
    services: [
      { label: "בדיקת חוזה עבודה לפני חתימה", href: "/services/before-you-sign/", key: "/services/before-you-sign" },
      { label: "בניית חוזה עבודה לסוכן שטח", href: "/services/contract-construction/", key: "/services/contract-construction" },
    ],
  },
  {
    title: "דוחות תנועה וחניה",
    services: [{ label: "מגן נהג וערעורים", href: "/services/driver-shield/", key: "/services/driver-shield" }],
  },
  {
    title: "קורות חיים וקריירה",
    services: [
      { label: "קורות חיים שמתאימים למשרה", href: "/services/cv/", key: "/services/cv" },
      { label: "מחשבון שכר לסוכן שטח", href: "/services/field-agent-calculator/", key: "/services/field-agent-calculator" },
      { label: "הזמן הנכון", href: "/services/right-timing/", key: "/services/right-timing" },
    ],
  },
  {
    title: MATCH_ENABLED ? "MATCH ומאגר B2B" : "מאגר B2B",
    services: [
      { label: "MATCH – איך זה עובד", href: "/services/match/", key: "/services/match" },
      { label: "MATCH לסוכן שטח", href: "/services/match-candidate/", key: "/services/match-candidate" },
      { label: "MATCH למעסיק", href: "/services/match-employer/", key: "/services/match-employer" },
      { label: "מאגר לקוחות B2B", href: "/database/", key: "/database" },
    ],
  },
  {
    title: "שירותים למעסיקים",
    services: [
    ],
  },
];

export function faqForPath(pathname: string): ServiceFaq[] | null {
  return SERVICE_FAQ[pathname.replace(/\/+$/, "") || "/"] ?? null;
}

// MATCH hidden until relaunch (src/lib/match-visibility.ts).
for (const cat of FAQ_CATEGORIES) dropMatch(cat.services, (s) => [s.href, s.label]);
