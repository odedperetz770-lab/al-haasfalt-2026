/**
 * "איך ולאן מגישים" — one detailed guide per service: where the finished material
 * goes, how to send it, what to attach, the deadlines, and how to keep proof.
 * Shown in the "ready" email, in the personal order page and on the service page.
 *
 * Rules (Oded, 3.10.2026): only facts that were checked at a free official source
 * (noted in `sources`); practical steps only — no legal opinion, no promise of a
 * result; the customer sends / files by themselves. When a deadline depends on the
 * specific document, the guide says so and points to where it is written.
 *
 * Verified 3.10.2026 on Hebrew Wikisource (via the fetch-law-text workflow):
 *   חוק סדר הדין הפלילי [נוסח משולב] ס' 229–230; פקודת התעבורה ס' 27ב;
 *   חוק הגנת הצרכן ס' 14ג, 14ה. Earlier: תקנות שיפוט בתביעות קטנות (סדרי דין) תקנה 4;
 *   חוק הודעה לעובד ס' 1–3.
 */
import { SMALL_CLAIMS_CEILING_ILS } from "../lib/small-claims-ceiling";

export interface GuideLink { label: string; href: string }

export interface SubmissionGuide {
  title: string;
  /** One line: where it goes (and where it does not). */
  where: string;
  /** Official places to file / read more. */
  portals: GuideLink[];
  /** Numbered, in order. */
  steps: string[];
  /** What to attach / have ready. */
  attach?: string[];
  /** Deadlines, each with its source in the text. */
  deadlines?: string[];
  /** How to keep proof that it was sent / filed. */
  proof: string;
  /** What happens next. */
  after?: string[];
  sources: GuideLink[];
}

const WS = "https://he.wikisource.org/wiki/";
const SRC = {
  cpa229: { label: "חוק סדר הדין הפלילי, סעיף 229 (ויקיטקסט)", href: `${WS}חוק_סדר_הדין_הפלילי#סעיף_229` },
  traffic27b: { label: "פקודת התעבורה, סעיף 27ב (ויקיטקסט)", href: `${WS}פקודת_התעבורה#סעיף_27ב` },
  consumer14c: { label: "חוק הגנת הצרכן, סעיפים 14ג ו-14ה (ויקיטקסט)", href: `${WS}חוק_הגנת_הצרכן#סעיף_14ג` },
  smallClaimsRegs: { label: "תקנות שיפוט בתביעות קטנות (סדרי דין), תקנה 4 (ויקיטקסט)", href: `${WS}תקנות_שיפוט_בתביעות_קטנות_(סדרי_דין)` },
  noticeLaw: { label: "חוק הודעה לעובד ולמועמד לעבודה (ויקיטקסט)", href: `${WS}חוק_הודעה_לעובד_ולמועמד_לעבודה_(תנאי_עבודה_והליכי_מיון_וקבלה_לעבודה)` },
} satisfies Record<string, GuideLink>;

const GOV = {
  smallClaim: { label: "הגשת תביעה קטנה (gov.il)", href: "https://www.gov.il/he/service/filing_a_small_claim" },
  defense: { label: "הגשת כתב הגנה בתביעה קטנה (gov.il)", href: "https://www.gov.il/he/service/statement_of_defense_in_small_claims" },
  drivers: { label: "פניות נהגים — מפנ״א (gov.il)", href: "https://www.gov.il/he/service/drivers_inquiries_forms" },
  courts: { label: "הרשות השופטת (gov.il)", href: "https://www.gov.il/he/departments/the_judicial_authority/govil-landing-page" },
  authorities: { label: "רשויות מקומיות (gov.il)", href: "https://www.gov.il/he/departments/units/center_local_authorities/govil-landing-page" },
} satisfies Record<string, GuideLink>;

const REGISTERED_MAIL = "דואר רשום עם אישור מסירה (בסניף דואר) — שומרים את הקבלה ואת אישור המסירה כשיחזור.";

const ceiling = SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL");

const driver: SubmissionGuide = {
  title: "איך ולאן מגישים את הבקשה על הדוח",
  where: "לגורם שהוציא את הדוח: דוח משטרה — למפנ״א (מרכז פניות נהגים ארצי). דוח חניה או דוח של עירייה / מועצה — לרשות שכתובה על הדוח. לא לבית המשפט ולא דרך האתר שלנו.",
  portals: [GOV.drivers, GOV.authorities],
  steps: [
    "קוראים את המכתב שקיבלתם, ומוודאים שמספר הדוח, התאריך, השעה והמקום זהים בדיוק למה שכתוב על הדוח. מתקנים כל שדה שמסומן [להשלים].",
    "בודקים על הדוח מי הוציא אותו (משטרת ישראל, או שם העירייה / המועצה). זה קובע לאן שולחים.",
    "דוח משטרה: נכנסים לעמוד פניות הנהגים ב-gov.il (קישור למטה), בוחרים את סוג הבקשה (בקשה לביטול / בקשה להישפט), ממלאים את פרטי הדוח ומצרפים את המכתב והמסמכים. אפשר גם לשלוח בדואר לכתובת שמופיעה על הדוח.",
    "דוח עירייה / מועצה: נכנסים לאתר הרשות שעל הדוח (חיפוש: \"ערעור דוח חניה\" + שם הרשות), או שולחים לכתובת שכתובה על הדוח. מצרפים את המכתב והמסמכים.",
  ],
  attach: [
    "צילום ברור של הדוח, משני הצדדים.",
    "המכתב שקיבלתם מאיתנו (PDF).",
    "תמונות מהמקום, אם יש: שלטים, סימון בכביש, מיקום הרכב.",
    "מסמכים תומכים, אם יש: תעודת משלוח / הזמנה (בפריקה וטעינה), אישור חניה, קבלה.",
  ],
  deadlines: [
    "בקשה לביטול: תוך 30 יום מיום שקיבלתם את הדוח (סעיף 229(א)(1) לחוק סדר הדין הפלילי).",
    "בקשה להישפט: תוך 90 יום מיום שקיבלתם את הדוח (סעיף 229(א)(2)). אם הגשתם קודם בקשה לביטול והיא נדחתה — תוך 30 יום מיום שקיבלתם את ההחלטה.",
    "בדוח עירוני: המועדים כתובים על הדוח עצמו, והם הקובעים.",
    "חשוב לדעת: לפי סעיף 229(ח), מי ששילם את הקנס נחשב כמי שהודה והורשע. אם בחרתם להגיש בקשה — ההחלטה אם לשלם בינתיים היא שלכם.",
  ],
  proof: "באתר: שומרים צילום מסך של אישור ההגשה ואת מספר הפנייה. בדואר: " + REGISTERED_MAIL,
  after: [
    "התשובה מגיעה בדואר או במייל מהגורם שהוציא את הדוח.",
    "אם הבקשה נדחתה, אפשר עדיין לבקש להישפט בתוך 30 יום מקבלת ההחלטה.",
  ],
  sources: [SRC.cpa229],
};

const smallClaim: SubmissionGuide = {
  title: "איך ולאן מגישים את כתב התביעה הקטנה",
  where: "לבית משפט לתביעות קטנות — באתר נט המשפט או במזכירות בית המשפט. לא דרך האתר שלנו.",
  portals: [GOV.smallClaim],
  steps: [
    "קוראים את כתב התביעה מתחילתו ועד סופו. מוודאים שהשמות, הכתובות, הסכומים והתאריכים נכונים, ומשלימים כל שדה שמסומן [להשלים].",
    `מוודאים שהסכום הכולל לא עובר את תקרת התביעה הקטנה (${ceiling} ₪ נכון ל-2026 — כדאי לוודא באתר הרשות השופטת).`,
    "בוחרים בית משפט: לפי ההסבר בעמוד ההגשה ב-gov.il (לרוב לפי מקום הצד השני או מקום האירוע).",
    "מגישים: באתר נט המשפט (בהזדהות), או במזכירות בית המשפט. מעלים את כתב התביעה כמסמך הראשי ואת ספר הנספחים כנספחים.",
    "משלמים את האגרה לבית המשפט באותו מקום. הסכום המדויק מחושב בנט המשפט (במחשבון שבאתר שלנו יש הערכה).",
  ],
  attach: [
    "כתב התביעה (PDF או Word שערכתם).",
    "ספר הנספחים הממוספר: חשבוניות, קבלות, צילומים, התכתבויות.",
    "צילום תעודת זהות, אם מבקשים.",
  ],
  proof: "שומרים את מספר התיק ואת אישור התשלום שמתקבלים בסוף ההגשה.",
  after: [
    "מבית המשפט מגיעה הודעה על מועד הדיון.",
    "מכינים לדיון את המסמכים המקוריים ואת העדים, אם יש.",
  ],
  sources: [],
};

const defense: SubmissionGuide = {
  title: "איך ולאן מגישים את כתב ההגנה",
  where: "לאותו בית משפט שבו הוגשה התביעה נגדכם — בנט המשפט, במזכירות בית המשפט או בדואר. הכתובת ומספר התיק כתובים בכתב התביעה שקיבלתם.",
  portals: [GOV.defense],
  steps: [
    "קוראים את כתב ההגנה, ובודקים שכל טענה בכתב התביעה קיבלה תשובה. משלימים כל שדה שמסומן [להשלים].",
    "מעתיקים מכתב התביעה שקיבלתם את מספר התיק ואת שם בית המשפט.",
    "מגישים: בנט המשפט (בהזדהות, עם מספר התיק), או במזכירות בית המשפט, או בדואר לכתובת בית המשפט.",
    "מצרפים את הנספחים לפי הסדר שבכתב ההגנה (נספח 1, 2 וכן הלאה).",
  ],
  attach: ["כתב ההגנה.", "הנספחים הממוספרים: מסמכים, צילומים, התכתבויות."],
  deadlines: [
    "תוך 30 יום מהיום שקיבלתם את כתב התביעה והזימון לדיון, שנשלחים יחד (תקנה 4 לתקנות שיפוט בתביעות קטנות). אם לא מגישים בזמן, בית המשפט רשאי לתת פסק דין לפי כתב התביעה בלבד.",
  ],
  proof: "בנט המשפט: צילום מסך של אישור ההגשה. במזכירות: מבקשים חותמת \"נתקבל\" על עותק. בדואר: " + REGISTERED_MAIL,
  after: ["ההודעה על מועד הדיון מגיעה מבית המשפט.", "מכינים לדיון את המסמכים המקוריים ואת העדים."],
  sources: [SRC.smallClaimsRegs],
};

const employerClaim: SubmissionGuide = {
  title: "מה עושים עם החומר המסודר לתביעה נגד המעסיק",
  where: "תביעה של עובד נגד מעסיק מוגשת לבית הדין האזורי לעבודה — בדרך כלל דרך נט המשפט. את כתב התביעה אתם כותבים ומגישים בעצמכם.",
  portals: [GOV.courts],
  steps: [
    "עוברים על החומר המסודר: ציר הזמן, הסכומים שמופיעים במסמכים, הסתירות, ומה חסר.",
    "משלימים את מה שסומן כחסר (תלושים, חוזה, הודעות).",
    "כותבים את כתב התביעה במילים שלכם על בסיס החומר, או לוקחים את החומר לעורך דין / לארגון עובדים.",
    "מגישים לבית הדין האזורי לעבודה דרך נט המשפט (בהזדהות), או במזכירות בית הדין.",
  ],
  attach: ["כתב התביעה.", "הנספחים הממוספרים מהחומר המסודר."],
  proof: "שומרים את מספר התיק ואת אישור ההגשה.",
  sources: [],
};

const goready: SubmissionGuide = {
  title: "מה עושים עם מסמך מגיעים מוכנים",
  where: "המסמך הוא הכנה לדיון, לשימוש שלכם. הוא לא מוגש במקומכם לשום גוף.",
  portals: [GOV.courts],
  steps: [
    "מורידים את המסמך כ-PDF ושומרים עותק בטלפון ובמחשב.",
    "עוברים על \"מה חסר בחומרים\" ומשלימים את המסמכים שחסרים.",
    "בודקים כל פריט בציר הזמן מול המוצג שמסומן לידו (מוצג ת/1, ת/2…). פריט בלי מקור — בודקים מול החומר לפני שמסתמכים עליו.",
    "מדפיסים עותק לדיון, ועותק לעורך הדין או לנציג, אם יש.",
    "אם צריך להגיש מסמכים לבית המשפט או לגוף אחר — מגישים את המסמכים עצמם, בדרך שכתובה בהזמנה לדיון או בנט המשפט.",
  ],
  proof: "אם הגשתם משהו — שומרים את אישור ההגשה ואת מספר התיק.",
  sources: [],
};

const beforeSign: SubmissionGuide = {
  title: "מה עושים עם ההשוואה לפני החתימה",
  where: "ההשוואה נשארת אצלכם. לא שולחים אותה לשום גוף.",
  portals: [],
  steps: [
    "עוברים על \"נושאים עם פער\": מה כתוב בחוזה מול מה שכתבתם שסוכם.",
    "על כל פער — שולחים למעסיק במייל או בוואטסאפ את מה שסוכם, ומבקשים שייכתב בחוזה או בנספח חתום.",
    "על \"נושאים שלא מופיעים בחוזה\" — מבקשים שגם הם ייכתבו, אם סוכמו בעל פה.",
    "חותמים רק אחרי שקראתם את הגרסה הסופית, ושומרים עותק חתום אצלכם.",
    "אם יש ספק — כדאי להתייעץ עם עורך דין לפני החתימה.",
  ],
  deadlines: [
    "לפי חוק הודעה לעובד, המעסיק צריך למסור לעובד בכתב את עיקרי תנאי העבודה בתוך 30 יום מתחילת העבודה. יש באתר פורמט חינמי של ההודעה.",
  ],
  proof: "שומרים את המיילים / ההודעות שבהם ביקשתם את התיקונים, ואת העותק החתום.",
  sources: [SRC.noticeLaw, { label: "פורמט חינמי: הודעה לעובד על תנאי עבודה", href: "/templates/work-conditions-notice/" }],
};

const demandBase = (whom: string, nextHref: GuideLink): SubmissionGuide => ({
  title: "איך ולאן שולחים את המכתב",
  where: `ל${whom} — אתם שולחים בעצמכם. המכתב לא נשלח מאיתנו.`,
  portals: [],
  steps: [
    "קוראים את המכתב, מתקנים פרטים ומשלימים כל שדה שמסומן [להשלים]. מוודאים שהסכומים והתאריכים נכונים.",
    "חותמים (חתימה ידנית על עותק מודפס, או שם מלא בסוף המכתב במייל).",
    `שולחים ל${whom} בדרך שאפשר להוכיח: ${REGISTERED_MAIL}`,
    "אפשר לשלוח במקביל גם במייל או בוואטסאפ, ולשמור צילום מסך של ההודעה שנשלחה.",
    "רושמים ביומן את המועד האחרון שכתוב במכתב.",
  ],
  attach: ["העתקים (לא מקור) של המסמכים שהמכתב מזכיר."],
  proof: "שומרים: קבלת הדואר הרשום, אישור המסירה, וצילומי מסך של מייל / וואטסאפ. אלה ישמשו אתכם אם תצטרכו להמשיך.",
  after: [`אם לא התקבלה תשובה עד המועד שבמכתב — אפשר להמשיך: ${nextHref.label}.`],
  sources: [nextHref],
});

const dealCancellation: SubmissionGuide = {
  title: "איך ולאן שולחים את הודעת הביטול",
  where: "לעסק שממנו קניתם — אתם שולחים בעצמכם.",
  portals: [],
  steps: [
    "קוראים את ההודעה ומשלימים את פרטי העסקה: תאריך, מספר הזמנה, מוצר / שירות, סכום.",
    "שולחים לעסק בכתב, בדרך שאפשר להוכיח: מייל לכתובת השירות של העסק, או " + REGISTERED_MAIL,
    "אם קיבלתם מוצר: שומרים אותו באריזה ככל האפשר, ומחזירים לפי סעיף 14ה (ראו למטה).",
  ],
  deadlines: [
    "בעסקת מכר מרחוק (אינטרנט, טלפון, קטלוג) — מוצר: מיום העסקה ועד 14 יום מיום שקיבלתם את המוצר או את המסמך עם פרטי העסקה, המאוחר מביניהם. שירות: תוך 14 יום מיום העסקה או מיום קבלת המסמך, המאוחר (סעיף 14ג(ג) לחוק הגנת הצרכן).",
    "בשירות שאינו מתמשך — הביטול צריך להיעשות לפחות 2 ימים שאינם ימי מנוחה לפני מועד השירות (אותו סעיף).",
    "יש עסקאות שהזכות הזו לא חלה עליהן, למשל מזון ומוצרים פסידים, ומוצרים שיוצרו במיוחד בשבילכם (סעיף 14ג(ד)).",
    "אחרי הביטול: העסק מחזיר את הכסף תוך 14 יום מקבלת ההודעה. כשאין פגם במוצר, הוא רשאי לגבות דמי ביטול של עד 5% מהמחיר או 100 ₪, הנמוך מביניהם (סעיף 14ה).",
  ],
  proof: "שומרים את המייל שנשלח (או קבלת הדואר הרשום) ואת אישור ההחזרה, אם החזרתם מוצר.",
  after: ["אם הכסף לא הוחזר — אפשר להמשיך לתביעה קטנה."],
  sources: [SRC.consumer14c, { label: "הכנת כתב תביעה קטנה", href: "/services/small-claim-filing/" }],
};

const contract: SubmissionGuide = {
  title: "מה עושים עם החוזה",
  where: "החוזה נחתם בין הצדדים. לא מגישים אותו לשום גוף.",
  portals: [],
  steps: [
    "קוראים את כל החוזה ומשלימים כל שדה שמסומן [להשלים] (כולל הפרטים בסעיף \"פרטים שהחוק דורש בהודעה לעובד\").",
    "שולחים לצד השני את הגרסה לעיון לפני החתימה, ומתקנים לפי מה שסוכם.",
    "חותמים שני הצדדים, וכל צד שומר עותק חתום.",
  ],
  deadlines: ["לפי חוק הודעה לעובד: המעסיק מוסר לעובד בכתב את עיקרי תנאי העבודה בתוך 30 יום מתחילת העבודה."],
  proof: "כל צד שומר עותק חתום (סריקה או צילום ברור).",
  sources: [SRC.noticeLaw, { label: "פורמט חינמי: הודעה לעובד על תנאי עבודה", href: "/templates/work-conditions-notice/" }],
};

const cv: SubmissionGuide = {
  title: "איך שולחים את קורות החיים",
  where: "למעסיק, לחברת השמה או לאתר משרות — אתם שולחים בעצמכם.",
  portals: [],
  steps: [
    "במייל או בוואטסאפ למגייס: מצרפים את קובץ ה-PDF (הוא נשמר כמו שהוא בכל טלפון ומחשב).",
    "באתרי משרות ובטפסים מקוונים: מעלים את גרסת ה-ATS, אם קיבלתם אותה. היא בנויה כדי שמערכות סינון יקראו אותה.",
    "רוצים לשנות משהו? עורכים את קובץ ה-Word ושומרים מחדש כ-PDF.",
    "שם קובץ ברור: שם מלא + תפקיד, למשל \"ישראל ישראלי - סוכן שטח.pdf\".",
    "בגוף המייל: 2–3 שורות — לאיזו משרה, למה אתם מתאימים, ואיך משיגים אתכם.",
  ],
  proof: "שומרים לעצמכם רשימה: לאן שלחתם, מתי, ולאיזו משרה.",
  sources: [{ label: "בדיקת ATS חינמית", href: "/tools/ats-check/" }],
};

/** By service type (the same keys as orders and emails). */
export const SUBMISSION_GUIDES: Record<string, SubmissionGuide> = {
  driver_shield: driver,
  small_claim_filing: smallClaim,
  statement_of_defense: defense,
  employer_claim: employerClaim,
  goready,
  before_sign: beforeSign,
  worsened_terms: {
    ...demandBase("המעסיק", { label: "תביעה נגד המעסיק", href: "/services/employer-claim/" }),
    sources: [
      { label: "תביעה נגד המעסיק", href: "/services/employer-claim/" },
      { label: "התפטרות בדין מפוטר בשל הרעה מוחשית בתנאי העבודה (כל-זכות)", href: "https://www.kolzchut.org.il/he/התפטרות_בדין_מפוטר_בשל_הרעה_מוחשית_בתנאי_העבודה" },
      SRC.noticeLaw,
    ],
  },
  deposit_recovery: {
    ...demandBase("המשכיר", { label: "הכנת כתב תביעה קטנה", href: "/services/small-claim-filing/" }),
    sources: [
      { label: "הכנת כתב תביעה קטנה", href: "/services/small-claim-filing/" },
      { label: "בטוחות בשכירות דירה (כל-זכות)", href: "https://www.kolzchut.org.il/he/בטוחות_בשכירות_דירה" },
      GOV.smallClaim,
    ],
  },
  deal_cancellation: dealCancellation,
  contract_generation: contract,
  cv_polish: cv,
  cv_executive: cv,
  cv_custom: cv,
  cv_custom_bilingual: cv,
};

export function guideFor(serviceType: string): SubmissionGuide | null {
  return SUBMISSION_GUIDES[serviceType] ?? null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const abs = (href: string) => (href.startsWith("/") ? `https://al-haasfalt.com${href}` : href);

/** Inline-styled HTML for emails and the order page. */
export function submissionGuideHtml(g: SubmissionGuide): string {
  const h = (t: string) => `<p style="margin:14px 0 6px;font-weight:800;color:#2E2118;">${esc(t)}</p>`;
  const list = (items: string[], ordered = false) =>
    `<${ordered ? "ol" : "ul"} style="margin:0;padding-right:22px;font-size:14px;line-height:1.75;list-style:${ordered ? "decimal" : "disc"};">${items.map((s) => `<li style="margin-bottom:6px;">${esc(s)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`;
  const links = (ls: GuideLink[]) => ls.map((l) => `<a href="${esc(abs(l.href))}" style="color:#3F4A28;font-weight:700;">${esc(l.label)}</a>`).join(' <span aria-hidden="true">·</span> ');
  return `<div style="margin:18px 0;padding:16px 18px;border:2px solid #2E2118;border-radius:14px;background:#ffffff;" dir="rtl">
  <p style="margin:0 0 4px;font-size:17px;font-weight:900;color:#2E2118;">📮 ${esc(g.title)}</p>
  <p style="margin:0 0 8px;font-size:14px;line-height:1.7;"><strong>לאן:</strong> ${esc(g.where)}</p>
  ${g.portals.length ? `<p style="margin:0 0 6px;font-size:14px;">${links(g.portals)}</p>` : ""}
  ${h("שלב אחר שלב")}${list(g.steps, true)}
  ${g.attach?.length ? h("מה מצרפים") + list(g.attach) : ""}
  ${g.deadlines?.length ? h("מועדים") + list(g.deadlines) : ""}
  ${h("איך שומרים הוכחה")}<p style="margin:0;font-size:14px;line-height:1.7;">${esc(g.proof)}</p>
  ${g.after?.length ? h("מה קורה אחר כך") + list(g.after) : ""}
  ${g.sources.length ? `<p style="margin:12px 0 0;font-size:12px;color:#6B5A4C;">מקורות: ${links(g.sources)}</p>` : ""}
  <p style="margin:10px 0 0;font-size:12px;color:#6B5A4C;">מידע כללי על דרך ההגשה, לא ייעוץ משפטי. אתם מגישים ושולחים בעצמכם. המדריכים המלאים: <a href="https://al-haasfalt.com/submission-guides/" style="color:#3F4A28;">al-haasfalt.com/submission-guides</a> <span aria-hidden="true">·</span> <a href="https://al-haasfalt.com/tools/deadlines/" style="color:#3F4A28;">מחשבון מועדים</a></p>
</div>`;
}
