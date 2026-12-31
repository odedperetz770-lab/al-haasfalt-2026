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
export const BW_LISTED: boolean = true;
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
  // Oded, 29.12.2026. Follows the question "do you have a domain" in the order, in both directions.
  { id: "domain", price: 65, title: "חיבור דומיין שכבר יש לך", desc: "מכוונים אותו לאתר החדש. הוא נשאר רשום אצלך, ואת החידוש שלו ממשיכים לשלם לחברה שבה הוא רשום" },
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

/** The whole package in one payment, before the work begins: 7% less (Oded, 28.12.2026). */
export const PREPAY_OFF = 7;
export const prepaid = (total: number): number => Math.round((total * (100 - PREPAY_OFF)) / 100);

/** What people get when the service is shared (wording approved by Oded, 1.1.2027). */
export const SHARE_PATH = "/site/";
export const SHARE_IMAGE = "/images/business-website/og-share-2.jpg";
export const shareMessage = (site = "https://al-haasfalt.com"): string =>
  [`*אתר תדמית ברמה קולנועית.* ${OFFER.basePrice.toLocaleString("en-US")} ₪ מחיר סופי, ב-3 תשלומים. כולל סרט פתיחה, דומיין ואחסון לשנתיים.`,
    `👀 אתרים לדוגמה: ${site}${BW_PATH}#demos`, `📋 מה מקבלים ואיך מזמינים: ${site}${BW_PATH}`].join("\n");

export function orderTotal(addonIds: readonly string[]): number {
  return OFFER.basePrice + ADDONS.filter((a) => addonIds.includes(a.id)).reduce((sum, a) => sum + a.price, 0);
}

/** kind: what the business is, first thing a visitor reads; name: the invented name of the sample.
 * colors: five palettes of the same site, [base, accent]. The demo switches between them with [data-colors]. */
export const DEMOS = [
  { id: "tiles", kind: "קרמיקה, סניטריה ושיש", name: "אבן ומים", field: "אולם תצוגה לקרמיקה, שיש וסניטריה", mood: "מדויק ויוקרתי", swatch: ["#1c2a32", "#c4965a", "#edefec"], colors: [["#1c2a32", "#edefec"], ["#24362b", "#d3b36a"], ["#4a2a22", "#e0a078"], ["#24272a", "#c9d2d6"], ["#38313f", "#d6b3c4"]] },
  { id: "renovation", kind: "שיפוצים", name: "נועה אבני", field: "קבלנית שיפוצים", mood: "ישיר ומסודר", swatch: ["#2f5a4c", "#a8452c", "#f1f2ee"], colors: [["#2f5a4c", "#a8452c"], ["#5a3327", "#c98a5e"], ["#33363a", "#8f3b30"], ["#4b3a52", "#a5673f"], ["#3f4a28", "#b5533c"]] },
  { id: "contractor", kind: "חשמלאי ומיזוג", name: "קור וזרם", field: "מיזוג אוויר וחשמל", mood: "תעשייתי וישיר", swatch: ["#1d1a17", "#f4c400", "#f0ebe2"], colors: [["#1d1a17", "#f4c400"], ["#171b17", "#7fd18b"], ["#1f1716", "#f0785a"], ["#16222e", "#9cc9e6"], ["#1b1b1c", "#ec5a48"]] },
  { id: "clinic", kind: "קליניקה ומטפלים", name: "קליניקת מרווה", field: "פיזיותרפיה ושיקום", mood: "חם ורגוע", swatch: ["#46604f", "#e6d3ba", "#f1e6d6"], colors: [["#46604f", "#f1e6d6"], ["#8d4650", "#f7e8e1"], ["#33342f", "#eceae2"], ["#35566b", "#e6edf0"], ["#64486b", "#f1eaf0"]] },
  { id: "advisor", kind: "יועצים", name: "מפתח משכנתאות", field: "ייעוץ משכנתאות", mood: "שקט ומכובד", swatch: ["#0f3032", "#f2e7d3", "#f2e7d3"], colors: [["#0f3032", "#f2e7d3"], ["#3c1722", "#f6e8dc"], ["#2f3620", "#f0ecd8"], ["#1d2c3f", "#ece7dc"], ["#3a3733", "#f3f0ea"]] },
  { id: "fitness", kind: "מאמן אישי וחדר כושר", name: "סטודיו דופק", field: "אימונים אישיים ותזונה", mood: "אנרגטי ונועז", swatch: ["#191412", "#c81f2b", "#efe6da"], colors: [["#191412", "#c81f2b"], ["#14180f", "#c3e03c"], ["#1a1420", "#f3b6c0"], ["#101a22", "#7fc4e0"], ["#1a1712", "#f0b429"]] },
  { id: "catering", kind: "קייטרינג ואוכל", name: "שולחן פתוח", field: "קייטרינג בוטיק", mood: "חם ומזמין", swatch: ["#21110b", "#5a1426", "#f8ead6"], colors: [["#5a1426", "#f8ead6"], ["#3f4f1e", "#f3f0d9"], ["#a8331f", "#ffeadb"], ["#1f4c4a", "#e9efe6"], ["#7d4b0e", "#fbf0d8"]] },
  { id: "flowers", kind: "חנות פרחים", name: "עלי כותרת", field: "חנות פרחים", mood: "בהיר וצבעוני", swatch: ["#1f4a34", "#f6d3da", "#fff6f3"], colors: [["#1f4a34", "#f6d3da"], ["#7a2338", "#f3e7a9"], ["#5a3a1c", "#f9d7a8"], ["#45305a", "#e2d0ee"], ["#234457", "#cfe2ea"]] },
  { id: "wood", kind: "נגרייה", name: "שבבים", field: "נגרייה ורהיטים בהזמנה", mood: "טבעי ושורשי", swatch: ["#2b1d13", "#ecdcc2", "#ecdcc2"], colors: [["#2b1d13", "#ecdcc2"], ["#24392d", "#e6dcc0"], ["#a8432a", "#efe8dc"], ["#1f2b33", "#e4e2d8"], ["#3a3a2c", "#f0e9d2"]] },
  { id: "barber", kind: "מספרה", name: "קו ישר", field: "מספרה לגברים", mood: "נקי ומודרני", swatch: ["#17181a", "#c5282f", "#f3f1ec"], colors: [["#17181a", "#c5282f"], ["#17352a", "#cfe3d4"], ["#3a1c2a", "#f0b9a8"], ["#1b2a3c", "#cad8e2"], ["#2a2018", "#e2cfb3"]] },
  { id: "stage", kind: "אנשי ציבור ויוצרים", name: "ישראל ישראלי", field: "מרצים, אמנים ואנשי ציבור", mood: "דרמטי ומרשים", swatch: ["#131112", "#eab0b9", "#f4ece9"], colors: [["#131112", "#eab0b9"], ["#13241f", "#e9e2b8"], ["#4a1420", "#f6e3d6"], ["#12202f", "#bcd8e6"], ["#241a2e", "#d9c4ea"]] },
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
