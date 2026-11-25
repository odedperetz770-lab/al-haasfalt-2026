export const TERRITORIES = [
  { id: 1, name: 'צפון', description: 'מחוז חיפה והגליל', color: '#3b82f6', cities: ['חיפה', 'קריות', 'עכו', 'נהריה', 'טבריה', 'צפת', 'כרמיאל', 'עפולה', 'יקנעם'] },
  { id: 2, name: 'שרון', description: 'השפלה והחוף המרכזי', color: '#8b5cf6', cities: ['נתניה', 'חדרה', 'כפר סבא', 'רעננה', 'הרצליה', 'רמת השרון'] },
  { id: 3, name: 'מרכז', description: 'גוש תל אביב והמרכז', color: '#ec4899', cities: ['תל אביב-יפו', 'רמת גן', 'גבעתיים', 'בני ברק', 'פתח תקווה', 'חולון', 'בת ים'] },
  { id: 4, name: 'דרום מרכז', description: 'אזור השפלה הדרומי', color: '#f59e0b', cities: ['ראשון לציון', 'רחובות', 'אשדוד', 'נס ציונה', 'יבנה', 'גדרה'] },
  { id: 5, name: 'ירושלים והסביבה', description: 'מחוז ירושלים', color: '#10b981', cities: ['ירושלים', 'מעלה אדומים', 'בית שמש', 'מבשרת ציון'] },
  { id: 6, name: 'שפלה', description: 'אזור השפלה המרכזי', color: '#06b6d4', cities: ['לוד', 'רמלה', 'מודיעין-מכבים-רעות', 'שוהם'] },
  { id: 7, name: 'באר שבע והנגב', description: 'מחוז הדרום', color: '#ef4444', cities: ['באר שבע', 'ערד', 'דימונה', 'אילת', 'אופקים', 'נתיבות', 'שדרות', 'אשקלון', 'קריית גת'] },
  { id: 8, name: 'יהודה ושומרון', description: 'הגדה המערבית', color: '#84cc16', cities: ['אריאל', 'מעלה אדומים', 'גוש עציון', 'קרני שומרון'] }
];

export function getTerritoryById(id) {
  return TERRITORIES.find(t => t.id === parseInt(id)) || null;
}

export function getAllTerritories() {
  return TERRITORIES;
}
