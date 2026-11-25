import seedBusinessesData from "../data/seed_businesses.json";
import type { BusinessData } from "../lib/database-builder";
import { publicDatabaseRows } from "../lib/database-page-data";

/** Loaded by /database/ after the page shows, so the page itself stays light. */
export function GET() {
  return new Response(JSON.stringify(publicDatabaseRows(seedBusinessesData as BusinessData[])), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
