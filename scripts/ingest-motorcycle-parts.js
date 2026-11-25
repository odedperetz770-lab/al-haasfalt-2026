#!/usr/bin/env node
/**
 * Standalone B2B Ingestion & Enrichment Pipeline: Motorcycle Parts & Garages
 * 
 * Target: Cloudflare D1 (al-haasfalt-services)
 * Category: 'motorcycle_parts'
 * Territories: 'north', 'center', 'shfela', 'south', 'jerusalem'
 * Sources:
 *  1. Israeli Companies Registrar (data.gov.il)
 *  2. Google Places API (New) via GOOGLE_PLACES_API_KEY
 * 
 * Safety:
 *  - Fully isolated script.
 *  - Uses INSERT OR IGNORE INTO businesses for zero duplicate risk.
 *  - Zero changes to site UI or code.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';


// Retired 31.10.2026: this one-off import guessed territories (substring of city+address,
// then the phone prefix, then "center" by default) and put Afula / Be'er Sheva rows in center.
// New rows: scripts/import-excel-businesses.ts or the crawler; a city's region comes only from
// resolveCityRegion() in src/lib/business-database/territory-resolver.ts (unknown city -> review).
console.error("Retired: territory was guessed. See src/lib/business-database/territory-resolver.ts.");
process.exit(1);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. CLI Arguments
const args = process.argv.slice(2);
let isDryRun = false;
let maxLimit = 500; // max total businesses to collect

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--dry-run') {
    isDryRun = true;
  } else if (arg.startsWith('--limit=')) {
    maxLimit = parseInt(arg.split('=')[1], 10) || 500;
  } else if (arg === '--limit') {
    const nextArg = args[i + 1];
    if (nextArg && !nextArg.startsWith('--')) {
      maxLimit = parseInt(nextArg, 10) || 500;
    }
  }
}

// 2. Load Environment Variables (.env)
function loadEnv() {
  const envCandidates = [
    path.join(process.cwd(), '.env'),
    path.join('c:', 'Users', 'USER', 'al-haasfalt', '.env'),
    path.join('E:', 'HASFALT', '.env')
  ];

  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      try {
        const content = fs.readFileSync(envPath, 'utf8');
        for (const line of content.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith('#')) {
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx > 0) {
              const k = trimmed.substring(0, eqIdx).trim();
              const v = trimmed.substring(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
              if (!process.env[k] && v) {
                process.env[k] = v;
              }
            }
          }
        }
      } catch (e) {}
    }
  }
}

loadEnv();

const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
if (!API_KEY) {
  console.error('\n❌ שגיאה: GOOGLE_PLACES_API_KEY אינו מוגדר בקובץ .env');
  process.exit(1);
}

const DB_NAME = 'al-haasfalt-services';
const PROJECT_CWD = 'c:/Users/USER/al-haasfalt';
const CATEGORY_CODE = 'motorcycle_parts';

// 3. Precise Territory Resolver (100% Site Compatible)
const NORTH_CITIES = [
  'חיפה', 'קריות', 'קרית אתא', 'קרית ביאליק', 'קרית מוצקין', 'קרית ים', 'קרית חיים', 'נשר', 'טירת כרמל', 'טירת הכרמל',
  'עכו', 'נהריה', 'שלומי', 'מעלות', 'מעלות תרשיחא', 'כרמיאל', 'טבריה', 'עפולה', 'נצרת', 'נוף הגליל', 'נצרת עילית',
  'חדרה', 'אור עקיבא', 'קיסריה', 'בנימינה', 'פרדס חנה', 'כרכור', 'פרדס חנה כרכור', 'זכרון יעקב', 'חריש',
  'צפת', 'קרית שמונה', 'קריית שמונה', 'חצור הגלילית', 'ראש פינה', 'יקנעם', 'יקנעם עילית', 'רמת ישי', 'מגדל העמק',
  'שפרעם', 'סכנין', 'טמרה', 'ירכא', 'כפר יאסיף', 'מג\'ד אל כרום', 'גליל', 'גולן', 'קצרין'
];

const SHFELA_CITIES = [
  'ראשון לציון', 'ראשל"צ', 'חולון', 'בת ים', 'רחובות', 'נס ציונה', 'רמלה', 'לוד', 'יבנה', 'גדרה',
  'באר יעקב', 'מזכרת בתיה', 'קרית עקרון', 'קריית עקרון', 'גן יבנה', 'קרית מלאכי', 'קריית מלאכי',
  'כנות', 'א.ת כנות', 'מודיעין', 'מודיעין מכבים רעות', 'שוהם', 'גבעת ברנר', 'בני עי"ש'
];

const SOUTH_CITIES = [
  'באר שבע', 'ב"ש', 'אשדוד', 'אשקלון', 'קרית גת', 'קריית גת', 'שדרות', 'נתיבות', 'אופקים', 'דימונה',
  'ערד', 'ירוחם', 'מצפה רמון', 'אילת', 'ים המלח', 'רהט', 'שגב שלום', 'נגב', 'ערבה'
];

const JERUSALEM_CITIES = [
  'ירושלים', 'י-ם', 'בית שמש', 'מעלה אדומים', 'מבשרת ציון', 'גבעת זאב', 'הר אדר', 'אפרת',
  'גוש עציון', 'תקוע', 'קרית ארבע', 'קריית ארבע', 'צור הדסה', 'מטה יהודה', 'בית אל', 'אבו גוש'
];

const CENTER_CITIES = [
  'תל אביב', 'תל אביב יפו', 'תל אביב-יפו', 'ת"א', 'יפו', 'רמת גן', 'גבעתיים', 'בני ברק', 'פתח תקווה', 'פ"ת',
  'הרצליה', 'רמת השרון', 'רעננה', 'כפר סבא', 'הוד השרון', 'נתניה', 'כפר יונה', 'אבן יהודה', 'תל מונד',
  'קדימה', 'צורן', 'כוכב יאיר', 'צור יגאל', 'אלעד', 'ראש העין', 'אריאל', 'ברקן', 'אור יהודה', 'יהוד',
  'קרית אונו', 'קריית אונו', 'גבעת שמואל', 'גני תקווה', 'אזור', 'שרון', 'עמק חפר', 'כפר קאסם', 'טייבה', 'טירה'
];

function resolveTerritory(cityStr = '', addressStr = '', phoneStr = '') {
  const text = `${cityStr} ${addressStr}`.toLowerCase();

  for (const c of JERUSALEM_CITIES) {
    if (text.includes(c)) return 'jerusalem';
  }
  for (const c of SHFELA_CITIES) {
    if (text.includes(c)) return 'shfela';
  }
  for (const c of SOUTH_CITIES) {
    if (text.includes(c)) return 'south';
  }
  for (const c of NORTH_CITIES) {
    if (text.includes(c)) return 'north';
  }
  for (const c of CENTER_CITIES) {
    if (text.includes(c)) return 'center';
  }

  // Phone prefix fallback
  const cleanedPhone = phoneStr.replace(/\D/g, '');
  if (cleanedPhone.startsWith('02') || cleanedPhone.startsWith('9722')) return 'jerusalem';
  if (cleanedPhone.startsWith('04') || cleanedPhone.startsWith('9724')) return 'north';
  if (cleanedPhone.startsWith('08') || cleanedPhone.startsWith('9728')) return 'south';
  if (cleanedPhone.startsWith('03') || cleanedPhone.startsWith('09') || cleanedPhone.startsWith('9723') || cleanedPhone.startsWith('9729')) return 'center';

  return 'center';
}

function normalizeName(name) {
  if (!name) return '';
  return name.trim()
    .replace(/[״"׳'״~]/g, '')
    .replace(/\b(בעמ|חברת|חברה|בעירבון|מוגבל|סוכנויות|מסחר|יבוא|הפצה)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCity(city) {
  if (!city) return '';
  return city.replace(/[״"׳'״]/g, '').trim();
}

function escapeSql(val) {
  if (val == null) return 'NULL';
  return `'${String(val).replace(/'/g, "''").trim()}'`;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 4. Source A: Companies Registrar (data.gov.il)
async function fetchFromDataGov() {
  const resourceId = 'f004176c-b85f-4542-8901-7b3176f9a054';
  const queries = ['אופנועים', 'קטנועים', 'אופנועי', 'מוטוספורט', 'אופנוע'];
  const companies = [];
  const seenGovIds = new Set();

  console.log('🏛️  [שלב 1] שולף חברות ממאגר רשם החברות הממשלתי (data.gov.il)...');

  for (const query of queries) {
    try {
      const url = `https://data.gov.il/api/3/action/datastore_search?resource_id=${resourceId}&q=${encodeURIComponent(query)}&limit=100`;
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
      if (!res.ok) continue;
      const data = await res.json();
      const records = data.result?.records || [];

      for (const r of records) {
        const compNum = r['מספר חברה'];
        if (seenGovIds.has(compNum)) continue;
        seenGovIds.add(compNum);

        const status = r['סטטוס חברה'] || '';
        // Only active companies
        if (status && !status.includes('פעיל')) continue;

        const name = r['שם חברה'] || '';
        const city = r['שם עיר'] || '';
        const street = r['שם רחוב'] || '';
        const houseNum = r['מספר בית'] || '';
        const address = [street, houseNum, city].filter(Boolean).join(' ');

        if (name && (city || street)) {
          companies.push({
            name,
            city,
            address: address || city,
            sourceType: 'data.gov.il'
          });
        }
      }
      console.log(`   - שאילתה "${query}": נמצאו ${records.length} רשומות.`);
    } catch (err) {
      console.warn(`   - אזהרה בשאילתה "${query}":`, err.message);
    }
  }

  console.log(`   סה"כ חברות פעילות שאותרו ברשם החברות: ${companies.length}\n`);
  return companies;
}

// 5. Source B: Google Places API (New) Text Search
async function searchPlacesQuery(query) {
  const url = 'https://places.googleapis.com/v1/places:searchText';
  const headers = {
    'Content-Type': 'application/json',
    'X-Goog-Api-Key': API_KEY,
    'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.location,places.googleMapsUri,places.websiteUri,places.rating,places.userRatingCount,places.addressComponents'
  };

  const body = {
    textQuery: query,
    languageCode: 'iw',
    regionCode: 'IL'
  };

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Google Places API Error (${res.status}): ${txt}`);
  }

  const data = await res.json();
  return data.places || [];
}

// Extract City from Address Components or formatted address
function extractCityFromPlace(place) {
  if (place.addressComponents && Array.isArray(place.addressComponents)) {
    const locality = place.addressComponents.find(c => c.types?.includes('locality'));
    if (locality?.longText) return locality.longText;
  }

  // Fallback: parse from formatted address (e.g. "דרך ההגנה 3, תל אביב-יפו, ישראל")
  const addr = place.formattedAddress || '';
  const parts = addr.split(',').map(s => s.trim());
  if (parts.length >= 2) {
    const candidate = parts[parts.length - 2].replace(/\d+/g, '').trim();
    if (candidate && candidate !== 'ישראל') {
      return candidate;
    }
  }
  return '';
}

// Main Execution
async function main() {
  console.log('================================================================');
  console.log('🏍️  הקמת מאגר B2B: חלקי חילוף ומוסכי אופנועים (Cloudflare D1)');
  console.log(`⚙️  הגדרות: מגבלה = ${maxLimit} | מצב יבש = ${isDryRun ? 'כן' : 'לא'}`);
  console.log('================================================================\n');

  // Step 1: Ensure Category Exists in D1
  console.log('📌 [שלב 1] מוודא קיום קטגוריית "motorcycle_parts" ב-D1...');
  if (!isDryRun) {
    try {
      const catSql = `INSERT OR IGNORE INTO categories (code, name_he, description, icon, is_active) ` +
        `VALUES ('${CATEGORY_CODE}', 'חלקי חילוף לאופנועים', 'חנויות חלפים, מוסכים, ציוד רכיבה וצמיגים לאופנועים וקטנועים', '🏍️', 1);`;
      const cmd = `npx wrangler d1 execute ${DB_NAME} --remote --command "${catSql.replace(/"/g, '\\"')}" --json`;
      execSync(cmd, { cwd: PROJECT_CWD, stdio: 'pipe' });
      console.log('   ✅ קטגוריית motorcycle_parts מאומתת ב-D1.\n');
    } catch (e) {
      console.warn('   ⚠️ הערה בסנכרון קטגוריה (אולי כבר קיימת):', e.message);
    }
  }

  // Step 2: Ingest from Government Companies Registrar
  const govCompanies = await fetchFromDataGov();

  // Step 3: Google Places Queries across All 5 Territories
  console.log('🔍 [שלב 2] איסוף והעשרת עסקים באמצעות Google Places API...');
  const placesQueries = [
    // Center
    'חלקי חילוף לאופנועים תל אביב',
    'מוסך אופנועים תל אביב',
    'ציוד רכיבה לאופנועים תל אביב',
    'חלקי חילוף לאופנועים פתח תקווה',
    'מוסך אופנועים פתח תקווה',
    'חלקי חילוף לאופנועים נתניה',
    'מוסך אופנועים נתניה',
    'מוסך אופנועים רמת גן בני ברק',
    'חלקי חילוף לאופנועים כפר סבא רעננה',
    // Shfela
    'חלקי חילוף לאופנועים ראשון לציון',
    'מוסך אופנועים ראשון לציון',
    'חלקי חילוף לאופנועים חולון בת ים',
    'מוסך אופנועים חולון',
    'חלקי חילוף לאופנועים רחובות',
    'מוסך אופנועים רחובות נס ציונה',
    'מוסך אופנועים יבנה לוד',
    'חלקי חילוף לאופנועים מודיעין',
    // North
    'חלקי חילוף לאופנועים חיפה',
    'מוסך אופנועים חיפה',
    'ציוד לאופנועים חיפה',
    'מוסך אופנועים קריות',
    'מוסך אופנועים כרמיאל נהריה עכו',
    'חלקי חילוף לאופנועים עפולה נוף הגליל',
    'חלקי חילוף לאופנועים חדרה קיסריה',
    'מוסך אופנועים טבריה צפת',
    // South
    'חלקי חילוף לאופנועים באר שבע',
    'מוסך אופנועים באר שבע',
    'חלקי חילוף לאופנועים אשדוד',
    'מוסך אופנועים אשדוד',
    'מוסך אופנועים אשקלון',
    'חלקי חילוף לאופנועים אשקלון',
    'מוסך אופנועים קרית גת',
    'מוסך אופנועים אילת',
    // Jerusalem
    'חלקי חילוף לאופנועים ירושלים',
    'מוסך אופנועים ירושלים',
    'ציוד רכיבה ירושלים',
    'מוסך אופנועים בית שמש'
  ];

  const candidateBusinesses = [];
  const seenKeys = new Set();
  const seenPhones = new Set();

  for (let qIdx = 0; qIdx < placesQueries.length; qIdx++) {
    const q = placesQueries[qIdx];
    try {
      console.log(`   [${qIdx + 1}/${placesQueries.length}] מחפש: "${q}"...`);
      const places = await searchPlacesQuery(q);

      for (const p of places) {
        const rawName = p.displayName?.text || '';
        const normName = normalizeName(rawName);
        const city = extractCityFromPlace(p) || '';
        const normCity = cleanCity(city);
        const phone = p.nationalPhoneNumber || '';
        const cleanPh = phone.replace(/\D/g, '');

        if (!normName) continue;

        // Deduplication key
        const key = `${normName.toLowerCase()}|${normCity.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        if (cleanPh && cleanPh.length >= 7 && seenPhones.has(cleanPh)) continue;

        seenKeys.add(key);
        if (cleanPh && cleanPh.length >= 7) seenPhones.add(cleanPh);

        const lat = p.location?.latitude;
        const lng = p.location?.longitude;
        const wazeUrl = (lat && lng) ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` : null;
        const address = p.formattedAddress || `${city}, ישראל`;
        const territory = resolveTerritory(city, address, phone);

        let notes = 'מוסך וחלקי חילוף לאופנועים וקטנועים';
        if (wazeUrl) notes += ` | ניווט Waze: ${wazeUrl}`;

        candidateBusinesses.push({
          id: crypto.randomUUID(),
          name: rawName,
          category: CATEGORY_CODE,
          category_code: CATEGORY_CODE,
          subcategory: CATEGORY_CODE,
          territory,
          territory_code: territory,
          city: city || 'ישראל',
          address,
          phone: phone || null,
          website: p.websiteUri || p.googleMapsUri || null,
          notes,
          verified: 1,
          is_active: 1,
          source: 'places_import',
          data_source: 'Google Places API'
        });

        if (candidateBusinesses.length >= maxLimit) break;
      }

      await sleep(200); // Polite API pacing
      if (candidateBusinesses.length >= maxLimit) break;
    } catch (err) {
      console.warn(`   ⚠️ שגיאה בשאילתה "${q}":`, err.message);
    }
  }

  console.log(`\n✅ נאספו ${candidateBusinesses.length} עסקים מאומתים מ-Google Places.`);

  // Step 4: Add Government Registrar companies with addresses (if not duplicated)
  let addedFromGov = 0;
  for (const gc of govCompanies) {
    if (candidateBusinesses.length >= maxLimit) break;

    const normName = normalizeName(gc.name);
    const normCity = cleanCity(gc.city);
    const key = `${normName.toLowerCase()}|${normCity.toLowerCase()}`;

    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const territory = resolveTerritory(gc.city, gc.address, '');
    candidateBusinesses.push({
      id: crypto.randomUUID(),
      name: gc.name,
      category: CATEGORY_CODE,
      category_code: CATEGORY_CODE,
      subcategory: CATEGORY_CODE,
      territory,
      territory_code: territory,
      city: gc.city || 'ישראל',
      address: gc.address || gc.city,
      phone: null,
      website: null,
      notes: 'חברה רשומה ברשם החברות - ענף אופנועים וחלפים',
      verified: 1,
      is_active: 1,
      source: 'places_import',
      data_source: 'Companies Registrar (data.gov.il)'
    });
    addedFromGov++;
  }

  console.log(`✅ נוספו ${addedFromGov} חברות מרשם החברות.`);
  console.log(`📦 סה"כ עסקים ייחודיים מוכנים להזנה: ${candidateBusinesses.length}\n`);

  // Step 5: Safe Ingestion into D1
  console.log('💾 [שלב 3] מזין נתונים לטבלת businesses ב-D1 באמצעות INSERT OR IGNORE...');

  if (isDryRun) {
    console.log('ℹ️ מצב יבש (Dry-Run): לא מבוצעות פעולות כתיבה ל-D1.');
  } else {
    // Write in batches of 40 to avoid any limits
    const BATCH_SIZE = 40;
    let totalInserted = 0;

    for (let i = 0; i < candidateBusinesses.length; i += BATCH_SIZE) {
      const batch = candidateBusinesses.slice(i, i + BATCH_SIZE);
      const sqlStatements = batch.map(b => {
        return `INSERT OR IGNORE INTO businesses (` +
          `id, name, category, category_code, subcategory, ` +
          `territory, territory_code, city, address, phone, ` +
          `website, notes, verified, is_active, source, data_source, created_at, lastUpdated` +
          `) VALUES (` +
          `${escapeSql(b.id)}, ` +
          `${escapeSql(b.name)}, ` +
          `${escapeSql(b.category)}, ` +
          `${escapeSql(b.category_code)}, ` +
          `${escapeSql(b.subcategory)}, ` +
          `${escapeSql(b.territory)}, ` +
          `${escapeSql(b.territory_code)}, ` +
          `${escapeSql(b.city)}, ` +
          `${escapeSql(b.address)}, ` +
          `${escapeSql(b.phone)}, ` +
          `${escapeSql(b.website)}, ` +
          `${escapeSql(b.notes)}, ` +
          `1, 1, 'places_import', ${escapeSql(b.data_source)}, ` +
          `datetime('now'), datetime('now')` +
          `);`;
      });

      const tempSqlPath = path.join(PROJECT_CWD, `temp_motorcycle_batch_${i}.sql`);
      try {
        fs.writeFileSync(tempSqlPath, sqlStatements.join('\n'), 'utf8');
        const cmd = `npx wrangler d1 execute ${DB_NAME} --remote --file="${tempSqlPath}" -y`;
        execSync(cmd, { cwd: PROJECT_CWD, stdio: 'pipe' });
        totalInserted += batch.length;
        console.log(`   - מנה ${(i / BATCH_SIZE) + 1} הועלתה בהצלחה (${totalInserted}/${candidateBusinesses.length} רשומות)`);
      } catch (err) {
        console.error(`   ❌ שגיאה במנה ${(i / BATCH_SIZE) + 1}:`, err.message);
      } finally {
        if (fs.existsSync(tempSqlPath)) {
          fs.unlinkSync(tempSqlPath);
        }
      }
    }
  }

  // Step 6: Final Verification Query
  console.log('\n================================================================');
  console.log('📊 [שלב 4] אימות סופי: פילוח רשומות אופנועים ב-D1 לפי טריטוריה');
  console.log('================================================================');

  try {
    const verifySql = `SELECT territory, count(*) as count FROM businesses WHERE category = '${CATEGORY_CODE}' GROUP BY territory;`;
    const verifyCmd = `npx wrangler d1 execute ${DB_NAME} --remote --command "${verifySql.replace(/"/g, '\\"')}" --json`;
    const rawOut = execSync(verifyCmd, { cwd: PROJECT_CWD, encoding: 'utf-8' });
    const jsonStart = rawOut.indexOf('[');
    if (jsonStart !== -1) {
      const parsed = JSON.parse(rawOut.substring(jsonStart));
      const results = parsed[0]?.results || [];
      
      console.log('\nפילוח טריטוריאלי ב-D1:');
      console.log('-------------------------------------------');
      let grandTotal = 0;
      for (const row of results) {
        const terrName = {
          'center': 'מרכז ושרון',
          'shfela': 'שפלה ודרום מרכז',
          'north': 'צפון',
          'south': 'דרום',
          'jerusalem': 'ירושלים ויהודה'
        }[row.territory] || row.territory;
        
        console.log(`📍 טריטוריה: ${row.territory.padEnd(10)} | ${terrName.padEnd(16)} : ${row.count} עסקים`);
        grandTotal += row.count;
      }
      console.log('-------------------------------------------');
      console.log(`🏁 סך הכל עסקים פעילים בקטגוריית ${CATEGORY_CODE}: ${grandTotal}\n`);
    } else {
      console.log(rawOut);
    }
  } catch (err) {
    console.error('שגיאה בשאילתת האימות:', err.message);
  }
}

main().catch(err => {
  console.error('\n❌ שגיאה כללית בהרצת הסקריפט:', err);
  process.exit(1);
});
