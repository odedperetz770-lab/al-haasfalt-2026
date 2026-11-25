#!/usr/bin/env node
/**
 * Upsert static catalog JSON (region + category already on each row) into
 * Cloudflare D1 `local_businesses`.
 *
 * How the database is filled by region × category:
 * 1. Historical bulk: migrations/0015_ingest_commercial_data.sql
 *    (region from city maps in scripts/ingest_commercial_databases.py).
 * 2. This script: copies src/data/*_catalog.json rows that already have
 *    `region` (north|center|south|jerusalem) and `category` ids.
 * 3. Ongoing: DatabaseCrawlerAgent walks 16 categories × localities
 *    (city/village/kibbutz/moshav, 4 regions) via Google Places + OSM Overpass.
 *    Sunday cron / POST /api/admin/crawler/run
 *    body: { category, region, settlementType }
 * 4. Refresh the public cards: node scripts/generate_database_counts.mjs
 *
 * Usage:
 *   node scripts/fill_catalogs_into_d1.mjs --dry-run
 *   node scripts/fill_catalogs_into_d1.mjs --remote
 *
 * Requires wrangler login for --remote. Default is dry-run (counts only).
 */

import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const DB_NAME = "al-haasfalt-services";
const BATCH = 25;

const CATALOGS = [
  "src/data/ceramics_full_catalog.json",
  "src/data/industrial_cnc_catalog.json",
  "src/data/technical_supplies_catalog.json",
];

const remote = process.argv.includes("--remote");
const dryRun = !remote || process.argv.includes("--dry-run");

function sqlString(value) {
  if (value == null || value === "") return "NULL";
  return `'${String(value).replace(/'/g, "''")}'`;
}

function loadRows() {
  const rows = [];
  for (const rel of CATALOGS) {
    const parsed = JSON.parse(readFileSync(join(root, rel), "utf8"));
    for (const item of parsed) {
      if (!item.business_name || !item.city || !item.region || !item.category) continue;
      if (item.is_verified === 0 || item.needs_review === 1) continue;
      if (item.city === "ישראל") continue;
      if (!(item.phone || item.address)) continue;
      rows.push(item);
    }
  }
  return rows;
}

function insertSql(item) {
  const id = item.id || `CAT-${item.category}-${item.business_name}-${item.city}`.slice(0, 80);
  return `INSERT INTO local_businesses (
    id, business_name, city, region, category, phone, mobile, address, email, contact_name,
    source_type, quality_score, is_verified, last_scraped_at
  ) VALUES (
    ${sqlString(id)}, ${sqlString(item.business_name)}, ${sqlString(item.city)},
    ${sqlString(item.region)}, ${sqlString(item.category)}, ${sqlString(item.phone)},
    ${sqlString(item.mobile)}, ${sqlString(item.address)}, ${sqlString(item.email)},
    ${sqlString(item.contact_name)}, ${sqlString(item.source_type || "catalog")},
    ${Number(item.quality_score) || 0}, ${item.is_verified ? 1 : 0}, CURRENT_TIMESTAMP
  ) ON CONFLICT(business_name, city) DO UPDATE SET
    region=excluded.region,
    category=excluded.category,
    phone=COALESCE(excluded.phone, local_businesses.phone),
    address=COALESCE(excluded.address, local_businesses.address),
    last_scraped_at=CURRENT_TIMESTAMP;`;
}

const rows = loadRows();
const byKey = {};
for (const row of rows) {
  const key = `${row.category}|${row.region}`;
  byKey[key] = (byKey[key] || 0) + 1;
}

console.log(`Catalog rows with region+category: ${rows.length}`);
console.log("Breakdown (category|region → count):");
for (const key of Object.keys(byKey).sort()) {
  console.log(`  ${key}: ${byKey[key]}`);
}

if (dryRun) {
  console.log("\nDry-run only. To write D1: node scripts/fill_catalogs_into_d1.mjs --remote");
  console.log("Then: node scripts/generate_database_counts.mjs");
  process.exit(0);
}

for (let i = 0; i < rows.length; i += BATCH) {
  const chunk = rows.slice(i, i + BATCH);
  const sql = chunk.map(insertSql).join("\n");
  execSync(`npx wrangler d1 execute ${DB_NAME} --remote --command ${JSON.stringify(sql)}`, {
    cwd: root,
    stdio: "inherit",
  });
  console.log(`Upserted ${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
}

console.log("Done. Run: node scripts/generate_database_counts.mjs");
