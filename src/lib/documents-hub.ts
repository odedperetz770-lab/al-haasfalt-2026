/**
 * "כל מסמך ומסמך" section: one source for the desktop mega menu
 * (Header.astro), the mobile accordion (MobileMenu.astro) and the /documents/ hub.
 * Modules are planned only (status "soon") until each one is built and Oded
 * approves its wording. Item links point at the module's anchor on the hub
 * until the module's own page exists.
 */
/** `href` set = the item is built and live; without it the item shows "בקרוב". */
export type DocModuleItem = { id: string; label: string; href?: string };
export type DocModule = {
  id: string;        // anchor id on /documents/
  letter: "A" | "B" | "C" | "D";
  icon: string;      // emoji
  title: string;
  /** Approved short description shown on the hub card. */
  description: string;
  status: "soon" | "live";
  items: DocModuleItem[];
};

export const DOCS_SECTION_LABEL = "כל מסמך ומסמך";
/** The section name without the price: used where the assistant and the help chooser name the section. */
export const DOCS_SECTION_NAME = "כל מסמך ומסמך";
export const DOCS_HUB_HREF = "/documents/";

export const DOCS_STRIP = [
  { icon: "🔒", text: "ללא הרשמה" },
  { icon: "📩", text: "קובצי Word + PDF נקיים למסך ולמייל" },
];

export const DOC_MODULES: DocModule[] = [
  {
    id: "agreements",
    letter: "A",
    icon: "📂",
    title: "כל הסכם והסכם",
    description: "חוזים, הסכמים וכתבים מוכנים לחתימה: שכירות, זיכרון דברים, NDA, ייפוי כוח, התחייבות, קבלן עצמאי, פרוטוקול ועד בית וכתב ערבות.",
    status: "live",
    items: [
      { id: "apartment-lease", label: "חוזה שכירות דירה", href: "/documents/agreements/lease/" },
      { id: "modular-mou", label: "זיכרון דברים מודולרי", href: "/documents/agreements/mou/" },
      { id: "nda", label: "הסכם סודיות NDA", href: "/documents/agreements/nda/" },
      { id: "power-of-attorney", label: "ייפוי כוח (כללי / לעניין מסוים)", href: "/documents/agreements/power-of-attorney/" },
      { id: "undertaking", label: "כתב התחייבות", href: "/documents/agreements/undertaking/" },
      { id: "independent-contractor", label: "הסכם נותן שירות / קבלן עצמאי", href: "/documents/agreements/independent-contractor/" },
      { id: "vaad-bayit-committee", label: "פרוטוקול ועד בית — בחירת ועד", href: "/documents/agreements/vaad-bayit-committee/" },
      { id: "vaad-bayit-bank", label: "פרוטוקול ועד בית — פתיחת חשבון בנק", href: "/documents/agreements/vaad-bayit-bank/" },
      { id: "guarantee", label: "כתב ערבות", href: "/documents/agreements/guarantee/" },
    ],
  },
  {
    id: "letters",
    letter: "B",
    icon: "📄",
    title: "כל מכתב ומכתב",
    description: "מכתבים ליחסי עבודה ולגביית חוב, עם בדיקה של מה שחסר לפני התשלום.",
    status: "live",
    items: [
      { id: "demand-letter", label: "תבנית פנייה מוקדמת / דרישת תשלום עצמית", href: "/documents/letters/demand/" },
      { id: "hearing-summons", label: "זימון לשימוע", href: "/documents/letters/hearing/" },
      { id: "termination-resignation", label: "מכתב פיטורין/התפטרות", href: "/documents/letters/termination/" },
      { id: "employment-terms-notice", label: "הודעה על תנאי עבודה", href: "/documents/letters/conditions/" },
    ],
  },
  {
    id: "proofreading",
    letter: "C",
    icon: "✍️",
    title: "כל הגהה והגהה",
    description: "הגהה וליטוש של כל טקסט, בטון שבוחרים, עם פירוט של כל תיקון.",
    status: "live",
    items: [
      { id: "proofread-polish", label: "הגהה וליטוש ניסוחים", href: "/documents/proofreading/" },
    ],
  },
  {
    id: "articles",
    letter: "D",
    icon: "📝",
    title: "כל מאמר ומאמר",
    description: "מאמר לבלוג לפי מה שהלקוחות מחפשים בגוגל, עם תיאורי מטא ופוסט.",
    status: "live",
    items: [
      { id: "niche-blog-article", label: "מחולל מאמרים לבלוג לפי נישה", href: "/documents/articles/" },
    ],
  },
];

export const docModuleHref = (m: DocModule) => `${DOCS_HUB_HREF}#${m.id}`;
export const docItemHref = (m: DocModule, it: DocModuleItem) => it.href ?? docModuleHref(m);
