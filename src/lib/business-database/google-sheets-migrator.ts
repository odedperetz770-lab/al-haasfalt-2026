// google-sheets-migrator.ts - Excel / CSV / Google Sheets migration and D1 ingestion engine
import { normalizeIsraeliPhone, normalizeLocation } from "./normalization";
import { assignRegion } from "./locality";

export interface RawBusinessRow {
  companyName?: string;
  phone?: string;
  settlement?: string;
  category?: string;
  customerType?: string;
  sourceBadge?: string;
}

export interface NormalizedD1Business {
  id: string;
  company_name: string;
  phone: string;
  settlement: string;
  region: string;
  category: string;
  customer_type: string;
  source_badge: string;
  last_scraped_at: string;
}

/**
 * Maps input category strings (e.g., from Excel/Google Sheets) to the 16 system taxonomy categories.
 */
export function mapToSystemCategory(rawCategory?: string): string {
  if (!rawCategory) return "work_tools";
  const cat = rawCategory.toLowerCase().trim();

  if (cat.includes("קרמיקה") || cat.includes("פורצלן") || cat.includes("חיפוי") || cat.includes("סניטרי")) {
    return "ceramics_sanitary"; // Category 1
  }
  if (cat.includes("אספלט") || cat.includes("סלילה") || cat.includes("כביש")) {
    return "asphalt_paving"; // Asphalt & Paving
  }
  if (cat.includes("כלי עבודה") || cat.includes("ציוד טכני") || cat.includes("אספקה טכנית")) {
    return "work_tools"; // Category 3
  }
  if (cat.includes("מתכת") || cat.includes("ברזל") || cat.includes("פלדה")) {
    return "iron_metals";
  }
  if (cat.includes("cnc") || cat.includes("שבבי") || cat.includes("חריטה")) {
    return "cnc_machining";
  }
  if (cat.includes("ניקוי") || cat.includes("אחזקה")) {
    return "industrial_cleaning";
  }
  if (cat.includes("שיניים") || cat.includes("דנטל")) {
    return "dentists";
  }
  if (cat.includes("מוסך") || cat.includes("חלפים") || cat.includes("רכב")) {
    return "car_garages";
  }

  return "work_tools";
}

export class GoogleSheetsMigrator {
  /**
   * Cleans, normalizes, and preps rows for D1 SQL insertion.
   */
  public static normalizeRows(rows: RawBusinessRow[]): NormalizedD1Business[] {
    const todayFormatted = new Date().toLocaleDateString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    return rows.map((row, idx) => {
      const companyName = (row.companyName || "עסק מסחרי").trim();
      const phoneResult = normalizeIsraeliPhone(row.phone || "");
      const phone = phoneResult.canonical || "050-0000000";
      const settlement = (row.settlement || "תל אביב").trim();
      const regionResult = assignRegion(settlement);
      const region = regionResult.regionId || "center";
      const category = mapToSystemCategory(row.category);
      const customerType = (row.customerType || "wholesaler").trim();
      const sourceBadge = row.sourceBadge || "יבוא אקסל/D1 🟢";

      return {
        id: `BIZ-D1-${10000 + idx}`,
        company_name: companyName,
        phone,
        settlement,
        region,
        category,
        customer_type: customerType,
        source_badge: sourceBadge,
        last_scraped_at: todayFormatted,
      };
    });
  }

  /**
   * Generates batch D1 SQL INSERT statements.
   */
  public static generateD1SqlBatch(normalized: NormalizedD1Business[]): string[] {
    const batchStatements: string[] = [];

    // Create Table Statement
    batchStatements.push(`
      CREATE TABLE IF NOT EXISTS local_businesses (
        id TEXT PRIMARY KEY,
        company_name TEXT NOT NULL,
        phone TEXT,
        settlement TEXT,
        region TEXT,
        category TEXT,
        customer_type TEXT,
        source_badge TEXT DEFAULT 'אימות Google/פייסבוק 🟢',
        last_scraped_at TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Insert Statements
    normalized.forEach((b) => {
      const escName = b.company_name.replace(/'/g, "''");
      const escPhone = b.phone.replace(/'/g, "''");
      const escSettlement = b.settlement.replace(/'/g, "''");
      const escBadge = b.source_badge.replace(/'/g, "''");

      batchStatements.push(`
        INSERT OR REPLACE INTO local_businesses
        (id, company_name, phone, settlement, region, category, customer_type, source_badge, last_scraped_at)
        VALUES ('${b.id}', '${escName}', '${escPhone}', '${escSettlement}', '${b.region}', '${b.category}', '${b.customer_type}', '${escBadge}', '${b.last_scraped_at}');
      `);
    });

    return batchStatements;
  }
}
