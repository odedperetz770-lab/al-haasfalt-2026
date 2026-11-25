/**
 * Corrects local_businesses.region from the row's city (resolveCityRegion: curated localities,
 * then the official localities list by sub-district). Only rows whose city resolves for certain
 * and whose sales territory actually changes are updated; a row with an empty, generic ("ישראל")
 * or unknown city is listed for review and left as it is. Categories are never touched.
 *
 * Territories are compared as sold (EFFECTIVE_REGION_SQL): shfela counts as center, and a center
 * row in a Sharon city as sharon - so a stored "shfela" row in Rishon is not a change.
 *
 * Usage (repo root):
 *   node --experimental-strip-types --no-warnings --import "data:text/javascript,import{register}from\"node:module\";register(\"./scripts/test-resolve-hook.mjs\",\"file:///C:/Users/USER/al-haasfalt/\");" scripts/fix_business_regions.ts <outDir>
 *     -> region-fix-preview.csv, region-fix-review.csv, region-fix.sql, region-fix-summary.json. Changes nothing.
 *   ... same command with --apply -> runs region-fix.sql on the live D1 database. Only after Oded approves the preview.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { resolveCityRegion } from "../src/lib/business-database/territory-resolver.ts";
import { SHARON_CITIES } from "../src/lib/database-access.ts";

const DB_NAME = "al-haasfalt-services";
const outDir = process.argv.slice(2).find((a) => !a.startsWith("--"));
const apply = process.argv.includes("--apply");
if (!outDir) {
  console.error("usage: fix_business_regions.ts <outDir> [--apply]");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

function d1(sql: string): any[] {
  // wrangler's own entry through node: no shell, so the SQL reaches it as one argument on Windows too.
  const wrangler = path.join(process.cwd(), "node_modules", "wrangler", "bin", "wrangler.js");
  const out = execFileSync(process.execPath, [wrangler, "d1", "execute", DB_NAME, "--remote", "--json", "--command", sql], {
    maxBuffer: 64 * 1024 * 1024,
  }).toString();
  return JSON.parse(out)[0].results;
}

const sharon = new Set(SHARON_CITIES);
/** The territory a row is sold in (mirrors EFFECTIVE_REGION_SQL). */
const soldIn = (region: string, city: string) =>
  region === "shfela" ? "center" : region === "center" && sharon.has(city.trim()) ? "sharon" : region;

const sqlStr = (v: string) => `'${v.replace(/'/g, "''")}'`;
const csv = (cells: Array<string | number>) => cells.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",");

const rows = d1(
  `SELECT id, business_name, COALESCE(city, '') AS city, COALESCE(region, '') AS region, category, COALESCE(source_type, '') AS source_type
   FROM local_businesses WHERE COALESCE(is_active, 1) = 1`,
) as Array<{ id: string; business_name: string; city: string; region: string; category: string; source_type: string }>;

const preview = [csv(["category", "business_name", "city", "from", "to", "stored_region", "new_region", "decided_by", "source_type", "id"])];
const review = [csv(["category", "business_name", "city", "territory_now", "source_type", "id"])];
const statements: string[] = [];
const before: Record<string, number> = {};
const after: Record<string, number> = {};
const moves: Record<string, number> = {};
const reviewByTerritory: Record<string, number> = {};
const movesByCategory: Record<string, number> = {};

for (const row of rows) {
  const now = soldIn(row.region, row.city);
  before[now] = (before[now] ?? 0) + 1;
  const resolved = resolveCityRegion(row.city);
  if (!resolved) {
    after[now] = (after[now] ?? 0) + 1;
    reviewByTerritory[now] = (reviewByTerritory[now] ?? 0) + 1;
    review.push(csv([row.category, row.business_name, row.city, now, row.source_type, row.id]));
    continue;
  }
  const next = soldIn(resolved.region, row.city);
  after[next] = (after[next] ?? 0) + 1;
  if (next === now) continue;
  moves[`${now} -> ${next}`] = (moves[`${now} -> ${next}`] ?? 0) + 1;
  movesByCategory[row.category] = (movesByCategory[row.category] ?? 0) + 1;
  statements.push(`UPDATE local_businesses SET region = ${sqlStr(resolved.region)} WHERE id = ${sqlStr(row.id)};`);
  preview.push(csv([row.category, row.business_name, row.city, now, next, row.region, resolved.region, resolved.via, row.source_type, row.id]));
}

const summary = { rows: rows.length, moving: statements.length, review: review.length - 1, moves, movesByCategory, before, after, reviewByTerritory };
fs.writeFileSync(path.join(outDir, "region-fix-preview.csv"), "\ufeff" + preview.join("\n"));
fs.writeFileSync(path.join(outDir, "region-fix-review.csv"), "\ufeff" + review.join("\n"));
fs.writeFileSync(path.join(outDir, "region-fix.sql"), statements.join("\n") + "\n");
fs.writeFileSync(path.join(outDir, "region-fix-summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));

if (apply) {
  for (let i = 0; i < statements.length; i += 40) {
    d1(statements.slice(i, i + 40).join("\n"));
    console.log(`applied ${Math.min(i + 40, statements.length)}/${statements.length}`);
  }
}
