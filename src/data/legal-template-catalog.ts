/**
 * Legal document templates for the /templates/legal/ gallery. Each paid
 * template has a real preview at /doc-preview/{id} (fictional details) and
 * leads to its service; the free formats link to their own fill-in pages.
 * Legal bases follow the service knowledge packs and the documents themselves.
 */
import { DOCUMENT_FORMATS } from "./document-formats";

export type LegalCategory = "small-claims" | "demand" | "traffic" | "employment";

export const LEGAL_CATEGORY_LABELS: Record<LegalCategory, string> = {
  "small-claims": "תביעות קטנות",
  demand: "מכתבי דרישה",
  traffic: "תעבורה ודוחות",
  employment: "עבודה וחוזים",
};

export interface LegalTemplateCard {
  id: string;
  title: string;
  category: LegalCategory;
  short: string;
  /** Laws the document rests on (names only, no section quoted beyond what the service uses). */
  legalBasis: string[];
  /** What the customer prepares / fills. */
  fields: string[];
  minutes: number;
  /** Paid service page or the free fill-in page. */
  href: string;
  free: boolean;
  /** Real A4 preview, when there is one. */
  previewId?: string;
}

const PAID: LegalTemplateCard[] = [
  {
    id: "small-claim-filing", title: "כתב תביעה קטנה", category: "small-claims", previewId: "small-claim-filing",
    short: "כתב תביעה מסודר: צדדים, ציר זמן, סכום הסעד ונספחים ממוספרים, מוכן להגשה בנט המשפט.",
    legalBasis: ["תקנות שיפוט בתביעות קטנות (סדרי דין), התשל״ז-1976", "חוק הגנת הצרכן, התשמ״א-1981"],
    fields: ["פרטי התובע והנתבע", "מה קרה ומתי", "סכום התביעה", "ראיות (קבלות, התכתבות)"], minutes: 10,
    href: "/services/small-claim-filing/", free: false,
  },
  {
    id: "statement-of-defense", title: "כתב הגנה בתביעה קטנה", category: "small-claims", previewId: "statement-of-defense",
    short: "תשובה מסודרת לכל טענה בכתב התביעה, עם הגרסה שלכם והראיות, מוכנה להגשה.",
    legalBasis: ["תקנות שיפוט בתביעות קטנות (סדרי דין), התשל״ז-1976"],
    fields: ["כתב התביעה שקיבלתם", "התשובה לכל טענה", "ראיות", "מועד ההמצאה"], minutes: 12,
    href: "/services/statement-of-defense/", free: false,
  },
  {
    id: "worsened-terms", title: "מכתב דרישה — הרעת תנאים", category: "demand", previewId: "worsened-terms",
    short: "מכתב דרישה למעסיק על שינוי חד-צדדי בתנאי העבודה, עם הראיות כנספחים ומועד לתגובה.",
    legalBasis: ["חוק פיצויי פיטורים, התשכ״ג-1963 (הרעה מוחשית בתנאים)", "חוק הודעה לעובד ולמועמד לעבודה, התשס״ב-2002"],
    fields: ["פרטי המעסיק", "מה השתנה ומתי", "סכום, אם יש", "ראיות"], minutes: 8,
    href: "/services/worsened-terms/", free: false,
  },
  {
    id: "deposit-recovery", title: "מכתב דרישה — השבת פיקדון", category: "demand", previewId: "deposit-recovery",
    short: "דרישה מנומקת להחזר פיקדון שלא הוחזר, עם הסכום, המועד והראיות.",
    legalBasis: ["חוק עשיית עושר ולא במשפט, התשל״ט-1979", "חוק החוזים (חלק כללי), התשל״ג-1973"],
    fields: ["למי הופקד ומתי", "הסכום", "ראיות להפקדה ולהחזרה"], minutes: 6,
    href: "/services/deposit-recovery/", free: false,
  },
  {
    id: "deal-cancellation", title: "הודעת ביטול עסקה ודרישת החזר", category: "demand", previewId: "deal-cancellation",
    short: "הודעת ביטול מנומקת לעוסק ודרישה להחזר הכסף בתוך המועד שבחוק.",
    legalBasis: ["חוק הגנת הצרכן, התשמ״א-1981", "תקנות הגנת הצרכן (ביטול עסקה), התשע״א-2010"],
    fields: ["פרטי העוסק", "מה נקנה ומתי", "הסכום", "קבלה או אישור הזמנה"], minutes: 6,
    href: "/services/deal-cancellation/", free: false,
  },
  {
    id: "driver-shield", title: "בקשה לביטול דוח תנועה או חניה", category: "traffic", previewId: "driver-shield",
    short: "טיוטת מכתב לרשות שהנפיקה את הדוח, עם ההנחיה לאן ואיך מגישים.",
    legalBasis: ["פקודת התעבורה [נוסח חדש]", "חוק הפרות תעבורה מינהליות, התשפ״ד-2024"],
    fields: ["צילום הדוח", "מה קרה בשטח", "ותק ברישיון"], minutes: 5,
    href: "/services/driver-shield/", free: false,
  },
  {
    id: "contract-construction", title: "חוזה עבודה לסוכן שטח", category: "employment", previewId: "contract-construction",
    short: "חוזה עבודה מלא: שכר, עמלות, רכב, הודעה מוקדמת וסודיות, לפי מה שסוכם.",
    legalBasis: ["חוק הודעה לעובד ולמועמד לעבודה, התשס״ב-2002", "חוק שכר מינימום, התשמ״ז-1987"],
    fields: ["פרטי המעסיק והעובד", "שכר ועמלות", "רכב והטבות", "תקופת ניסיון והודעה מוקדמת"], minutes: 10,
    href: "/services/contract-construction/", free: false,
  },
];

const FREE: LegalTemplateCard[] = DOCUMENT_FORMATS.map((f) => ({
  id: f.id,
  title: f.title,
  category: "employment" as LegalCategory,
  short: f.short,
  legalBasis: [],
  fields: f.fields.slice(0, 4).map((x) => x.label),
  minutes: Math.max(3, Math.round(f.fields.length / 2)),
  href: `/templates/${f.id}/`,
  free: true,
}));

export const LEGAL_TEMPLATE_CATALOG: LegalTemplateCard[] = [...PAID, ...FREE];
