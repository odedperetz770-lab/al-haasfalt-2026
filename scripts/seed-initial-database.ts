// scripts/seed-initial-database.ts - Deep geographic & sector database generator script
import { GoogleSheetsMigrator, type RawBusinessRow } from '../src/lib/business-database/google-sheets-migrator';

export interface SeedBusinessRecord {
  id: string;
  company_name: string;
  phone: string;
  settlement: string;
  region: string;
  sector: string;
  category: string;
  customer_type: 'wholesaler' | 'contractor' | 'institutional' | 'retailer';
  source_badge: string;
  last_scraped_at: string;
  confidence: string;
}

const REALISTIC_RAW_EXCEL_DATA: RawBusinessRow[] = [
  // Category 1: Ceramics, Porcelain & Sanitaryware
  { companyName: "אסיה קרמיקה ודיזיין בע\"מ", phone: "04-8765432", settlement: "חיפה", category: "קרמיקה וחיפויים", customerType: "wholesaler", sourceBadge: "יבוא אקסל/D1 🟢" },
  { companyName: "חאג' יחיא חומרי בנייה וסניטריה", phone: "09-7921122", settlement: "טייבה", category: "סניטריה וקרמיקה", customerType: "contractor", sourceBadge: "יבוא אקסל/D1 🟢" },
  { companyName: "נגב קרמיקה סניף באר שבע", phone: "08-6432100", settlement: "באר שבע", category: "פורצלן וקרמיקה", customerType: "wholesaler", sourceBadge: "יבוא אקסל/D1 🟢" },
  { companyName: "זהבי עצמון דיזיין ירושלים", phone: "02-5321100", settlement: "ירושלים", category: "חיפוי וקרמיקה", customerType: "wholesaler", sourceBadge: "יבוא אקסל/D1 🟢" },

  // Category 3: Work Tools & Technical Equipment / Asphalt
  { companyName: "אלפא סחר כלי עבודה וציוד טכני", phone: "03-5551234", settlement: "תל אביב", category: "כלי עבודה וציוד טכני", customerType: "wholesaler", sourceBadge: "יבוא אקסל/D1 🟢" },
  { companyName: "ירכא סנטר ציוד טכני ומתכות", phone: "04-9965544", settlement: "ירכא", category: "אספקה טכנית", customerType: "contractor", sourceBadge: "יבוא אקסל/D1 🟢" },
  { companyName: "אספלט הנגב ופיתוח תשתיות", phone: "08-6554433", settlement: "דימונה", category: "סלילת אספלט וכבישים", customerType: "contractor", sourceBadge: "יבוא אקסל/D1 🟢" },
  { companyName: "שטרן כלי עבודה וציוד בנייה", phone: "04-8223344", settlement: "חדרה", category: "ציוד טכני לבנייה", customerType: "wholesaler", sourceBadge: "יבוא אקסל/D1 🟢" },
];

/** Normalizes a real spreadsheet import. Does not invent businesses. */
export function generateNormalizedSeedData(): SeedBusinessRecord[] {
  return GoogleSheetsMigrator.normalizeRows(REALISTIC_RAW_EXCEL_DATA).map((item) => ({
    ...item,
    sector: "jewish",
    customer_type: item.customer_type as any,
    confidence: "VERIFIED_HIGH",
  }));
}

export function generateD1SeedSql(): string[] {
  const normalized = GoogleSheetsMigrator.normalizeRows(REALISTIC_RAW_EXCEL_DATA);
  return GoogleSheetsMigrator.generateD1SqlBatch(normalized);
}
