/**
 * Small-claims filing & defense — for the two new services built on the
 * GoReady infrastructure. All facts verified live via WebFetch against the
 * primary regulation text (Wikisource) and gov.il/court.gov.il on
 * 2026-09-11 before wiring — no secondary blog/law-firm summaries cited
 * for the operative rules themselves.
 */

export const WIKISOURCE_SMALL_CLAIMS_PROCEDURE_REGULATIONS =
  "https://he.wikisource.org/wiki/%D7%AA%D7%A7%D7%A0%D7%95%D7%AA_%D7%A9%D7%99%D7%A4%D7%95%D7%98_%D7%91%D7%AA%D7%91%D7%99%D7%A2%D7%95%D7%AA_%D7%A7%D7%98%D7%A0%D7%95%D7%AA_(%D7%A1%D7%93%D7%A8%D7%99_%D7%93%D7%99%D7%9F)";

export const NET_HAMISHPAT_HOMEPAGE = "https://www.court.gov.il/ngcs.web.site/homepage.aspx";
export const NET_HAMISHPAT_SMALL_CLAIMS = "https://www.court.gov.il/ngcs.web.site/SmallClaimsDesc.html";
export const GOV_FILE_SMALL_CLAIM = "https://www.gov.il/he/service/filing_a_small_claim";
export const GOV_STATEMENT_OF_DEFENSE_SMALL_CLAIMS = "https://www.gov.il/he/service/statement_of_defense_in_small_claims";

export const WIKISOURCE_SALE_LAW =
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%9E%D7%9B%D7%A8";
export const WIKISOURCE_CONSUMER_PROTECTION_LAW =
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%92%D7%A0%D7%AA_%D7%94%D7%A6%D7%A8%D7%9B%D7%9F";
export const WIKISOURCE_CONTRACTS_REMEDIES_LAW =
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%97%D7%95%D7%96%D7%99%D7%9D_(%D7%AA%D7%A8%D7%95%D7%A4%D7%95%D7%AA_%D7%91%D7%A9%D7%9C_%D7%94%D7%A4%D7%A8%D7%AA_%D7%97%D7%95%D7%96%D7%94)";
export const WIKISOURCE_CONTRACT_FOR_SERVICES_LAW =
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%97%D7%95%D7%96%D7%94_%D7%A7%D7%91%D7%9CP%D7%A0%D7%95%D7%AA";

export const SMALL_CLAIMS_LAW_BRIEF = {
  /** תקנות שיפוט בתביעות קטנות (סדרי דין), תשל"ז-1976, תקנה 2(א). */
  localJurisdiction:
    'סמכות מקומית (תקנה 2(א) לתקנות שיפוט בתביעות קטנות (סדרי דין), תשל"ז-1976): מגישים בבית משפט השלום שבאזור שיפוטו נמצא מקום מגורי הנתבע או מקום עסקו, או המקום שבו אירע האירוע/המחדל נשוא התביעה. אין תוקף להסכמה חוזית מראש על מקום שיפוט אחר בתביעה קטנה. בתביעה שכנגד — מקום הגשת התביעה המקורית.',
  /** תקנה 4(ב). */
  defendantDeadlineDays: 30,
  defendantDeadlineNote:
    'תקנה 4(ב): הנתבע נדרש להגיש כתב הגנה תוך 30 יום מהמצאת כתב התביעה, ולהתייצב לדיון אם הגיש כתב הגנה. אי-הגשת כתב הגנה במועד עלולה להוביל למתן פסק דין על בסיס כתב התביעה בלבד, לבקשת התובע.',
  /** תקנה 3(ז) - חובת הצהרה, לא איסור מוחלט. */
  plaintiffDisclosureNote:
    'על התובע להצהיר בכתב התביעה כמה תביעות קטנות הגיש באותו בית משפט בשנה שקדמה להגשה. זו חובת גילוי שנועדה למנוע ניצול ההליך על ידי "תובעים סדרתיים" — אינה איסור מוחלט על מספר תביעות, אך הגשה חוזרת ותכופה עלולה להיבחן על ידי בית המשפט.',
  filingChannels:
    "הגשה אפשרית באמצעות נט המשפט (מקוון, כולל תשלום אגרה), במזכירות בית המשפט הרלוונטי, או בדואר.",
} as const;

export const COMMERCIAL_DISPUTES_BENCHMARKS = {
  saleLaw: {
    nonConformityNotice:
      'חוק המכר, תשכ"ח-1968 (סעיפים 11, 14): חובת הקונה לבדוק את הממכר מיד עם קבלתו ולהודיע למוכר על אי-התאמה או פגם מיד לאחר מועד הבדיקה. אי-הודעה בזמן עלולה לשלול את הזכות להסתמך על הפגם.',
    remedies:
      'סעיף 28 לחוק המכר: זכות הקונה לניכוי מהמחיר או ביטול החוזה במקרה של אי-התאמה שהמוכר לא תיקן תוך זמן סביר.',
  },
  consumerProtection: {
    distanceSellingCancel:
      'חוק הגנת הצרכן, תשמ"א-1981 (סעיף 14ג): זכות ביטול עסקת מכר מרחוק תוך 14 יום מיום קבלת הנכס/מסמך הגילוי (או 4 חודשים לאדם עם מוגבלות, אזרח ותיק או עולה חדש לפי סעיף 14ג1). ביטול עקב פגם או אי-התאמה פטור מדמי ביטול.',
    statutoryDamagesWithoutProof:
      'סעיף 31א לחוק הגנת הצרכן: פיצויים לדוגמה ללא הוכחת נזק (עד 10,000 ₪) במקרים שנקבעו בחוק, כגון סירוב להחזיר כספים בעסקה שבוטלה כדין לאחר דרישה בכתב.',
  },
  contractRemedies: {
    directDamages:
      'חוק החוזים (תרופות בשל הפרת חוזה), תשל"א-1970 (סעיף 10): פיצויים בעד נזק שנגרם עקב ההפרה ותוצאותיה שהמפר ראה מראש או שהיה עליו לראותן.',
    mitigationOfDamages:
      'סעיף 14 לחוק החוזים (תרופות): חובת הנפגע להקטין את הנזק באמצעים סבירים; אין המפר חייב בפיצוי על נזק שהנפגע יכול היה למנוע או להקטין.',
    cancellationAndRestitution:
      'סעיפים 7-9 לחוק החוזים (תרופות): ביטול חוזה עקב הפרה יסודית, או הפרה לא יסודית לאחר מתן ארכה סבירה, וחובת השבה הדדית.',
  },
  servicesContract: {
    cureOpportunity:
      'חוק חוזה קבלנות, תשל"ד-1974 (סעיפים 3-4): חובת המזמין להודיע לקבלן על פגם בעבודה תוך זמן סביר ממועד הגילוי וליתן לו הזדמנות נאותה לתקנו לפני הגשת תביעה כספית או ביצוע על ידי אחר.',
  },
  commercialEvidenceChecklist: [
    "הזמנת עבודה / הסכם חתום / הצעת מחיר מאושרת",
    "תעודת משלוח חתומה / אישור מסירה",
    "חשבונית מס / קבלה / אישור העברה בנקאית",
    "תיעוד התכתבויות מזמן אמת (וואטסאפ, אימייל) המעיד על הודעה מיידית על הפגם או הדרישה",
    "דרישת תשלום / מכתב התראה בכתב לפני הגשת תביעה",
    "הצעות מחיר חלופיות או חוו\"ד לתיקון הפגם (להוכחת שיעור הנזק)",
  ],
} as const;

export const SMALL_CLAIMS_FILING_PROMPT_BRIEF = `מאגר ידע להגשת תביעה קטנה וסכסוכי מסחר (רשימת בדיקה בלבד — אל תמציא עובדות שאינן בטקסט/בקבצים):
- ${SMALL_CLAIMS_LAW_BRIEF.localJurisdiction}
- ${SMALL_CLAIMS_LAW_BRIEF.plaintiffDisclosureNote}
- ${SMALL_CLAIMS_LAW_BRIEF.filingChannels}
- תקרת תביעה קטנה: ראה את הסכום העדכני שסופק בטופס/במאגר הידע הכללי של השירות. אם הסכום הנטען עולה על התקרה — סמן זאת כבעיה מרכזית, אל תגיש תביעה בסכום גבוה יותר.
- עילות בסכסוכי מסחר, צרכנות ושירותים (סמן רק אם נתמך בחומר שהועלה):
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.saleLaw.nonConformityNotice}
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.consumerProtection.distanceSellingCancel}
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.consumerProtection.statutoryDamagesWithoutProof}
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.contractRemedies.cancellationAndRestitution}
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.servicesContract.cureOpportunity}
- בבדיקת ראיות (missingEvidence ו-keyQuotes): בדוק האם צורפו מסמכי יסוד מסחריים: הזמנה/חוזה, חשבונית/קבלה, תעודת משלוח, הודעה בכתב על הפגם, ותיעוד פניות בכתב להסדרת העניין בטרם תביעה.
- נסח כתב תביעה מובנה: זהות הצדדים, עובדות (רק מהחומר), עילות התביעה לפי החוק הרלוונטי, סכום התביעה ואופן חישובו, סעד מבוקש. אל תצטט פסיקה פיקטיבית ואל תמציא סעיפי חוק שלא סופקו.`;

export const STATEMENT_OF_DEFENSE_PROMPT_BRIEF = `מאגר ידע לכתב הגנה בתביעה קטנה וסכסוכי מסחר (רשימת בדיקה בלבד — אל תמציא עובדות שאינן בטקסט/בקבצים):
- ${SMALL_CLAIMS_LAW_BRIEF.defendantDeadlineNote}
- ${SMALL_CLAIMS_LAW_BRIEF.localJurisdiction}
- ${SMALL_CLAIMS_LAW_BRIEF.filingChannels}
- הזכר במפורש את מגבלת ה-30 הימים אם הלקוח לא ציין מתי הומצא לו כתב התביעה — יש לשאול/לסמן שזה קריטי.
- טענות הגנה מסחריות מרכזיות (בדוק מול החומר שהועלה בלבד):
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.saleLaw.nonConformityNotice} (אי-מתן הודעה במועד על פגם בממכר).
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.contractRemedies.mitigationOfDamages} (חובת הקטנת הנזק — התובע לא פעל להקטין נזקיו).
  * ${COMMERCIAL_DISPUTES_BENCHMARKS.servicesContract.cureOpportunity} (אי-מתן הזדמנות נאותה לקבלן/נותן השירות לתקן את הפגם בטרם פנייה להליך משפטי).
  * טענת קיזוז חובות הדדיים (למשל סחורה שסופקה ולא שולמה, או שירות שניתן).
  * תעודת משלוח חתומה / אישור קבלה לשביעות רצון המעידים על אספקה תקינה.
- נסח כתב הגנה מובנה: התייחסות לכל טענה בכתב התביעה (הודאה/הכחשה/הכחשה חלקית), עובדות נגדיות מהחומר שהועלה בלבד, וטענות סף אם רלוונטיות (חריגה מסמכות מקומית, היעדר יריבות, שיהוי ניכר, התיישנות — רק אם עולה מהחומר).`;

