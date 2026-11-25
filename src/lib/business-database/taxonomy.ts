export interface BusinessCategory {
  id: string;
  label: string;
  aliases: readonly string[];
  active: boolean;
}

export interface BusinessRegion {
  id: string;
  label: string;
  description: string;
  active: boolean;
}

export const INITIAL_CATEGORIES: readonly BusinessCategory[] = [
  { id: "ceramics-porcelain-tiles", label: "Ceramics / porcelain tiles", aliases: ["ceramics", "porcelain tiles"], active: true },
  { id: "sanitaryware", label: "Sanitaryware", aliases: [], active: true },
  { id: "technical-supply", label: "Technical supply", aliases: [], active: true },
  { id: "hardware-paint-stores", label: "Hardware / paint stores", aliases: ["hardware stores", "paint stores"], active: true },
  { id: "tools", label: "Tools", aliases: [], active: true },
  { id: "cutting-milling-machining-supplies", label: "Cutting / milling / machining supplies", aliases: [], active: true },
  { id: "oils-lubricants", label: "Oils / lubricants", aliases: [], active: true },
  { id: "storage-products-shelving", label: "Storage products / shelving", aliases: [], active: true },
  { id: "pressure-washing-cleaning-equipment", label: "Pressure-washing / cleaning equipment", aliases: [], active: true },
  { id: "building-materials", label: "Building materials", aliases: [], active: true },
  { id: "paints-coatings", label: "Paints / coatings", aliases: [], active: true },
  { id: "industrial-equipment", label: "Industrial equipment", aliases: [], active: true },
  { id: "garage-equipment", label: "Garage equipment", aliases: [], active: true },
  { id: "welding-supplies", label: "Welding supplies", aliases: [], active: true },
  { id: "plumbing", label: "Plumbing", aliases: [], active: true },
  { id: "electrical-supplies", label: "Electrical supplies", aliases: [], active: true },
  { id: "gardening-equipment", label: "Gardening equipment", aliases: [], active: true },
  { id: "safety-equipment", label: "Safety equipment", aliases: [], active: true },
  { id: "compressors", label: "Compressors", aliases: [], active: true },
  { id: "waterproofing-sealants", label: "Waterproofing / sealants", aliases: [], active: true },
  { id: "ironmongery-hardware", label: "Ironmongery / hardware", aliases: ["ironmongery"], active: true },
];

/** Descriptive and editable: locality-to-region assignment belongs in future curated data, not hardcoded logic. */
export const INITIAL_REGIONS: readonly BusinessRegion[] = [
  { id: "north", label: "North", description: "Hadera northward through Haifa, Krayot, Galilee, Golan and the far north, including Majdal Shams.", active: true },
  { id: "sharon-central", label: "Sharon / Central", description: "Hadera southward through Netanya and the Sharon toward Tel Aviv.", active: true },
  { id: "greater-tel-aviv-central", label: "Greater Tel Aviv / Central", description: "Tel Aviv and surrounding cities, extending toward Rishon LeZion and relevant central locations.", active: true },
  { id: "south", label: "South", description: "Ashdod southward through Ashkelon, Beersheba and the Negev.", active: true },
];

/** Region membership is geographic and applies equally to businesses in every community and language sector. */
export interface LocalityRegionAssignment {
  locality: string;
  regionId: string;
}
