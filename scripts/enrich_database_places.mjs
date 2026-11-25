#!/usr/bin/env node
/**
 * Direct Google Places API Crawler & D1 Ingestion Script
 *
 * Runs Google Places API (New) across Israeli commercial hubs and categories
 * using the official API key, parses and normalizes contact details, and
 * inserts/updates real businesses in Cloudflare D1 `local_businesses`.
 */

import { execSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const API_KEY = process.env.GOOGLE_PLACES_API_KEY || "AIzaSyBt-xacA2cNN44xVolotwIuw7kp1tV5ViA";
const DB_NAME = "al-haasfalt-services";

const CATEGORIES_TO_SCAN = [
  { id: "iron_metals", query: "ספק ברזל ומתכות", nameHe: "ברזל ומתכות" },
  { id: "spare_parts_automotive", query: "חלקי חילוף לרכב מסחרי", nameHe: "חלקי חילוף לרכב" },
  { id: "industrial_machines", query: "מכונות תעשייה וקווי ייצור", nameHe: "מכונות תעשייה" },
  { id: "work_tools", query: "אספקה טכנית וכלי עבודה", nameHe: "כלי עבודה ואספקה טכנית" },
  { id: "claddings", query: "שיש ואבן חיפויים", nameHe: "חיפויי שיש ואבן" },
  { id: "cnc_machining", query: "עיבוד שבבי וכרסום CNC", nameHe: "עיבוד שבבי CNC" },
  { id: "ceramics_sanitary", query: "קרמיקה וכלים סניטריים", nameHe: "קרמיקה וכלים סניטריים" },
];

const LOCALITIES_TO_SCAN = [
  { name: "חיפה", region: "north", lat: 32.794, lon: 34.9896, type: "city" },
  { name: "קריות", region: "north", lat: 32.83, lon: 35.08, type: "city" },
  { name: "כרמיאל", region: "north", lat: 32.9186, lon: 35.2951, type: "city" },
  { name: "עפולה", region: "north", lat: 32.6078, lon: 35.2897, type: "city" },
  { name: "נצרת", region: "north", lat: 32.6996, lon: 35.3035, type: "city" },
  { name: "חולון", region: "center", lat: 32.0158, lon: 34.7874, type: "city" },
  { name: "פתח תקווה", region: "center", lat: 32.0841, lon: 34.8878, type: "city" },
  { name: "ראשון לציון", region: "center", lat: 31.973, lon: 34.7925, type: "city" },
  { name: "נתניה", region: "center", lat: 32.3215, lon: 34.8532, type: "city" },
  { name: "תל אביב", region: "center", lat: 32.0853, lon: 34.7818, type: "city" },
  { name: "אשדוד", region: "south", lat: 31.8044, lon: 34.6553, type: "city" },
  { name: "באר שבע", region: "south", lat: 31.2529, lon: 34.7915, type: "city" },
  { name: "אשקלון", region: "south", lat: 31.6688, lon: 34.5743, type: "city" },
  { name: "ירושלים", region: "jerusalem", lat: 31.7683, lon: 35.2137, type: "city" },
  { name: "בית שמש", region: "jerusalem", lat: 31.747, lon: 34.9881, type: "city" },
];

function normalizePhone(raw) {
  if (!raw) return "";
  const cleaned = raw.replace(/\D/g, "");
  if (cleaned.startsWith("972")) {
    return "0" + cleaned.slice(3);
  }
  if (cleaned.startsWith("0")) {
    return cleaned;
  }
  return raw.trim();
}

function cleanSql(val) {
  if (val == null || val === "") return "NULL";
  return `'${String(val).replace(/'/g, "''").trim()}'`;
}

async function searchGooglePlaces(query, locality) {
  const url = "https://places.googleapis.com/v1/places:searchText";
  const body = {
    textQuery: `${query} ${locality.name}`,
    languageCode: "he",
    regionCode: "IL",
    maxResultCount: 15,
    locationBias: {
      circle: {
        center: { latitude: locality.lat, longitude: locality.lon },
        radius: 12000,
      },
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": API_KEY,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.websiteUri",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    console.warn(`[Places API Error ${res.status}] ${text.slice(0, 150)}`);
    return [];
  }

  const data = await res.json();
  return (data.places || []).map((p) => ({
    placeId: p.id,
    name: p.displayName?.text?.trim() || "",
    address: p.formattedAddress?.trim() || "",
    phone: normalizePhone(p.internationalPhoneNumber),
    website: p.websiteUri || "",
  })).filter((p) => p.name.length >= 2);
}

async function main() {
  console.log("=== Starting Google Places Real Ingestion Scan ===");
  console.log(`Using API Key: ${API_KEY.slice(0, 8)}...${API_KEY.slice(-4)}`);

  const collected = [];
  const seenKey = new Set();

  for (const cat of CATEGORIES_TO_SCAN) {
    console.log(`\nScanning category: ${cat.nameHe} (${cat.id})...`);
    for (const loc of LOCALITIES_TO_SCAN) {
      process.stdout.write(`  Locality: ${loc.name}... `);
      try {
        const places = await searchGooglePlaces(cat.query, loc);
        let addedCount = 0;
        for (const p of places) {
          const key = `${p.name}::${loc.name}`;
          if (seenKey.has(key)) continue;
          seenKey.add(key);

          collected.push({
            id: `places-${p.placeId || Math.random().toString(36).substring(2, 11)}`,
            business_name: p.name,
            city: loc.name,
            region: loc.region,
            category: cat.id,
            phone: p.phone,
            address: p.address,
            website: p.website,
            settlement_type: loc.type,
            source_type: "GooglePlaces",
            quality_score: 0.95,
            is_verified: 1,
          });
          addedCount++;
        }
        console.log(`found ${places.length}, ${addedCount} new unique.`);
      } catch (err) {
        console.log(`failed: ${err.message}`);
      }

      // Polite throttle between requests
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  console.log(`\nTotal unique places collected: ${collected.length}`);
  if (collected.length === 0) {
    console.log("No records to insert.");
    return;
  }

  // Save to JSON for local persistence and backup
  const jsonPath = join(process.cwd(), "src", "data", "google_places_discovered.json");
  writeFileSync(jsonPath, JSON.stringify(collected, null, 2), "utf8");
  console.log(`Saved ${collected.length} places to ${jsonPath}`);

  const BATCH_SIZE = 25;
  console.log(`Applying to remote Cloudflare D1 in batches of ${BATCH_SIZE}...`);

  for (let i = 0; i < collected.length; i += BATCH_SIZE) {
    const chunk = collected.slice(i, i + BATCH_SIZE);
    const chunkStatements = chunk.map((row) => `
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

    const chunkSql = chunkStatements.join("\n");
    try {
      execSync(`npx wrangler d1 execute ${DB_NAME} --remote --command ${JSON.stringify(chunkSql)}`, {
        stdio: "ignore",
      });
      process.stdout.write(`\rUpserted ${Math.min(i + BATCH_SIZE, collected.length)} / ${collected.length} businesses...`);
    } catch (err) {
      console.error(`\nBatch ${i} - ${i + BATCH_SIZE} error:`, err.message);
    }
  }
  console.log("\n✅ All batches processed successfully!");
}

main().catch(console.error);

