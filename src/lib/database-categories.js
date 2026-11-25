export const DB_CATEGORIES = {
  building_materials: {
    code: 'building_materials',
    name: 'חומרי בניין',
    icon: '🧱',
    description: 'ספקי חומרי גלם, בטון, בלוקים וחומרי בניין בסיסיים'
  },
  technical_supplies: {
    code: 'technical_supplies',
    name: 'אספקה טכנית וכלי עבודה',
    icon: '🛠️',
    description: 'כלי עבודה ידניים וחשמליים, ציוד טכני ואביזרים'
  },
  paint_waterproofing: {
    code: 'paint_waterproofing',
    name: 'צבע, איטום וגבס',
    icon: '🎨',
    description: 'ספקי צבע, יריעות איטום, לוחות גבס ופתרונות גמר'
  },
  metal_cnc: {
    code: 'metal_cnc',
    name: 'ברזל, מתכת ו-CNC',
    icon: '⚙️',
    description: 'עבודות מתכת, פרופילים, חיתוכי לייזר ו-CNC'
  },
  ceramics_plumbing: {
    code: 'ceramics_plumbing',
    name: 'קרמיקה ואינסטלציה',
    icon: '🚰',
    description: 'אריחי קרמיקה, כלים סניטריים, צנרת ואביזרי אינסטלציה'
  },
  electrical: {
    code: 'electrical',
    name: 'חשמל ותאורה',
    icon: '⚡',
    description: 'לוחות חשמל, כבלים, גופי תאורה וציוד חשמלי תעשייתי'
  },
  wood_garden: {
    code: 'wood_garden',
    name: 'עץ, רעפים וגינון',
    icon: '🌳',
    description: 'עץ בנייה, דקים, רעפים, צמחייה וציוד גינון'
  },
  storage_machinery: {
    code: 'storage_machinery',
    name: 'מידוף, אחסון וצמ"ה',
    icon: '🚜',
    description: 'מערכות מידוף תעשייתי, ציוד מכני הנדסי ופתרונות אחסון'
  }
};

export function getCategoryInfo(code) {
  return DB_CATEGORIES[code] || { code, name: code, icon: '📦', description: 'קטגוריה כללית' };
}

export function getAllCategories() {
  return Object.values(DB_CATEGORIES);
}
