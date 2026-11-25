/** Shared field options for service forms. Live category IDs match Google Places / D1. */

// Accepts a dash or space between digits (050-1234567, as the forms' own examples show);
// the servers strip them (isIsraeliPhone). Valid with the "v" flag browsers compile patterns with.
export const IL_PHONE_PATTERN = "^0[2-9](?:(?:-| )?\\d){7,8}$";
export const IL_PHONE_TITLE = "מספר ישראלי: 9–10 ספרות המתחיל ב-0";

export function isIsraeliPhone(value: string): boolean {
  return /^0[2-9]\d{7,8}$/.test(value.replace(/[-\s]/g, ""));
}

export const INDUSTRY_VERTICALS: Array<[string, string]> = [
  ["building", "חומרי בניין ותשתיות"],
  ["ceramics", "קרמיקה, אריחים וכלים סניטריים"],
  ["electric", "חשמל, תאורה ולוחות"],
  ["paint", "צבע, דבקים וחומרי איטום"],
  ["tools", "כלי עבודה ואספקה טכנית"],
  ["plumbing", "אינסטלציה ומערכות מים"],
  ["auto", "רכב, חלפים ומוסכים"],
  ["horeca", "מזון, משקאות וקפה (HORECA)"],
];

export const CLIENT_SEGMENT_TYPES: Array<[string, string]> = [
  ["tamburiyot", "טמבוריות וחנויות שכונתיות"],
  ["building_yards", "מחסני חומרי בניין"],
  ["contractors", "קבלנים ויזמים"],
  ["garages", "מוסכים ופנצ׳ריות"],
  ["diy", "רשתות DIY (הום סנטר/אייס)"],
  ["industry", "מפעלים ותעשייה"],
  ["public", "מוסדות ציבור"],
];

export const MATCH_REGIONS: Array<[string, string]> = [
  ["center", "גוש דן והמרכז"],
  ["north", "צפון, חיפה והעמקים"],
  ["south", "דרום והנגב"],
  ["jerusalem", "ירושלים והסביבה"],
  ["national", "ארצי"],
];

export const TARGET_ROLES: Array<[string, string]> = [
  ["field_b2b", "סוכן שטח B2B (קו חלוקה ומכירה)"],
  ["kam", "מנהל תיקי לקוחות אסטרטגיים (KAM)"],
  ["area_manager", "מנהל אזור מכירות"],
  ["technical_field", "סוכן מכירות שטח טכני (קבלנים / מפרטים)"],
  ["vp_sales", "סמנכ״ל מכירות / מנהל אגף סחר"],
];

export const EXPERIENCE_BANDS: Array<[string, string]> = [
  ["none", "ללא ניסיון בשטח (כניסה ראשונה)"],
  ["1-3", "1-3 שנים"],
  ["3-6", "3-6 שנים"],
  ["6-10", "6-10 שנים"],
  ["10+", "מעל 10 שנים (שועל שטח ותיק)"],
];

export const WEAK_SPOTS: Array<[string, string]> = [
  ["price", "התמודדות עם התנגדות מחיר"],
  ["leaving", "הסבר על עזיבת מקום עבודה / פיטורין"],
  ["salary", "שאלת ציפיות שכר ועמלות"],
  ["hunting", "פתיחת נקודות מכירה חדשות מאפס"],
  ["technical", "שאלות טכניות בענף ומפרטים"],
];

export const FIELD_SOFTWARE: Array<[string, string]> = [
  ["priority", "Priority"],
  ["priority_zoom", "Priority Zoom"],
  ["sap_b1", "SAP Business One"],
  ["handheld", "מסופוני שטח"],
  ["excel", "Excel ברמה גבוהה"],
];

export const MATCH_CATEGORIES: Array<[string, string]> = [
  ["ceramics_sanitary", "קרמיקה וכלים סניטריים"],
  ["work_tools", "אספקות טכניות, טמבוריות וחומרי בניין"],
  ["claddings", "חיפויי שיש ואבן"],
  ["cnc_machining", "עיבוד שבבי CNC"],
  ["fuels_oils", "דלקים ושמנים תעשייתיים"],
  ["spare_parts_automotive", "חלקי חילוף לרכב מסחרי"],
  ["spare_parts_tractors", "חלקי חילוף לטרקטורים וצמ\"ה"],
  ["spare_parts_motorcycles", "חלקי חילוף לאופנועים"],
  ["spare_parts_cranes", "חלקי חילוף לעגורנים ומנופים"],
  ["storage_products", "מוצרי אחסון ומידוף תעשייתי"],
  ["medical_equipment", "ציוד רפואי"],
  ["dental_implants", "שתלים דנטליים וציוד למרפאות"],
  ["industrial_cleaning", "חומרי ניקוי תעשייתיים ודבקים"],
  ["industrial_machines", "מכונות תעשייה וקווי ייצור"],
  ["iron_metals", "ברזל ומתכות"],
  ["dentists", "מרפאות שיניים"],
];

export const SALARY_BANDS: Array<[string, string]> = [
  ["8-10", "8,000–10,000 ₪"],
  ["10-13", "10,000–13,000 ₪"],
  ["13-17", "13,000–17,000 ₪"],
  ["18+", "18,000+ ₪"],
];

export const CAR_PROVISION: Array<[string, string]> = [
  ["company_fuel", "רכב חברה צמוד + דלקן מלא"],
  ["private_reimburse", "החזר הוצאות רכב פרטי"],
  ["none", "ללא רכב"],
];

export const LICENSE_CLASS: Array<[string, string]> = [
  ["auto_b", "אוטומט (B)"],
  ["manual_b", "ידני (B)"],
  ["c1", "משא קל עד 12 טון (C1)"],
];

export const EMPLOYMENT_STATUS: Array<[string, string]> = [
  ["employed_discrete", "מועסק כיום — מחפש בדיסקרטיות מלאה"],
  ["available", "לא מועסק — זמין מיידית"],
];

// Legal employment classification - the single most consequential and most
// commonly disputed field in Israeli field-sales contracts. "סוכן עצמאי"
// (independent contractor, invoicing via עוסק מורשה/חברה, no pension/
// severance/vacation-pay obligations on the employer) is frequently used
// for field agents even where the actual working relationship legally
// qualifies as employment - a real, recurring source of later disputes and
// Labor Court claims in this exact industry. Asking explicitly on both
// sides prevents a mismatch surfacing only after the parties have already
// connected.
export const EMPLOYMENT_CLASSIFICATION: Array<[string, string]> = [
  ["employee", "עובד/ת שכיר/ה - תלוש שכר, פנסיה, הפרשות סוציאליות מלאות"],
  ["contractor", "קבלן/ית עצמאי/ת - חשבונית (עוסק מורשה/חברה), ללא הפרשות מעביד"],
  ["open", "פתוח/ה לשני המסלולים"],
];

export const MATCH_EXP_BANDS: Array<[string, string]> = [
  ["1-2", "1–2 שנים"],
  ["3-5", "3–5 שנים"],
  ["5-8", "5–8 שנים"],
  ["8+", "8+ שנים"],
];
