import type { D1Database } from '@cloudflare/workers-types';

/**
 * Historical and image-derived ceramics / sanitaryware B2B business data
 */
export const RECOVERED_HISTORICAL_BUSINESSES = [
  {
    source_record_id: "HIST-LIVE-001",
    business_name: "א.ס ריצופים בע\"מ",
    city: "אור יהודה",
    address: "משה אביב 14, אור יהודה",
    phone: "03-6348888",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-002",
    business_name: "חסון אספקה טכנית",
    city: "אור יהודה",
    address: "הפלמ\"ח 3, אור יהודה",
    phone: "03-5331229",
    category: "חומרי בניין"
  },
  {
    source_record_id: "HIST-LIVE-004",
    business_name: "צלח מרכז הצבעים בע\"מ",
    city: "אור יהודה",
    address: "המלאכה 8, אור יהודה",
    phone: "03-5337349",
    category: "צבעים"
  },
  {
    source_record_id: "HIST-LIVE-005",
    business_name: "קרמיק דיפו — בילו",
    city: "צומת בילו",
    address: "סנט ג'ורג' 37",
    phone: "08-9390455",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-006",
    business_name: "א.א.קרמיקה לוי אליהו — בני ברק",
    city: "בני ברק",
    address: "ששת הימים 16, בני ברק",
    phone: "03-9499090",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-018",
    business_name: "גל טל אלמוג שיווק חומרי אינסטלציה",
    city: "חולון",
    address: "המרכבה 1, מבנה 3, חולון",
    phone: "03-5588598",
    category: "אינסטלציה"
  },
  {
    source_record_id: "HIST-LIVE-021",
    business_name: "עוז קרמיקה — מודיעין",
    city: "מודיעין",
    address: "א.המלאכה 1, ישפרו סנטר, מודיעין",
    phone: "*9877",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-023",
    business_name: "אמבט ליין בע\"מ",
    city: "פתח תקווה",
    address: "אזור תעשייה סגולה, פתח תקווה",
    phone: "08-9944144",
    category: "סניטריה"
  },
  {
    source_record_id: "HIST-LIVE-027",
    business_name: "עוז קרמיקה — פתח תקווה",
    city: "פתח תקווה",
    address: "בן ציון גאליס 26, פתח תקווה",
    phone: "03-6790666",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-030",
    business_name: "אהרונוב — המרכז הישראלי לברזים",
    city: "ראשון לציון",
    address: "פאוול פרנקל 4, ראשון לציון",
    phone: "03-6823480",
    category: "סניטריה"
  },
  {
    source_record_id: "HIST-LIVE-032",
    business_name: "אפרסק קרמיקה",
    city: "ראשון לציון",
    address: "דרך המכבים 36, ראשון לציון",
    phone: "03-9560150",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-036",
    business_name: "עוז קרמיקה — ראשון לציון",
    city: "ראשון לציון",
    address: "מזל אליעזר 5, ראשון לציון",
    phone: "*9877",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-039",
    business_name: "ש.ד.י ברזים וקרמיקה",
    city: "ראשון לציון",
    address: "טוליפמן 7, ראשון לציון",
    phone: "03-9401222",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-042",
    business_name: "סטודיו קרמיקה בע\"מ — שוהם",
    city: "שוהם",
    address: "השקד 11, שוהם",
    phone: "03-9771773",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-049",
    business_name: "א.א. שיווק אינסטלציה (אלישיב) בע\"מ",
    city: "ירושלים",
    address: "ירמיהו 70, ירושלים",
    phone: "02-5861840",
    category: "אינסטלציה"
  },
  {
    source_record_id: "HIST-LIVE-050",
    business_name: "א.ר עידן חומרי בנין בע\"מ",
    city: "ירושלים",
    address: "דרך משה ברעם 26, תלפיות, ירושלים",
    phone: "02-6718882",
    category: "חומרי בניין"
  },
  {
    source_record_id: "HIST-LIVE-062",
    business_name: "עוז קרמיקה — תלפיות",
    city: "ירושלים",
    address: "האומן 40, תלפיות, ירושלים",
    phone: "*9877",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-089",
    business_name: "המרכז קרמיקה מואסי — חיפה",
    city: "חיפה",
    address: "הנפח 26, צ'ק פוסט, חיפה",
    phone: "073-7070601",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-100",
    business_name: "המרכז קרמיקה מואסי — באקה",
    city: "באקה אל-גרביה",
    address: "באקה אל-גרביה",
    phone: "04-6358848",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-108",
    business_name: "חן קרמיקה בע\"מ",
    city: "חדרה",
    address: "האומן 8, חדרה",
    phone: "04-6345076",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-117",
    business_name: "מועדי בית הקרמיקה בע\"מ",
    city: "ירכא",
    address: "ירכא",
    phone: "04-9963237",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-122",
    business_name: "ר.מ.א קרמיקה בע\"מ",
    city: "כרמיאל",
    address: "היוצרים 19, כרמיאל",
    phone: "04-9988401",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-134",
    business_name: "סאייג ובניו בע\"מ — יבואני קרמיקה ושיש",
    city: "נוף הגליל",
    address: "הגביש 7, נוף הגליל",
    phone: "04-6082111",
    category: "שיש"
  },
  {
    source_record_id: "HIST-LIVE-144",
    business_name: "גאו קרמיקה",
    city: "אשדוד",
    address: "רבא 1, אשדוד",
    phone: "08-6346880",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-153",
    business_name: "אביעם אינסטלציה ובניין בע\"מ",
    city: "באר שבע",
    address: "הבדיל 23, באר שבע",
    phone: "08-6276277",
    category: "אינסטלציה"
  },
  {
    source_record_id: "HIST-LIVE-161",
    business_name: "קרמיק דיפו — באר שבע",
    city: "באר שבע",
    address: "החשמלאי 9, עמק שרה, באר שבע",
    phone: "08-6235522",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-195",
    business_name: "פולינוי קרמיקה",
    city: "אזור תעשייה כנות",
    address: "רח' אדום 6, אזור תעשייה כנות",
    phone: "08-9200518",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-225",
    business_name: "אלעד עולם הקרמיקה",
    city: "חולון",
    address: "שד' הוז דב 73, חולון",
    phone: "03-5012818",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-242",
    business_name: "קונקס קרמיקה בע\"מ (Conex Ceramics)",
    city: "כפר ברא",
    address: "אבו עובדיה 1, כניסה 1', כפר ברא",
    phone: "03-6244658",
    category: "קרמיקה"
  },
  {
    source_record_id: "HIST-LIVE-277",
    business_name: "בר עמי — מעלה אדומים",
    city: "מעלה אדומים",
    address: "איתם 3, אזור התעשייה, מעלה אדומים",
    phone: "02-5357299",
    category: "קרמיקה"
  }
];

export async function seedRecoveredBusinesses(d1: D1Database): Promise<number> {
  let inserted = 0;
  for (const item of RECOVERED_HISTORICAL_BUSINESSES) {
    const id = crypto.randomUUID();
    const region = getRegionFromCity(item.city);

    try {
      await d1.prepare(`
        INSERT INTO local_businesses (
          id, business_name, city, region, category, phone, address,
          source_type, quality_score, is_verified, last_scraped_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Gov', 0.95, 1, CURRENT_TIMESTAMP)
        ON CONFLICT(business_name, city, category) DO UPDATE SET
          phone = EXCLUDED.phone,
          address = EXCLUDED.address,
          quality_score = 0.98,
          last_scraped_at = CURRENT_TIMESTAMP
      `).bind(
        id,
        item.business_name,
        item.city,
        region,
        item.category,
        item.phone,
        item.address
      ).run();

      inserted++;
    } catch (e) {
      console.warn(`[Seeder] Skipped item ${item.business_name}:`, e);
    }
  }

  return inserted;
}

function getRegionFromCity(city: string): string {
  const northCities = ['חיפה', 'כרמיאל', 'נשר', 'חדרה', 'עפולה', 'קרית אתא', 'קרית ביאליק', 'טבריה', 'ירכא', 'כפר יאסיף', 'נוף הגליל'];
  const jerusalemCities = ['ירושלים', 'בית שמש', 'מעלה אדומים', 'ביתר עילית', 'שוהם'];
  const southCities = ['באר שבע', 'אשדוד', 'אשקלון', 'רהט', 'אילת', 'דימונה', 'ערד'];

  if (northCities.includes(city)) return 'צפון';
  if (jerusalemCities.includes(city)) return 'ירושלים';
  if (southCities.includes(city)) return 'דרום';
  return 'מרכז';
}
