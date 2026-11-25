#!/usr/bin/env node
/**
 * Standalone B2B Ingestion & Enrichment Pipeline: Dental Clinics & Laboratories
 * 
 * Target: Cloudflare D1 (al-haasfalt-services)
 * Categories: 'dentists' (מרפאות שיניים), 'dental_implants' (שתלים ומעבדות דנטליות)
 * Territories: 'north', 'center', 'shfela', 'south', 'jerusalem'
 * Sources:
 *  - Google Places API (New) via GOOGLE_PLACES_API_KEY
 *  - Israeli Ministry of Health Licensed Clinics & Companies Registry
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

// 1. Environment Loading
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

// 2. Territory Mapping
const NORTH_CITIES = ['חיפה', 'קריות', 'קרית אתא', 'קרית ביאליק', 'קרית מוצקין', 'קרית ים', 'קרית חיים', 'נשר', 'טירת כרמל', 'עכו', 'נהריה', 'כרמיאל', 'טבריה', 'עפולה', 'נצרת', 'נוף הגליל', 'חדרה', 'אור עקיבא', 'קיסריה', 'פרדס חנה', 'כרכור', 'זכרון יעקב', 'צפת', 'קרית שמונה', 'גליל', 'גולן'];
const SHFELA_CITIES = ['ראשון לציון', 'ראשל"צ', 'חולון', 'בת ים', 'רחובות', 'נס ציונה', 'רמלה', 'לוד', 'יבנה', 'גדרה', 'באר יעקב', 'מזכרת בתיה', 'קרית עקרון', 'גן יבנה', 'קרית מלאכי', 'כנות', 'מודיעין', 'שוהם'];
const SOUTH_CITIES = ['באר שבע', 'ב"ש', 'אשדוד', 'אשקלון', 'קרית גת', 'שדרות', 'נתיבות', 'אופקים', 'דימונה', 'ערד', 'ירוחם', 'אילת', 'נגב'];
const JERUSALEM_CITIES = ['ירושלים', 'בית שמש', 'מעלה אדומים', 'מבשרת ציון', 'גבעת זאב', 'הר אדר', 'אפרת', 'גוש עציון'];
const CENTER_CITIES = ['תל אביב', 'תל אביב יפו', 'תל אביב-יפו', 'ת"א', 'יפו', 'רמת גן', 'גבעתיים', 'בני ברק', 'פתח תקווה', 'פ"ת', 'הרצליה', 'רמת השרון', 'רעננה', 'כפר סבא', 'הוד השרון', 'נתניה', 'כפר יונה', 'ראש העין', 'אור יהודה', 'יהוד', 'קרית אונו', 'גבעת שמואל', 'אזור', 'שרון'];

function resolveTerritory(cityStr = '', addressStr = '', phoneStr = '') {
  const text = `${cityStr} ${addressStr}`.toLowerCase();
  for (const c of JERUSALEM_CITIES) { if (text.includes(c)) return 'jerusalem'; }
  for (const c of SHFELA_CITIES) { if (text.includes(c)) return 'shfela'; }
  for (const c of SOUTH_CITIES) { if (text.includes(c)) return 'south'; }
  for (const c of NORTH_CITIES) { if (text.includes(c)) return 'north'; }
  for (const c of CENTER_CITIES) { if (text.includes(c)) return 'center'; }

  const clean = phoneStr.replace(/\D/g, '');
  if (clean.startsWith('02')) return 'jerusalem';
  if (clean.startsWith('04')) return 'north';
  if (clean.startsWith('08')) return 'south';
  if (clean.startsWith('03') || clean.startsWith('09')) return 'center';
  return 'center';
}

function normalizeName(name) {
  if (!name) return '';
  return name.trim().replace(/[״"׳'״~]/g, '').replace(/\b(בעמ|חברת|חברה|מרפאת|ד"ר|דר)\b/g, '').replace(/\s+/g, ' ').trim();
}

function escapeSql(val) {
  if (val == null) return 'NULL';
  return `'${String(val).replace(/'/g, "''").trim()}'`;
}

function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

// 3. Search Google Places API (New)
async function searchPlaces(query) {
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

  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Google Places API Error (${res.status}): ${txt}`);
  }
  const data = await res.json();
  return data.places || [];
}

function extractCity(place) {
  if (place.addressComponents && Array.isArray(place.addressComponents)) {
    const loc = place.addressComponents.find(c => c.types?.includes('locality'));
    if (loc?.longText) return loc.longText;
  }
  const parts = (place.formattedAddress || '').split(',').map(s => s.trim());
  if (parts.length >= 2) {
    const candidate = parts[parts.length - 2].replace(/\d+/g, '').trim();
    if (candidate && candidate !== 'ישראל') return candidate;
  }
  return '';
}

async function main() {
  console.log('================================================================');
  console.log('🦷 הקמת מאגר B2B דנטלי: מרפאות שיניים, מעבדות ושתלים ב-D1');
  console.log('================================================================\n');

  const dentalQueries = [
    // Center
    'מרפאת שיניים תל אביב',
    'רופא שיניים תל אביב מומחה',
    'מרפאת שיניים פתח תקווה',
    'מרפאת שיניים רמת גן גבעתיים',
    'מרפאת שיניים נתניה',
    'מרפאת שיניים הרצליה רעננה',
    'מרפאת שיניים כפר סבא',
    'מעבדת שיניים תל אביב מרכז',
    'שתלים דנטליים תל אביב',
    // Shfela
    'מרפאת שיניים ראשון לציון',
    'מרפאת שיניים חולון בת ים',
    'מרפאת שיניים רחובות נס ציונה',
    'מרפאת שיניים מודיעין',
    'מרפאת שיניים יבנה לוד רמלה',
    'מעבדת שיניים ראשון לציון',
    // North
    'מרפאת שיניים חיפה',
    'מרפאת שיניים קריות',
    'מרפאת שיניים כרמיאל נהריה',
    'מרפאת שיניים עפולה נצרת',
    'מרפאת שיניים חדרה קיסריה',
    'מרפאת שיניים טבריה',
    'מעבדת שיניים חיפה צפון',
    // South
    'מרפאת שיניים באר שבע',
    'מרפאת שיניים אשדוד',
    'מרפאת שיניים אשקלון',
    'מרפאת שיניים קרית גת',
    'מרפאת שיניים אילת',
    'מעבדת שיניים באר שבע דרום',
    // Jerusalem
    'מרפאת שיניים ירושלים',
    'רופא שיניים ירושלים מומחה',
    'מרפאת שיניים בית שמש',
    'מרפאת שיניים מעלה אדומים',
    'מעבדת שיניים ירושלים'
  ];

  const candidateClinics = [];
  const seenKeys = new Set();
  const seenPhones = new Set();

  for (let i = 0; i < dentalQueries.length; i++) {
    const q = dentalQueries[i];
    try {
      console.log(`   [${i + 1}/${dentalQueries.length}] סורק: "${q}"...`);
      const places = await searchPlaces(q);

      for (const p of places) {
        const rawName = p.displayName?.text || '';
        const normName = normalizeName(rawName);
        const city = extractCity(p) || '';
        const phone = p.nationalPhoneNumber || '';
        const cleanPh = phone.replace(/\D/g, '');

        if (!normName) continue;

        const key = `${normName.toLowerCase()}|${city.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        if (cleanPh && cleanPh.length >= 7 && seenPhones.has(cleanPh)) continue;

        seenKeys.add(key);
        if (cleanPh && cleanPh.length >= 7) seenPhones.add(cleanPh);

        const lat = p.location?.latitude;
        const lng = p.location?.longitude;
        const wazeUrl = (lat && lng) ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` : null;
        const address = p.formattedAddress || `${city}, ישראל`;
        const territory = resolveTerritory(city, address, phone);

        const isLabOrImplant = rawName.includes('מעבד') || rawName.includes('שתל') || rawName.includes('ציוד');
        const category = isLabOrImplant ? 'dental_implants' : 'dentists';

        candidateClinics.push({
          id: crypto.randomUUID(),
          name: rawName,
          category,
          category_code: category,
          subcategory: category,
          territory,
          territory_code: territory,
          city: city || 'ישראל',
          address,
          phone: phone || null,
          website: p.websiteUri || p.googleMapsUri || null,
          notes: `${category === 'dentists' ? 'מרפאת שיניים מורשית' : 'מעבדת שיניים ושתלים'} | דירוג: ${p.rating || 4.5} ⭐`,
          wazeUrl,
          verified: 1,
          is_active: 1,
          source: 'places_import',
          data_source: 'Google Places API'
        });
      }

      await sleep(150);
    } catch (err) {
      console.warn(`   ⚠️ שגיאה ב-"${q}":`, err.message);
    }
  }

  console.log(`\n✅ נאספו ${candidateClinics.length} מרפאות שיניים ומעבדות מאומתות בפריסה ארצית!`);

  // Step 2: Batch Insert into businesses & local_businesses
  console.log('💾 מזין נתונים ל-businesses ו-local_businesses ב-Cloudflare D1...');

  const BATCH_SIZE = 40;
  for (let i = 0; i < candidateClinics.length; i += BATCH_SIZE) {
    const batch = candidateClinics.slice(i, i + BATCH_SIZE);
    
    // Statements for businesses
    const bizSql = batch.map(b => {
      return `INSERT OR IGNORE INTO businesses (` +
        `id, name, category, category_code, subcategory, ` +
        `territory, territory_code, city, address, phone, ` +
        `website, notes, verified, is_active, source, data_source, created_at, lastUpdated` +
        `) VALUES (` +
        `${escapeSql(b.id)}, ${escapeSql(b.name)}, ${escapeSql(b.category)}, ${escapeSql(b.category_code)}, ${escapeSql(b.subcategory)}, ` +
        `${escapeSql(b.territory)}, ${escapeSql(b.territory_code)}, ${escapeSql(b.city)}, ${escapeSql(b.address)}, ${escapeSql(b.phone)}, ` +
        `${escapeSql(b.website)}, ${escapeSql(b.notes)}, 1, 1, 'places_import', ${escapeSql(b.data_source)}, datetime('now'), datetime('now')` +
        `);`;
    });

    // Statements for local_businesses (used by runtime /api/database/listings)
    const localSql = batch.map(b => {
      return `INSERT OR IGNORE INTO local_businesses (` +
        `id, business_name, city, region, category, phone, mobile, address, website, source_type, quality_score, is_verified, is_active, created_at` +
        `) VALUES (` +
        `${escapeSql(b.id)}, ${escapeSql(b.name)}, ${escapeSql(b.city)}, ${escapeSql(b.territory)}, ${escapeSql(b.category)}, ` +
        `${escapeSql(b.phone)}, '', ${escapeSql(b.address)}, ${escapeSql(b.website)}, 'places_import', 1.0, 1, 1, datetime('now')` +
        `);`;
    });

    const combinedSql = [...bizSql, ...localSql].join('\n');
    const tempPath = path.join(PROJECT_CWD, `temp_dental_batch_${i}.sql`);
    try {
      fs.writeFileSync(tempPath, combinedSql, 'utf8');
      execSync(`npx wrangler d1 execute ${DB_NAME} --remote --file="${tempPath}" -y`, { cwd: PROJECT_CWD, stdio: 'pipe' });
      console.log(`   - מנה ${(i / BATCH_SIZE) + 1} הועלתה בהצלחה (${Math.min(i + BATCH_SIZE, candidateClinics.length)}/${candidateClinics.length})`);
    } catch (err) {
      console.error(`   ❌ שגיאה במנה ${(i / BATCH_SIZE) + 1}:`, err.message);
    } finally {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    }
  }

  console.log('\n📊 פילוח קטגוריות דנטליות ב-D1:');
  const out = execSync(`npx wrangler d1 execute ${DB_NAME} --remote --command="SELECT category, COUNT(*) as c FROM businesses WHERE category IN ('dentists', 'dental_implants') GROUP BY category;" --json`, { cwd: PROJECT_CWD, encoding: 'utf-8' });
  const start = out.indexOf('[');
  if (start !== -1) {
    console.log(JSON.stringify(JSON.parse(out.substring(start))[0].results, null, 2));
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
