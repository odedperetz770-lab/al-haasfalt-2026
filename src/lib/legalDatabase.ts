export interface LegalDepartmentInfo {
  departmentId: string;
  departmentName: string;
  primaryLaw: string;
  secondaryLaws?: string[];
  appealDeadlineDays: number;
  courtVenue: string;
  standardGrounds: string[];
}

export const LEGAL_DATABASE: Record<string, LegalDepartmentInfo> = {
  parking: {
    departmentId: 'parking',
    departmentName: 'חניה',
    primaryLaw: 'סעיף 229 לחוק סדר הדין הפלילי [נוסח משולב], התשמ"ב-1982 וחוק העזר העירוני (העמדת רכב וחנייתו)',
    secondaryLaws: [
      'תקנות התעבורה, התשכ"א-1961',
      'חוק חניה לנכים, התשנ"ד-1993',
      'הנחיות היועץ המשפטי לממשלה לעניין הפעלת שיקול דעת בתביעה עירונית'
    ],
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: [
      'הפעלת אמצעי תשלום כדין (פנגו / סלופארק)',
      'פריקה וטעינה מותרת של סחורה לצורכי מסחר',
      'חוסר תמרור ברור או שילוט מטעה',
      'רכב מושבת / נסיבות חירום רפואיות'
    ]
  },
  pikuah: {
    departmentId: 'pikuah',
    departmentName: 'פיקוח עירוני',
    primaryLaw: 'סעיף 229 לחוק סדר הדין הפלילי [נוסח משולב], התשמ"ב-1982 וחוקי העזר העירוניים לשמירת הסדר והניקיון',
    secondaryLaws: [
      'פקודת העיריות [נוסח חדש]',
      'חוק העזר המקומי למניעת מפגעים'
    ],
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: [
      'העדר יסוד עובדתי לעבירה',
      'אי-הצגת אזהרה מוקדמת כדין',
      'הפעלת שיקול דעת מוטעה מצד המפקח'
    ]
  },
  supervision: {
    departmentId: 'supervision',
    departmentName: 'פיקוח עירוני',
    primaryLaw: 'סעיף 229 לחוק סדר הדין הפלילי [נוסח משולב], התשמ"ב-1982 וחוקי העזר העירוניים לשמירת הסדר והניקיון',
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: ['העדר עבירה', 'טעות בזיהוי']
  },
  sanitation: {
    departmentId: 'sanitation',
    departmentName: 'תברואה ואיכות הסביבה',
    primaryLaw: 'חוק שמירת הניקיון, התשמ"ד-1984 וחוקי העזר העירוניים למניעת מפגעים',
    secondaryLaws: ['פקודת בריאות העם, 1940'],
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: ['פינוי מידי של המפגע', 'טעות בזיהוי מקור הפסולת']
  },
  business_licensing: {
    departmentId: 'business_licensing',
    departmentName: 'רישוי עסקים',
    primaryLaw: 'חוק רישוי עסקים, התשכ"ח-1968 ותקנותיו',
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: ['קיום הליך רישוי תלוי ועומד', 'תיקון הליקוי הנטען']
  },
  veterinary: {
    departmentId: 'veterinary',
    departmentName: 'שירות וטרינרי',
    primaryLaw: 'החוק להסדרת הפיקוח על כלבים, התשס"ג-2002 ופקודת הכלבת, 1934',
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: ['קיום חיסון ורישיון בתוקף', 'החזקה כדין']
  },
  building_inspection: {
    departmentId: 'building_inspection',
    departmentName: 'פיקוח על הבנייה',
    primaryLaw: 'חוק התכנון והבנייה, התשכ"ה-1965 ותקנותיו',
    appealDeadlineDays: 30,
    courtVenue: 'בית המשפט לעניינים מקומיים',
    standardGrounds: ['היתר בנייה כדין', 'פטור מהיתר']
  },
  arnona: {
    departmentId: 'arnona',
    departmentName: 'ארנונה וגבייה',
    primaryLaw: 'חוק הרשויות המקומיות (ערר על קביעת ארנונה כללית), התשל"ו-1976 ופקודת המסים (גבייה)',
    secondaryLaws: ['פקודת העיריות [נוסח חדש]', 'חוק ההסדרים במשק המדינה (תיקוני חקיקה להשגת יעדי התקציב)'],
    appealDeadlineDays: 90,
    courtVenue: 'ועדת ערר לענייני ארנונה / בית משפט לעניינים מנהליים',
    standardGrounds: [
      'טעות בסיווג הנכס (מגורים / משרדים / מסחר / תעשייה)',
      'טעות במדידת שטח הנכס (ברוטו/נטו)',
      'הנכס אינו ראוי לשימוש (סעיף 330 לפקודת העיריות)',
      'הנכס מוחזק כדין על ידי צד שלישי (הודעה על חילופי מחזיקים)'
    ]
  }
};

/**
 * Appeal page slugs that differ from the keys above. Without this, /appeal/building_violations,
 * /appeal/business_license and /appeal/noise fell back to the parking entry and showed the parking
 * bylaw and parking grounds (found 7.11.2026). Noise complaints are municipal bylaw (pikuah) matters.
 */
export const LEGAL_KEY_ALIASES: Record<string, string> = {
  building_violations: 'building_inspection',
  business_license: 'business_licensing',
  noise: 'pikuah',
};

/** Legal info for an appeal page slug or department id; parking only when nothing matches. */
export function legalInfoFor(type: string | undefined): LegalDepartmentInfo {
  const key = LEGAL_KEY_ALIASES[type || ''] || type || 'parking';
  return LEGAL_DATABASE[key] || LEGAL_DATABASE.parking;
}
