/**
 * "בקצרה" — a short, self-contained answer at the top of a service page, the passage
 * search engines and AI answers quote. Wording approved by Oded on 6.11.2026
 * (docs: טיוטות "תשובה קצרה" לדפי קורות חיים ותביעה קטנה; טיוטות "בקצרה" – שירותים נוספים (שלב 2); (שלב 3) 7.11.2026).
 *
 * Rules:
 * - Every fact here already appears on the page itself. No new claims.
 * - Each answer's price comes from its own service in PRICES (config/prices.ts); legal amounts and deadlines only from verified
 *   facts in legal-facts.json. A sentence whose fact is not verified is dropped, not guessed.
 * - Changing a text here is a content change: update the page's date in page-updated.ts.
 */
import { priceLabel } from "../config/prices.ts";
import { verifiedFactValue } from "../lib/legal-facts.ts";

function ils(n: number): string {
  return n.toLocaleString("en-US");
}

function smallClaimText(): string {
  const ceiling = verifiedFactValue<number>("small-claims-ceiling-2026");
  const first = ceiling
    ? `בתביעה קטנה, ככלל, הצדדים מופיעים בעצמם, עד תקרה של ${ils(ceiling)} ₪ (נכון ל-1.1.2026).`
    : "בתביעה קטנה, ככלל, הצדדים מופיעים בעצמם.";
  return `${first} כותבים במילים שלכם מה קרה, והכלי מסדר, ממספר ומכין ספר נספחים, עם הסבר איך מגישים בנט המשפט. לפני כן יש בדיקת אגרה ב-4 שאלות. מקבלים PDF ו-Word בהפקה אוטומטית אחרי אימות התשלום, ושליחה למייל, ב-${priceLabel("small_claim_filing")}. אנחנו לא עורכי דין, ואתם מגישים.`;
}

function defenseText(): string {
  const d = verifiedFactValue<{ days: number }>("small-claims-defense-days");
  const first = d
    ? `הוגשה נגדכם תביעה קטנה? יש ${d.days} יום מיום קבלת כתב התביעה והזימון לדיון להגיש כתב הגנה.`
    : "הוגשה נגדכם תביעה קטנה?";
  return `${first} מעלים את כתב התביעה וכותבים את הגרסה שלכם, ומקבלים מענה מסודר סעיף מול סעיף, בלי עובדות מומצאות, גם ב-Word לעריכה. המחיר ${priceLabel("statement_of_defense")}, ואתם מגישים בעצמכם בנט המשפט.`;
}


function driverShieldText(): string {
  const c = verifiedFactValue<number>("traffic-cancel-request-days");
  const t = verifiedFactValue<number>("traffic-trial-request-days");
  const dl = c && t ? ` יש ${c} יום מקבלת הדוח לבקשת ביטול, ו-${t} יום לבקשה להישפט (סעיף 229).` : "";
  return `מגן נהג עוזר לבקש ביטול של דוח משטרה (תעבורה) או של דוח חניה מעירייה או ממועצה. מעלים צילום של הדוח, ומקבלים טיוטת בקשה מנומקת והנחיה לאן להגיש.${dl} המחיר ${priceLabel("driver_shield")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל, ואתם מגישים בעצמכם. אין הבטחה לביטול.`;
}

function flightText(): string {
  const f = verifiedFactValue<{ upTo2000km: number; upTo4500km: number; over4500km: number; delayHours: number }>("flight-compensation-2026");
  const amounts = f
    ? `: ${ils(f.upTo2000km)} ₪, ${ils(f.upTo4500km)} ₪ או ${ils(f.over4500km)} ₪ לנוסע, לפי מרחק הטיסה`
    : ", לפי מרחק הטיסה";
  const hours = f ? f.delayHours : 8;
  return `חוק שירותי תעופה (חוק טיבי) קובע פיצוי קבוע, בלי להוכיח נזק, כשטיסה בוטלה, הוקדמה או התעכבה ${hours} שעות ומעלה${amounts}. המערכת מחשבת את הסכום ומפיקה מכתב דרישה לחברת התעופה עם 14 יום לתשלום, או טיוטת תביעה קטנה. מקבלים Word ו-PDF ב-${priceLabel("flight_compensation")}.`;
}

function spamText(): string {
  const v = verifiedFactValue<number>("spam-compensation-per-message");
  const amount = v ? `פיצוי של עד ${ils(v)} ₪` : "פיצוי";
  return `על כל הודעת פרסומת שנשלחה בלי הסכמה מראש ובכתב, ב-SMS, במייל או בצינתוק, בית המשפט רשאי לפסוק ${amount}, בלי להוכיח נזק (סעיף 30א לחוק התקשורת). ממלאים את פרטי השולח, תיאור ההודעות ותאריכי הקבלה, ומקבלים מכתב דרישה מסודר.`;
}

function technicianText(): string {
  const v = verifiedFactValue<{ over2h: number; over3hOrNoShow: number }>("technician-delay-compensation");
  const tiers = v
    ? `: ${ils(v.over2h)} ₪ על איחור של יותר משעתיים מעבר לטווח שתואם, ו-${ils(v.over3hOrNoShow)} ₪ על יותר משלוש שעות או אם לא הגיע`
    : "";
  return `טכנאי של חברת תקשורת, גז, חשמל או מוצרי חשמל איחר? לפי סעיף 18א לחוק הגנת הצרכן מגיע פיצוי בלי להוכיח נזק${tiers}. ממלאים את המועד שתואם ואת שעת ההגעה, ומקבלים מכתב דרישה ב-PDF וב-Word.`;
}

function wageText(): string {
  const d = verifiedFactValue<number>("wage-payday-9th");
  const first = d
    ? `לפי חוק הגנת השכר, משכורת חודשית צריכה להשתלם לכל המאוחר ב-${d} לחודש שאחריו. שכר ששולם אחרי המועד הזה הוא שכר מולן, שמזכה בפיצויי הלנה, וגם ניכוי שלא מותר לפי סעיף 25 אסור.`
    : "לפי חוק הגנת השכר, שכר שלא שולם במועד הוא שכר מולן, שמזכה בפיצויי הלנה, וגם ניכוי שלא מותר לפי סעיף 25 אסור.";
  return `${first} ממלאים את החודשים, הסכומים והניכויים ובוחרים ארכה לתשלום, ומקבלים מכתב התראה לפני תביעה ב-Word וב-PDF, ב-${priceLabel("labor_wage_demand")}.`;
}

function resignationSpecialText(): string {
  const m = verifiedFactValue<number>("severance-childcare-months");
  const child = m ? `טיפול בילד בתוך ${m} חודשים מהלידה (סעיף 7)` : "טיפול בילד אחרי לידה (סעיף 7)";
  const s6 = verifiedFactValue("severance-health-s6") ? " (סעיף 6)" : "";
  const s8 = verifiedFactValue("severance-relocation-s8") ? " (סעיף 8)" : "";
  return `חוק פיצויי פיטורים מכיר בעילות שבהן מי שמתפטר זכאי לפיצויי פיטורים כאילו פוטר: מצב בריאותי של העובד או של בן משפחה${s6}, ${child} או העתקת מקום מגורים${s8}. בוחרים את העילה וממלאים את הפרטים, ומקבלים מכתב התפטרות רשמי ב-Word וב-PDF, ב-${priceLabel("labor_resignation_special")}.`;
}

/** Appeal pages: slug → [report label, short legal basis]. All except arnona follow section 229. */
const APPEAL_229: Record<string, [string, string]> = {
  parking: ["דוח חניה", "סעיף 229 לחוק סדר הדין הפלילי וחוק העזר של הרשות"],
  pikuah: ["דוח פיקוח עירוני", "סעיף 229 לחוק סדר הדין הפלילי וחוקי העזר העירוניים"],
  noise: ["דוח רעש ומטרדים", "סעיף 229 לחוק סדר הדין הפלילי וחוקי העזר העירוניים"],
  sanitation: ["דוח תברואה וניקיון", "חוק שמירת הניקיון וחוקי העזר העירוניים"],
  building_violations: ["דוח עבירות בנייה", "חוק התכנון והבנייה"],
  business_license: ["דוח רישוי עסקים", "חוק רישוי עסקים"],
  veterinary: ["דוח שירות וטרינרי", "החוק להסדרת הפיקוח על כלבים"],
};

function appeal229Text(slug: string): string {
  const [label, law] = APPEAL_229[slug];
  const c = verifiedFactValue<number>("traffic-cancel-request-days");
  const t = verifiedFactValue<number>("traffic-trial-request-days");
  const dl = c && t ? ` יש ${c} יום מקבלת הדוח לבקשת ביטול, ו-${t} יום לבקשה להישפט בבית המשפט לעניינים מקומיים.` : "";
  return `ערעור על ${label} מהעירייה או מהמועצה: בוחרים עילה וממלאים את פרטי הדוח והמקרה, ומקבלים בקשה מנומקת לביטול לפי ${law}, עם מספר סימוכין למעקב. את הבקשה מגישים בעצמכם בפורטל העירייה או במייל.${dl}`;
}

function arnonaText(): string {
  const a = verifiedFactValue<{ objection: number; appeal: number }>("arnona-objection-days");
  const dl = a
    ? ` מגישים השגה למנהל הארנונה בתוך ${a.objection} יום מקבלת הודעת התשלום. אם ההשגה נדחתה, אפשר להגיש ערר לוועדת הערר בתוך ${a.appeal} יום.`
    : " מגישים השגה למנהל הארנונה, ואם היא נדחתה, ערר לוועדת הערר.";
  return `חויבתם בארנונה לא נכונה, למשל בגלל טעות בסיווג הנכס, בשטח או בזהות המחזיק?${dl} בוחרים עילה וממלאים את הפרטים, ומקבלים השגה מנומקת עם מספר סימוכין, ואותה מגישים בעצמכם בפורטל העירייה או במייל.`;
}

function appealHubText(): string {
  const c = verifiedFactValue<number>("traffic-cancel-request-days");
  const a = verifiedFactValue<{ objection: number; appeal: number }>("arnona-objection-days");
  const dl = c && a ? ` ברוב הדוחות יש ${c} יום מקבלת הדוח לבקשת ביטול. בארנונה יש ${a.objection} יום להשגה.` : "";
  return `ערעור על דוח עירוני: בוחרים את סוג הדוח, חניה, ארנונה, פיקוח, רעש, תברואה, עבירות בנייה, רישוי עסקים או שירות וטרינרי, וממלאים את פרטי המקרה. מקבלים בקשה מנומקת לביטול עם מספר סימוכין למעקב, ומגישים אותה בעצמכם בפורטל העירייה או במייל.${dl}`;
}

const ANSWERS: Record<string, () => string> = {
  "/services/lectures": () =>
    "הרצאה של כ-90 דקות, אצלכם בחברה, לסוכני מכירות שטח ולמנהלים שלהם יחד. עודד פרץ, עם למעלה מ-25 שנה בשטח ובניהול מכירות, מדבר על מה שגורם ללקוח להזמין מכם ולא מהמתחרה: לעמוד במילה, שירות במקום הנחה, ואמון בין הסוכן למנהל. לפני ההרצאה יש שיחת תיאום, והפנייה דרך הטופס.",
  "/services/cv": () =>
    `שדרוג קורות חיים קיימים: ממלאים את הפרטים או מעלים את הקובץ, ומקבלים קורות חיים מסודרים בעמוד אחד, ב-PDF מעוצב וב-Word פתוח לעריכה. יש מסלול כללי לכל מקצוע, מסלול לסוכני שטח (${priceLabel("cv_polish")}) ומסלול לבכירים (${priceLabel("cv_executive")}). הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל.`,
  "/services/cv-custom": () =>
    `קורות חיים מותאמים למשרה: מדביקים את המודעה, וקורות החיים נבנים בדיוק לפיה, עם תמונה או בלי, בעברית, בערבית או באנגלית. מקבלים דוח התאמה, קורות חיים מותאמים לאישורכם, PDF ו-Word לעריכה וגרסת ATS לאתרי משרות. אין במסמך נתון שלא הופיע אצלכם. המחיר ${priceLabel("cv_custom")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל.`,
  "/services/executive-resume": () =>
    `קורות חיים לבכירים נבנים סביב היקף הניהול, הצוות, התקציב והתוצאות שלכם, בכל ענף, ורק ממה שהזנתם. מסלול הבכירים נבחר מראש, ואפשר לעבור בכל רגע למסלול הכללי או לסוכני שטח. מקבלים PDF מעוצב ו-Word לעריכה, אחרי 3 בדיקות איכות אוטומטיות. המחיר ${priceLabel("cv_executive")} כולל מע"מ, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל.`,
  "/tools/ats-check": () =>
    "בדיקת ATS חינמית מראה אם מערכת הסינון של חברות ושל חברות השמה תצליח לקרוא את קורות החיים שלכם. מעלים PDF או Word, או מדביקים טקסט. הבדיקה רצה בדפדפן, בלי בינה מלאכותית ובלי הרשמה, ושום דבר לא נשמר. בסוף מקבלים רשימת תיקונים לפי סדר חשיבות, עם דוגמה לכל תיקון.",
  "/tools/resume-builder": () =>
    `מחולל קורות חיים חינמי לאנשי מכירות ושטח: ממלאים פרטים, טריטוריות, אחוזי עמידה ביעדים והישגים במספרים, ורואים תצוגה מקדימה חיה. אפשר להדפיס, לשמור כ-PDF או להעתיק את הטקסט. יש גם בדיקת ציון ATS חינמית, ומי שרוצה שדרוג מקצועי ומאומת מקבל אותו ב-${priceLabel("cv_polish")}.`,
  "/templates/cv": () =>
    "24 תבניות קורות חיים בעברית, באנגלית ובערבית, בפורמט A4 עם התאמה אוטומטית לעמוד אחד, וכולן מיוצאות ל-PDF ול-Word. ברירת המחדל היא בלי תמונה, כמקובל בישראל, ואפשר לבחור תבנית עם תמונה. יש תבניות ATS למערכות סינון, תבנית Hybrid דו-לשונית עם שורת אנגלית מתחת לכל כותרת, ותבנית בכירים ומנהלים.",
  "/services/small-claim-filing": smallClaimText,
  "/services/statement-of-defense": defenseText,
  "/services/driver-shield": driverShieldText,
  "/goready": () =>
    `מגיעים מוכנים מכין אתכם לדיון, לשימוע או לבירור, גם כתובעים וגם כנתבעים. מעלים מסמכים, התכתבויות והקלטות, ומקבלים סידור טענות, ציר זמן ושאלות לתרגול. דף ההכנה המיידי חינם. הדוח המלא, עם הצלבת ראיות וזיהוי סתירות, עולה ${priceLabel("goready")} — הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל. זה כלי הכנה, לא ייעוץ.`,
  "/services/flight-compensation": flightText,
  "/services/consumer/spam": spamText,
  "/services/consumer/technician": technicianText,
  "/services/labor/wage-demand": wageText,
  "/documents/letters/demand": () =>
    `מכתב דרישת תשלום לחייב: כותבים על מה החוב, כמה וממתי, ועד מתי לשלם, ומקבלים מכתב מסודר בקובצי Word ו-PDF למייל. המכתב כולל את פרטי החייב ואת אופן התשלום שאתם מבקשים: חשבון בנק, העברה או צ'ק. בלי הרשמה, ${priceLabel("doc_document")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל. את המכתב שולחים אתם.`,
  "/services/deposit-recovery": () =>
    `לא החזירו לכם פיקדון על דירה, רכב, ציוד או מקדמה? מתארים מה הופקד ומה סוכם, ומקבלים מכתב דרישה להשבה, עם הראיות שהעליתם (קבלות, חוזה, צילומים, התכתבויות) כנספחים ממוספרים. בוחרים כמה ימים לתת לצד השני: 7, 14 או 30. המחיר ${priceLabel("deposit_recovery")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל, ואתם שולחים אותו.`,
  "/services/deal-cancellation": () =>
    `רוצים לבטל עסקה ולקבל את הכסף בחזרה? זה מתאים לרכישה בחנות, באינטרנט, בטלפון או ממוכר שהגיע הביתה. מתארים מה נקנה ומתי, ומקבלים הודעת ביטול ודרישת החזר, עם הראיות שהעליתם כנספחים ממוספרים. בוחרים כמה ימים לתת לעוסק: 7, 14 או 30. המחיר ${priceLabel("deal_cancellation")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל, ואתם שולחים אותו.`,
  "/services/demand-letter-response": () =>
    `קיבלתם מכתב התראה מעורך דין, דרישת תשלום מחברת גבייה או התראה מתאגיד? ממלאים מי שלח, מתי ואת הסכום שנדרש, ומקבלים מכתב תשובה עובדתי, שקול ומנומק ב-Word וב-PDF, להדפסה או למשלוח במייל. המחיר ${priceLabel("statement_of_defense")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל. אם כבר הוגשה תביעה לבית משפט, ממשיכים לכתב הגנה.`,
  "/services/employer-claim": () =>
    `סוכן שטח שלדעתו נפגעו הזכויות שלו, בשכר, בעמלות, ברכב, בתנאים, בשימוע או בפיטורים? מעלים ראיות, כמו תלושי שכר וחוזה, ומקבלים טיוטת כתב תביעה ונספחים לבדיקה עצמית, עם הסבר לאן ואיך מגישים. המערכת לא מוסיפה טענות משלה, ולא קובעת שמשהו נעשה שלא כחוק. המחיר ${priceLabel("employer_claim")}, הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל, ומקבלים גם Word לעריכה.`,
  "/services/labor/resignation-section-11a": () =>
    `רוצים להתפטר בגלל הרעת תנאים, כמו אי הפרשה לפנסיה, הלנת שכר או הורדת שעות? לפי סעיף 11(א) לחוק פיצויי פיטורים ופסיקת בתי הדין לעבודה, זה נעשה בשני שלבים: קודם מכתב התראה שנותן למעסיק זמן סביר לתקן, ורק אם לא תיקן, הודעת התפטרות בדין מפוטר. בוחרים את השלב, ומקבלים את המכתב ב-Word וב-PDF, ב-${priceLabel("labor_resignation_section_11a")}.`,
  "/services/labor/resignation-special": resignationSpecialText,
  "/services/labor/resignation-standard": () =>
    `מכתב התפטרות רשמי, עם חישוב ימי ההודעה המוקדמת לפי החוק, לפי שכר חודשי או שעתי ולפי הוותק. המכתב כולל תאריך סיום מדויק, דרישת גמר חשבון, פדיון ימי חופשה והבראה, טופס 161 ומכתבי שחרור לקופות. רואים תצוגה מקדימה חיה ומקבלים קובץ נקי להדפסה, חתימה ומסירה למעסיק, ב-Word וב-PDF, ב-${priceLabel("labor_resignation_standard")}.`,
  "/services/before-you-sign": () =>
    `קיבלתם חוזה ממעסיק? לפני שחותמים, מעלים אותו ב-PDF או ב-Word יחד עם מה שסוכם איתכם, ומקבלים השוואה: מה כתוב בכל נושא, כמו שכר, עמלות, רכב, אי-תחרות והודעה מוקדמת, מול מה שסוכם, ואיפה יש פער או נושא חסר. זו השוואה אוטומטית, לא חוות דעת. המחיר ${priceLabel("before_you_sign")} כולל מע"מ — הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל.`,
  "/services/contract-construction": () =>
    `בניית חוזה עבודה לסוכן שטח, כמעסיק או כסוכן. ממלאים בשלושה שלבים את הצדדים, את התפקיד, את שכר הבסיס והרכב, ואת מודל העמלות והיעדים, התנאים הסוציאליים ותנאי הסיום. מקבלים טיוטת חוזה ב-PDF, אחרי בדיקות איכות אוטומטיות — הפקה אוטומטית אחרי אימות התשלום, ושליחה למייל.`,
  "/appeal": appealHubText,
  "/appeal/arnona": arnonaText,
  "/appeal/parking": () => appeal229Text("parking"),
  "/appeal/pikuah": () => appeal229Text("pikuah"),
  "/appeal/noise": () => appeal229Text("noise"),
  "/appeal/sanitation": () => appeal229Text("sanitation"),
  "/appeal/building_violations": () => appeal229Text("building_violations"),
  "/appeal/business_license": () => appeal229Text("business_license"),
  "/appeal/veterinary": () => appeal229Text("veterinary"),
};

/** The approved short answer for a path, or undefined. */
export function answerFirstFor(pathname: string): string | undefined {
  const p = pathname.replace(/\/+$/, "") || "/";
  return ANSWERS[p]?.();
}

export const ANSWER_FIRST_PATHS = Object.keys(ANSWERS);
