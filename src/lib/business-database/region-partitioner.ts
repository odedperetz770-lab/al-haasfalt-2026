/**
 * Strict 4-Region & 16-Category Partitioning Rules for Al-HaAsfalt Database Crawler
 * Reference: crawler-partitioning-rules.md
 */

export type StandardRegion = 'north' | 'center' | 'south' | 'jerusalem';

export const VALID_CATEGORIES = [
  'ceramics_sanitary',
  'work_tools',
  'claddings',
  'cnc_machining',
  'fuels_oils',
  'spare_parts_automotive',
  'spare_parts_tractors',
  'spare_parts_motorcycles',
  'spare_parts_cranes',
  'storage_products',
  'medical_equipment',
  'dental_implants',
  'industrial_cleaning',
  'industrial_machines',
  'iron_metals',
  'pharma_medical'
] as const;

export type StandardCategory = typeof VALID_CATEGORIES[number];

/** Exact dictionary mapping for Arab, Druze, and Jewish municipalities */
const TOWN_REGION_MAP: Record<string, StandardRegion> = {
  // North (צפון + גליל + גולן + עמקים + חרמון + המגזר הערבי והדרוזי בצפון)
  'ירכא': 'north',
  'סח\'נין': 'north',
  'נצרת': 'north',
  'מג\'דל כרום': 'north',
  'שפרעם': 'north',
  'עראבה': 'north',
  'טמרה': 'north',
  'כפר יסיף': 'north',
  'ראמה': 'north',
  'דאלית אל-כרמל': 'north',
  'עספיא': 'north',
  'חורפיש': 'north',
  'בית ג\'ן': 'north',
  'מג\'דל שמס': 'north',
  'מסעדה': 'north',
  'בוקעאתא': 'north',
  'חיפה': 'north',
  'עכו': 'north',
  'נהריה': 'north',
  'כרמיאל': 'north',
  'טבריה': 'north',
  'עפולה': 'north',
  'צפת': 'north',
  'קריית שמונה': 'north',
  'קרית ביאליק': 'north',
  'קרית מוצקין': 'north',
  'קרית ים': 'north',
  'קרית אתא': 'north',
  'נשר': 'north',
  'זכרון יעקב': 'north',
  'בנימינה': 'north',
  'חדרה': 'north',
  'אום אל-פחם': 'north',
  'באקה אל-גרביה': 'north',

  // Center (מרכז + גוש דן + השרון + המשולש)
  'טייבה': 'center',
  'טירה': 'center',
  'קלנסווה': 'center',
  'כפר קאסם': 'center',
  'ג\'לג\'וליה': 'center',
  'תל אביב': 'center',
  'תל אביב - יפו': 'center',
  'בני ברק': 'center',
  'פתחו תקווה': 'center',
  'פתח תקווה': 'center',
  'ראשון לציון': 'center',
  'חולון': 'center',
  'בת ים': 'center',
  'רמת גן': 'center',
  'גבעתיים': 'center',
  'הרצליה': 'center',
  'נתניה': 'center',
  'כפר סבא': 'center',
  'רעננה': 'center',
  'רודו': 'center',
  'רחובות': 'center',
  'נס ציונה': 'center',
  'רמלה': 'center',
  'לוד': 'center',
  'מודיעין': 'center',
  'מודיעין-מכבים-רעות': 'center',
  'שוהם': 'center',
  'אלעד': 'center',
  'ראש העין': 'center',
  'אור יהודה': 'center',
  'יהוד-מונוסון': 'center',

  // Jerusalem (ירושלים + בית שמש + מעלה אדומים + גוש עציון)
  'ירושלים': 'jerusalem',
  'בית שמש': 'jerusalem',
  'ביתר עילית': 'jerusalem',
  'מעלה אדומים': 'jerusalem',
  'אבו גוש': 'jerusalem',
  'מבשרת ציון': 'jerusalem',
  'גבעת זאב': 'jerusalem',
  'אפרת': 'jerusalem',

  // South (דרום + נגב + שפלה דרומית + המגזר הבדואי בדרום)
  'רהט': 'south',
  'חורה': 'south',
  'כסיפה': 'south',
  'ערערה בנגב': 'south',
  'תל שבע': 'south',
  'שגב שלום': 'south',
  'לקיה': 'south',
  'באר שבע': 'south',
  'אשדוד': 'south',
  'אשקלון': 'south',
  'קריית גת': 'south',
  'שדרות': 'south',
  'נתיבות': 'south',
  'אופקים': 'south',
  'דימונה': 'south',
  'ערד': 'south',
  'אילת': 'south',
  'גדרה': 'south',
  'גן יבנה': 'south',
  'קריית מלאכי': 'south'
};

/**
 * Determines the strict 4-region identifier for a business based on city name & lat/lon coordinates
 */
export function determineRegion(city: string, lat?: number, lon?: number): StandardRegion {
  const cleanCity = (city || '').trim();
  
  if (TOWN_REGION_MAP[cleanCity]) {
    return TOWN_REGION_MAP[cleanCity];
  }

  // Fallback check: lookup substring in dictionary
  for (const [town, region] of Object.entries(TOWN_REGION_MAP)) {
    if (cleanCity.includes(town) || town.includes(cleanCity)) {
      return region;
    }
  }

  // Geographic Coordinates Fallback (Latitude/Longitude threshold)
  if (typeof lat === 'number' && typeof lon === 'number') {
    // Jerusalem Bounds: lat 31.65 - 31.95 & lon >= 35.0
    if (lat >= 31.65 && lat <= 31.95 && lon >= 35.0) {
      return 'jerusalem';
    }
    if (lat >= 32.4) {
      return 'north';
    }
    if (lat < 31.75) {
      return 'south';
    }
    return 'center';
  }

  return 'center'; // Default fallback
}

/**
 * Normalizes input category string to one of the 16 official categories
 */
export function normalizeCategory(categoryInput: string): StandardCategory {
  const clean = (categoryInput || '').trim().toLowerCase();
  
  if (VALID_CATEGORIES.includes(clean as StandardCategory)) {
    return clean as StandardCategory;
  }

  // Legacy & Alias Mappings
  if (clean.includes('cnc') || clean.includes('machining')) return 'cnc_machining';
  if (clean.includes('ceramic') || clean.includes('sanitary') || clean.includes('אינסטלציה') || clean.includes('קרמיקה')) return 'ceramics_sanitary';
  if (clean.includes('tool') || clean.includes('technical_supplies') || clean.includes('אספקה טכנית')) return 'work_tools';
  if (clean.includes('cladd') || clean.includes('שיש') || clean.includes('אבן')) return 'claddings';
  if (clean.includes('fuel') || clean.includes('oil') || clean.includes('שמנים')) return 'fuels_oils';
  if (clean.includes('auto') || clean.includes('רכב')) return 'spare_parts_automotive';
  if (clean.includes('tractor') || clean.includes('צמ"ה')) return 'spare_parts_tractors';
  if (clean.includes('motorcycle') || clean.includes('אופנוע')) return 'spare_parts_motorcycles';
  if (clean.includes('crane') || clean.includes('מנוף')) return 'spare_parts_cranes';
  if (clean.includes('storage') || clean.includes('מידוף') || clean.includes('אחסון')) return 'storage_products';
  if (clean.includes('dental') || clean.includes('שתל')) return 'dental_implants';
  if (clean.includes('medical') || clean.includes('רפואי')) return 'medical_equipment';
  if (clean.includes('pharma') || clean.includes('תרופות')) return 'pharma_medical';
  if (clean.includes('cleaning') || clean.includes('ניקוי')) return 'industrial_cleaning';
  if (clean.includes('machine') || clean.includes('מכונות')) return 'industrial_machines';
  if (clean.includes('iron') || clean.includes('metal') || clean.includes('מתכות') || clean.includes('ברזל')) return 'iron_metals';

  return 'work_tools'; // Default fallback
}
