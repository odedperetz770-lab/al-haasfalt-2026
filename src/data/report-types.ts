export interface ReportCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export interface ReportTimelineStep {
  step: string;
  title: string;
  desc: string;
}

export interface ReportFaq {
  question: string;
  answer: string;
}

export interface ReportOfficialLinks {
  payUrl: string;
  appealUrl: string;
  phone: string;
}

export interface ReportTypeConfig {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
  accentColor: string;
  lightBg: string;
  borderColor: string;
  categories: ReportCategory[];
  timelineSteps: ReportTimelineStep[];
  faqs: ReportFaq[];
  officialLinks: ReportOfficialLinks;
}

export const REPORT_TYPES: Record<string, ReportTypeConfig> = {
  police: {
    id: 'police',
    name: 'דוח משטרה',
    icon: '🚔',
    description: 'דוחות תנועה, עבירות מהירות, רמזור אדום, נהיגה בשכרות ונקודות',
    color: 'bg-blue-600',
    accentColor: 'text-blue-600',
    lightBg: 'bg-blue-50',
    borderColor: 'border-blue-500',
    categories: [
      {
        id: 'speed_traffic',
        name: 'עבירות תנועה ומהירות',
        icon: '🚗',
        description: 'מצלמות מהירות (א3), רמזור אדום, קיפוח זכות, שימוש בטלפון נייד'
      },
      {
        id: 'points_license',
        name: 'שיטת הניקוד ופסילות',
        icon: '📄',
        description: 'צבירת נקודות משרד התחבורה, אמצעי תיקון, פסילה מנהלית ושלילה'
      },
      {
        id: 'drunk_driving',
        name: 'נהיגה בשכרות וקלות ראש',
        icon: '⚠️',
        description: 'בדיקות ינשוף, סירוב לבדיקה, נהיגה תחת השפעת סמים או אלכוהול'
      },
      {
        id: 'accidents',
        name: 'תאונות דרכים וחקירות',
        icon: '💥',
        description: 'מעורבות בתאונה עם/בלי נפגעים, זימון לבוחן תנועה ומשפט'
      }
    ],
    timelineSteps: [
      { step: '1', title: '30 יום ראשונים', desc: 'המועד האחרון להגשת בקשה להמרת הדוח באזהרה (אם עומדים בקריטריונים).' },
      { step: '2', title: '90 יום', desc: 'המועד האחרון לתשלום הקנס או להגשת בקשה להישפט בבית המשפט לתעבורה.' },
      { step: '3', title: 'פיגורים וריביות', desc: 'אי-תשלום בזמן גורר תוספת פיגורים של 50% והעברה לגבייה ברשות האכיפה.' }
    ],
    faqs: [
      {
        question: 'מתי ניתן להמיר דוח משטרה באזהרה?',
        answer: 'ניתן לבקש המרה באזהרה תוך 30 יום מקבלת הדוח, בתנאי שיש ותק נהיגה של 5 שנים לפחות, ללא הרשעות או אזהרות ב-5 השנים האחרונות, והעבירה אינה חמורה (ברירת משפט בלבד).'
      },
      {
        question: 'האם תשלום הדוח מהווה הודאה באשמה?',
        answer: 'כן. ברגע שמשלמים את הקנס, הנהג מודה בעבירה, מורשע בה באופן אוטומטי, והנקודות (אם ישנן) נרשמות במשרד הרישוי מיד.'
      },
      {
        question: 'איך מגישים בקשה להישפט?',
        answer: 'שולחים ספח בקשה להישפט (או באופן מקוון באתר המשטרה) תוך 90 יום מקבלת ההודעה על תשלום הקנס. לאחר מכן יישלח זימון למועד משפט.'
      }
    ],
    officialLinks: {
      payUrl: 'https://www.gov.il/he/service/police_fine_payment',
      appealUrl: 'https://www.gov.il/he/service/drivers_inquiries_forms',
      phone: '*114'
    }
  },
  municipality: {
    id: 'municipality',
    name: 'דוח עירייה / רשות מקומית',
    icon: '🏛️',
    description: 'דוחות חניה, כחול-לבן, חסימת מעברים, חוקי עזר עירוניים וגרירה',
    color: 'bg-emerald-600',
    accentColor: 'text-emerald-600',
    lightBg: 'bg-emerald-50',
    borderColor: 'border-emerald-500',
    categories: [
      {
        id: 'parking_blue_white',
        name: 'חניה בכחול-לבן ובאזורים מוסדרים',
        icon: '🅿️',
        description: 'אי הפעלת אמצעי תשלום (פנגו/סלופארק), חריגה משעות החניה המותרות'
      },
      {
        id: 'pavement_blocking',
        name: 'חניה על מדרכות ומעברי חציה',
        icon: '🚶',
        description: 'הפרעה לתנועת הולכי רגל, חניה על מדרכה, תחנות אוטובוס וחסימת נתיב'
      },
      {
        id: 'disabled_spot',
        name: 'חניה במקום השמור לנכים',
        icon: '♿',
        description: 'דוח מוגדל (1,000 ₪) על תפיסת חניית נכה ללא תג נכה כחוק'
      },
      {
        id: 'towing_storage',
        name: 'גרירת רכב ואגרות שחרור',
        icon: '🚜',
        description: 'איתור חניון גרירה עירוני, תשלום אגרת גרירה ופרוצדורת שחרור'
      }
    ],
    timelineSteps: [
      { step: '1', title: '30 יום', desc: 'מועד מומלץ להגשת בקשה לביטול הדוח בפני התובע העירוני.' },
      { step: '2', title: '90 יום', desc: 'מועד אחרון לתשלום הקנס המקורי ללא ריבית פיגורים או בקשה להישפט בעניינים מקומיים.' },
      { step: '3', title: 'תוספת פיגורים', desc: 'חלוף 90 יום ללא תשלום מוסיף 50% פיגורים ועלול להוביל לעיקול חשבון בנק על ידי העירייה.' }
    ],
    faqs: [
      {
        question: 'כיצד מערערים על דוח חניה עירוני?',
        answer: 'יש להגיש בקשה מנומקת בכתב או דרך אתר העירייה/הרשות הרלוונטית תוך 30 יום. מומלץ לצרף תצלומים, אישור הפעלת חניה או הוכחה לנסיבות חירום.'
      },
      {
        question: 'האם ניתן לפרוס דוח עירייה לתשלומים?',
        answer: 'כן, רוב הרשויות והעיריות מאפשרות הסדרי תשלום דרך מחלקת הגבייה או אגף החניה, בטרם ננקטים הליכי גבייה ואכיפה.'
      },
      {
        question: 'מה קורה אם הרכב שלי נגרר?',
        answer: 'יש להתקשר למוקד העירוני (106) לבירור חניון הגרירה. שחרור הרכב כרוך בתשלום אגרת גרירה בחניון, כאשר את דוח החניה עצמו ניתן לשלם או לערער עליו בנפרד.'
      }
    ],
    officialLinks: {
      payUrl: 'https://www.citypay.co.il',
      appealUrl: 'https://www.gov.il/he/departments/units/center_local_authorities/govil-landing-page',
      phone: '*106'
    }
  }
};

export function getReportType(typeId: string): ReportTypeConfig {
  if (typeId === 'municipal') return REPORT_TYPES.municipality;
  return REPORT_TYPES[typeId] || REPORT_TYPES.police;
}
