/**
 * Fills empty fields of existing B2B rows from OpenStreetMap (free), to the Avnei Sela
 * record template: phone, website, opening hours, coordinates and OSM business type.
 * Never adds rows, never changes a category or territory, never overwrites a value.
 *
 * Per OSM-supported category: one Overpass query for all of Israel, then each OSM place
 * is matched to a live row of the same category only when
 *   - the normalized names are identical (fuzzy name-only matching paired different shops), and
 *   - the same phone, or the same city (addr:city), or the point lies inside the row's
 *     city search radius (locality.ts).
 * Two possible rows for one place, or two places for one row -> review queue, no update.
 *
 * Usage (repo root):
 *   node --experimental-strip-types --no-warnings --import "data:text/javascript,import{register}from\"node:module\";register(\"./scripts/test-resolve-hook.mjs\",import.meta.url);" scripts/enrich_from_osm.ts <outDir>
 *     -> <outDir>/osm-enrich-preview.csv, osm-enrich-review.csv, osm-enrich.sql, osm-enrich-summary.json. Changes nothing.
 *   ... same command with --apply -> runs osm-enrich.sql against the live D1 database
 *     (needs migration 0057 applied first). Only after Oded approves the preview.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { OSM_CATEGORY_FILTERS } from "../src/lib/business-database/overpass-provider.ts";
import { normalizeBusinessName, normalizeLocation, normalizePhone } from "../src/lib/business-database/normalization.ts";
import { ISRAEL_LOCALITIES, localitySearchRadiusMeters } from "../src/lib/business-database/locality.ts";

const DB_NAME = "al-haasfalt-services";
const OVERPASS_ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const outDir = process.argv.slice(2).find((a) => !a.startsWith("--"));
const apply = process.argv.includes("--apply");
if (!outDir) {
  console.error("usage: enrich_from_osm.ts <outDir> [--apply]");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

interface Row { id: string; business_name: string; city: string; phone: string; mobile: string; address: string; website: string }
interface OsmPlace { osmId: string; name: string; city: string; phone: string; website: string; hours: string; type: string; lat: number; lon: number; street: string }

function d1(sql: string): any[] {
  // wrangler's own entry through node: no shell, so the SQL reaches it as one argument on Windows too.
  const wrangler = path.join(process.cwd(), "node_modules", "wrangler", "bin", "wrangler.js");
  const out = execFileSync(process.execPath, [wrangler, "d1", "execute", DB_NAME, "--remote", "--json", "--command", sql], {
    maxBuffer: 64 * 1024 * 1024,
  }).toString();
  return JSON.parse(out)[0].results;
}

const sqlStr = (v: string | number | null) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

async function overpass(tagFilter: string): Promise<OsmPlace[]> {
  const query = `[out:json][timeout:180];area["ISO3166-1"="IL"][admin_level=2]->.il;(nwr${tagFilter}(area.il););out center tags;`;
  let res: Response | null = null;
  // Mirrors are busy at times (502/504): two rounds over both, a pause between rounds.
  for (let attempt = 0; attempt < 4 && !res?.ok; attempt++) {
    if (attempt === 2) await new Promise((r) => setTimeout(r, 30_000));
    res = await fetch(OVERPASS_ENDPOINTS[attempt % 2], {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "User-Agent": "al-haasfalt.com enrichment (https://al-haasfalt.com/database)" },
      body: `data=${encodeURIComponent(query)}`,
    }).catch(() => null);
  }
  if (!res?.ok) throw new Error(`Overpass ${res?.status ?? "unreachable"}`);
  const data = (await res.json()) as { elements?: Array<{ type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> };
  return (data.elements ?? []).flatMap((e) => {
    const t = e.tags ?? {};
    const name = t["name:he"] || t.name || "";
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (!name || lat == null || lon == null) return [];
    return [{
      osmId: `${e.type}/${e.id}`,
      name,
      city: t["addr:city:he"] || t["addr:city"] || "",
      phone: t.phone || t["contact:phone"] || "",
      website: t.website || t["contact:website"] || "",
      hours: t.opening_hours || "",
      type: t.shop ? `shop=${t.shop}` : t.craft ? `craft=${t.craft}` : t.amenity ? `amenity=${t.amenity}` : "",
      lat,
      lon,
      street: [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" "),
    }];
  });
}

function metersBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

/** The row's city as a locality (exact name match only; unknown city -> no location check). */
function localityOf(city: string) {
  const n = normalizeLocation(city);
  const hits = ISRAEL_LOCALITIES.filter((l) => l.names.some((name) => normalizeLocation(name) === n));
  return hits.length === 1 ? hits[0] : null;
}

/** Identical after normalization, and not empty ("בע\"מ" etc. are stripped by normalizeBusinessName). */
function sameName(a: string, b: string): boolean {
  const na = normalizeBusinessName(a);
  return na.length > 1 && na === normalizeBusinessName(b);
}

function sameCity(row: Row, place: OsmPlace): boolean {
  const pPhone = normalizePhone(place.phone);
  if (pPhone && [row.phone, row.mobile].some((p) => p && normalizePhone(p) === pPhone)) return true;
  if (place.city && normalizeLocation(place.city) === normalizeLocation(row.city)) return true;
  const loc = localityOf(row.city);
  if (loc && typeof loc.lat === "number" && typeof loc.lon === "number") {
    return metersBetween(loc.lat, loc.lon, place.lat, place.lon) <= localitySearchRadiusMeters(loc);
  }
  return false;
}

const csv = (cells: Array<string | number>) => cells.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",");
const preview: string[] = [csv(["category", "row_id", "business_name", "city", "osm_id", "osm_name", "fills"])];
const review: string[] = [csv(["category", "reason", "business_name", "city", "osm_id", "osm_name", "osm_city"])];
const statements: string[] = [];
const summary: Record<string, Record<string, number>> = {};

for (const [category, tagFilter] of Object.entries(OSM_CATEGORY_FILTERS)) {
  const places = await overpass(tagFilter);
  const rows = d1(
    `SELECT id, business_name, COALESCE(city,'') city, COALESCE(phone,'') phone, COALESCE(mobile,'') mobile, COALESCE(address,'') address, COALESCE(website,'') website
     FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ${sqlStr(category)}`,
  ) as Row[];
  const s = (summary[category] = { osm_places: places.length, rows: rows.length, matched: 0, review: 0, phone: 0, website: 0, hours: 0, coords: 0, type: 0 });

  const byRow = new Map<string, OsmPlace[]>();
  for (const place of places) {
    const candidates = rows.filter((row) => sameName(row.business_name, place.name) && sameCity(row, place));
    if (candidates.length > 1) {
      s.review++;
      review.push(csv([category, `${candidates.length} possible rows`, candidates.map((c) => c.business_name).join(" | "), candidates[0].city, place.osmId, place.name, place.city]));
      continue;
    }
    if (candidates.length === 1) byRow.set(candidates[0].id, [...(byRow.get(candidates[0].id) ?? []), place]);
  }

  for (const row of rows) {
    const found = byRow.get(row.id);
    if (!found) continue;
    if (found.length > 1) {
      s.review++;
      review.push(csv([category, `${found.length} OSM places`, row.business_name, row.city, found.map((p) => p.osmId).join(" "), found.map((p) => p.name).join(" | "), ""]));
      continue;
    }
    const place = found[0];
    const sets: string[] = [];
    const fills: string[] = [];
    if (!row.phone && !row.mobile && place.phone) { sets.push(`phone = ${sqlStr(place.phone)}`); fills.push("phone"); s.phone++; }
    if (!row.website && place.website) { sets.push(`website = ${sqlStr(place.website)}`); fills.push("website"); s.website++; }
    if (!row.address && place.street) { sets.push(`address = ${sqlStr(`${place.street}, ${row.city}`)}`); fills.push("address"); }
    // Columns from migration 0057: filled only where still empty.
    if (place.hours) { sets.push(`opening_hours = COALESCE(opening_hours, ${sqlStr(place.hours)})`); fills.push("hours"); s.hours++; }
    sets.push(`lat = COALESCE(lat, ${place.lat}), lon = COALESCE(lon, ${place.lon})`); fills.push("coords"); s.coords++;
    if (place.type) { sets.push(`osm_type = COALESCE(osm_type, ${sqlStr(place.type)})`); s.type++; }
    sets.push(`osm_id = COALESCE(osm_id, ${sqlStr(place.osmId)})`);
    s.matched++;
    statements.push(`UPDATE local_businesses SET ${sets.join(", ")} WHERE id = ${sqlStr(row.id)};`);
    preview.push(csv([category, row.id, row.business_name, row.city, place.osmId, place.name, fills.join(" ")]));
  }
  console.log(category, JSON.stringify(s));
}

fs.writeFileSync(path.join(outDir, "osm-enrich-preview.csv"), "﻿" + preview.join("\n"));
fs.writeFileSync(path.join(outDir, "osm-enrich-review.csv"), "﻿" + review.join("\n"));
fs.writeFileSync(path.join(outDir, "osm-enrich.sql"), statements.join("\n") + "\n");
fs.writeFileSync(path.join(outDir, "osm-enrich-summary.json"), JSON.stringify(summary, null, 2));
console.log(`preview: ${statements.length} rows to enrich -> ${outDir}`);

if (apply) {
  for (let i = 0; i < statements.length; i += 40) {
    d1(statements.slice(i, i + 40).join("\n"));
    console.log(`applied ${Math.min(i + 40, statements.length)}/${statements.length}`);
  }
}
