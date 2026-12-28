/**
 * "אתר תדמית לעסק" (stage 1, 28.12.2026): the offer, the add-ons and the demo sites.
 * Stage 1 has no checkout, so these prices live here and NOT in config/prices.ts
 * (that file feeds PayPal and the schema price range). Stage 2 moves them there.
 */
export const BW_PATH = "/services/business-website/";
/**
 * false = live at its address for Oded to test, but not in the menus, the service lists or the sitemap, and noindex.
 * Turn to true to open the service to the public (28.12.2026).
 */
export const BW_LISTED: boolean = false;
export const START_PATH = `${BW_PATH}start/`;
export const TERMS_PATH = `${BW_PATH}terms/`;
/** The questionnaire, opened with what was already chosen on the sales page. */
export function startHref(style?: string | null, addonIds: readonly string[] = []): string {
  const q = new URLSearchParams([...(isDemoId(style) ? [["style", style as string]] : []), ...ADDONS.filter((a) => addonIds.includes(a.id)).map((a) => ["addon", a.id])]);
  return `${START_PATH}${q.size ? `?${q}` : ""}`;
}
export const DEMO_BASE = "/demo/business-website/";

export const OFFER = {
  basePrice: 1199,
  /** Two more years (domain + hosting) after the first two. Oded, 28.12.2026: was 105, he suggested 169. */
  renewal: 169,
  renewalYears: 2,
  /** Small updates after launch (Oded, 28.12.2026): free per year, then a fixed price each. */
  freeUpdatesPerYear: 4,
  extraUpdate: 49,
  /** From the moment we have the client's material. */
  sketchDays: 14,
} as const;

export const ADDONS = [
  { id: "brand", price: 299, title: "מיתוג לפייסבוק", desc: "לוגו נקי, תמונת פרופיל, קאבר ו-3 תמונות שיווקיות" },
  { id: "images", price: 149, title: "5 תמונות שיווקיות נוספות", desc: "לפייסבוק ולוואטסאפ" },
  { id: "years4", price: 150, title: "עוד שנתיים מראש", desc: "דומיין ואחסון ל-4 שנים במקום לשנתיים" },
] as const;
export type AddonId = (typeof ADDONS)[number]["id"];

/** Short questions asked up front (Oded, 28.12.2026). They change what we prepare, not the price shown. */
export const BRIEF = [
  { id: "photos", label: "יש לי תמונות של עבודות" },
  { id: "nophotos", label: "אין לי תמונות, תבחרו עבורי תמונות מורשות" },
  { id: "reviews", label: "יש לי המלצות אמיתיות מלקוחות" },
  { id: "email", label: "אני רוצה מייל עם שם העסק, לא Gmail" },
  { id: "domain", label: "כבר יש לי דומיין" },
] as const;

export const PULSE_LABELS = ["היום", "באישור הסקיצה", "בעלייה לאוויר"] as const;

/** Three payments that always add up to the total; the extra shekels go to the earlier ones (1,199 = 400 + 400 + 399). */
export function pulses(total: number): [number, number, number] {
  const base = Math.floor(total / 3);
  const rest = total - base * 3;
  return [base + (rest > 0 ? 1 : 0), base + (rest > 1 ? 1 : 0), base];
}

export function orderTotal(addonIds: readonly string[]): number {
  return OFFER.basePrice + ADDONS.filter((a) => addonIds.includes(a.id)).reduce((sum, a) => sum + a.price, 0);
}

export const DEMOS = [
  { id: "contractor", name: "קור וזרם", field: "מיזוג אוויר וחשמל", mood: "תעשייתי וישיר", swatch: ["#262b2d", "#f4c400", "#eceeec"] },
  { id: "clinic", name: "קליניקת מרווה", field: "פיזיותרפיה ושיקום", mood: "בהיר ורגוע", swatch: ["#5E7F6B", "#DCE7DD", "#F6F7F4"] },
  { id: "advisor", name: "מפתח משכנתאות", field: "ייעוץ משכנתאות", mood: "שקט ומכובד", swatch: ["#12393b", "#e0d3b3", "#efe8da"] },
  { id: "fitness", name: "סטודיו דופק", field: "אימונים אישיים ותזונה", mood: "אנרגטי ונועז", swatch: ["#1b1a19", "#c81f2b", "#f1efe9"] },
  { id: "catering", name: "שולחן פתוח", field: "קייטרינג בוטיק", mood: "חם ומזמין", swatch: ["#5A1426", "#C79A4B", "#FAF1E4"] },
] as const;
export type DemoId = (typeof DEMOS)[number]["id"];

export const isDemoId = (v: string | null | undefined): v is DemoId => DEMOS.some((d) => d.id === v);
export const demoHref = (id: DemoId) => `${DEMO_BASE}${id}/`;

/** The site's contact form, filled in with what the visitor chose. No direct contact details (CLAUDE.md rule 1). */
export function contactHref(style?: string | null, addonIds: readonly string[] = [], briefIds: readonly string[] = []): string {
  const demo = DEMOS.find((d) => d.id === style);
  const extras = ADDONS.filter((a) => addonIds.includes(a.id));
  const lines = [
    "אני רוצה אתר תדמית לעסק.",
    ...(demo ? [`סגנון שאהבתי: ${demo.name} (${demo.field})`] : []),
    ...(extras.length ? [`תוספות: ${extras.map((a) => a.title).join(", ")}`] : []),
    ...BRIEF.filter((b) => briefIds.includes(b.id)).map((b) => b.label),
    `מחיר שהוצג: ${orderTotal(addonIds).toLocaleString("en-US")} ₪, מחיר סופי`,
    "תחום העסק ואזור הפעילות: ",
  ];
  return `/contact/?service=business-website&message=${encodeURIComponent(lines.join("\n"))}`;
}
