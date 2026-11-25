import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_CWD = path.resolve(__dirname, '..');
const DB_NAME = 'al-haasfalt-services';

console.log('🔄 מסנכרן את כל הקטגוריות החדשות מ-D1 ל-local_businesses...');

// 1. Sync Motorcycle Parts into local_businesses
const syncMotorcycleSql = `
INSERT OR IGNORE INTO local_businesses (id, business_name, city, region, category, phone, mobile, address, website, source_type, quality_score, is_verified, is_active, created_at)
SELECT id, name, city, territory, 'spare_parts_motorcycles', phone, '', address, website, 'places_import', 1.0, 1, 1, datetime('now')
FROM businesses
WHERE category = 'motorcycle_parts';
`;

// 2. Map territory integer (1-8) to site territory string ('north', 'center', 'shfela', 'south', 'jerusalem')
// 1 -> north, 2 -> north, 3 -> center, 4 -> center, 5 -> center, 6 -> shfela, 7 -> jerusalem, 8 -> south
const syncIndustrialSql = `
INSERT OR IGNORE INTO local_businesses (id, business_name, city, region, category, phone, mobile, address, website, source_type, quality_score, is_verified, is_active, created_at)
SELECT 
  'ind_' || id, 
  name, 
  city, 
  CASE 
    WHEN territory IN (1, 2) THEN 'north'
    WHEN territory = 6 THEN 'shfela'
    WHEN territory = 7 THEN 'jerusalem'
    WHEN territory = 8 THEN 'south'
    ELSE 'center'
  END, 
  'industrial_cleaning', 
  phone, 
  mobile, 
  address, 
  website, 
  'industrial_registry', 
  1.0, 
  1, 
  1, 
  datetime('now')
FROM industrial_suppliers;

INSERT OR IGNORE INTO businesses (id, name, category, category_code, subcategory, territory, territory_code, city, address, phone, website, notes, verified, is_active, source, created_at, lastUpdated)
SELECT 
  'ind_' || id, 
  name, 
  'industrial_cleaning', 
  'industrial_cleaning', 
  'industrial_cleaning',
  CASE 
    WHEN territory IN (1, 2) THEN 'north'
    WHEN territory = 6 THEN 'shfela'
    WHEN territory = 7 THEN 'jerusalem'
    WHEN territory = 8 THEN 'south'
    ELSE 'center'
  END,
  CASE 
    WHEN territory IN (1, 2) THEN 'north'
    WHEN territory = 6 THEN 'shfela'
    WHEN territory = 7 THEN 'jerusalem'
    WHEN territory = 8 THEN 'south'
    ELSE 'center'
  END,
  city,
  address,
  phone,
  website,
  business_description,
  1,
  1,
  'industrial_suppliers',
  datetime('now'),
  datetime('now')
FROM industrial_suppliers;
`;

const tempPath = path.join(PROJECT_CWD, 'temp_sync_categories.sql');
fs.writeFileSync(tempPath, syncMotorcycleSql + '\n' + syncIndustrialSql, 'utf8');

try {
  execSync(`npx wrangler d1 execute ${DB_NAME} --remote --file="${tempPath}" -y`, { cwd: PROJECT_CWD, stdio: 'inherit' });
  console.log('✅ סנכרון הושלם בהצלחה!');
} catch (e) {
  console.error('Error syncing:', e);
} finally {
  if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
}
