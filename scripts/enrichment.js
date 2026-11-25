#!/usr/bin/env node
/**
 * Standalone B2B Business Enrichment Engine via Google Places API (New)
 * 
 * Enriches businesses in Cloudflare D1 with digital intelligence:
 * - Star rating (google_rating)
 * - Reviews count (reviews_count)
 * - Operating hours & open status (opening_hours, is_open_now)
 * - Google Maps URI (google_maps_url)
 * - Weighted digital score (digital_score: 0-100)
 * 
 * Safety:
 * - Zero impact on existing 'businesses' table.
 * - Writes strictly to isolated 'business_enrichment' table.
 * - Marks non-matches to prevent infinite retry loops.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Argument Parsing
const args = process.argv.slice(2);
let limit = 50;
let isDryRun = false;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--dry-run') {
    isDryRun = true;
  } else if (arg.startsWith('--limit=')) {
    limit = parseInt(arg.split('=')[1], 10) || 50;
  } else if (arg === '--limit') {
    const nextArg = args[i + 1];
    if (nextArg && !nextArg.startsWith('--')) {
      limit = parseInt(nextArg, 10) || 50;
    }
  }
}

// 2. Environment Loading
function loadEnv() {
  const envCandidates = [
    path.join(process.cwd(), '.env'),
    path.join('C:', 'Users', 'USER', 'al-haasfalt', '.env'),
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
const PROJECT_CWD = 'C:/Users/USER/al-haasfalt';

// 3. Precision Hebrew Name Matching
function isConfidentMatch(origName, placeName) {
  if (!origName || !placeName) return false;

  const clean = (s) => s.toLowerCase()
    .replace(/[״"׳'״]/g, '')
    .replace(/\b(בעמ|חברת|חברה|בעירבון|מוגבל|שיווק|מסחר|יבוא|הפצה|סנטר|חומרי|בניין|אספקה|טכנית|כלי|עבודה)\b/g, '')
    .replace(/[^\u0590-\u05FFa-zA-Z0-9\s]/g, ' ')
    .trim();

  const cOrig = clean(origName);
  const cPlace = clean(placeName);

  if (!cOrig || !cPlace) return false;
  if (cOrig.includes(cPlace) || cPlace.includes(cOrig)) return true;

  const origWords = cOrig.split(/\s+/).filter(w => w.length >= 3);
  const placeWords = cPlace.split(/\s+/).filter(w => w.length >= 3);

  if (origWords.length === 0 || placeWords.length === 0) return false;

  const matched = origWords.filter(ow => placeWords.some(pw => pw.includes(ow) || ow.includes(pw)));
  return matched.length >= 1;
}

// 4. Fetch Un-enriched Businesses from D1
function fetchUnenrichedBusinesses(count) {
  const sql = `SELECT id, name, city, website FROM businesses WHERE id NOT IN (SELECT business_id FROM business_enrichment) LIMIT ${count};`;
  console.log(`🔍 שולף עד ${count} עסקים שטרם הועשרו מתוך D1...`);

  const cmd = `npx wrangler d1 execute ${DB_NAME} --remote --command "${sql.replace(/"/g, '\\"')}" --json`;
  const raw = execSync(cmd, { cwd: PROJECT_CWD, maxBuffer: 20 * 1024 * 1024, encoding: 'utf-8' });
  const jsonStart = raw.indexOf('[');
  if (jsonStart === -1) {
    throw new Error('תגובה לא תקינה מ-D1: ' + raw);
  }
  const parsed = JSON.parse(raw.substring(jsonStart));
  return parsed[0]?.results || [];
}

// 5. Query Google Places API (New)
async function searchPlaces(name, city) {
  const query = `${name} ${city || ''}`.trim();
  const url = 'https://places.googleapis.com/v1/places:searchText';

  const headers = {
    'Content-Type': 'application/json',
    'X-Goog-Api-Key': API_KEY,
    'X-Goog-FieldMask': 'places.id,places.displayName,places.rating,places.userRatingCount,places.regularOpeningHours,places.currentOpeningHours,places.googleMapsUri,places.websiteUri'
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
    const errText = await res.text();
    throw new Error(`Places API error [${res.status}]: ${errText}`);
  }

  const data = await res.json();
  if (data.places && data.places.length > 0) {
    return data.places[0];
  }

  // Fallback: query without city
  if (city) {
    const fallbackRes = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ textQuery: name, languageCode: 'iw', regionCode: 'IL' })
    });
    if (fallbackRes.ok) {
      const fallbackData = await fallbackRes.json();
      if (fallbackData.places && fallbackData.places.length > 0) {
        return fallbackData.places[0];
      }
    }
  }

  return null;
}

// 6. Calculate Digital Score (0 - 100)
function calculateDigitalScore(place, business) {
  let score = 0;

  // 1. יש אתר אינטרנט פעיל: +25 נקודות
  const hasWebsite = Boolean(place?.websiteUri || business.website);
  if (hasWebsite) score += 25;

  // 2. דירוג מעל 4.0: +25 נקודות
  const rating = place?.rating || 0;
  if (rating >= 4.0) score += 25;

  // 3. מעל 20 ביקורות: +25 נקודות
  const reviewsCount = place?.userRatingCount || 0;
  if (reviewsCount >= 20) score += 25;

  // 4. שעות פעילות מוגדרות: +25 נקודות
  const hasHours = Boolean(
    place?.regularOpeningHours?.weekdayDescriptions?.length ||
    place?.currentOpeningHours?.weekdayDescriptions?.length
  );
  if (hasHours) score += 25;

  return score;
}

function escapeSql(val) {
  if (val == null) return "NULL";
  return `'${String(val).replace(/'/g, "''").trim()}'`;
}

// 7. Main Execution Loop
async function main() {
  console.log('====================================================');
  console.log('🚀 תחילת סריקת העשרה דיגיטלית (Google Places B2B)');
  console.log(`⚙️  הגדרות: מגבלה = ${limit} | מצב יבש (Dry-Run) = ${isDryRun ? 'כן' : 'לא'}`);
  console.log('====================================================\n');

  const businesses = fetchUnenrichedBusinesses(limit);
  console.log(`נמצאו ${businesses.length} עסקים להעשרה.\n`);

  if (businesses.length === 0) {
    console.log('🎉 כל העסקים בטבלת businesses כבר הועשרו!');
    return;
  }

  const results = [];
  const sqlStatements = [];

  for (let i = 0; i < businesses.length; i++) {
    const b = businesses[i];
    const indexStr = `[${i + 1}/${businesses.length}]`;
    console.log(`${indexStr} בודק: "${b.name}" (${b.city || 'ללא עיר'}) [${b.id}]...`);

    try {
      const place = await searchPlaces(b.name, b.city);

      if (place && isConfidentMatch(b.name, place.displayName?.text)) {
        const rating = place.rating || null;
        const reviewsCount = place.userRatingCount || 0;
        const weekdayDesc = place.regularOpeningHours?.weekdayDescriptions || place.currentOpeningHours?.weekdayDescriptions || null;
        const openingHours = weekdayDesc ? JSON.stringify(weekdayDesc) : null;
        const isOpenNow = (place.currentOpeningHours?.openNow ?? place.regularOpeningHours?.openNow) ? 1 : 0;
        const googleMapsUrl = place.googleMapsUri || null;
        const digitalScore = calculateDigitalScore(place, b);

        console.log(`  ✅ התאמה: "${place.displayName?.text}"`);
        console.log(`     ⭐ דירוג: ${rating ? `${rating} (${reviewsCount} ביקורות)` : 'אין דירוג'}`);
        console.log(`     🕒 פתוח עכשיו: ${isOpenNow ? '🟢 כן' : '🔴 לא / לא ידוע'}`);
        console.log(`     📊 ציון דיגיטלי: ${digitalScore}/100`);
        if (googleMapsUrl) console.log(`     🗺️ מפות: ${googleMapsUrl.substring(0, 45)}...`);

        const sql = `INSERT OR REPLACE INTO business_enrichment ` +
          `(business_id, google_rating, reviews_count, opening_hours, is_open_now, google_maps_url, digital_score, last_updated) ` +
          `VALUES (` +
          `${escapeSql(b.id)}, ` +
          `${rating !== null ? rating : 'NULL'}, ` +
          `${reviewsCount}, ` +
          `${escapeSql(openingHours)}, ` +
          `${isOpenNow}, ` +
          `${escapeSql(googleMapsUrl)}, ` +
          `${digitalScore}, ` +
          `CURRENT_TIMESTAMP);`;

        sqlStatements.push(sql);
        results.push({
          id: b.id,
          name: b.name,
          rating: rating ?? '-',
          reviews: reviewsCount,
          isOpen: isOpenNow ? '🟢 פתוח' : '🔴 סגור',
          score: `${digitalScore}/100`,
          status: 'מאומת'
        });
      } else {
        // Mark not found or rejected to prevent infinite loop
        console.log(`  ⚠️ לא נמצאה התאמה מאומתת בגוגל — מסמן כדי למנוע לולאות חוזרות`);

        const sql = `INSERT OR REPLACE INTO business_enrichment ` +
          `(business_id, google_rating, reviews_count, opening_hours, is_open_now, google_maps_url, digital_score, last_updated) ` +
          `VALUES (${escapeSql(b.id)}, NULL, 0, NULL, 0, NULL, 0, CURRENT_TIMESTAMP);`;

        sqlStatements.push(sql);
        results.push({
          id: b.id,
          name: b.name,
          rating: '-',
          reviews: 0,
          isOpen: 'לא ידוע',
          score: '0/100',
          status: 'ללא מידע'
        });
      }
    } catch (err) {
      console.error(`  ❌ שגיאה: ${err.message}`);
    }

    await new Promise((r) => setTimeout(r, 200));
  }

  // 8. Execute into D1
  if (!isDryRun && sqlStatements.length > 0) {
    console.log(`\n💾 שומר ${sqlStatements.length} רשומות העשרה בטבלת business_enrichment ב-D1...`);
    const batchCmd = `npx wrangler d1 execute ${DB_NAME} --remote --command "${sqlStatements.join(' ').replace(/"/g, '\\"')}"`;
    execSync(batchCmd, { cwd: PROJECT_CWD, stdio: 'inherit' });
    console.log(`✨ השמירה ב-D1 הושלמה בהצלחה!`);
  } else if (isDryRun) {
    console.log('\n🔒 מצב Dry-Run פעיל: הנתונים לא נשמרו ב-D1.');
  }

  // 9. Summary Display
  console.log('\n====================================================');
  console.log('📋 טבלת סיכום נתוני העשרה:');
  console.table(results);
  console.log('====================================================\n');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
