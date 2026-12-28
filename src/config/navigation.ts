import { PRICES, type PriceId } from "./prices";
import { dropMatch } from "../lib/match-visibility.ts";
/**
 * Central Navigation Configuration (Single Source of Truth)
 * Al-Haasfalt.com - 21 Core Services Architecture
 */

export type LectureStatus = "soon" | "booking";
/**
 * Single-line switch for the homepage lecture banner (Item 30).
 * "soon" = waitlist ("בקרוב" + "עדכנו אותי"), "booking" = live booking ("לפרטים ולהזמנה").
 */
export const lectureStatus: LectureStatus = "booking"; // Oded 20.12.2026: the lecture is open for booking

export interface NavItem {
  href: string;
  label: string;
  desc: string;
  price?: string;
  /** Catalog id: the badge shows the live price (LivePrices) instead of a fixed number. */
  priceServiceId?: string;
  /** Text after the amount, e.g. " לאזור". */
  priceSuffix?: string;
  badge?: string;
  statusBadge?: string;
  icon?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/** Menu price from the catalog (build-time default; LivePrices updates it at runtime). */
function catalogPrice(serviceId: PriceId, suffix = ""): Pick<NavItem, "price" | "priceServiceId" | "priceSuffix" | "badge"> {
  const amount = PRICES[serviceId];
  const text = `${amount} ₪ מחיר סופי${suffix}`;
  return { price: text, badge: text, priceServiceId: serviceId, priceSuffix: suffix };
}

// Minimalist SVG Icons (w-5 h-5 delicate stroke)
export const navIcons = {
  contract: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  scale: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  match: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M10.5 10.5l3 3"/></svg>`,
  resume: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
  course: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,
  database: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  screening: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/><path d="m9.5 8 1.75 1.75L15 6.25"/></svg>`,
  onboarding: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  consulting: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><circle cx="12" cy="12" r="9"/><path d="m14.5 9.5-2 5-5 2 2-5z"/></svg>`,
  lectures: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M12 3v10"/><path d="M8.5 8a3.5 3.5 0 0 0 7 0"/><path d="M12 13v3"/><path d="M7 21h10"/><path d="M8 16h8l-1 5H9l-1-5Z"/></svg>`,
  blog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  calc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M8 18h.01M12 18h.01"/></svg>`,
  inbox: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>`,
};

export const HIDDEN_NAV_HREFS = new Set([
  "/documents/",
  "/services/statement-of-defense/",
  "/services/contract-construction/",
  "/services/contract-construction/?requestedBy=employee",
  "/services/contract-construction/?requestedBy=employer",
  "/services/before-you-sign/",
  "/services/employer-claim/",
  "/tools/evidence-index/",
  "/tools/onboarding-checklist/",
  "/services/field-agent-calculator/",
]);

/**
 * 1. קטגוריית "הסכמים ומשפט" / תביעות קטנות
 */
const legalItemsSource: NavGroup = {
  id: "legal",
  label: "תביעה קטנה: הגשה והגנה",
  items: [
    {
      href: "/services/contract-construction/?requestedBy=employee",
      label: "תבנית הסכם עבודה - צד סוכן",
      desc: "הסדרת יחסי עבודה, נספחי רכב ועמלות מדורגות",
      icon: navIcons.contract,
      badge: "הסכם עובד",
    },
    {
      href: "/services/contract-construction/?requestedBy=employer",
      label: "תבנית הסכם עבודה - צד מעסיק",
      desc: "הסדרת הסכם מותאם לשטח למניעת תביעות",
      icon: navIcons.contract,
      badge: "הסכם מעסיק",
    },
    {
      href: "/services/before-you-sign/",
      label: "צ'ק-ליסט בדיקת הסכם עבודה",
      desc: "מה כתוב בחוזה מול מה שסוכם: שכר, עמלות, רכב",
      icon: navIcons.check,
      ...catalogPrice("before_you_sign"),
    },
    {
      href: "/tools/deadlines/",
      label: "מחשבון מועדים — עד מתי מגישים?",
      desc: "דוח תנועה, כתב הגנה, ביטול קנייה — התאריך האחרון עם הסעיף בחוק",
      icon: navIcons.check,
      badge: "חינם",
    },
    {
      href: "/tools/evidence-index/",
      label: "רשימת נספחים ממוספרת",
      desc: "מסמכים לתיק בסדר ובמספור, דף אחד להדפסה",
      icon: navIcons.check,
      badge: "חינם",
    },
    {
      href: "/services/small-claim-filing/",
      label: "תביעה קטנה: הגשה והגנה",
      desc: "סידור החומר שלכם לטיוטת כתב תביעה או הגנה, עם הנחיות הגשה",
      icon: navIcons.scale,
      badge: "כתב תביעה",
      ...catalogPrice("small_claim_filing"),
    },
    {
      href: "/services/statement-of-defense/",
      label: "תבעו אותי (אני נתבע) — כתב הגנה",
      desc: "סידור החומר שלכם לטיוטת כתב הגנה מתביעה שקיבלתם",
      icon: navIcons.scale,
      badge: "כתב הגנה",
      ...catalogPrice("statement_of_defense"),
    },
    {
      href: "/services/driver-shield/",
      label: "מגן נהג",
      desc: "ערעור מנומק וביטול דוח משטרה או עירייה לפי סעיף 229",
      icon: navIcons.shield,
      badge: "מגן נהג",
      ...catalogPrice("driver_shield"),
    },
    {
      href: "/services/employer-claim/",
      label: "בירור זכויות ופנייה למעסיק",
      desc: "בית הדין לעבודה: עמלות, רכב, שימוע וזכויות שטח",
      icon: navIcons.scale,
      badge: "בית הדין לעבודה",
    },
    {
      href: "/goready/",
      label: "מגיעים מוכנים — הכנה לדיון",
      desc: "מגיעים מוכנים לדיון, גם כתובעים וגם כנתבעים · כלי הכנה והסבר, לא ייעוץ משפטי",
      icon: navIcons.scale,
      badge: "שירות דגל",
      ...catalogPrice("goready"),
    },
  ],
};

/**
 * 2. קטגוריית "סוכני שטח" / "גיוס ואבחון"
 */
const EMPLOYER_LEGAL_HREFS = ["/services/contract-construction/?requestedBy=employer"];

/** Agent view: small claims, driver shield and GoReady. */
export const agentLegalNavGroup: NavGroup = {
  id: "legal-agent",
  label: "תביעה קטנה: הגשה והגנה ומגן נהג",
  items: legalItemsSource.items.filter((i) => !EMPLOYER_LEGAL_HREFS.includes(i.href) && !HIDDEN_NAV_HREFS.has(i.href)),
};

/** Employer view: only non-hidden items. */
export const employerLegalNavGroup: NavGroup = {
  id: "legal-employer",
  label: "הסכמי העסקה למעסיקים",
  items: legalItemsSource.items.filter((i) => EMPLOYER_LEGAL_HREFS.includes(i.href) && !HIDDEN_NAV_HREFS.has(i.href)),
};

/** Every legal item (footer, sitemap) without hidden items. */
export const legalNavGroup: NavGroup = {
  id: "legal",
  label: "תביעה קטנה: הגשה והגנה",
  items: legalItemsSource.items.filter((i) => !HIDDEN_NAV_HREFS.has(i.href)),
};

export const agentCareerNavGroup: NavGroup = {
  id: "agent-career",
  label: "סוכני שטח וקריירה",
  items: [
    {
      href: "/services/cv/",
      label: "קורות חיים שמתאימים למשרה",
      desc: "שדרוג קובץ קיים או בנייה מאפס מותאמת לשטח ולדרישות המעסיק",
      icon: navIcons.resume,
      ...catalogPrice("cv_custom"),
    },
    {
      href: "/tools/ats-check/",
      label: "בדיקת ATS לקורות חיים — חינם",
      desc: "האם מערכות הסינון יקראו את קורות החיים שלכם. הקובץ לא נשלח לשום מקום",
      icon: navIcons.resume,
      badge: "חינם",
    },
    {
      href: "/database/",
      label: "מאגר הנתונים המסחרי B2B",
      desc: "מאגר אסטרטגי לסוכני שטח לפי ענף וטריטוריה",
      icon: navIcons.database,
      ...catalogPrice("database_access", " לאזור"),
    },
    {
      href: "/services/right-timing/",
      label: "בצומת החלטות (ניתוח עיתוי והחלטות)",
      desc: "תאריך עברי, מזל וגימטריה — ניתוח עיתוי למעבר, מו״מ וסגירת עסקה",
      icon: navIcons.target,
      ...catalogPrice("right_timing"),
    },
    {
      href: "/contact/",
      label: "צור קשר",
      desc: "מערכת פניות ישירה, טיפול בלקוחות ויצירת קשר",
      icon: navIcons.inbox,
      badge: "פניות",
    },
  ],
};


/**
 * 3. קטגוריית "מעסיקים וארגונים"
 */
export const employerNavGroup: NavGroup = {
  id: "employers",
  label: "מעסיקים וארגונים",
  items: [
    /* {
      href: "/services/match/",
      label: "שירות MATCH – איתור והתאמת סוכנים לארגון",
      desc: "איתור ושידוך סוכני שטח מנוסים וממוקדי טריטוריה",
      price: "חינם",
      icon: navIcons.match,
      badge: "MATCH",
    },
    {
      href: "/services/match-employer/",
      label: "גיוס וסינון סוכני שטח (MATCH)",
      desc: "איתור סוכני שטח בעלי ניסיון מוכח בענף שלכם",
      icon: navIcons.screening,
      badge: "MATCH",
    }, */
    {
      href: "/database/",
      label: "מאגר נתונים למעסיקים",
      desc: "מיפוי טריטוריות מסחרי ותשלום מאובטח באתר",
      icon: navIcons.database,
      ...catalogPrice("database_access", " לאזור"),
    },
  ],
};

/**
 * 4. קטגוריית ידע ומאגר
 */
export const knowledgeNavGroup: NavGroup = {
  id: "knowledge",
  label: "ידע ומאגר",
  items: [
    {
      href: "/blog/",
      label: "הבלוג המקצועי / מרכז הידע",
      desc: "31 מאמרים מעשיים, מדריכי שטח ופסיקת עבודה",
      icon: navIcons.blog,
      badge: "31 מאמרים",
    },
    {
      href: "/database/",
      label: "מיפוי שוק Field-Sales Market Intelligence",
      desc: "אינטליגנציה מסחרית ארצית ונקודות מכירה B2B",
      icon: navIcons.database,
      badge: "מודיעין שוק",
    },
  ],
};

// MATCH hidden until relaunch (src/lib/match-visibility.ts).
for (const group of [agentLegalNavGroup, employerLegalNavGroup, legalNavGroup, agentCareerNavGroup, employerNavGroup, knowledgeNavGroup]) {
  dropMatch(group.items, (i) => [i.href, i.label, i.desc, i.badge]);
}

// Groups mapped specifically for Desktop Agent view
export const desktopAgentNav: NavGroup[] = [
  agentCareerNavGroup,
  agentLegalNavGroup,
];

// Groups mapped specifically for Desktop Employer view
export const desktopEmployerNav: NavGroup[] = [
  { ...employerNavGroup, items: [...employerNavGroup.items, ...employerLegalNavGroup.items] },
];

// Complete 21 services list for verification & sitemap
export const all21Services: NavItem[] = [
  ...legalNavGroup.items,
  ...agentCareerNavGroup.items,
  ...employerNavGroup.items,
  ...knowledgeNavGroup.items,
];

// Single Source of Truth Navigation Links
export const NAV_LINKS = desktopAgentNav;
