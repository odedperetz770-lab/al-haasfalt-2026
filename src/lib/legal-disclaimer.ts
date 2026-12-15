/** Shared legal-service disclaimer — pages, reports, and emails. */

export const LEGAL_DISCLAIMER_VERSION = "2026-10-02";

export const LEGAL_DISCLAIMER_TITLE = "הבהרה";

/**
 * Section 20 of the Israel Bar Association Law, 1961 reserves for lawyers: representation
 * before courts, drafting documents of a legal nature for another person, and legal
 * advice and opinions (text fetched from Hebrew Wikisource, 2.10.2026, via the
 * fetch-law-text workflow). Section 96 sets a fine for a non-lawyer who does them.
 */
export const LEGAL_DISCLAIMER_PARAGRAPHS = [
  "השירות הוא כלי טכנולוגי לשירות עצמי: המערכת (אוטומציה ובינה מלאכותית) מסדרת את מה שהזנתם והעליתם, יחד עם מקורות ציבוריים רשמיים (חקיקה, אתרי ממשל ומאגר החקיקה הלאומי). המערכות משתפרות כל הזמן.",
  "אנחנו לא עורכי דין. לפי סעיף 20 לחוק לשכת עורכי הדין, התשכ״א-1961, ייצוג וייעוץ משפטי שמורים לעורכי דין, ולכן התוצר אינו ייעוץ משפטי, חוות דעת או ייצוג.",
  "המערכת לא מחוברת לבתי המשפט או לרשויות (כמו נט המשפט) ולא מגישה דבר בשמכם. אתם בודקים, מחליטים ומגישים בעצמכם.",
  "אין ערובה לתוצאה. במקרה מורכב, או כשיש ספק, כדאי להתייעץ עם עורך דין.",
] as const;

export const LEGAL_DISCLAIMER_TITLE_AR = "توضيح";

export const LEGAL_DISCLAIMER_PARAGRAPHS_AR = [
  "الخدمة أداة تكنولوجية للخدمة الذاتية: النظام (أتمتة وذكاء اصطناعي) يرتّب ما أدخلتموه ورفعتموه، إلى جانب مصادر رسمية عامة (تشريعات ومواقع حكومية). الأنظمة تتطور باستمرار.",
  "لسنا محامين ولسنا مكتب محاماة. وفق البند 20 من قانون نقابة المحامين لسنة 1961، التمثيل والاستشارة وإبداء الرأي القانوني محصورة بالمحامين. لذلك المخرجات ليست استشارة قانونية ولا رأياً قانونياً ولا تمثيلاً.",
  "لسنا مرتبطين بأنظمة المحاكم أو السلطات (مثل نت همشباط)، ولا نقدّم أي شيء باسمكم. أنتم تراجعون المستند وتقررون وتقدّمونه بأنفسكم.",
  "لا ضمان للنتيجة. في الحالات المعقدة أو عند الشك، يُستحسن استشارة محامٍ.",
] as const;

export function formatLegalDisclaimerPlain(locale: "he" | "ar" = "he"): string {
  const parts = locale === "ar" ? LEGAL_DISCLAIMER_PARAGRAPHS_AR : LEGAL_DISCLAIMER_PARAGRAPHS;
  return parts.join(" ");
}

export function formatLegalDisclaimerHtml(escape: (s: string) => string, locale: "he" | "ar" = "he"): string {
  const title = locale === "ar" ? LEGAL_DISCLAIMER_TITLE_AR : LEGAL_DISCLAIMER_TITLE;
  const parts = locale === "ar" ? LEGAL_DISCLAIMER_PARAGRAPHS_AR : LEGAL_DISCLAIMER_PARAGRAPHS;
  return `<p><strong>${escape(title)}:</strong> ${parts.map((p) => escape(p)).join(" ")}</p>`;
}
