import test from "node:test";
import assert from "node:assert/strict";
import {
  SEED_MARKETING_GROUPS,
  CANDIDATE_DISCOVERY_CATALOG,
  getCategoryForSlot,
  getNextMarketingGroup,
  markGroupScheduled,
  scanAndDiscoverMarketingGroups,
} from "./group-scanner.ts";

test("Group Scanner: SEED catalog contains all 11 Israeli groups across 3 categories", () => {
  assert.equal(SEED_MARKETING_GROUPS.length, 11);

  const categories = new Set(SEED_MARKETING_GROUPS.map((g) => g.category));
  assert.ok(categories.has("field_sales"));
  assert.ok(categories.has("business_owners"));
  assert.ok(categories.has("drivers_general"));

  for (const group of SEED_MARKETING_GROUPS) {
    assert.ok(group.name.length > 3, `Group name ${group.name} too short`);
    assert.ok(group.url.startsWith("https://www.facebook.com/groups/"), `Group URL ${group.url} must be valid Facebook group`);
    assert.ok(group.isOpen, `Group ${group.name} must be open`);
  }
});

test("Group Scanner: slot category matching", () => {
  assert.deepEqual(getCategoryForSlot("morning"), ["field_sales", "drivers_general"]);
  assert.deepEqual(getCategoryForSlot("noon"), ["business_owners"]);
  assert.deepEqual(getCategoryForSlot("evening"), ["field_sales"]);
});

test("Group Scanner: getNextMarketingGroup fallback without DB returns valid category group", async () => {
  const morningGroup = await getNextMarketingGroup(null, "morning");
  assert.ok(morningGroup.name);
  assert.ok(morningGroup.category === "field_sales" || morningGroup.category === "drivers_general");

  const noonGroup = await getNextMarketingGroup(null, "noon");
  assert.ok(noonGroup.name);
  assert.equal(noonGroup.category, "business_owners");

  const eveningGroup = await getNextMarketingGroup(null, "evening");
  assert.ok(eveningGroup.name);
  assert.equal(eveningGroup.category, "field_sales");
});

test("Group Scanner: mock DB queries with 7-day cooldown", async () => {
  const scheduledGroups = new Map<string, string>();

  const mockDb = {
    exec: async () => {},
    prepare: (query: string) => {
      const handler = (boundArgs: any[] = []) => ({
        first: async () => {
          if (query.includes("COUNT(*)")) return { count: 11 };
          if (query.includes("category IN")) {
            for (const g of SEED_MARKETING_GROUPS) {
              if (boundArgs.includes(g.category) && !scheduledGroups.has(g.id)) {
                return { ...g, lastScheduledAt: null };
              }
            }
          }
          return null;
        },
        run: async () => {
          if (query.includes("UPDATE marketing_groups")) {
            scheduledGroups.set(boundArgs[0], new Date().toISOString());
          }
        },
        all: async () => ({ results: [] }),
      });

      return {
        ...handler([]),
        bind: (...args: any[]) => handler(args),
      };
    },
  };

  const nextGroup = await getNextMarketingGroup(mockDb, "morning");
  assert.ok(nextGroup.id);
  await markGroupScheduled(mockDb, nextGroup.id);
  assert.ok(scheduledGroups.has(nextGroup.id));
});

test("Group Scanner: scanAndDiscoverMarketingGroups processes candidate catalog", async () => {
  assert.ok(CANDIDATE_DISCOVERY_CATALOG.length >= 5);
  for (const c of CANDIDATE_DISCOVERY_CATALOG) {
    assert.ok(c.name.length > 5);
    assert.ok(c.url.startsWith("https://www.facebook.com/groups/"));
  }

  // Without DB returns default catalog
  const res = await scanAndDiscoverMarketingGroups(null);
  assert.equal(res.totalGroups, 11);
  assert.equal(res.addedCount, 0);
});
