/**
 * Distinct tag colors for the 16 commercial categories of the B2B database.
 * Kept muted (text on tint) so the catalog reads as an index, not a rainbow.
 */
export const DATABASE_CATEGORY_TAGS: Record<string, { short: string; color: string; tint: string }> = {
  ceramics_sanitary: { short: "קרמיקה", color: "#8a4b2a", tint: "#f5e8df" },
  work_tools: { short: "אספקה טכנית", color: "#5b5f1f", tint: "#eff0dc" },
  claddings: { short: "שיש ואבן", color: "#5d5a55", tint: "#eeece8" },
  cnc_machining: { short: "CNC", color: "#1f4e8c", tint: "#e5edf7" },
  fuels_oils: { short: "דלקים", color: "#7a3b12", tint: "#f6e6da" },
  spare_parts_automotive: { short: "רכב מסחרי", color: "#1d5c63", tint: "#e0eff0" },
  spare_parts_tractors: { short: "צמ״ה", color: "#4f6b1f", tint: "#e9f0dd" },
  spare_parts_motorcycles: { short: "אופנועים", color: "#8c1f3f", tint: "#f5e1e7" },
  spare_parts_cranes: { short: "עגורנים", color: "#6d5a12", tint: "#f3eedb" },
  storage_products: { short: "אחסון ומידוף", color: "#3d4f7a", tint: "#e5e9f2" },
  medical_equipment: { short: "ציוד רפואי", color: "#0f6b5c", tint: "#dff0ec" },
  dental_implants: { short: "שתלים דנטליים", color: "#2c6a8f", tint: "#e0edf4" },
  industrial_cleaning: { short: "ניקוי ודבקים", color: "#5a3d7a", tint: "#ece5f2" },
  industrial_machines: { short: "מכונות תעשייה", color: "#35425a", tint: "#e4e7ed" },
  iron_metals: { short: "ברזל ומתכות", color: "#4a4a4a", tint: "#e9e9e9" },
  dentists: { short: "מרפאות שיניים", color: "#7a2d5c", tint: "#f2e2ec" },
};
