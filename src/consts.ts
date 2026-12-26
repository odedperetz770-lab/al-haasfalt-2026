import { dropMatch } from "./lib/match-visibility.ts";
import { PRICES, priceLabel } from "./config/prices.ts";
export const SITE_NAME = "על האספלט";
export const SITE_URL = "https://al-haasfalt.com";
export const SITE_DESCRIPTION =
  "על האספלט: כלים דיגיטליים בשירות עצמי — קורות חיים מותאמים למשרה, תביעה קטנה, כתב הגנה, מגן נהג, בצומת החלטות, הכנה לדיון, מאגר עסקים B2B והרצאות. עודד פרץ.";

export const CONTACT = {
  location: "ישראל",
};

export const ANALYTICS = {
  gaMeasurementId: "G-7LVHP37MB0",
  gtmContainerId: "",
};

/** HTML-tag token from Search Console. Empty until Oded pastes it. File verify: /googleca8537fd225573e5.html */
export const SEARCH_CONSOLE = {
  googleSiteVerification: "",
};

export const PAYPAL = {
  clientId: "AUMpLrWIa2tQsFMxPzmPy_xoRRgVaMSduSKSuzst26WtqyWNBDM6pxmcFmtqBOmXuFOZTA57Gvl7YoT3",
  currency: "ILS",
  sandbox: false,
};

export const INDEXNOW_KEY = "ab05f1ce6052112f245383b2ca805625";

export const SOCIAL = {
  facebook: "https://www.facebook.com/profile.php?id=61568478185680",
  linkedin: "https://www.linkedin.com/in/oded-peretz-535610257/",
};

export const RESUME_TARGET_DOMAINS = [
  { value: "field-sales", label: "מכירות שטח" },
  { value: "construction", label: "בנייה וחומרי בניין" },
  { value: "industry", label: "תעשייה ואספקה טכנית" },
  { value: "hightech", label: "הייטק וציוד טכנולוגי" },
] as const;

export const RESUME_UPLOAD = {
  maxFileBytes: 5 * 1024 * 1024, // 5MB — same cap as cv-polish-config
  acceptedTypes: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  acceptedExtensions: [".pdf", ".docx"],
};

export const LEGAL = {
  termsVersion: "2026-11-05",
};

/**
 * Intro "site loading" splash overlay (first visit per browser session only).
 * Set to false to disable site-wide without removing the component.
 */
export const SHOW_LOADING_SPLASH = false;

export type NavChild = {
  href: string;
  label: string;
  description?: string;
  eyebrow?: string;
  /** Optional inline SVG for mega-menu tiles. */
  icon?: string;
  /** When set, /api/prices replaces the eyebrow with the live admin price. */
  priceServiceId?: string;
};

export type NavLink = {
  href: string;
  label: string;
  /** Circular MATCH CTA in Header — not a text nav item. */
  featured?: boolean;
  children?: NavChild[];
};

export type ServiceOrbId = "match" | "right-timing" | "database";

/** Circular CTAs in Header (not text nav). Links stay /services/match/, /services/right-timing/, /database/. */
export const SERVICE_ORBS: { href: string; service: ServiceOrbId; label: string }[] = [
  { href: "/services/match/", service: "match", label: "MATCH" },
  { href: "/services/right-timing/", service: "right-timing", label: "בצומת החלטות" },
  { href: "/database/", service: "database", label: "מאגר" },
];

/** Single source of truth for Header + MobileMenu — 4-pillar navigation architecture */
export const NAV_LINKS: NavLink[] = [
  {
    href: "/services/#field-people",
    label: "סוכני שטח",
    children: [
      { href: "/services/match/", label: "שירות MATCH – התאמת משרות וסוכני שטח", description: "מנוע התאמה אישי לפי אזור וענף בדיסקרטיות מלאה", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M10.5 10.5l3 3"/></svg>` },
      { href: "/database/", label: "מאגר לקוחות B2B", description: "מאגר אסטרטגי לפי ענף וטריטוריה", eyebrow: `${PRICES.database_access} ₪ כולל מע״מ לקטגוריה`, icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>` },
      { href: "/services/match-candidate/", label: "איתור משרות שטח בדיסקרטיות", description: "מנוע התאמה אישי לפי אזור וענף", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M10.5 10.5l3 3"/></svg>` },
      { href: "/tools/ats-check/", label: "בדיקת קורות חיים בחינם", description: "האם מערכות הסינון יקראו אותם?", eyebrow: "חינם", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/services/cv/", label: "קורות חיים שמתאימים למשרה", description: "בנייה מאפס או שדרוג מותאם למערכות גיוס ומעסיקים", eyebrow: priceLabel("cv_polish"), priceServiceId: "cv_custom", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/shetach/jobs/", label: "לוח משרות לסוכני שטח", description: "משרות שטח מכל הארץ, עם התאמת קורות חיים לכל משרה", eyebrow: "חינם", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>` },
      { href: "/services/right-timing/", label: "בצומת החלטות", description: "תזמון מהלכי קריירה ומעברי תפקיד", eyebrow: priceLabel("right_timing"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>` },
    ],
  },
  {
    href: "/services/#employers",
    label: "מעסיקים",
    children: [
      { href: "/services/match/", label: "שירות MATCH – איתור והתאמת סוכנים לארגון", description: "איתור ושידוך סוכני שטח מנוסים וממוקדי טריטוריה", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M10.5 10.5l3 3"/></svg>` },
      { href: "/services/match-employer/", label: "איתור ושידוך סוכני שטח", description: "איתור סוכני שטח מנוסים וממוקדים", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>` },
      { href: "/database/", label: "מאגר B2B לעסקים", description: "מיפוי טריטוריות מסחרי", eyebrow: `${PRICES.database_access} ₪ כולל מע״מ לקטגוריה`, icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>` },
    ],
  },
  {
    href: "/services/legal-tech/",
    label: "עזרה משפטית בלי עורך דין",
    children: [
      { href: "/services/small-claim-filing/", label: "מחולל תביעות קטנות והגנה", description: "סידור החומר שלכם לטיוטת כתב תביעה או כתב הגנה, בכלי AI", eyebrow: priceLabel("small_claim_filing"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M5 7h14"/><path d="m5 7-3 6a3 3 0 0 0 6 0z"/><path d="m19 7-3 6a3 3 0 0 0 6 0z"/><path d="M8 21h8"/></svg>` },
      { href: "/goready/", label: "מגיעים מוכנים", description: "לכל דיון: מעלים חומרים, מקבלים מסמך מסודר לדיון", eyebrow: priceLabel("goready"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>` },
      { href: "/documents/letters/demand/", label: "מכתבי התראה מסחריים", description: "דרישת תשלום והתראה לפני תביעה B2B", eyebrow: priceLabel("doc_document"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/services/before-you-sign/", label: "בדיקת חוזה עבודה", description: "השוואה אוטומטית: מה כתוב בחוזה מול מה שסוכם", eyebrow: priceLabel("before_you_sign"), priceServiceId: "before_you_sign", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>` },
      { href: "/services/driver-shield/", label: "מגן נהג וערעורים", description: "ערעור על דוחות חניה, עירוניים ומשטרה", eyebrow: priceLabel("driver_shield"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>` },
      { href: "/services/contract-construction/", label: "בניית חוזה עבודה", description: "הסכם עבודה מותאם לשטח עם נספח רכב", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>` },
      { href: "/services/worsened-terms/", label: "הרעת תנאים", description: "מכתב דרישה מנומק לדיני עבודה", eyebrow: priceLabel("worsened_terms"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/services/deposit-recovery/", label: "השבת פיקדון", description: "דירה, רכב, ציוד או מקדמה שלא הוחזרו", eyebrow: priceLabel("deposit_recovery"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/services/labor/", label: "מכתבים לעובדים", description: "התפטרות, דרישת שכר ושימוע", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/services/demand-letter-response/", label: "מענה למכתב התראה", description: "קיבלתם דרישת תשלום? מענה מסודר", eyebrow: priceLabel("demand_letter_response"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
      { href: "/services/flight-compensation/", label: "פיצוי על טיסה", description: "ביטול, הקדמה או עיכוב טיסה", eyebrow: priceLabel("flight_compensation"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16l20-8-4 10-6-3-3 4v-5z"/></svg>` },
      { href: "/services/consumer/spam/", label: "פיצוי על הודעות ספאם", description: "עד 1,000 ₪ לכל הודעה", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>` },
      { href: "/services/consumer/technician/", label: "פיצוי על איחור טכנאי", description: "עד 600 ₪ לפי חוק הגנת הצרכן", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/></svg>` },
      { href: "/services/deal-cancellation/", label: "ביטול עסקה", description: "הודעת ביטול חוקית ומנומקת", eyebrow: priceLabel("deal_cancellation"), icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>` },
    ],
  },
  { href: "/blog/", label: "ידע ומאמרים" },
];

// MATCH hidden until relaunch (src/lib/match-visibility.ts).
dropMatch(SERVICE_ORBS, (o) => [o.href, o.label]);
for (const link of NAV_LINKS) if (link.children) dropMatch(link.children, (c) => [c.href, c.label, c.description, c.eyebrow]);
dropMatch(NAV_LINKS, (l) => [l.href, l.label]);
