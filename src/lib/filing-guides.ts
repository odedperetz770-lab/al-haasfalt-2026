export type FilingGuideId =
  | "driver-police"
  | "driver-municipal"
  | "small-claims"
  | "statement-of-defense"
  | "goready"
  | "labor";

export type FilingGuide = {
  id: FilingGuideId;
  title: string;
  where: string;
  steps: string[];
  portalHref: string;
  portalLabel: string;
  notThis: string;
};

export const FILING_GUIDES: Record<FilingGuideId, FilingGuide> = {
  "driver-police": {
    id: "driver-police",
    title: "איך מגישים דוח משטרה",
    where: "מפנ״א באתר gov.il — לא באתר הזה, ולא לעירייה.",
    steps: [
      "אחרי התשלום תקבלו למייל את המכתב: מה שכתבתם, מסודר לפי המסלול של משטרה.",
      "נכנסים להשגה על דוח תנועה באתר משרד המשפטים / מפנ״א.",
      "מעלים את הדוח ואת הטיוטה כפי שנוח לכם. ההגשה באחריותכם.",
    ],
    portalHref: "https://www.gov.il/he/service/drivers_inquiries_forms",
    portalLabel: "להשגה ב-gov.il (מפנ״א)",
    notThis: "זו לא הגשה אוטומטית למשטרה. אין הבטחה שהדוח יבוטל.",
  },
  "driver-municipal": {
    id: "driver-municipal",
    title: "איך מגישים דוח עירייה / מועצה",
    where: "בפורטל של הרשות שכתובה על הדוח — לא מפנ״א, ובחניה עירונית לא בית הדין לתעבורה.",
    steps: [
      "בודקים על הדוח איזו עירייה או מועצה רשמה.",
      "נכנסים לאתר הרשות (חניה / השגות) ומגישים שם.",
      "אם הייתה פריקה מסחרית — מצרפים תעודת משלוח או הזמנה.",
    ],
    portalHref: "https://www.gov.il/he/departments/units/center_local_authorities/govil-landing-page",
    portalLabel: "מפת רשויות מקומיות (gov.il)",
    notThis: "חניה עירונית לא מוגשת במשטרה. רש״ת (שדה תעופה) זה מסלול נפרד.",
  },
  "small-claims": {
    id: "small-claims",
    title: "איך מגישים תביעה קטנה",
    where: "נט המשפט — לא באתר על האספלט.",
    steps: [
      "תקבלו למייל את כתב התביעה: מה שכתבתם, מסודר, עם ספר נספחים ממוספר.",
      "מגישים בנט המשפט בבית משפט השלום לפי מקום הצד שכנגד או מקום האירוע.",
      "משלמים אגרה בנט, לא כאן.",
    ],
    portalHref: "https://www.gov.il/he/service/filing_a_small_claim",
    portalLabel: "הגשת תביעה קטנה (gov.il)",
    notThis: "האתר מפיק טיוטה. ההגשה והתשלום לבית המשפט עליכם.",
  },
  "statement-of-defense": {
    id: "statement-of-defense",
    title: "מדריך הגשה עצמאית של כתב הגנה בנט המשפט",
    where: "פורטל נט המשפט (gov.il) — בהזדהות לאומית, לא באתר על האספלט.",
    steps: [
      "פתיחת תיק / מענה בנט המשפט (gov.il עם הזדהות לאומית).",
      "הזנת מספר התיק המדויק.",
      "צירוף כתב ההגנה שקיבלתם מאיתנו.",
      "צירוף הנספחים (נספח א' = תמונות, נספח ב' = וואטסאפ וכו').",
      "מעקב אחר אישור קליטה ומועד דיון.",
    ],
    portalHref: "https://www.gov.il/he/service/statement_of_defense_in_small_claims",
    portalLabel: "מעבר להגשת כתב הגנה (gov.il)",
    notThis: "האתר מסדר את מה שכתבתם. זה לא ייעוץ משפטי. ההגשה בפועל, תוך 30 יום, באחריותכם.",
  },
  goready: {
    id: "goready",
    title: "מה עושים עם מסמך מגיעים מוכנים",
    where: "זה הכנה לדיון — לא הגשה במקומכם.",
    steps: [
      "מעלים מסמכים כאן. מסמך מסודר נשלח למייל: ציר זמן, נספחים, סתירות ומה חסר.",
      "לוקחים את המסמך לפגישה / דיון / עורך דין שלכם.",
      "אם צריך להגיש לבית משפט — נט המשפט או הפורטל שעל הזימון.",
    ],
    portalHref: "https://www.gov.il/he/departments/the_judicial_authority/govil-landing-page",
    portalLabel: "שער בתי המשפט (gov.il)",
    notThis: "אין ייעוץ משפטי ואין הבטחת תוצאה.",
  },
  labor: {
    id: "labor",
    title: "איך ממשיכים בתביעת עבודה",
    where: "בית הדין לעבודה — לרוב דרך נט המשפט, לא באתר הזה.",
    steps: [
      "מקבלים למייל את החומר המסודר. את כתב התביעה כותבים ומגישים בעצמכם.",
      "בודקים בזימון / בייעוץ שלכם באיזו ערכאה מגישים.",
      "ההגשה בנט המשפט או במזכירות בית הדין.",
    ],
    portalHref: "https://www.gov.il/he/departments/the_judicial_authority/govil-landing-page",
    portalLabel: "שער בתי המשפט (gov.il)",
    notThis: "אין ייצוג בבית הדין דרך האתר.",
  },
};
