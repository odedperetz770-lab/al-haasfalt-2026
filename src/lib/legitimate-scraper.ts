// src/lib/legitimate-scraper.ts
import { DatabaseBuilder, type BusinessData, type Territory } from './database-builder';

// מזהה המשאב הרשמי של מאגר החברות ב-data.gov.il
const GOV_COMPANIES_RESOURCE_ID = 'f004176c-b85f-4542-8901-7b3176f9a054';
const DATA_GOV_API_URL = 'https://data.gov.il/api/3/action/datastore_search';

export class LegitimateDataCollector {
  private dbBuilder: DatabaseBuilder;

  constructor(dbBuilder: DatabaseBuilder) {
    this.dbBuilder = dbBuilder;
  }

  /**
   * חיפוש ושליפת חברות ממאגר רשם החברות הממשלתי הפתוח
   * @param query מילת חיפוש (למשל: "קרמיקה", "כלי עבודה", "בנייה")
   * @param limit כמות תוצאות לשליפה (ברירת מחדל: 50)
   */
  async fetchFromRegistrarOfCompanies(query: string, limit: number = 50): Promise<any[]> {
    try {
      const url = `${DATA_GOV_API_URL}?resource_id=${GOV_COMPANIES_RESOURCE_ID}&q=${encodeURIComponent(query)}&limit=${limit}`;
      
      const response = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Al-Haasfalt-B2B-Indexer/1.0'
        }
      });

      if (!response.ok) {
        throw new Error(`שגיאה בפנייה למאגר הממשלתי: ${response.statusText}`);
      }

      const data = (await response.json()) as any;
      return data.result?.records || [];
    } catch (error) {
      console.error('שגיאה באיסוף נתונים מ-data.gov.il:', error);
      return [];
    }
  }

  /**
   * עיבוד והזנת הנתונים הממשלתיים לבסיס הנתונים D1
   */
  async importCompaniesToDatabase(searchTerm: string, category: string, subcategory: string) {
    const rawCompanies = await this.fetchFromRegistrarOfCompanies(searchTerm, 100);
    let importedCount = 0;

    for (const comp of rawCompanies) {
      // נסנן רק חברות שמוגדרות כפעילות
      const status = comp['סטטוס חברה'] || '';
      if (status.includes('מחוסלת') || status.includes('מפורקת')) {
        continue;
      }

      const cityName = comp['ישוב'] || comp['עיר'] || '';
      const territory = this.inferTerritoryByCity(cityName);

      // חילוץ שנת התאגדות באופן בטוח ללא שגיאות NaN
      const rawDate = comp['תאריך התאגדות'];
      let yearEstablished: number | undefined = undefined;
      if (rawDate) {
        const parsed = new Date(rawDate);
        if (!Number.isNaN(parsed.getFullYear()) && parsed.getFullYear() > 1900 && parsed.getFullYear() <= new Date().getFullYear()) {
          yearEstablished = parsed.getFullYear();
        } else {
          const match = String(rawDate).match(/(\d{4})/);
          if (match) {
            const y = parseInt(match[1], 10);
            if (y > 1900 && y <= new Date().getFullYear()) yearEstablished = y;
          }
        }
      }

      const street = (comp['רחוב'] || '').trim();
      const houseNum = (comp['מספר בית'] || '').trim();
      const fullAddress = [street, houseNum].filter(Boolean).join(' ');
      const formattedAddress = [fullAddress, cityName].filter(Boolean).join(', ');

      const business: BusinessData = {
        id: `gov_${comp['מספר חברה'] || comp['_id']}`,
        name: (comp['שם חברה'] || comp['שם באנגלית'] || 'ללא שם').trim(),
        category: category,
        subcategory: subcategory,
        territory: territory,
        address: formattedAddress || cityName || 'ישראל',
        yearEstablished,
        verified: true, // אומת מול רשם החברות הרשמי
        verificationDate: new Date().toISOString(),
        dataSources: ['רשם החברות - data.gov.il'],
        lastUpdated: new Date().toISOString()
      };

      const success = await this.dbBuilder.addBusiness(business);
      if (success) importedCount++;
    }

    return { totalFound: rawCompanies.length, imported: importedCount };
  }

  /**
   * זיהוי אוטומטי של המחוז/טריטוריה לפי שם העיר
   */
  public inferTerritoryByCity(city: string): Territory {
    if (!city) return 'center';

    const northCities = ['חיפה', 'עכו', 'נהריה', 'טבריה', 'נצרת', 'עפולה', 'כרמיאל', 'קריית שמונה', 'קריות', 'צפת', 'קריית ביאליק', 'קריית מוצקין', 'קריית אתא', 'נשר'];
    const southCities = ['באר שבע', 'אשקלון', 'אשדוד', 'אילת', 'דימונה', 'נתיבות', 'שדרות', 'אופקים', 'ערד', 'ירוחם', 'מצפה רמון'];
    const shfelaCities = ['רחובות', 'ראשון לציון', 'נס ציונה', 'רמלה', 'לוד', 'יבנה', 'גדרה', 'באר יעקב', 'מודיעין'];
    const jerusalemCities = ['ירושלים', 'בית שמש', 'מעלה אדומים', 'מבשרת ציון', 'גבעת זאב'];

    if (northCities.some(c => city.includes(c))) return 'north';
    if (southCities.some(c => city.includes(c))) return 'south';
    if (shfelaCities.some(c => city.includes(c))) return 'shfela';
    if (jerusalemCities.some(c => city.includes(c))) return 'jerusalem';

    return 'center'; // ברירת מחדל: מרכז ושרון
  }
}
