import { priceLabel } from "../config/prices";

export interface ExitColorMeta {
  hex: string;
  nameHe: string;
  bannerSource: string;
  contrastWhite: string;
}

/**
 * Six distinct WCAG AA colors (>= 4.5:1 for white text) sampled from Oded's WebP banners
 * in public/images/upsale/*.webp, harmonized for road signs on a light background.
 */
export const EXIT_COLORS = {
  green: {
    hex: "#10604E",
    nameHe: "ירוק כהה",
    bannerSource: "database.webp (#10604e)",
    contrastWhite: "7.49:1",
  },
  ocean: {
    hex: "#026AA7",
    nameHe: "כחול שמיים עמוק",
    bannerSource: "cv.webp (#0283ca מוחשך ל-AA)",
    contrastWhite: "5.92:1",
  },
  terracotta: {
    hex: "#A34522",
    nameHe: "חום טרקוטה",
    bannerSource: "lectures.webp (#c95c34 מוחשך ל-AA)",
    contrastWhite: "5.97:1",
  },
  teal: {
    hex: "#146670",
    nameHe: "טורקיז עמוק",
    bannerSource: "database.webp (#1c7a65) + driver-shield.webp (#20415c)",
    contrastWhite: "6.41:1",
  },
  burgundy: {
    hex: "#8E2B3B",
    nameHe: "בורדו עמוק",
    bannerSource: "סדרת הבאנרים המשלימים (AA)",
    contrastWhite: "7.94:1",
  },
  purple: {
    hex: "#5B3F8C",
    nameHe: "סגול כהה",
    bannerSource: "goready.webp (#0e2a4f) + פלטה משלימה (AA)",
    contrastWhite: "8.39:1",
  },
} as const satisfies Record<string, ExitColorMeta>;

export interface RoadExitDef {
  id: string;
  n: number;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  colorMeta: ExitColorMeta;
}

export const SHETACH_EXITS: RoadExitDef[] = [
  {
    id: "job",
    n: 1,
    title: "מחפש עבודה",
    subtitle: "קורות חיים, בדיקה ומשרות",
    description: "קורות חיים שעוברים את מערכות הסינון ומדברים בשפה של מנהלי מכירות.",
    color: EXIT_COLORS.green.hex,
    colorMeta: EXIT_COLORS.green,
  },
  {
    id: "interview",
    n: 2,
    title: "לפני ראיון",
    subtitle: "מה ישאלו ומה מחפשים",
    description: "מגיעים לראיון כשכבר יודעים מה מנהל המכירות הולך לשאול.",
    color: EXIT_COLORS.ocean.hex,
    colorMeta: EXIT_COLORS.ocean,
  },
  {
    id: "sign",
    n: 3,
    title: "לפני חתימה",
    subtitle: "חוזה, שכר, רכב ועמלות",
    description: "יודעים בדיוק מה מקבלים לפני שחותמים: נטו, רכב, עמלות ומה כתוב בחוזה.",
    color: EXIT_COLORS.terracotta.hex,
    colorMeta: EXIT_COLORS.terracotta,
  },
  {
    id: "field",
    n: 4,
    title: "בשטח",
    subtitle: "לקוחות, חפיפה ודוחות",
    description: "הכלים של היום-יום: לקוחות חדשים בטריטוריה, חודש ראשון מסודר, ודוח שלא יעצור אתכם.",
    color: EXIT_COLORS.teal.hex,
    colorMeta: EXIT_COLORS.teal,
  },
  {
    id: "grow",
    n: 5,
    title: "להתקדם",
    subtitle: "הרצאה וידע מהשטח",
    description: "ממשיכים ללמוד מהשטח, לבד או עם כל הצוות.",
    color: EXIT_COLORS.burgundy.hex,
    colorMeta: EXIT_COLORS.burgundy,
  },
];

export interface LegalToolPlate {
  title: string;
  description: string;
  href: string;
  price?: string;
  isFree?: boolean;
  ctaLabel?: string;
}

export interface LegalExitGroup extends RoadExitDef {
  shield?: boolean;
  tools: LegalToolPlate[];
}

export const LEGAL_EXITS: LegalExitGroup[] = [
  {
    id: "ticket",
    n: 1,
    title: "קיבלתי דוח",
    subtitle: "חניה, עירוני או משטרה",
    description: "דוח חניה, עירוני או משטרה? בודקים לפני שמשלמים, ומגישים בקשה מסודרת.",
    color: EXIT_COLORS.burgundy.hex,
    colorMeta: EXIT_COLORS.burgundy,
    shield: true,
    tools: [],
  },
  {
    id: "owed",
    n: 2,
    title: "חייבים לי כסף",
    subtitle: "התראה, תביעה קטנה ופיצויים",
    description: "מתחילים במכתב התראה, וממשיכים לתביעה קטנה אם צריך.",
    color: EXIT_COLORS.green.hex,
    colorMeta: EXIT_COLORS.green,
    tools: [
      {
        title: "מכתב התראה לפני תביעה",
        description: "דרישת תשלום מסודרת שנותנת לצד השני הזדמנות לשלם לפני תביעה.",
        href: "/documents/letters/demand/",
        price: priceLabel("doc_document"),
      },
      {
        title: "תביעה קטנה",
        description: "מסדרים את החומר שלכם לטיוטת כתב תביעה מסודרת.",
        href: "/services/small-claim-filing/",
        price: priceLabel("small_claim_filing"),
      },
      {
        title: "השבת פיקדון",
        description: "דירה, רכב, ציוד או מקדמה שלא הוחזרו.",
        href: "/services/deposit-recovery/",
        price: priceLabel("deposit_recovery"),
      },
      {
        title: "פיצוי על טיסה",
        description: "ביטול, הקדמה או עיכוב טיסה.",
        href: "/services/flight-compensation/",
        price: priceLabel("flight_compensation"),
      },
      {
        title: "פיצוי על הודעות פרסומת",
        description: "הודעות פרסומת שלא ביקשתם לקבל.",
        href: "/services/consumer/spam/",
      },
      {
        title: "פיצוי על איחור טכנאי",
        description: "טכנאי שלא הגיע בזמן שנקבע.",
        href: "/services/consumer/technician/",
      },
      {
        title: "מחשבון חוב וריבית",
        description: "כמה הצטבר: ריבית לפי סכום, תאריך ובסיס החישוב.",
        href: "/tools/debt-calculator/",
        price: "חינם",
        isFree: true,
      },
    ],
  },
  {
    id: "demand",
    n: 3,
    title: "קיבלתי מכתב דרישה",
    subtitle: "מענה מסודר ובזמן",
    description: "עונים בזמן ובצורה מסודרת, לפני שזה מגיע לבית משפט.",
    color: EXIT_COLORS.terracotta.hex,
    colorMeta: EXIT_COLORS.terracotta,
    tools: [
      {
        title: "מענה למכתב התראה",
        description: "קיבלתם דרישת תשלום? מענה מסודר וברור.",
        href: "/services/demand-letter-response/",
        price: priceLabel("demand_letter_response"),
      },
    ],
  },
  {
    id: "sued",
    n: 4,
    title: "תבעו אותי",
    subtitle: "כתב הגנה והכנה לדיון",
    description: "בדקו את המועד שבהזמנה לדין. מגיעים לדיון מוכנים.",
    color: EXIT_COLORS.purple.hex,
    colorMeta: EXIT_COLORS.purple,
    tools: [
      {
        title: "כתב הגנה",
        description: "כתב הגנה לתביעה קטנה לפי הסעיפים שבתביעה ובהזמנה לדין.",
        href: "/services/statement-of-defense/",
        price: priceLabel("statement_of_defense"),
      },
      {
        title: "מגיעים מוכנים",
        description: "מעלים את כל החומר ומקבלים מסמך מסודר לדיון: חוזקות, חולשות, מה לשאול ומה להביא.",
        href: "/goready/",
        price: priceLabel("goready"),
      },
      {
        title: "מחשבון מועדים",
        description: "כמה ימים נשארו להגשה, לתגובה או לערעור.",
        href: "/tools/deadlines/",
        price: "חינם",
        isFree: true,
      },
    ],
  },
  {
    id: "contract",
    n: 5,
    title: "לפני שחותמים",
    subtitle: "חוזה עבודה ועסקאות",
    description: "יודעים מה כתוב בחוזה לפני שחותמים, או בונים חוזה מסודר.",
    color: EXIT_COLORS.ocean.hex,
    colorMeta: EXIT_COLORS.ocean,
    tools: [
      {
        title: "בדיקת חוזה עבודה",
        description: "מה כתוב בחוזה מול מה שסוכם, נושא אחרי נושא.",
        href: "/services/before-you-sign/",
        price: priceLabel("before_you_sign"),
      },
      {
        title: "בניית חוזה עבודה",
        description: "הסכם עבודה מותאם לשטח, עם נספח רכב.",
        href: "/services/contract-construction/",
        price: priceLabel("contract_check"),
      },
      {
        title: "ביטול עסקה",
        description: "הודעת ביטול חוקית ומנומקת.",
        href: "/services/deal-cancellation/",
        price: priceLabel("deal_cancellation"),
      },
      {
        title: "ייפוי כוח (כללי / לעניין מסוים)",
        description: "הסמכה בכתב לנציג לטיפול בפעולה מוגדרת (לא נוטריוני / לא מתמשך).",
        href: "/documents/agreements/power-of-attorney/",
        price: priceLabel("doc_agreement"),
      },
      {
        title: "כתב התחייבות",
        description: "התחייבות בכתב של לקוח, ספק או להחזר חוב במועד מוגדר.",
        href: "/documents/agreements/undertaking/",
        price: priceLabel("doc_agreement"),
      },
      {
        title: "הסכם נותן שירות / קבלן עצמאי",
        description: "הסכם עבודה עצמאית מותאם גם לסוכני שטח עצמאיים.",
        href: "/documents/agreements/independent-contractor/",
        price: priceLabel("doc_agreement"),
      },
      {
        title: "פרוטוקול ועד בית — בחירת ועד",
        description: "תיעוד אסיפת דיירים לבחירת נציגות הבית המשותף ודמי ועד.",
        href: "/documents/agreements/vaad-bayit-committee/",
        price: priceLabel("doc_agreement"),
      },
      {
        title: "פרוטוקול ועד בית — פתיחת חשבון בנק",
        description: "פרוטוקול החלטה לבנק ומינוי מורשי חתימה לחשבון הוועד.",
        href: "/documents/agreements/vaad-bayit-bank/",
        price: priceLabel("doc_agreement"),
      },
      {
        title: "כתב ערבות",
        description: "ערבות אישית לחוב או לחוזה עם תקרת סכום ברורה והסבר לערב.",
        href: "/documents/agreements/guarantee/",
        price: priceLabel("doc_agreement"),
      },
    ],
  },
  {
    id: "work",
    n: 6,
    title: "בעבודה",
    subtitle: "שכר, תנאים וזכויות",
    description: "מסדרים את הזכויות, השכר והמכתבים מול המעסיק.",
    color: EXIT_COLORS.teal.hex,
    colorMeta: EXIT_COLORS.teal,
    tools: [
      {
        title: "עובד מול מעסיק",
        description: "סידור זכויות עבודה, שכר ופיצויים לפני פנייה או תביעה.",
        href: "/services/employer-claim/",
        price: priceLabel("employer_claim"),
      },
      {
        title: "הרעת תנאים",
        description: "מכתב דרישה מנומק כשהתנאים בעבודה השתנו לרעה.",
        href: "/services/worsened-terms/",
        price: priceLabel("worsened_terms"),
      },
      {
        title: "מכתבים לעובדים",
        description: "התפטרות, דרישת שכר ושימוע.",
        href: "/services/labor/",
        price: `${priceLabel("doc_document")} / ${priceLabel("labor_resignation_standard")}`,
      },
    ],
  },
];
