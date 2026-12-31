import { lectureStatus } from "../config/navigation";
/**
 * Lecture page + home band copy (13.12.2026).
 * Source: lecture-draft/draft-lecture-page.html (lecture-command-v4), approved by Oded. Texts are copied as-is:
 * do not reword, add testimonials, clients, numbers or a lecture duration without Oded.
 * The "three first companies" pilot block from the draft is intentionally left out (not approved yet).
 */

export type LectureImage = {
  /** Base name in public/images/lecture/ (files: <name>-640.webp, <name>-<large>.webp). */
  name: string;
  /** Width of the large file (1280, or the source width when the source is smaller). */
  large: number;
  /** Intrinsic height for the 640 file (keeps layout stable). */
  h640: number;
  alt: string;
};

export const LECTURE_IMG_BASE = "/images/lecture";

export const lectureSrc = (img: LectureImage, w: 640 | "large" = 640) =>
  `${LECTURE_IMG_BASE}/${img.name}-${w === 640 ? 640 : 1280}.webp`;

export const lectureSrcset = (img: LectureImage) =>
  `${LECTURE_IMG_BASE}/${img.name}-640.webp 640w, ${LECTURE_IMG_BASE}/${img.name}-1280.webp ${img.large}w`;

export const LECTURE_IMAGES = {
  asphalt: { name: "asphalt", large: 1280, h640: 357, alt: "" },
  golan: { name: "golan", large: 1280, h640: 357, alt: "דרך עפר בדרום רמת הגולן בשקיעה – סיפור מהשטח על אמון ומכירות B2B" },
  nagano: { name: "nagano", large: 1280, h640: 357, alt: "סיפור מכירות שטח מיפן – פגישת עסקים עם מר נאגנו בהרצאת על האספלט" },
  india: { name: "india", large: 1280, h640: 357, alt: "מסע מכירות שטח מבומביי לדלהי בהודו – תובנות מההרצאה של עודד פרץ" },
  carmiel180: { name: "carmiel180", large: 1280, h640: 360, alt: "כביש המהפך ב-180 מעלות בישראל – סיפור אמיתי מהרצאת מכירות השטח" },
  officeField: { name: "officeField", large: 1180, h640: 357, alt: "חיבור בין משרד המכירות לסוכני השטח – על האספלט" },
  carDusk: { name: "carDusk", large: 1280, h640: 357, alt: "רכב של איש מכירות שטח עם דלת פתוחה באור דמדומים – על האספלט" },
} satisfies Record<string, LectureImage>;

export const LECTURE_HOME_BAND = {
  kicker: "הרצאה חדשה",
  title: "על האספלט",
  text: "מכירות שטח שבונות יחסים. לכל מי שעובד מול לקוחות.",
  primary: { label: "מה יש בהרצאה", href: "/services/lectures/" },
  secondary: lectureStatus === "booking"
    ? { label: "להזמנת הרצאה", href: "/services/lectures/#join" }
    : { label: "עדכנו אותי", href: "/services/lectures/#join" },
};

export const LECTURE_PAGE = {
  seo: {
    title: "הרצאה על מכירות שטח | על האספלט – עודד פרץ",
    description:
      "על האספלט: הרצאה של עודד פרץ על מכירות שטח שבונות יחסים. ארבעה סיפורים אמיתיים מיפן, מהודו ומישראל, אצלכם בחברה.",
    ogImage: "/images/lecture/og-lecture-share-v3.jpg",
  },
  hero: {
    kicker: "הרצאה של עודד פרץ · אצלכם בחברה",
    titleA: "על האספלט: מכירות שטח שבונות יחסים",
    titleB: "",
    subline: "הלקוח לא קונה ממי שזול. הוא קונה ממי שסומכים עליו.",
    lead: "ההרצאה הזו מלמדת למה לקוחות קונים, ולמה הם חוזרים. ארבעה סיפורים אמיתיים מיפן, מהודו ומישראל, וכלים שהצוות לוקח כבר לביקור הבא.",
    primary: { label: "בקשו שיחת היכרות", href: "#join" },
    secondary: { label: "הסיפורים מהשטח", href: "#stories" },
    priceLine: "",
    tags: ["אצלכם בחברה", "לכל מי שעובד מול לקוחות", "25 שנה על האספלט"],
  },
  stories: {
    title: "ארבעה סיפורים. ארבעה כבישים.",
    lead: "כל סיפור בהרצאה קרה באמת, והוא בונה עיקרון אחד שהצוות לוקח איתו לשטח.",
    items: [
      {
        img: LECTURE_IMAGES.nagano,
        name: "מר נאגנו",
        place: "יפן",
        line1: "תקלה שאף אחד לא פתר מרחוק.",
        line2: "טיסה לטוקיו, רכבת לנאגנו, ולילה אחד במתקן סטרילי. ידע טכני פותר את מה שמיילים לא פותרים.",
      },
      {
        img: LECTURE_IMAGES.golan,
        name: "דרום רמת הגולן",
        place: "צומת צמח",
        line1: "פגישות שטח סבלניות, בלי לחץ לסגור במקום.",
        line2: "מוצר קטן אחד לניסיון פתח את הדלת — ומשם נבנתה שותפות עסקית ארוכת טווח.",
      },
      {
        img: LECTURE_IMAGES.india,
        name: "בומביי ← דלהי",
        place: "הודו",
        line1: "שבוע שלם בלי מילה על ההזמנה.",
        line2: "לא שאלתי ולא הבכתי. ההזמנה הגיעה חודשים אחר כך, כי הכבוד נשאר שלם.",
      },
      {
        img: LECTURE_IMAGES.carmiel180,
        name: "המהפך ב-180°",
        place: "ישראל",
        line1: "שלוש שנות השקעה, והלקוח קנה ממישהו אחר.",
        line2: "לא טרקתי את הדלת. תוך חודשים הוא הפך ללקוח הכי גדול שלי.",
      },
    ],
  },
  acts: {
    title: "מה יש בהרצאה",
    lead: "ההרצאה בנויה כמו נסיעה. בכל קטע סיפור אחד וכלי אחד שלוקחים לשטח.",
    items: [
      ["חוקי האספלט", "למה מכירות שטח הן מערכת יחסים, ולא עסקה של רגע."],
      ["מי בנוי לשטח", "האופי, השגרה והידע שמחזיקים איש שטח לאורך שנים."],
      ["פותחים שטח חדש", "איך מוצאים לקוח, נכנסים בדלת ומקבלים הזדמנות."],
      ["בונים קשר לשנים", "שירות, זמינות, כנות, ומילה שעומדים בה."],
      ["הדרך ממשיכה", "האנשים, התגמול והמעגלים שמחזיקים את הטובים בשטח."],
    ] as [string, string][],
  },
  midCta: {
    title: "הסיפור הבא יכול להיות של הצוות שלכם.",
    text: "שיחת היכרות קצרה, וסוגרים מועד ומקום.",
  },
  // Approved by Oded, 27.12.2026
  notHere: {
    title: "ומה לא תשמעו בה?",
    text: "איך ״להתמודד עם התנגדויות״. כשיש מערכת יחסים טובה, אין התנגדויות. יש לקוח שמתלבט, ומישהו שהוא סומך עליו.",
  },
  tools: {
    title: "מה אתם הייתם עושים?",
    lead: "שש שאלות מהשטח. את התשובות אנחנו שומרים להרצאה.",
    items: [
      "נכנסתם לעסק חדש. מה הורס את הביקור עוד לפני שאמרתם שלום?",
      "הלקוח שאל, ואין לכם מושג. איך דווקא מזה יוצאים עם יותר אמון?",
      "כמה הבטחות פיזרתם השבוע? ומי זוכר אותן טוב יותר, אתם או הלקוח?",
      "לקוח חדש מולכם, קטלוג שלם בתיק. כמה מוצרים שולפים?",
      "לקוח ותיק עבר למתחרה. מה עושים בבוקר שאחרי, חוץ מלהיעלב?",
      "הסוכן אצל הלקוח, הטלפון במשרד מצלצל. כמה צלצולים עד שהמכירה מתה?",
    ],
  },
  // Approved by Oded, 24.12.2026
  more: {
    title: "המכירות יפות? אפשר יותר.",
    text: "גם חברה שמוכרת ומרוויחה יפה יכולה לחסוך בעלויות, בעבודה נכונה ובלי לפגוע בשירות. גם סוכן כוכב יכול להיות כוכב גדול יותר. כשהסוכנים מאמינים, והמערכת מקשיבה, מתקנת ומגבה, הכול נראה אחרת.",
  },
  quote: {
    text: "אני לא כאן כדי למכור רעיונות. אני כאן כדי לשתף ידע.",
    who: "עודד פרץ",
  },
  speaker: {
    title: "מי מעביר את ההרצאה",
    lead: "עודד פרץ מכר בעצמו בשטח וניהל צוותי סוכנים. 25 שנה על האספלט, בחברות ובתחומים מגוונים. היום הוא מלמד את מה שהכביש לימד אותו.",
    tags: ["יפן · הודו · ישראל", "מתאגיד ענק ועד עסק קטן בגולן", "25 שנה על האספלט"],
    note: "העקרונות לא תלויים במוצר. הם עובדים בכל ענף שיש בו סוכן, רכב ולקוח.",
  },
  // Booking copy (20.12.2026) reuses the site's existing booking wording (service-faq / lecture-copy booking).
  join: lectureStatus === "booking"
    ? {
        title: "רוצים להביא את ההרצאה לצוות שלכם?",
        lead: "השאירו פרטים לשיחת היכרות קצרה לתיאום מועד ופרטים. ההרצאה מתקיימת פרונטלית אצלכם בחברה.",
        small: "הפרטים משמשים רק לתיאום ההרצאה.",
        submit: "בקשו שיחת היכרות",
        thanks: "תודה. נחזור אליכם לקביעת שיחת היכרות.",
        requestLabel: "הרצאה – בקשה להזמנה לצוות",
        requestMessage: "בקשה להזמנת הרצאה",
      }
    : {
        title: "רוצים את ההרצאה לצוות שלכם?",
        lead: "השאירו פרטים, ותקבלו הודעה אחת כשאפשר להזמין. בלי רשימת תפוצה.",
        small: "הפרטים משמשים רק לעדכון על ההרצאה.",
        submit: "עדכנו אותי",
        thanks: "תודה. נעדכן אתכם כשההרצאה תהיה מוכנה.",
        requestLabel: "הרצאה – עדכון כשתהיה מוכנה",
        requestMessage: "הרשמה לעדכון כשההרצאה תהיה מוכנה",
      },

  /**
   * B2B social proof & lecture packages (data-driven template).
   * Keep empty until Oded supplies real, verified quotes/packages; nothing renders while empty.
   */
  testimonials: [] as Array<{ quote: string; author: string; role: string; company?: string }>,
  packages: [] as Array<{ title: string; subtitle: string; details: string }>,

  faq: {
    title: "שאלות נפוצות",
    items: [
      ["למי ההרצאה מתאימה?", "לכל חברה שמעסיקה סוכני שטח B2B ואנשי מכירות מול לקוחות עסקיים — חדשים וותיקים כאחד, ללא תלות בתחום."],
      ["איפה ההרצאה מתקיימת?", "פרונטלית, אצלכם בחברה, בכנס או ביום צוות, בכל הארץ."],
      ["מה הצוות לוקח מההרצאה?", "כלים פרקטיים, תובנות מהשטח ושפה משותפת לביקור הבא: איך נכנסים לעסק חדש, איך בונים אמון, איך מדברים על מחיר בלי לשחוק אותו, ואיך שומרים על לקוח לאורך שנים."],
      ["במה ההרצאה שונה?", "זו לא הרצאת מוטיבציה תיאורטית של מרצה שלא מכר בשטח. ההרצאה משלבת 25 שנות ניסיון אמיתי על האספלט עם כלים פרקטיים מיידיים, תובנות חדות על הלקוח העסקי, סיפורי אמת ובניית מערכות יחסים שמייצרות הזמנות חוזרות."],
    ] as [string, string][],
  },
};
