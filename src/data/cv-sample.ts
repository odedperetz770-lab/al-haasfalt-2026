/**
 * Fictional sample CV for the template previews (/cv-preview/*). Person,
 * phone, email and companies are invented placeholders - never a real
 * customer - and the content reads like a typical Israeli B2B field-sales CV.
 */
import type { CvData } from "../lib/cv-model";

/** Neutral silhouette, so the photo slot of each design is visible without a real face. */
const AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#dfe5ee"/><circle cx="60" cy="47" r="22" fill="#9aa8bd"/><path d="M18 120c4-26 22-40 42-40s38 14 42 40z" fill="#9aa8bd"/></svg>`,
  );

export const SAMPLE_CV: CvData = {
  lang: "he",
  basics: {
    name: "אלון כרמלי",
    label: "מנהל תיק לקוחות B2B · אזור צפון",
    phone: "050-1234567",
    email: "alon.sample@example.com",
    location: "חיפה",
    summary:
      "איש מכירות שטח עם 9 שנות ניסיון בהפצת ציוד בנייה וכלי עבודה לחנויות, קבלנים ומפעלים בצפון. מנהל תיק של 140 לקוחות פעילים, פותח נקודות מכירה חדשות ועובד צמוד עם מחלקת לוגיסטיקה לעמידה בזמני אספקה.",
  },
  work: [
    {
      name: "יבואן כלי עבודה (חברת דוגמה)",
      position: "מנהל תיק לקוחות B2B",
      location: "צפון והעמקים",
      startDate: "2021-03",
      highlights: [
        "גידול של 31% במחזור הטריטוריה בשנתיים, מ־7.2 ל־9.4 מיליון ₪ בשנה",
        "פתיחת 26 נקודות מכירה חדשות ברשתות חומרי בניין",
        "הטמעת ביקורי שטח מתוכננים ב־CRM לכל הצוות האזורי",
      ],
    },
    {
      name: "מפיץ חומרי בניין ארצי (חברת דוגמה)",
      position: "סוכן שטח",
      location: "חיפה והקריות",
      startDate: "2017-01",
      endDate: "2021-02",
      highlights: ["ניהול 85 לקוחות קבלנים וחנויות", "זוכה פרס סוכן השנה במחוז ב־2019"],
    },
    {
      name: "רשת חנויות לבית ולגן (חברת דוגמה)",
      position: "נציג מכירות",
      startDate: "2015-06",
      endDate: "2016-12",
      highlights: ["מכירה ושירות ללקוחות עסקיים בסניף"],
    },
  ],
  education: [{ institution: "המכללה האקדמית עמק יזרעאל", studyType: "תואר ראשון", area: "כלכלה וניהול", startDate: "2011", endDate: "2014" }],
  skills: ["ניהול טריטוריה", "פתיחת לקוחות", "משא ומתן", "תכנון מסלולי שטח", "שימור לקוחות"],
  tools: ["Salesforce", "Priority", "Excel", "Waze for Business"],
  languages: [
    { language: "עברית", fluency: "שפת אם" },
    { language: "אנגלית", fluency: "טובה מאוד" },
    { language: "ערבית", fluency: "שיחה" },
  ],
  service: "צה״ל, חיל הלוגיסטיקה, 2011–2014",
  extras: ["רישיון נהיגה B, רכב צמוד זמין", "אזור פעילות: צפון והעמקים"],
  achievements: ["9.4 מיליון ₪ מחזור שנתי בטריטוריה", "140 לקוחות פעילים", "26 נקודות מכירה חדשות", "סוכן השנה במחוז 2019"],
  photo: AVATAR,
};

/** The same fictional person in English and Arabic, for the language-aware template previews. */
export const SAMPLE_CV_EN: CvData = {
  lang: "en",
  basics: {
    name: "Alon Carmeli",
    label: "B2B Key Account Manager · Northern Region",
    phone: "050-1234567",
    email: "alon.sample@example.com",
    location: "Haifa",
    summary:
      "Field sales professional with 9 years of experience distributing building equipment and tools to stores, contractors and factories in northern Israel. Manages a portfolio of 140 active customers, opens new points of sale and works closely with logistics to meet delivery times.",
  },
  work: [
    {
      name: "Tool importer (sample company)",
      position: "B2B Key Account Manager",
      location: "North and the valleys",
      startDate: "2021-03",
      highlights: [
        "Grew territory revenue by 31% in two years, from 7.2 to 9.4 million ILS a year",
        "Opened 26 new points of sale in building-materials chains",
        "Introduced planned field visits in the CRM for the whole regional team",
      ],
    },
    {
      name: "National building-materials distributor (sample company)",
      position: "Field sales agent",
      location: "Haifa and the Krayot",
      startDate: "2017-01",
      endDate: "2021-02",
      highlights: ["Managed 85 contractor and store accounts", "Regional Agent of the Year, 2019"],
    },
    {
      name: "Home and garden retail chain (sample company)",
      position: "Sales representative",
      startDate: "2015-06",
      endDate: "2016-12",
      highlights: ["Sales and service for business customers in the branch"],
    },
  ],
  education: [{ institution: "Yezreel Valley Academic College", studyType: "B.A.", area: "Economics and Management", startDate: "2011", endDate: "2014" }],
  skills: ["Territory management", "New account opening", "Negotiation", "Field route planning", "Customer retention"],
  tools: ["Salesforce", "Priority", "Excel", "Waze for Business"],
  languages: [
    { language: "Hebrew", fluency: "Native" },
    { language: "English", fluency: "Very good" },
    { language: "Arabic", fluency: "Conversational" },
  ],
  service: "IDF, Logistics Corps, 2011–2014",
  extras: ["Driver's license B, company car available", "Territory: North and the valleys"],
  achievements: ["9.4M ILS annual territory revenue", "140 active customers", "26 new points of sale", "Regional Agent of the Year 2019"],
  photo: AVATAR,
};

export const SAMPLE_CV_AR: CvData = {
  lang: "ar",
  basics: {
    name: "ألون كرميلي",
    label: "مدير حسابات B2B · المنطقة الشمالية",
    phone: "050-1234567",
    email: "alon.sample@example.com",
    location: "حيفا",
    summary:
      "مندوب مبيعات ميداني بخبرة 9 سنوات في توزيع معدات البناء والأدوات على المتاجر والمقاولين والمصانع في الشمال. يدير محفظة من 140 عميلاً نشطاً، ويفتح نقاط بيع جديدة، ويعمل بشكل وثيق مع قسم اللوجستيات للالتزام بمواعيد التوريد.",
  },
  work: [
    {
      name: "مستورد أدوات (شركة نموذجية)",
      position: "مدير حسابات B2B",
      location: "الشمال والمروج",
      startDate: "2021-03",
      highlights: [
        "زيادة بنسبة 31% في مبيعات المنطقة خلال سنتين، من 7.2 إلى 9.4 مليون شيكل سنوياً",
        "فتح 26 نقطة بيع جديدة في سلاسل مواد البناء",
        "اعتماد زيارات ميدانية مخططة في نظام CRM لكامل فريق المنطقة",
      ],
    },
    {
      name: "موزّع مواد بناء قطري (شركة نموذجية)",
      position: "مندوب مبيعات ميداني",
      location: "حيفا والكريوت",
      startDate: "2017-01",
      endDate: "2021-02",
      highlights: ["إدارة 85 عميلاً من المقاولين والمتاجر", "مندوب العام على مستوى اللواء في 2019"],
    },
    {
      name: "سلسلة متاجر للمنزل والحديقة (شركة نموذجية)",
      position: "ممثل مبيعات",
      startDate: "2015-06",
      endDate: "2016-12",
      highlights: ["بيع وخدمة العملاء من الشركات في الفرع"],
    },
  ],
  education: [{ institution: "الكلية الأكاديمية مرج ابن عامر", studyType: "بكالوريوس", area: "الاقتصاد والإدارة", startDate: "2011", endDate: "2014" }],
  skills: ["إدارة المنطقة", "فتح حسابات جديدة", "التفاوض", "تخطيط المسارات الميدانية", "الحفاظ على العملاء"],
  tools: ["Salesforce", "Priority", "Excel", "Waze for Business"],
  languages: [
    { language: "العبرية", fluency: "لغة الأم" },
    { language: "الإنجليزية", fluency: "جيدة جداً" },
    { language: "العربية", fluency: "محادثة" },
  ],
  service: "الجيش الإسرائيلي، سلاح اللوجستيات، 2011–2014",
  extras: ["رخصة قيادة B، سيارة شركة متاحة", "منطقة العمل: الشمال والمروج"],
  achievements: ["9.4 مليون شيكل مبيعات سنوية في المنطقة", "140 عميلاً نشطاً", "26 نقطة بيع جديدة", "مندوب العام 2019"],
  photo: AVATAR,
};
