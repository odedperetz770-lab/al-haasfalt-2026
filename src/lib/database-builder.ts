// src/lib/database-builder.ts
import type { D1Database } from "@cloudflare/workers-types";

export type Territory = 'north' | 'center' | 'sharon' | 'south' | 'shfela' | 'jerusalem';

// מיפוי שמות אזורים לעברית לתצוגה באתר
export const TERRITORY_LABELS: Record<Territory, string> = {
  north: 'צפון וחיפה',
  center: 'גוש דן והמרכז',
  sharon: 'השרון',
  shfela: 'שפלה ומישור החוף',
  jerusalem: 'ירושלים והסביבה',
  south: 'דרום והנגב'
};

export interface BusinessData {
  id?: string | number;
  name: string;
  category: string;
  subcategory?: string;
  territory: Territory;
  city?: string;
  address: string;
  contact_person?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  website?: string;
  notes?: string;
  source?: string;
  day_route?: string;
  employees?: number;
  yearEstablished?: number;
  verified: boolean;
  is_active?: boolean;
  verificationDate?: string; // נשמר ב-D1 כמחרוזת ISO
  dataSources?: string[];    // בבסיס הנתונים יישמר כ-JSON TEXT
  data_source?: string;
  lastUpdated?: string;      // נשמר ב-D1 כמחרוזת ISO
  created_at?: string;
}

export interface BusinessFilterOptions {
  category?: string;
  territory?: Territory | 'all';
  search?: string;
  onlyVerified?: boolean;
  limit?: number;
  offset?: number;
}

export class DatabaseBuilder {
  private db: D1Database;

  constructor(db: D1Database) {
    this.db = db;
  }

  // 1. שליפה מסוננת עבור דף האתר (לפי קטגוריה ואזור)
  async getBusinesses(filters: BusinessFilterOptions = {}) {
    let query = `SELECT * FROM businesses WHERE 1=1`;
    const params: any[] = [];

    if (filters.category && filters.category !== 'all') {
      query += ` AND category = ?`;
      params.push(filters.category);
    }

    if (filters.territory && filters.territory !== 'all') {
      query += ` AND territory = ?`;
      params.push(filters.territory);
    }

    if (filters.onlyVerified) {
      query += ` AND verified = 1`;
    }

    if (filters.search) {
      query += ` AND (name LIKE ? OR address LIKE ? OR city LIKE ?)`;
      const s = `%${filters.search}%`;
      params.push(s, s, s);
    }

    query += ` ORDER BY (CASE WHEN (phone IS NOT NULL AND TRIM(phone) != '' AND phone != '-') AND verified = 1 THEN 0 WHEN (phone IS NOT NULL AND TRIM(phone) != '' AND phone != '-') THEN 1 ELSE 2 END), verified DESC, id ASC`;

    if (filters.limit) {
      query += ` LIMIT ?`;
      params.push(filters.limit);
      if (filters.offset) {
        query += ` OFFSET ?`;
        params.push(filters.offset);
      }
    }

    const stmt = this.db.prepare(query);
    const result = params.length > 0 ? await stmt.bind(...params).all() : await stmt.all();
    const results = (result.results || []) as any[];

    return results.map((row: any) => ({
      ...row,
      verified: Boolean(row.verified),
      is_active: row.is_active === undefined ? true : Boolean(row.is_active),
      contactPerson: row.contact_person || row.contactPerson,
      dataSources: (() => {
        if (typeof row.dataSources === 'string') {
          try { return JSON.parse(row.dataSources); } catch { return []; }
        }
        if (Array.isArray(row.dataSources)) return row.dataSources;
        if (typeof row.data_source === 'string') {
          try { return JSON.parse(row.data_source); } catch { return [row.data_source]; }
        }
        return ['מאגר B2B'];
      })()
    })) as BusinessData[];
  }

  // 2. הוספת עסק מוגנת (ממירה מערכים ותאריכים לתחביר D1)
  async addBusiness(data: BusinessData): Promise<boolean> {
    const isValid = await this.validateBusiness(data);
    if (!isValid) return false;

    const query = `
      INSERT INTO businesses (
        id, name, category, subcategory, territory, address, 
        phone, email, website, contactPerson, employees, 
        yearEstablished, verified, verificationDate, dataSources, lastUpdated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await this.db.prepare(query).bind(
      data.id || null,
      data.name,
      data.category,
      data.subcategory || null,
      data.territory,
      data.address,
      data.phone || null,
      data.email || null,
      data.website || null,
      data.contactPerson || data.contact_person || null,
      data.employees || null,
      data.yearEstablished || null,
      data.verified ? 1 : 0,
      data.verificationDate || null,
      JSON.stringify(data.dataSources || []),
      data.lastUpdated || new Date().toISOString()
    ).run();

    return true;
  }

  // 3. אימות עסק
  private async validateBusiness(business: BusinessData): Promise<boolean> {
    if (!business.name || !business.category || !business.territory) {
      return false;
    }
    return true;
  }

  // 4. שליפת סיכום קטגוריות וכמויות עבור תפריט הסינון באתר
  async getCategoriesSummary(groupByTerritory: boolean = true) {
    if (!groupByTerritory) {
      const query = `
        SELECT category, COUNT(*) as count 
        FROM businesses 
        GROUP BY category
        ORDER BY count DESC
      `;
      const result = await this.db.prepare(query).all<{ category: string; count: number }>();
      return result.results || [];
    }

    const query = `
      SELECT category, territory, COUNT(*) as count 
      FROM businesses 
      GROUP BY category, territory
    `;
    const result = await this.db.prepare(query).all();
    return result.results || [];
  }
}
