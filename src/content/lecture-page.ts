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
  golan: { name: "golan", large: 1280, h640: 357, alt: "דרך עפר ברמת הגולן בשקיעה" },
  nagano: { name: "nagano", large: 1280, h640: 357, alt: "מר נאגנו" },
  india: { name: "india", large: 1280, h640: 357, alt: "בומביי ← דלהי" },
  carmiel180: { name: "carmiel180", large: 1280, h640: 360, alt: "המהפך ב-180°" },
  officeField: { name: "officeField", large: 1180, h640: 357, alt: "משרד מכירות ושטח" },
  carDusk: { name: "carDusk", large: 1280, h640: 357, alt: "דלת פתוחה באור דמדומים" },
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
    title: "הרצאה וסדנה לסוכני שטח וצוותי מכירות B2B | עודד פרץ",
    description:
      "הרצאה של עודד פרץ על מכירות שטח שנבנות כמו מערכת יחסים: שירות, אמינות והתמדה. בלי טריקים של סגירה. ארבעה סיפורים, חמש מערכות.",
    ogImage: "/images/lecture/og-lecture-golan.jpg",
  },
  hero: {
    kicker: "הרצאה פרונטלית לצוותי שטח ולמנהלים שלהם · עודד פרץ",
    titleA: "הרצאה וסדנת מכירות שטח לצוותי מכירות וארגונים",
    titleB: "",
    lead: "לצוותי שטח ולמנהלים שלהם: הרצאה פרונטלית שמתקיימת אצלכם בחברה ומותאמת מראש לענף — על שירות, אמינות והתמדה, בלי טריקים של סגירה.",
    primary: { label: "בקשו שיחת היכרות", href: "#join" },
    secondary: { label: "הסיפורים מהשטח", href: "#stories" },
    priceLine: "הצעת מחיר בשיחת ההיכרות, לפי גודל הצוות והמיקום.",
    tags: ["פרונטלית אצלכם בחברה", "מותאמת מראש לענף", "25 שנה בשטח ובניהול"],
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
    title: "חמש מערכות. דרך אחת.",
    lead: "ההרצאה בנויה כמו נסיעה: כל מערכה היא קטע דרך, עם סיפור ועם כלי שלוקחים לשטח.",
    items: [
      ["חוקי האספלט", "למה מכירות שטח הן מערכת יחסים, ולא עסקה של רגע."],
      ["מי בנוי לשטח", "האופי, השגרה והידע שמחזיקים איש שטח לאורך שנים."],
      ["פותחים שטח חדש", "איך מוצאים לקוח, נכנסים בדלת ומקבלים הזדמנות."],
      ["בונים קשר לשנים", "שירות, זמינות, כנות, ומילה שעומדים בה."],
      ["הדרך ממשיכה", "האנשים, התגמול והמעגלים שמחזיקים את הטובים בשטח."],
    ] as [string, string][],
  },
  tools: {
    title: "מה הצוות לוקח מחר בבוקר",
    lead: "לא טריקים. כלים עם שם, שכל אחד מהם נולד מסיפור בהרצאה.",
    items: [
      "בכניסה לעסק חדש: מסתובבים, מתבוננים ומחכים שיפנו אליכם. בלי טאבלט ביד.",
      "לא ממציאים תשובה. אומרים “אברר”, וחוזרים.",
      "כל הבטחה נכתבת: מי, מה, עד מתי.",
      "לקוח חדש: נכנסים עם מוצר אחד, לא עם כל הקטלוג.",
      "לקוח שעבר למתחרה ממשיך לקבל שירות, כאילו לא קרה כלום.",
      "כשמישהו מתקשר מהשטח, הוא מקבל טיפול לפני עניינים משרדיים.",
    ],
  },
  quote: {
    text: "אני לא כאן כדי למכור רעיונות. אני כאן כדי לשתף ידע.",
    who: "עודד פרץ",
  },
  speaker: {
    title: "מי מעביר את ההרצאה",
    lead: "עודד פרץ. מכר בעצמו בשטח, ניהל צוותי סוכנים, והיום מלמד את מה שהכביש לימד אותו.",
    tags: ["יפן · הודו · ישראל", "מתאגיד ענק ועד עסק קטן בגולן", "סוכן בשטח ומנהל צוותים"],
    note: "העקרונות לא תלויים במוצר. הם עובדים בכל ענף שיש בו סוכן, רכב ולקוח.",
  },
  // Booking copy (20.12.2026) reuses the site's existing booking wording (service-faq / lecture-copy booking).
  join: lectureStatus === "booking"
    ? {
        title: "רוצים להביא את ההרצאה לצוות שלכם?",
        lead: "השאירו פרטים לשיחת היכרות קצרה, ונתאים את התוכן לענף ולאתגרים בשטח. ההרצאה מתקיימת אצלכם בחברה.",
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

  faq: {
    title: "שאלות",
    items: [
      lectureStatus === "booking"
        ? ["איך מזמינים הרצאה לחברה?", "משאירים פרטים בטופס שבעמוד וחוזרים אליכם לקביעת מועד. ההרצאה מתקיימת אצלכם בחברה."]
        : ["מתי אפשר להזמין?", "ההרצאה בשלבי סיום. השאירו פרטים ותקבלו הודעה אחת כשאפשר להזמין."],
      ["למי ההרצאה מתאימה?", "לכל מי שעובד מול לקוחות, חדשים וותיקים."],
      ["האם מתאימים אותה לענף שלנו?", "כן. לפני ההרצאה עוברים יחד על הענף ועל האתגרים שלכם."],
    ] as [string, string][],
  },
};
