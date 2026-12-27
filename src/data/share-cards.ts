/**
 * What a shared service link looks like: the card image (public/og/<slug>.png,
 * 1200x630, made by scripts/make-share-cards.mjs) and the WhatsApp/Facebook
 * message, so a share reads like a recommendation instead of a bare link.
 */
export interface ShareCard {
  slug: string;
  /** Big line on the card image. */
  headline: string;
  /** Second line on the card image. */
  sub: string;
  icon: string;
  /** Illustration key in scripts/share-art.mjs. */
  art: "cv" | "contract" | "court" | "letter" | "driver" | "timing" | "match" | "interview" | "calc" | "map" | "checklist" | "plane" | "phone" | "tools";
  /** Message sent before the link. */
  message: string;
}

export const SHARE_CARDS: Record<string, ShareCard> = {
  "/services/cv-custom": { slug: "cv-custom", art: "cv", icon: "📄", headline: "קורות חיים בקליק", sub: "חדשים מאפס או מותאמים למשרה", message: "מצאתי שירות שבונה קורות חיים מאפס או מתאים אותם למשרה — PDF מעוצב, גרסת ATS ו-Word:" },
  "/services/cv-polish": { slug: "cv-polish", art: "cv", icon: "✨", headline: "שדרוג קורות חיים בקליק", sub: "לאנשי מכירות שטח", message: "מחפשים עבודה במכירות? השירות הזה משדרג קורות חיים לאנשי שטח:" },
  "/services/executive-resume": { slug: "executive-resume", art: "cv", icon: "💼", headline: "קורות חיים לבכירים", sub: "מנהלי מכירות ומנהלי אזור", message: "קורות חיים למנהלי מכירות ובכירים, מנוסחים לפי הישגים:" },
  "/services/interview-prep": { slug: "interview-prep", art: "interview", icon: "🎯", headline: "הכנה לראיון עבודה", sub: "שאלות ותשובות למשרה שלכם", message: "יש לך ראיון במכירות? הכנה מסודרת לשאלות שישאלו אותך:" },
  "/services/before-you-sign": { slug: "before-you-sign", art: "contract", icon: "🔍", headline: "בדיקת חוזה עבודה", sub: "מה כתוב בחוזה מול מה שסוכם", message: "לפני שחותמים על חוזה עבודה — השוואה בין מה שכתוב בחוזה למה שסוכם איתך:" },
  "/services/contract-construction": { slug: "contract-construction", art: "contract", icon: "📝", headline: "חוזה עבודה לסוכן שטח", sub: "בנייה מותאמת לעובד או למעסיק", message: "חוזה עבודה לסוכן שטח שנבנה לפי מה שסוכם — שכר, עמלות, רכב:" },
  "/services/employer-claim": { slug: "employer-claim", art: "court", icon: "⚖️", headline: "תביעה נגד מעסיק בקליק", sub: "שכר, עמלות ורכב", message: "המעסיק לא שילם שכר, עמלות או החזרי רכב? בדיקה וכתב דרישה מסודר:" },
  "/services/small-claim-filing": { slug: "small-claim-filing", art: "court", icon: "🏛️", headline: "תביעה קטנה בקליק", sub: "כתב תביעה מוכן להגשה", message: "רוצה להגיש תביעה קטנה? כתב תביעה מסודר ומוכן להגשה:" },
  "/services/statement-of-defense": { slug: "statement-of-defense", art: "court", icon: "🛡️", headline: "כתב הגנה בקליק", sub: "קיבלתם תביעה קטנה? עונים בזמן", message: "קיבלת תביעה קטנה? כתב הגנה מסודר ומוכן להגשה:" },
  "/services/driver-shield": { slug: "driver-shield", art: "driver", icon: "🚗", headline: "מגן נהג לסוכני שטח", sub: "ערעור על דוח תנועה בקליק", message: "קיבלת דוח תנועה? מכתב ערעור / בקשה להישפט מסודר:" },
  "/services/worsened-terms": { slug: "worsened-terms", art: "letter", icon: "📉", headline: "הרעת תנאים בעבודה", sub: "מכתב דרישה מוכן לשליחה", message: "הורידו לך שכר או תנאים? מכתב דרישה מסודר למעסיק:" },
  "/services/deposit-recovery": { slug: "deposit-recovery", art: "letter", icon: "💰", headline: "החזר פיקדון", sub: "מכתב דרישה מוכן לשליחה", message: "לא מחזירים לך פיקדון? מכתב דרישה מסודר:" },
  "/services/deal-cancellation": { slug: "deal-cancellation", art: "letter", icon: "↩️", headline: "ביטול עסקה", sub: "מכתב דרישה מוכן לשליחה", message: "רוצה לבטל עסקה ולקבל את הכסף? מכתב דרישה מסודר:" },
  "/services/demand-letters": { slug: "demand-letters", art: "letter", icon: "✉️", headline: "מכתבי התראה בקליק", sub: "דרישה מסודרת לפני תביעה", message: "מכתב התראה מסודר לפני תביעה — עם הראיות כנספחים:" },
  "/services/goready": { slug: "goready", art: "court", icon: "📂", headline: "מגיעים מוכנים לדיון", sub: "ריכוז ובדיקת ראיות", message: "יש דיון משפטי בקרוב? ריכוז ובדיקת הראיות לפני הדיון:" },
  "/goready": { slug: "goready", art: "court", icon: "📂", headline: "מגיעים מוכנים לדיון", sub: "ריכוז ובדיקת ראיות", message: "יש דיון משפטי בקרוב? ריכוז ובדיקת הראיות לפני הדיון:" },
  "/services/right-timing": { slug: "right-timing", art: "timing", icon: "🧭", headline: "בצומת החלטות", sub: "מתי לזוז, מתי לחכות, ומה הצעד הראשון", message: "בצומת החלטות — להחליף עבודה, לפתוח עסק או לחתום על עסקה? מתי לזוז, מתי לחכות ומה הצעד הראשון:" },
  "/services/match": { slug: "match", art: "match", icon: "🤝", headline: "MATCH", sub: "משרות וגיוס סוכני שטח B2B", message: "משרות לסוכני שטח וגיוס סוכנים B2B, בדיסקרטיות:" },
  "/services/match-candidate": { slug: "match-candidate", art: "match", icon: "🧑‍💼", headline: "משרות לסוכני שטח", sub: "חיפוש עבודה דיסקרטי · MATCH", message: "מחפש/ת עבודה כסוכן/ת שטח? חיפוש דיסקרטי מול מעסיקים:" },
  "/services/match-employer": { slug: "match-employer", art: "match", icon: "🏢", headline: "גיוס סוכני שטח", sub: "פרסום משרה ומועמדים מתאימים", message: "מגייסים סוכן/ת שטח? מועמדים מתאימים דרך MATCH:" },
  "/services/field-agent-calculator": { slug: "field-agent-calculator", art: "calc", icon: "🧮", headline: "מחשבון שכר לסוכן שטח", sub: "עמלות, רכב ונטו · חינם", message: "מחשבון שכר לסוכני שטח — עמלות, שווי רכב ונטו, חינם:" },
  "/database": { slug: "database", art: "map", icon: "🗺️", headline: "טריטוריה חדשה? הלקוחות כבר ברשימה", sub: "מאגר עסקים B2B לפי אזור וענף", message: "פותחים טריטוריה או מקבלים סוכן חדש? רשימת עסקים לפי אזור וענף — טלפון, כתובת ו-Waze — מוכנה מהיום הראשון:" },
  "/tools/onboarding-checklist": { slug: "onboarding-checklist", art: "checklist", icon: "✅", headline: "צ׳קליסט קליטת סוכן שטח", sub: "שהכול יחכה לו מוכן ביום הראשון · חינם", message: "מקבלים סוכן שטח חדש? צ׳קליסט קליטה מסודר — מהשבוע שלפני ועד החודש הראשון, חינם:" },
  "/tools/interview-questions": { slug: "interview-questions", art: "interview", icon: "🎯", headline: "שאלות לראיון סוכן שטח", sub: "10 שאלות מפתח + 100 להכנה · חינם", message: "יש ראיון לתפקיד סוכן שטח? 10 שאלות מפתח עם תשובה טובה ונורה אדומה, ועוד 100 שאלות להכנה:" },
  "/services/legal-tech": { slug: "legal-tech", art: "court", icon: "⚖️", headline: "מחולל מסמכים בקליק", sub: "מסמכים מוכנים", message: "מסמכים מוכנים בקליק — מכתבי דרישה, תביעות וכתבי הגנה:" },
  "/services/cv": { slug: "cv-polish", art: "cv", icon: "✨", headline: "שדרוג קורות חיים בקליק", sub: "לאנשי מכירות שטח", message: "מחפשים עבודה במכירות? השירות הזה משדרג קורות חיים לאנשי שטח:" },
  // Tools and pages that had no card: headlines are the pages' own titles.
  "/services/lectures": { slug: "lectures", art: "match", icon: "🎤", headline: "הרצאה על מכירות שטח", sub: "לארגונים וצוותים", message: "הרצאה על מכירות שטח לארגונים וצוותים:" },
  "/tools/ats-check": { slug: "ats-check", art: "cv", icon: "✅", headline: "בדיקת קורות חיים ATS", sub: "האם מערכות הסינון יקראו אותם? · חינם", message: "בדיקה חינם: האם מערכות הסינון יקראו את קורות החיים שלך?" },
  "/tools/deadlines": { slug: "deadlines", art: "timing", icon: "📅", headline: "מחשבון מועדים", sub: "עד מתי אפשר להגיש? · חינם", message: "מחשבון מועדים — עד מתי אפשר להגיש:" },
  "/tools/debt-calculator": { slug: "debt-calculator", art: "calc", icon: "🧮", headline: "מחשבון חוב", sub: "ומכתב דרישה לתשלום", message: "מחשבון חוב ומכתב דרישה לתשלום:" },
  "/tools/evidence-index": { slug: "evidence-index", art: "checklist", icon: "📎", headline: "רשימת נספחים ממוספרת", sub: "מוכנה להדפסה · חינם", message: "רשימת נספחים ממוספרת להדפסה:" },
  "/tools/new-client": { slug: "new-client", art: "contract", icon: "🖊️", headline: "טופס פתיחת לקוח בשטח", sub: "עם חתימה דיגיטלית", message: "טופס פתיחת לקוח בשטח עם חתימה דיגיטלית:" },
  "/tools/resume-builder": { slug: "resume-builder", art: "cv", icon: "📄", headline: "מחולל קורות חיים", sub: "לסוכני שטח ומכירות B2B", message: "מחולל קורות חיים לסוכני שטח ומכירות B2B:" },
  // "כל מסמך ומסמך": headlines are the section's own menu labels.
  "/documents": { slug: "documents", art: "contract", icon: "📂", headline: "כל מסמך ומסמך", sub: "הסכמים, מכתבים, הגהה ומאמרים", message: "הסכמים, מכתבים, הגהה ומאמרים — Word ו-PDF למייל:" },
  "/documents/agreements": { slug: "doc-agreements", art: "contract", icon: "📂", headline: "כל הסכם והסכם", sub: "שכירות, זיכרון דברים ו-NDA", message: "חוזה שכירות, זיכרון דברים או הסכם סודיות — מוכן ב-Word ו-PDF:" },
  "/documents/agreements/lease": { slug: "doc-lease", art: "contract", icon: "🏠", headline: "חוזה שכירות דירה", sub: "כל מסמך ומסמך", message: "חוזה שכירות דירה מסודר — Word ו-PDF למייל:" },
  "/documents/agreements/mou": { slug: "doc-mou", art: "contract", icon: "🤝", headline: "זיכרון דברים", sub: "רכב, ציוד, דירה או כללי", message: "זיכרון דברים לרכב, ציוד, דירה או כל עסקה — Word ו-PDF למייל:" },
  "/documents/agreements/nda": { slug: "doc-nda", art: "contract", icon: "🔒", headline: "הסכם סודיות NDA", sub: "כל מסמך ומסמך", message: "הסכם סודיות (NDA) מסודר — Word ו-PDF למייל:" },
  "/documents/agreements/power-of-attorney": { slug: "doc-agreements", art: "contract", icon: "📝", headline: "ייפוי כוח (כללי / לעניין מסוים)", sub: "כל מסמך ומסמך", message: "ייפוי כוח מסודר למילוי עצמי — Word ו-PDF למייל:" },
  "/documents/agreements/undertaking": { slug: "doc-agreements", art: "contract", icon: "📄", headline: "כתב התחייבות", sub: "לקוח, ספק או החזר חוב", message: "כתב התחייבות מסודר למילוי עצמי — Word ו-PDF למייל:" },
  "/documents/agreements/independent-contractor": { slug: "doc-agreements", art: "contract", icon: "🤝", headline: "הסכם נותן שירות / קבלן עצמאי", sub: "מותאם גם לסוכנים עצמאיים", message: "הסכם נותן שירות / קבלן עצמאי מסודר — Word ו-PDF למייל:" },
  "/documents/agreements/vaad-bayit-committee": { slug: "doc-agreements", art: "contract", icon: "🏢", headline: "פרוטוקול ועד בית — בחירת ועד", sub: "אסיפת דיירים ובית משותף", message: "פרוטוקול אסיפת דיירים לבחירת ועד בית — Word ו-PDF למייל:" },
  "/documents/agreements/vaad-bayit-bank": { slug: "doc-agreements", art: "contract", icon: "🏦", headline: "פרוטוקול ועד בית — פתיחת חשבון בנק", sub: "מורשי חתימה והחלטת אסיפה", message: "פרוטוקול ועד בית לפתיחת חשבון בנק — Word ו-PDF למייל:" },
  "/documents/agreements/guarantee": { slug: "doc-agreements", art: "contract", icon: "🛡️", headline: "כתב ערבות", sub: "ערב לחוב או לחוזה", message: "כתב ערבות אישית מסודר עם תקרת סכום — Word ו-PDF למייל:" },
  "/documents/letters": { slug: "doc-letters", art: "letter", icon: "📄", headline: "כל מכתב ומכתב", sub: "התראה, שימוע, פיטורין ותנאי עבודה", message: "מכתב התראה, זימון לשימוע, מכתב פיטורין או התפטרות — Word ו-PDF:" },
  "/documents/letters/demand": { slug: "doc-demand", art: "letter", icon: "✉️", headline: "תבנית פנייה מוקדמת / דרישת תשלום עצמית", sub: "כל מסמך ומסמך", message: "תבנית פנייה מוקדמת ודרישת תשלום מסודרת, Word ו-PDF למייל:" },
  "/documents/letters/hearing": { slug: "doc-hearing", art: "letter", icon: "📅", headline: "זימון לשימוע", sub: "כל מסמך ומסמך", message: "זימון לשימוע לפני פיטורין, מסודר — Word ו-PDF למייל:" },
  "/documents/letters/termination": { slug: "doc-termination", art: "letter", icon: "📄", headline: "מכתב פיטורין / התפטרות", sub: "כל מסמך ומסמך", message: "מכתב פיטורין או התפטרות מסודר — Word ו-PDF למייל:" },
  "/documents/letters/conditions": { slug: "doc-conditions", art: "checklist", icon: "📋", headline: "הודעה על תנאי עבודה", sub: "כל מסמך ומסמך", message: "הודעה לעובד על תנאי עבודה — Word ו-PDF למייל:" },
  "/documents/proofreading": { slug: "doc-proofreading", art: "checklist", icon: "✍️", headline: "כל הגהה והגהה", sub: "ליטוש ניסוחים", message: "הגהה וליטוש לטקסט שלך — לפני ואחרי:" },
  "/documents/articles": { slug: "doc-articles", art: "cv", icon: "📝", headline: "כל מאמר ומאמר", sub: "מאמר לבלוג לפי נישה", message: "מאמר לבלוג שלך, מותאם לגוגל:" },
  // Services added after the 31.10 card set (2026-11-05). Headlines follow each page's own title.
  "/services/flight-compensation": { slug: "flight-compensation", art: "plane", icon: "✈️", headline: "פיצוי על טיסה שבוטלה או התעכבה", sub: "חוק שירותי תעופה · מכתב דרישה", message: "הטיסה בוטלה, הוקדמה או התעכבה? מכתב דרישה לפיצוי לפי חוק שירותי תעופה:" },
  "/services/consumer/spam": { slug: "spam", art: "phone", icon: "📵", headline: "פיצוי על הודעות ספאם", sub: "חוק הספאם · מכתב דרישה", message: "מקבלים הודעות פרסומת בלי שהסכמתם? מכתב דרישת פיצוי לפי חוק הספאם:" },
  "/services/consumer/technician": { slug: "technician", art: "tools", icon: "🔧", headline: "פיצוי על איחור טכנאי", sub: "סעיף 18א · מכתב דרישה", message: "הטכנאי איחר מעבר לחלון הזמן שתואם? מכתב דרישת פיצוי:" },
  "/services": { slug: "services", art: "map", icon: "🧭", headline: "כל השירותים במקום אחד", sub: "קורות חיים, מכתבים, זכויות ותביעות", message: "כל השירותים של על האספלט במקום אחד — קורות חיים, מכתבים, זכויות ותביעות:" },
  "/appeal": { slug: "appeal", art: "driver", icon: "🅿️", headline: "ערעור על דוח עירוני", sub: "דוחות של רשויות מקומיות · מגן נהג", message: "קיבלת דוח מהעירייה? ערעור מסודר על הדוח:" },
  "/services/demand-letter-response": { slug: "demand-letter-response", art: "letter", icon: "↩️", headline: "מענה למכתב התראה", sub: "לפני תביעה", message: "קיבלת מכתב התראה או דרישת תשלום? מענה מסודר לפני תביעה:" },
  "/services/labor": { slug: "labor", art: "letter", icon: "📄", headline: "מכתבים בעבודה", sub: "התפטרות, שימוע, שכר ותנאי עבודה", message: "התפטרות, זימון לשימוע, דרישת שכר או הודעה על תנאי עבודה — מכתב מסודר:" },
  "/services/labor/hearing-notice": { slug: "labor-hearing", art: "letter", icon: "📅", headline: "זימון לשימוע", sub: "לפני סיום העסקה", message: "זימון רשמי לשימוע לפני סיום העסקה:" },
  "/services/labor/resignation-standard": { slug: "labor-resignation", art: "letter", icon: "📄", headline: "הודעת התפטרות", sub: "וחישוב הודעה מוקדמת כחוק", message: "מתפטרים? הודעת התפטרות וחישוב ההודעה המוקדמת לפי החוק:" },
  "/services/labor/resignation-section-11a": { slug: "labor-11a", art: "letter", icon: "⚖️", headline: "התפטרות בדין מפוטר", sub: "עקב הרעת תנאים · סעיף 11(א)", message: "הורעו התנאים בעבודה? מכתב התפטרות בדין מפוטר לפי סעיף 11(א):" },
  "/services/labor/resignation-special": { slug: "labor-special", art: "letter", icon: "📄", headline: "התפטרות בדין מפוטר", sub: "בריאות, לידה או העתקת מגורים", message: "מתפטרים בגלל בריאות, לידה או מעבר דירה? מכתב התפטרות בדין מפוטר:" },
  "/services/labor/terms-of-employment": { slug: "labor-terms", art: "checklist", icon: "📋", headline: "הודעה לעובד על תנאי עבודה", sub: "לפי חוק הודעה לעובד", message: "הודעה לעובד על תנאי עבודה, לפי חוק הודעה לעובד:" },
  "/services/labor/wage-demand": { slug: "labor-wage", art: "calc", icon: "💸", headline: "דרישת שכר שלא שולם", sub: "הלנת שכר וניכויים אסורים", message: "השכר לא שולם או שנוכה ממנו כסף? התראה מסודרת לפני תביעה:" },
  // "תבניות חינם" (D1.1 — 26.12.2026)
  "/templates": { slug: "templates", art: "contract", icon: "📄", headline: "תבניות חינם", sub: "הסכמים ומכתבים · Word ו-PDF", message: "תבניות הסכמים ומכתבים חינם, ממלאים אונליין ומורידים Word או PDF:" },
  "/templates/legal": { slug: "templates-legal", art: "contract", icon: "⚖️", headline: "תבניות מסמכים וחוזים", sub: "חינם, בלי הרשמה", message: "תבניות מסמכים וחוזים חינם, בלי הרשמה — ממלאים אונליין ומורידים Word או PDF:" },
  "/templates/cv": { slug: "templates-cv", art: "cv", icon: "📄", headline: "תבניות קורות חיים", sub: "לאנשי מכירות ושטח", message: "תבניות קורות חיים מעוצבות לאנשי מכירות ושטח:" },
  "/templates/work-conditions-notice": { slug: "tpl-work-conditions-notice", art: "checklist", icon: "📋", headline: "הודעה לעובד על תנאי עבודה", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם להודעה לעובד על תנאי עבודה — ממלאים אונליין ומורידים Word או PDF:" },
  "/templates/resignation-letter": { slug: "tpl-resignation-letter", art: "letter", icon: "✉️", headline: "מכתב התפטרות", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם למכתב התפטרות עם חישוב הודעה מוקדמת — Word ו-PDF:" },
  "/templates/pay-documents-request": { slug: "tpl-pay-documents-request", art: "calc", icon: "💰", headline: "בקשה לתלושי שכר ופירוט עמלות", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם לבקשת תלושי שכר ופירוט עמלות — ממלאים אונליין ומורידים Word או PDF:" },
  "/templates/final-settlement-request": { slug: "tpl-final-settlement-request", art: "letter", icon: "📄", headline: "גמר חשבון ושחרור כספים", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם לבקשת גמר חשבון ושחרור כספים בסיום עבודה — Word ו-PDF:" },
  "/templates/b2b-field-agent-agreement": { slug: "tpl-b2b-field-agent-agreement", art: "contract", icon: "🚗", headline: "הסכם העסקת סוכן שטח ומנהל מכירות B2B", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם להסכם העסקת סוכן שטח ומנהל מכירות B2B — Word ו-PDF:" },
  "/templates/b2b-freelance-sales-agreement": { slug: "tpl-b2b-freelance-sales-agreement", art: "contract", icon: "🤝", headline: "הסכם התקשרות עם סוכן עצמאי / יועץ מסחרי (B2B)", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם להסכם התקשרות עם סוכן עצמאי / יועץ מסחרי B2B — Word ו-PDF:" },
  "/templates/b2b-sales-nda-agreement": { slug: "tpl-b2b-sales-nda-agreement", art: "contract", icon: "🔒", headline: "הסכם סודיות והגנה על מאגר לקוחות מסחרי (NDA לשטח)", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם להסכם סודיות NDA והגנה על מאגר לקוחות — Word ו-PDF:" },
  "/templates/memorandum-of-understanding": { slug: "tpl-memorandum-of-understanding", art: "contract", icon: "✍️", headline: "זיכרון דברים (Memorandum of Understanding / MOU)", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם לזיכרון דברים (MOU) — ממלאים אונליין ומורידים Word או PDF:" },
  "/templates/residential-lease-agreement": { slug: "tpl-residential-lease-agreement", art: "contract", icon: "🏠", headline: "חוזה שכירות בלתי מוגנת (דירת מגורים / נכס)", sub: "תבנית חינם · Word ו-PDF", message: "תבנית חינם לחוזה שכירות דירה בלתי מוגנת — ממלאים אונליין ומורידים Word או PDF:" },
};

/** Older or alternative paths of an existing service: same card as the service. */
const ALIASES: Record<string, string> = {
  "/services/consumer/aviation": "/services/flight-compensation",
  "/services/rent": "/services/deposit-recovery",
  "/services/small-claims": "/services/small-claim-filing",
  "/services/small-claims-defense": "/services/statement-of-defense",
  "/services/labor-claim": "/services/employer-claim",
  "/services/tviat-maavid": "/services/employer-claim",
  "/services/cv-senior": "/services/executive-resume",
  "/services/contract-check": "/services/before-you-sign",
  "/services/contract-review": "/services/before-you-sign",
  "/services/legal-tech/contract-check": "/services/before-you-sign",
  "/services/contract-employee": "/services/contract-construction",
  "/services/contract-employer": "/services/contract-construction",
  "/services/contract-construction/ai-review": "/services/contract-construction",
  "/services/timing-analysis": "/services/right-timing",
  "/services/legal-tech/goready": "/goready",
  "/services/legal-tech/driver-shield": "/services/driver-shield",
  "/services/driver-report": "/services/driver-shield",
  "/services/driver-nomination": "/services/driver-shield",
  "/services/report-transfer": "/services/driver-shield",
  "/services/fine-transfer": "/services/driver-shield",
  "/services/traffic-report-conversion": "/services/driver-shield",
};

/**
 * Match "/services/x", "/services/x/" and "/ar/..." is left out on purpose (Hebrew cards).
 * Under /documents/ a page without its own card takes its section's card (the closest parent);
 * /database/<sector> and /appeal/<type> take the /database and /appeal cards.
 * so every "כל מסמך ומסמך" link gets a picture, also pages added later.
 */
export function shareCardFor(pathname: string): ShareCard | undefined {
  let p = pathname.replace(/\/+$/, "") || "/";
  if (SHARE_CARDS[p]) return SHARE_CARDS[p];
  if (ALIASES[p]) return SHARE_CARDS[ALIASES[p]];
  // Database sectors (/database/<sector>) and city-report appeals (/appeal/<type>) take their section's card.
  for (const section of ["/database", "/appeal"]) if (p.startsWith(`${section}/`) && SHARE_CARDS[section]) return SHARE_CARDS[section];
  // Under /documents/ and /templates/, a page without its own card takes its closest parent's card.
  const parentRoot = p.startsWith("/documents/") ? "/documents" : p.startsWith("/templates/") ? "/templates" : null;
  if (!parentRoot) return undefined;
  while (p.includes("/") && p !== parentRoot) {
    p = p.slice(0, p.lastIndexOf("/"));
    if (SHARE_CARDS[p]) return SHARE_CARDS[p];
  }
  return SHARE_CARDS[parentRoot];
}
