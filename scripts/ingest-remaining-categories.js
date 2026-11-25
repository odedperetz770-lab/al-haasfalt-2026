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
const PROJECT_CWD = path.resolve(__dirname, '..');
const DB_NAME = 'al-haasfalt-services';

const NORTH_CITIES = ['חיפה', 'קריות', 'קרית אתא', 'קרית ביאליק', 'קרית מוצקין', 'עכו', 'נהריה', 'כרמיאל', 'טבריה', 'עפולה', 'נצרת', 'חדרה'];
const SHFELA_CITIES = ['ראשון לציון', 'חולון', 'בת ים', 'רחובות', 'נס ציונה', 'רמלה', 'לוד', 'יבנה', 'גדרה', 'מודיעין'];
const SOUTH_CITIES = ['באר שבע', 'אשדוד', 'אשקלון', 'קרית גת', 'שדרות', 'נתיבות', 'דימונה', 'אילת'];
const JERUSALEM_CITIES = ['ירושלים', 'בית שמש', 'מעלה אדומים', 'מבשרת ציון'];

function resolveTerritory(cityStr = '', addressStr = '') {
  const text = `${cityStr} ${addressStr}`.toLowerCase();
  for (const c of JERUSALEM_CITIES) { if (text.includes(c)) return 'jerusalem'; }
  for (const c of SHFELA_CITIES) { if (text.includes(c)) return 'shfela'; }
  for (const c of SOUTH_CITIES) { if (text.includes(c)) return 'south'; }
  for (const c of NORTH_CITIES) { if (text.includes(c)) return 'north'; }
  return 'center';
}

function escapeSql(val) {
  if (val == null) return 'NULL';
  return `'${String(val).replace(/'/g, "''").trim()}'`;
}

function normalizeName(name) {
  if (!name) return '';
  return name.trim().replace(/[״"׳'״~]/g, '').replace(/\b(בעמ|חברת|חברה)\b/g, '').replace(/\s+/g, ' ').trim();
}

async function main() {
  console.log('🚀 אוסף ומזין קטגוריות משלימות (טרקטורים, מנופים, שמנים, רפואי, אחסון)...');
  const rId = 'f004176c-b85f-4542-8901-7b3176f9a054';

  const categoryTasks = [
    { query: 'טרקטורים', cat: 'spare_parts_tractors', name_he: 'חלקי חילוף לטרקטורים וצמ"ה' },
    { query: 'מנופים', cat: 'spare_parts_cranes', name_he: 'חלקי חילוף לעגורנים ומנופים' },
    { query: 'שמנים', cat: 'fuels_oils', name_he: 'דלקים ושמנים תעשייתיים' },
    { query: 'ציוד רפואי', cat: 'medical_equipment', name_he: 'ציוד רפואי ומעבדות' },
    { query: 'מחסנים', cat: 'storage_products', name_he: 'מוצרי אחסון ומידוף תעשייתי' }
  ];

  const allRecords = [];
  const seenKeys = new Set();

  for (const task of categoryTasks) {
    try {
      const url = `https://data.gov.il/api/3/action/datastore_search?resource_id=${rId}&q=${encodeURIComponent(task.query)}&limit=100`;
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) continue;
      const data = await res.json();
      const records = data.result?.records || [];

      let addedForCat = 0;
      for (const r of records) {
        const rawName = r['שם חברה'] || '';
        const norm = normalizeName(rawName);
        if (!norm || seenKeys.has(norm.toLowerCase())) continue;

        const status = r['סטטוס חברה'] || '';
        if (status && !status.includes('פעיל')) continue;

        const city = r['שם עיר'] || '';
        const street = r['שם רחוב'] || '';
        const houseNum = r['מספר בית'] || '';
        const address = [street, houseNum, city].filter(Boolean).join(' ') || city;

        if (!city && !street) continue;
        seenKeys.add(norm.toLowerCase());

        const territory = resolveTerritory(city, address);
        allRecords.push({
          id: crypto.randomUUID(),
          name: rawName,
          category: task.cat,
          category_code: task.cat,
          subcategory: task.cat,
          territory,
          territory_code: territory,
          city: city || 'ישראל',
          address,
          phone: null,
          website: null,
          notes: `${task.name_he} | רשם החברות`,
          source: 'companies_registrar',
          data_source: 'Companies Registrar (data.gov.il)'
        });
        addedForCat++;
        if (addedForCat >= 75) break;
      }
      console.log(`   - קטגוריה ${task.cat} (${task.name_he}): נוספו ${addedForCat} חברות.`);
    } catch (e) {
      console.warn(`   ⚠️ שגיאה ב-${task.query}:`, e.message);
    }
  }

  console.log(`\n📦 סה"כ חברות משלימות שנאספו: ${allRecords.length}`);

  // Batch insert into businesses and local_businesses
  const BATCH_SIZE = 50;
  for (let i = 0; i < allRecords.length; i += BATCH_SIZE) {
    const batch = allRecords.slice(i, i + BATCH_SIZE);
    const bizSql = batch.map(b => {
      return `INSERT OR IGNORE INTO businesses (` +
        `id, name, category, category_code, subcategory, ` +
        `territory, territory_code, city, address, phone, ` +
        `website, notes, verified, is_active, source, data_source, created_at, lastUpdated` +
        `) VALUES (` +
        `${escapeSql(b.id)}, ${escapeSql(b.name)}, ${escapeSql(b.category)}, ${escapeSql(b.category_code)}, ${escapeSql(b.subcategory)}, ` +
        `${escapeSql(b.territory)}, ${escapeSql(b.territory_code)}, ${escapeSql(b.city)}, ${escapeSql(b.address)}, NULL, ` +
        `NULL, ${escapeSql(b.notes)}, 1, 1, 'companies_registrar', ${escapeSql(b.data_source)}, datetime('now'), datetime('now')` +
        `);`;
    });

    const localSql = batch.map(b => {
      return `INSERT OR IGNORE INTO local_businesses (` +
        `id, business_name, city, region, category, phone, mobile, address, website, source_type, quality_score, is_verified, is_active, created_at` +
        `) VALUES (` +
        `${escapeSql(b.id)}, ${escapeSql(b.name)}, ${escapeSql(b.city)}, ${escapeSql(b.territory)}, ${escapeSql(b.category)}, ` +
        `'', '', ${escapeSql(b.address)}, '', 'companies_registrar', 1.0, 1, 1, datetime('now')` +
        `);`;
    });

    const tempSqlPath = path.join(PROJECT_CWD, `temp_remaining_batch_${i}.sql`);
    fs.writeFileSync(tempSqlPath, [...bizSql, ...localSql].join('\n'), 'utf8');
    try {
      execSync(`npx wrangler d1 execute ${DB_NAME} --remote --file="${tempSqlPath}" -y`, { cwd: PROJECT_CWD, stdio: 'inherit' });
      console.log(`   - מנה ${(i / BATCH_SIZE) + 1} הועלתה (${Math.min(i + BATCH_SIZE, allRecords.length)}/${allRecords.length})`);
    } catch (e) {
      console.error('Error in batch:', e);
    } finally {
      if (fs.existsSync(tempSqlPath)) fs.unlinkSync(tempSqlPath);
    }
  }

  console.log('✅ כל הקטגוריות המשלימות הוזנו בהצלחה!');
}

main().catch(console.error);
