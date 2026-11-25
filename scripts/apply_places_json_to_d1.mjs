#!/usr/bin/env node
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DB_NAME = "al-haasfalt-services";
const jsonPath = join(process.cwd(), "src", "data", "google_places_discovered.json");
const places = JSON.parse(readFileSync(jsonPath, "utf8"));

console.log(`Loaded ${places.length} places from ${jsonPath}`);

function cleanSql(val) {
  if (val == null || val === "") return "NULL";
  return `'${String(val).replace(/'/g, "''").trim()}'`;
}

const BATCH_SIZE = 50;

for (let i = 0; i < places.length; i += BATCH_SIZE) {
  const chunk = places.slice(i, i + BATCH_SIZE);
  const statements = chunk.map((row) => `
    INSERT INTO local_businesses (
      id, business_name, city, region, category, phone, address, website,
      settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
    ) VALUES (
      ${cleanSql(row.id)},
      ${cleanSql(row.business_name)},
      ${cleanSql(row.city)},
      ${cleanSql(row.region)},
      ${cleanSql(row.category)},
      ${cleanSql(row.phone)},
      ${cleanSql(row.address)},
      ${cleanSql(row.website)},
      ${cleanSql(row.settlement_type)},
      'GooglePlaces',
      0.95,
      1,
      1,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT(business_name, city) DO UPDATE SET
      phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
      address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
      website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
      last_scraped_at = CURRENT_TIMESTAMP;
  `);

  const tmpFile = join(tmpdir(), `d1_chunk_${i}.sql`);
  writeFileSync(tmpFile, statements.join("\n"), "utf8");

  try {
    execSync(`npx wrangler d1 execute ${DB_NAME} --remote --file="${tmpFile}"`, {
      stdio: "pipe",
    });
    process.stdout.write(`\rUpserted ${Math.min(i + BATCH_SIZE, places.length)} / ${places.length} places...`);
  } catch (err) {
    console.error(`\nFailed batch at ${i}:`, err.message);
  } finally {
    try { unlinkSync(tmpFile); } catch {}
  }
}

console.log("\nDone!");
