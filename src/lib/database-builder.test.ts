import assert from "node:assert/strict";
import { DatabaseBuilder, TERRITORY_LABELS, type BusinessData } from "./database-builder.ts";

// 1. Check territory labels mapping
assert(TERRITORY_LABELS.north === "צפון וחיפה");
assert(TERRITORY_LABELS.center === "גוש דן והמרכז");
assert(TERRITORY_LABELS.sharon === "השרון");
assert(TERRITORY_LABELS.shfela === "שפלה ומישור החוף");
assert(TERRITORY_LABELS.jerusalem === "ירושלים והסביבה");
assert(TERRITORY_LABELS.south === "דרום והנגב");

// 2. Mock D1Database for unit testing
class MockD1Database {
  private rows: any[] = [];

  prepare(query: string) {
    const self = this;
    let boundParams: any[] = [];

    return {
      bind(...params: any[]) {
        boundParams = params;
        return this;
      },
      async all<T = any>() {
        if (query.includes("GROUP BY")) {
          return { results: [{ category: "building_materials", territory: "north", count: 12 }] };
        }
        return {
          results: self.rows.map((r) => ({
            ...r,
            dataSources: JSON.stringify(r.dataSources),
          })),
        };
      },
      async run() {
        if (query.includes("INSERT INTO businesses")) {
          self.rows.push({
            id: boundParams[0],
            name: boundParams[1],
            category: boundParams[2],
            subcategory: boundParams[3],
            territory: boundParams[4],
            address: boundParams[5],
            phone: boundParams[6],
            email: boundParams[7],
            website: boundParams[8],
            contactPerson: boundParams[9],
            employees: boundParams[10],
            yearEstablished: boundParams[11],
            verified: boundParams[12],
            verificationDate: boundParams[13],
            dataSources: JSON.parse(boundParams[14]),
            lastUpdated: boundParams[15],
          });
          return { success: true };
        }
        return { success: true };
      },
    };
  }
}

async function runTests() {
  const mockDb = new MockD1Database() as any;
  const builder = new DatabaseBuilder(mockDb);

  const sampleBusiness: BusinessData = {
    id: "biz-1",
    name: "טמבוריה הצפון",
    category: "building_materials",
    subcategory: "hardware",
    territory: "north",
    address: "חיפה, רחוב החרושת 12",
    phone: "04-8765432",
    email: "haifa@tambour.co.il",
    verified: true,
    verificationDate: new Date().toISOString(),
    dataSources: ["manual", "b2b_crawler"],
    lastUpdated: new Date().toISOString(),
  };

  // Add business
  const added = await builder.addBusiness(sampleBusiness);
  assert(added === true, "Business should be added successfully");

  // Invalid business should fail
  const invalidAdded = await builder.addBusiness({
    ...sampleBusiness,
    name: "",
  });
  assert(invalidAdded === false, "Invalid business should be rejected");

  // Get businesses
  const results = await builder.getBusinesses({ territory: "north" });
  assert(results.length === 1, "Should retrieve 1 business");
  assert(results[0].name === "טמבוריה הצפון", "Name should match");
  assert(results[0].verified === true, "Verified should be boolean true");
  assert(Array.isArray(results[0].dataSources), "dataSources should be parsed array");
  assert(results[0].dataSources.includes("manual"), "dataSources should contain 'manual'");

  // Get categories summary
  const summary = await builder.getCategoriesSummary();
  assert(summary.length === 1, "Summary should return aggregated rows");
  assert((summary[0] as any).count === 12, "Summary count should match");

  console.log("database-builder.test.ts passed successfully");
}

runTests();
