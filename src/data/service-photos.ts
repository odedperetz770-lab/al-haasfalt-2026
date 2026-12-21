// 04.12.2026: one light photo per service, shown at the top of the ServiceStartShell intro card.
// Images were generated in Figma (no text in the image) and saved as two small WebP sizes in
// public/images/services/<name>-640.webp and <name>-960.webp (about 15-50 KB each).
// The match is on the page path, so pages do not change. Pages with their own visual hero
// (cv, small-claim-filing, statement-of-defense) and the /ar/ pages are left out on purpose.

export interface ServicePhoto {
  name: string;
  alt: string;
  /** CSS object-position, to keep the subject in frame when the band crops the photo. */
  focus?: string;
}

const PHOTOS: Array<[RegExp, ServicePhoto]> = [
  // 06.12.2026: service and tool pages without the shell. Specific paths first (first match wins).
  [/^\/services\/right-timing\/?$/, { name: "crossroads", alt: "אדם עומד בפיצול דרכים כפרית בשעת שקיעה ושוקל לאן להמשיך" }],
  [/^\/services\/interview-prep\/?$|^\/tools\/interview-questions\/?$/, { name: "interview", alt: "ראיון עבודה במשרד מואר, מועמדת ומראיינת ליד שולחן עץ" }],
  [/^\/services\/contract-construction(\/ai-review)?\/?$/, { name: "contract", alt: "ידיים עם עט מעל חוזה מודפס על שולחן עץ, ליד כוס קפה ומפתחות רכב" }],
  [/^\/tools\/new-client\/?$/, { name: "new-client", alt: "סוכן שטח ובעלת חנות חותמת על טאבלט ליד הדלפק" }],
  [/^\/tools\/onboarding-checklist\/?$/, { name: "field-car", alt: "תיק דוגמאות ומחברת קליטה ברכב סוכן שטח חדש" }],
  [/^\/tools\/debt-calculator\/?$/, { name: "invoices", alt: "מחשבון, חשבוניות וקפה על שולחן עבודה" }],
  [/^\/tools\/(deadlines|evidence-index)\/?$/, { name: "calendar", alt: "לוח שנה שולחני ותיקיות מסמכים מסודרות" }],
  [/^\/services\/field-agent-calculator\/?$/, { name: "field-car", alt: "תיק דוגמאות ומחברת הזמנות על המושב ברכב של סוכן שטח", focus: "50% 55%" }],
  [/^\/services\/cv-custom\/?$|^\/tools\/resume-builder\/?$/, { name: "cv-field-agent", alt: "קורות חיים לסוכני שטח — סוכן מכירות שטח נוהג בדרך לפגישה", focus: "50% 22%" }],
  [/^\/services\/goready\/?$/, { name: "binder", alt: "קלסר מסודר עם חוצצים צבעוניים ומסמכים מוכנים" }],
  [/^\/services\/labor\/terms-of-employment\/?$/, { name: "contract", alt: "ידיים עם עט מעל חוזה מודפס על שולחן עץ, ליד כוס קפה ומפתחות רכב" }],
  [/^\/services\/labor\/hearing-notice\/?$/, { name: "letter", alt: "מעטפה פתוחה ומכתב מקופל על שולחן ליד משקפי קריאה" }],
  [/^\/appeal\/(?!tracker\/?$)/, { name: "parking", alt: "דוח חניה מתחת למגב של רכב חונה ברחוב אבן" }],
  [/^\/services\/(before-you-sign|legal-tech\/contract-check)\/?$/, { name: "before-you-sign-pen", alt: "לפני שחותמים — עט נובע מעל מסמך חוזה לבדיקה לפני חתימה", focus: "50% 30%" }],
  [/^\/documents\/agreements\//, { name: "contract", alt: "ידיים עם עט מעל הסכם מודפס על שולחן עבודה" }],
  [/^\/services\/executive-resume\/?$/, { name: "interview", alt: "ראיון ופגישת הנהלה במשרד מואר — קורות חיים לבכירים ומנהלים", focus: "50% 35%" }],
  [/^\/services\/consumer\/spam\/?$/, { name: "spam", alt: "טלפון על משטח מטבח עם ערימת התראות על המסך", focus: "50% 60%" }],
  [/^\/services\/consumer\/technician\/?$/, { name: "technician", alt: "כניסה לדירה עם שעון קיר ודלת סגורה, בהמתנה לטכנאי" }],
  [/^\/services\/demand-letter-response\/?$|^\/documents\/letters\//, { name: "letter", alt: "מעטפה פתוחה ומכתב מקופל על שולחן ליד משקפי קריאה" }],
  [/^\/services\/deal-cancellation\/?$/, { name: "returns", alt: "קופסת מוצר סגורה, שקית קנייה וקבלה על שולחן בכניסה לבית" }],
  [/^\/services\/deposit-recovery\/?$/, { name: "deposit", alt: "מפתחות דירה על שיש ריק בדירה שפונתה, וקרטון מעבר ברקע" }],
  [/^\/services\/(worsened-terms|employer-claim)\/?$/, { name: "field-car", alt: "תיק דוגמאות ומחברת הזמנות על המושב ברכב של סוכן שטח", focus: "50% 55%" }],
  [/^\/services\/labor\/.+/, { name: "letter", alt: "מעטפה פתוחה ומכתב מקופל על שולחן ליד משקפי קריאה" }],
  [/^\/services\/driver-shield\/?$/, { name: "parking", alt: "דוח חניה מתחת למגב של רכב חונה ברחוב אבן" }],
  [/^\/services\/flight-compensation\/?$/, { name: "flight", alt: "מזוודה ותיק ליד חלון בשדה התעופה, ומטוס על המסלול" }],
  [/^\/services\/evidence-transcript\/?$/, { name: "recording", alt: "טלפון עם גל של הקלטה על השולחן, ליד מחברת פתוחה ועט" }],
  [/^\/services\/legal-tech\/goready\/?$/, { name: "binder", alt: "קלסר מסודר עם חוצצים צבעוניים ומסמכים מוכנים" }],
  [/^\/documents\/(proofreading|articles)\/?$/, { name: "proofreading", alt: "עמוד מודפס בעריכה עם עט, ליד ספל קפה" }],
];

export function servicePhotoFor(pathname: string): ServicePhoto | undefined {
  const path = pathname.toLowerCase();
  if (path.startsWith("/ar/")) return undefined;
  return PHOTOS.find(([re]) => re.test(path))?.[1];
}
