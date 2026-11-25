/**
 * Core How-It-Works Roadmap Data for Al-Haasfalt
 * 6-step customer journey from service selection to independent court filing/hearing prep.
 */

export interface HowItWorksStep {
  step: number;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  badge?: string;
  deliverable?: string;
}

export const howItWorksRoadmap: HowItWorksStep[] = [
  {
    step: 1,
    title: "בחירת הכלי והמסלול המשפטי",
    subtitle: "זיהוי מהיר וניתוב חכם",
    description: "בוחרים את הכלי המותאם למצב שלכם: הגשת תביעה קטנה כתובע, כתב הגנה כנתבע (מול חברת ביטוח, תאגיד או אדם פרטי), מכתב התראה, פיצוי טיסה, או הכנה ליום הדיון עם מגיעים מוכנים.",
    icon: "🧭",
    badge: "שלב מקדים",
    deliverable: "ניתוב מדויק ללא שלבים כפויים"
  },
  {
    step: 2,
    title: "הזנת עובדות והעלאת ראיות",
    subtitle: "במילים שלכם, בלי שפה משפטית",
    description: "ממלאים את פרטי הצדדים, מתארים את השתלשלות המקרה כפי שקרה באמת, ומצרפים ראיות (חוזה, צילומי מסך, תמונות, תכתובות וואטסאפ או הקלטות שמע).",
    icon: "📝",
    badge: "איסוף עובדות",
    deliverable: "שמירה וקליטת חומרי הגלם"
  },
  {
    step: 3,
    title: "תשלום מאובטח",
    subtitle: "ללא מנוי",
    description: "השלמת תשלום מהירה ומאובטחת בכרטיס אשראי או PayPal.",
    icon: "💳",
    badge: "סליקה מאובטחת",
    deliverable: "אישור תשלום מיידי"
  },
  {
    step: 4,
    title: "סידור ועיבוד טכנולוגי (Self-Help)",
    subtitle: "עריכה, סדר כרונולוגי ואינדקס נספחים",
    description: "המערכת מעבדת את הדברים: מתקנת שגיאות ניסוח, ממספרת סעיפים עובדתיים, מאתרת פערים או תאריכים חסרים ומייצרת ספר נספחים ממוספר ומאונדקס.",
    icon: "⚙️",
    badge: "עיבוד מובנה",
    deliverable: "סדר סעיפים וציר זמן מדויק"
  },
  {
    step: 5,
    title: "קבלת טיוטה וספר נספחים ב-PDF ו-Word",
    subtitle: "מוכן לבדיקה ולעריכה חופשית",
    description: "הטיוטה מוכנה ונשלחת למייל. מקבלים קובץ PDF וקובץ Word פתוח לעריכה.",
    icon: "📄",
    badge: "מסירה מיידית",
    deliverable: "קבצי Word + PDF + ספר נספחים"
  },
  {
    step: 6,
    title: "הגשה עצמאית בנט המשפט / מוכנות לדיון",
    subtitle: "הדרכה מלאה עד ההכרעה",
    description: "מעלים את המסמך וספר הנספחים למערכת 'נט המשפט' לפי המדריך המצורף, או מתכוננים לחקירה ולשאלות השופט בביטחון מלא עם מגיעים מוכנים.",
    icon: "🏛️",
    badge: "הגשה ודיון",
    deliverable: "הגשה מוצלחת ודיון מוכן"
  }
];

export default howItWorksRoadmap;
