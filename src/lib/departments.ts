export const DEPARTMENTS = {
  parking: {
    id: 'parking',
    code: 'parking',
    name: 'דוח חניה',
    description: 'דוחות חניה, פיקוח עירוני, גרירה',
    keywords: 'חניה,פיקוח,סייר,גרר',
    color: 'bg-blue-500',
    textColor: 'text-blue-500',
    lightBg: 'bg-blue-50',
    borderColor: 'border-blue-500',
    appealDays: 30,
    requiredDocuments: [
      'צילום דוח החניה (חזית וגב)',
      'אישור תשלום (פנגו / סלופארק / קבלה) במידה ושולם',
      'תמונות ממקום האירוע (תמרורים, סימון כביש, מיקום הרכב)',
      'צילום רישיון רכב ורישיון נהיגה'
    ],
    commonOffenses: ['חניה בכחול-לבן ללא תשלום', 'חניה באדום-לבן', 'חניה על מדרכה', 'חניה בחניית נכה / פריקה וטעינה'],
    englishPrefixes: ['parking', 'hanaya', 'dohot', 'traffic', 'pikuah']
  },
  arnona: {
    id: 'arnona',
    code: 'arnona',
    name: 'ארנונה',
    description: 'דוחות ארנונה, חיובים, הנחות',
    keywords: 'ארנונה,גבייה,חיוב,תשלומים,הנחה',
    color: 'bg-emerald-500',
    textColor: 'text-emerald-500',
    lightBg: 'bg-emerald-50',
    borderColor: 'border-emerald-500',
    appealDays: 90,
    requiredDocuments: [
      'הודעת שומה / דרישת תשלום ארנונה שנתית',
      'חוזה שכירות או נסח טאבו עדכני',
      'תשריט מדידה מוסמך (במקרה של השגה על שטח)',
      'אישורים על נכס ריק / לא ראוי לשימוש (סעיף 330)'
    ],
    commonOffenses: ['טעות בסיווג הנכס', 'טעות במדידת שטח', 'חיוב כפול', 'אי קבלת הנחה כדין'],
    englishPrefixes: ['arnona', 'gviya', 'taxes', 'muni']
  },
  business_license: {
    id: 'business_license',
    code: 'business_license',
    name: 'רישוי עסקים',
    description: 'רישיונות עסק, היתרים',
    keywords: 'רישוי,עסק,רישיון,היתר',
    color: 'bg-purple-500',
    textColor: 'text-purple-500',
    lightBg: 'bg-purple-50',
    borderColor: 'border-purple-500',
    appealDays: 30,
    requiredDocuments: [
      'העתק הדוח או הודעת הקנס / התראה',
      'העתק רישיון עסק קיים או בקשה לרישיון בתהליך',
      'אישורי גורמי אישור (כיבוי אש, משרד הבריאות וכד\')',
      'תצהיר בעל העסק ותמונות תיקון ליקויים'
    ],
    commonOffenses: ['ניהול עסק ללא רישיון', 'הפרת תנאי הרישיון', 'הצבת שולחנות וכיסאות ללא היתר'],
    englishPrefixes: ['business', 'asakim', 'licensing']
  },
  building_violations: {
    id: 'building_violations',
    code: 'building_violations',
    name: 'עבירות בנייה',
    description: 'בנייה ללא היתר, חריגות',
    keywords: 'בנייה,הריסה,חריגה,היתר בנייה,טופס 4',
    color: 'bg-orange-500',
    textColor: 'text-orange-500',
    lightBg: 'bg-orange-50',
    borderColor: 'border-orange-500',
    appealDays: 30,
    requiredDocuments: [
      'צו הריסה מנהלי / צו הפסקת עבודה / דוח פיקוח',
      'היתר בנייה קיים ותוכניות מאושרות',
      'חוות דעת הנדסית / אדריכלית או מודד מוסמך',
      'אישור הגשת בקשה להיתר/לגליזציה בוועדה המקומית'
    ],
    commonOffenses: ['בנייה ללא היתר', 'שימוש חורג מהיתר', 'סטייה מתוכנית בנייה'],
    englishPrefixes: ['building', 'handasa', 'engineering', 'pikuah-bniya']
  },
  sanitation: {
    id: 'sanitation',
    code: 'sanitation',
    name: 'תברואה וניקיון',
    description: 'אשפה, ניקיון, פסולת',
    keywords: 'אשפה,ניקיון,תברואה,פסולת,מחזור',
    color: 'bg-green-500',
    textColor: 'text-green-500',
    lightBg: 'bg-green-50',
    borderColor: 'border-green-500',
    appealDays: 30,
    requiredDocuments: [
      'העתק הדוח או הודעת הקנס',
      'תמונות המקום המוכיחות ניקיון או פינוי מפגע',
      'אישור התקשרות עם אתר פסולת מורשה / פינוי גזם',
      'הודעות קודמות למוקד 106 על המפגע'
    ],
    commonOffenses: ['השלכת פסולת ברשות הרבים', 'אי איסוף גללי כלבים', 'השלכת פסולת בניין'],
    englishPrefixes: ['sanitation', 'clean', 'environment', 'green', 'moked']
  },
  noise: {
    id: 'noise',
    code: 'noise',
    name: 'רעש ומטרדים',
    description: 'רעש, מטרדים, מפגעים',
    keywords: 'רעש,מטרד,מפגע,ריח',
    color: 'bg-red-500',
    textColor: 'text-red-500',
    lightBg: 'bg-red-50',
    borderColor: 'border-red-500',
    appealDays: 30,
    requiredDocuments: [
      'העתק הדוח שנמסר',
      'הקלטות או מדידות רעש (ככל שקיימות)',
      'עדויות שכנים או אישור שעות עבודה מותרות',
      'אישור תיקון מערכת אזעקה / מפגע קולי'
    ],
    commonOffenses: ['הקמת רעש בשעות המנוחה', 'הפעלת אזעקה טורדנית', 'מטרד ריח או עשן'],
    englishPrefixes: ['noise', 'raash', 'mifgaim', 'pikuah', 'moked']
  }
};

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string;
  keywords?: string;
  color?: string;
  textColor?: string;
  lightBg?: string;
  borderColor?: string;
  appealDays?: number;
  requiredDocuments: string[];
  commonOffenses: string[];
  englishPrefixes: string[];
}

export type DepartmentKey = keyof typeof DEPARTMENTS;

// Aliases for backwards compatibility & municipal test requirements
const pikuahDept: Department = {
  ...DEPARTMENTS.parking,
  id: 'pikuah',
  name: 'פיקוח עירוני',
  code: 'pikuah',
  description: 'אגף הפיקוח העירוני, שמירת הסדר הציבורי וחוקי עזר',
  commonOffenses: ['הפרעה לסדר הציבורי', 'שילוט לא מורשה', 'הוצאת סחורה למדרכה', 'רעש']
};

const veterinaryDept: Department = {
  ...DEPARTMENTS.sanitation,
  id: 'veterinary',
  name: 'שירות וטרינרי',
  code: 'veterinary',
  description: 'השירות הווטרינרי העירוני',
  commonOffenses: ['הולכת כלב ללא רצועה', 'אי חיסון כלבת'],
  englishPrefixes: ['vet', 'veterinar', 'animals']
};

export const EXTENDED_DEPARTMENTS: Record<string, Department> = {
  ...DEPARTMENTS,
  business_licensing: DEPARTMENTS.business_license,
  building_inspection: DEPARTMENTS.building_violations,
  pikuah: pikuahDept,
  supervision: pikuahDept,
  veterinary: veterinaryDept
};

Object.assign(DEPARTMENTS, {
  business_licensing: DEPARTMENTS.business_license,
  building_inspection: DEPARTMENTS.building_violations,
  pikuah: pikuahDept,
  supervision: pikuahDept,
  veterinary: veterinaryDept
});

export const DEPARTMENT_LIST: Department[] = [
  DEPARTMENTS.parking,
  DEPARTMENTS.arnona,
  DEPARTMENTS.business_license,
  DEPARTMENTS.building_violations,
  DEPARTMENTS.sanitation,
  DEPARTMENTS.noise
];
