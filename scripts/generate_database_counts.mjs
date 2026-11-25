// Regenerates src/data/database_counts.json and src/data/territory_counts.json
// from the real, live production D1 data - run this after any bulk ingestion
// or crawler catch-up so the static site build reflects real current counts
// instead of a stale one-time snapshot (see the 2026-09-03 fix: the
// territory cards on /database were built from a hardcoded 6-row fake
// sample array, showing "טרם נאספו עסקים" for combinations that actually
// held hundreds of real rows).
//
// Usage: node scripts/generate_database_counts.mjs
// Requires: npx wrangler login already done, DB name below matches wrangler.toml

import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { EFFECTIVE_REGION_SQL } from "../src/lib/database-access.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_NAME = "al-haasfalt-services";

function queryD1(sql) {
  const out = execSync(
    `npx wrangler d1 execute ${DB_NAME} --remote --command "${sql.replace(/"/g, '\\"')}" --json`,
    { cwd: join(__dirname, ".."), maxBuffer: 20 * 1024 * 1024 },
  ).toString();
  const parsed = JSON.parse(out);
  return parsed[0].results;
}

const byCategory = queryD1(
  "SELECT category, COUNT(*) as cnt FROM local_businesses WHERE COALESCE(is_active, 1) = 1 GROUP BY category",
);
const byCategoryRegion = queryD1(
  "SELECT category, region, COUNT(*) as cnt FROM local_businesses WHERE COALESCE(is_active, 1) = 1 GROUP BY category, region ORDER BY category, region",
);
// Same breakdown by sales territory (Sharon split out of center): what a 5 ₪ territory
// purchase actually opens, shown per territory on /database before checkout.
const bySaleTerritory = queryD1(
  `SELECT category, ${EFFECTIVE_REGION_SQL} AS region, COUNT(*) as cnt FROM local_businesses WHERE COALESCE(is_active, 1) = 1 GROUP BY 1, 2 ORDER BY 1, 2`,
);
const totalRow = queryD1("SELECT COUNT(*) as cnt FROM local_businesses WHERE COALESCE(is_active, 1) = 1");

const total = totalRow[0].cnt;
const nowIso = new Date().toISOString();

const databaseCounts = {
  total,
  ceramics_sanitary: byCategory.find((r) => r.category === "ceramics_sanitary")?.cnt ?? 0,
  cnc_machining: byCategory.find((r) => r.category === "cnc_machining")?.cnt ?? 0,
  work_tools: byCategory.find((r) => r.category === "work_tools")?.cnt ?? 0,
  // /database reads every category from here (active businesses only, like /api/database-stats).
  categories: Object.fromEntries(byCategory.filter((r) => r.category).map((r) => [r.category, r.cnt])),
  last_updated: nowIso,
};

const territoryCounts = { generated_at: nowIso, counts: {}, sale_counts: {} };
for (const row of byCategoryRegion) {
  territoryCounts.counts[`${row.category}|${row.region}`] = row.cnt;
}
for (const row of bySaleTerritory) {
  (territoryCounts.sale_counts[row.category] ??= {})[row.region] = row.cnt;
}

writeFileSync(
  join(__dirname, "../src/data/database_counts.json"),
  JSON.stringify(databaseCounts, null, 2) + "\n",
);
writeFileSync(
  join(__dirname, "../src/data/territory_counts.json"),
  JSON.stringify(territoryCounts, null, 2) + "\n",
);

console.log(`Total: ${total}`);
console.log("database_counts.json and territory_counts.json regenerated.");
