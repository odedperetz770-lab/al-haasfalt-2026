export const CATEGORIES = {
  agricultural_tractor: { label: 'טרקטורים ומיכון חקלאי', icon: '🚜' },
  construction_equipment: { label: 'ציוד מכני הנדסי ועפר', icon: '🏗️' },
  hydraulic_systems: { label: 'מערכות הידראוליקה', icon: '💧' },
  powertrain_engines: { label: 'מנועים ומערכות הנעה', icon: '⚙️' },
  undercarriage_tracks: { label: 'זחלים וחלקי מרכב', icon: '🔗' },
  filtration_lubricants: { label: 'פילטרים ושמנים', icon: '🛢️' }
};

export function getCategoryLabel(key) {
  return CATEGORIES[key]?.label || key;
}
