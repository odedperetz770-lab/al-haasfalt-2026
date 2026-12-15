/**
 * /legal/ , אספלט ליגל home (13.12.2026, junction command).
 * Group names are Oded's (junction-command.txt). Item names and one-line descriptions are the ones the site already uses
 * in its menus and cards (src/consts.ts, HomeServicesCarousel). No new services, no prices here.
 */
export type LegalItem = { href: string; label: string; desc?: string };
export type LegalGroup = { id: string; title: string; items: LegalItem[] };

export const LEGAL_PAGE = {
  seo: {
    title: "אספלט ליגל: דוחות, תביעות, מכתבים וחוזים | על האספלט",
    description: "אספלט ליגל: דוחות, תביעות, מכתבים וחוזים. בוחרים מה קרה לכם ומקבלים מסמך מסודר, בשירות עצמי.",
  },
  title: "אספלט ליגל",
  subtitle: "דוחות, תביעות, מכתבים וחוזים",
  groups: [
    {
      id: "ticket",
      title: "קיבלתי דוח",
      items: [{ href: "/services/driver-shield/", label: "מגן נהג וערעורים", desc: "ערעור דוחות תנועה בקווי חלוקה" }],
    },
    {
      id: "owed",
      title: "חייבים לי כסף",
      items: [
        { href: "/services/small-claim-filing/", label: "תביעה קטנה", desc: "סידור החומר שלכם לטיוטת כתב תביעה או כתב הגנה, בכלי AI" },
        { href: "/services/deposit-recovery/", label: "השבת פיקדון", desc: "דירה, רכב, ציוד או מקדמה שלא הוחזרו" },
        { href: "/services/flight-compensation/", label: "פיצוי על טיסה", desc: "ביטול, הקדמה או עיכוב טיסה" },
        { href: "/services/consumer/spam/", label: "פיצוי על הודעות ספאם", desc: "עד 1,000 ₪ לכל הודעה" },
        { href: "/services/consumer/technician/", label: "פיצוי על איחור טכנאי", desc: "עד 600 ₪ לפי חוק הגנת הצרכן" },
      ],
    },
    {
      id: "demand",
      title: "קיבלתי מכתב דרישה",
      items: [
        { href: "/services/demand-letter-response/", label: "מענה למכתב התראה", desc: "קיבלתם דרישת תשלום? מענה מסודר" },
        { href: "/services/statement-of-defense/", label: "כתב הגנה", desc: "מענה מסודר ומנומק כנתבע בתוך חלון 30 הימים." },
      ],
    },
    {
      id: "sign",
      title: "לפני שחותמים",
      items: [
        { href: "/services/before-you-sign/", label: "בדיקת חוזה עבודה", desc: "השוואה אוטומטית: מה כתוב בחוזה מול מה שסוכם" },
        { href: "/services/contract-construction/", label: "בניית חוזה עבודה", desc: "הסכם עבודה מותאם לשטח עם נספח רכב" },
      ],
    },
    {
      id: "docs",
      title: "מסמכים והסכמים",
      items: [
        { href: "/documents/", label: "מסמכים ותבניות" },
        { href: "/documents/letters/demand/", label: "מכתבי התראה מסחריים", desc: "דרישת תשלום והתראה לפני תביעה B2B" },
        { href: "/services/labor/", label: "מכתבים לעובדים", desc: "התפטרות, דרישת שכר ושימוע" },
        { href: "/services/worsened-terms/", label: "הרעת תנאים", desc: "מכתב דרישה מנומק לדיני עבודה" },
        { href: "/services/deal-cancellation/", label: "ביטול עסקה", desc: "הודעת ביטול חוקית ומנומקת" },
        { href: "/services/employer-claim/", label: "עובד מול מעסיק", desc: "סידור זכויות עבודה, שכר ופיצויים לפני פנייה או תביעה." },
        { href: "/goready/", label: "מגיעים מוכנים", desc: "לכל דיון: מעלים חומרים, מקבלים מסמך מסודר לדיון" },
      ],
    },
    {
      id: "calc",
      title: "מחשבונים",
      items: [
        { href: "/tools/deadlines/", label: "מחשבון מועדים", desc: "חישוב מדויק של ימים ומועדים משפטיים להגשה, תגובה או ערעור." },
        { href: "/tools/debt-calculator/", label: "מחשבון חוב וריבית", desc: "חישוב מהיר של ריבית פיגורים לפי סכום, תאריך ובסיס החישוב שבחרתם." },
      ],
    },
  ] as LegalGroup[],
};
