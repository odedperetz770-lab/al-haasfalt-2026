import assert from "node:assert/strict";
import { LegitimateDataCollector } from "./legitimate-scraper.ts";
import { DatabaseBuilder } from "./database-builder.ts";

// 1. Test territory inference logic
const dummyDb = {} as any;
const dummyBuilder = new DatabaseBuilder(dummyDb);
const collector = new LegitimateDataCollector(dummyBuilder);

assert(collector.inferTerritoryByCity("חיפה") === "north", "Haifa is north");
assert(collector.inferTerritoryByCity("עכו") === "north", "Akko is north");
assert(collector.inferTerritoryByCity("באר שבע") === "south", "Beer Sheva is south");
assert(collector.inferTerritoryByCity("אשקלון") === "south", "Ashkelon is south");
assert(collector.inferTerritoryByCity("ראשון לציון") === "shfela", "Rishon is shfela");
assert(collector.inferTerritoryByCity("רחובות") === "shfela", "Rehovot is shfela");
assert(collector.inferTerritoryByCity("ירושלים") === "jerusalem", "Jerusalem is jerusalem");
assert(collector.inferTerritoryByCity("בית שמש") === "jerusalem", "Beit Shemesh is jerusalem");
assert(collector.inferTerritoryByCity("תל אביב - יפו") === "center", "Tel Aviv is center");
assert(collector.inferTerritoryByCity("") === "center", "Empty city defaults to center");

// 2. Test importCompaniesToDatabase with mocked fetch
class MockBuilder {
  public added: any[] = [];
  async addBusiness(b: any) {
    this.added.push(b);
    return true;
  }
}

async function testImporter() {
  const mockBuilder = new MockBuilder() as any;
  const mockCollector = new LegitimateDataCollector(mockBuilder);

  // Mock fetchFromRegistrarOfCompanies
  mockCollector.fetchFromRegistrarOfCompanies = async () => {
    return [
      {
        _id: 1,
        "מספר חברה": "512345678",
        "שם חברה": "קרמיקה הצפון בע\"מ",
        "סטטוס חברה": "פעילה",
        "ישוב": "חיפה",
        "רחוב": "הנמל",
        "מספר בית": "4",
        "תאריך התאגדות": "2015-06-12",
      },
      {
        _id: 2,
        "מספר חברה": "519999999",
        "שם חברה": "חברה מחוסלת בע\"מ",
        "סטטוס חברה": "מחוסלת מרצון",
        "ישוב": "תל אביב",
      },
    ];
  };

  const result = await mockCollector.importCompaniesToDatabase("קרמיקה", "ceramics", "tiles");

  assert(result.totalFound === 2, "Total found should be 2");
  assert(result.imported === 1, "Only 1 active company should be imported");
  assert(mockBuilder.added.length === 1, "Added 1 business");
  assert(mockBuilder.added[0].territory === "north", "Territory should be north");
  assert(mockBuilder.added[0].verified === true, "Should be marked verified");
  assert(mockBuilder.added[0].yearEstablished === 2015, "Year established should be 2015");

  console.log("legitimate-scraper.test.ts passed successfully");
}

testImporter();
