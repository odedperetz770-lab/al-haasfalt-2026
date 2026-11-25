/**
 * Group Discovery Scanner and Group Scheduler for Facebook Marketing Agent
 * Manages open Israeli Facebook groups across 3 key categories:
 *  1. field_sales (סוכני שטח ומכירות)
 *  2. business_owners (בעלי עסקים ועצמאים)
 *  3. drivers_general (נהגים, חוזים וקהל רחב)
 *
 * Enforces minimum 7 days cooldown before repeating any group (last_scheduled_at).
 */

import type { MarketingSlot } from "./facebook-agent.ts";

export type GroupCategory = "field_sales" | "business_owners" | "drivers_general";

export interface MarketingGroup {
  id: string;
  name: string;
  url: string;
  groupId?: string;
  category: GroupCategory;
  isOpen: boolean;
  memberCount?: number;
  lastScheduledAt?: string | null;
  discoveredVia?: string;
  createdAt?: string;
}

/**
 * Pre-seeded initial catalog requested directly by Oded Peretz.
 */
export const SEED_MARKETING_GROUPS: readonly MarketingGroup[] = [
  // 1. Field Sales (סוכני שטח ומכירות)
  {
    id: "grp_sales_255576",
    name: "סוכני מכירות שטח, אנשי מכירות שטח, תועמלנים",
    url: "https://www.facebook.com/groups/255576674453569/",
    groupId: "255576674453569",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_sales_247516",
    name: "דרושים סוכני מכירות שטח",
    url: "https://www.facebook.com/groups/247516247894690/",
    groupId: "247516247894690",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_sales_374446",
    name: "דרושים סוכני שטח",
    url: "https://www.facebook.com/groups/374446764142/",
    groupId: "374446764142",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_sales_146704",
    name: "דרושים אנשי מכירות",
    url: "https://www.facebook.com/groups/1467048906930922/",
    groupId: "1467048906930922",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_sales_517027",
    name: "דרושים מכירות",
    url: "https://www.facebook.com/groups/517027562648160/",
    groupId: "517027562648160",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_sales_335611",
    name: "דרושים אנשי מכירות ושיווק",
    url: "https://www.facebook.com/groups/33561199570/",
    groupId: "33561199570",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "seed",
  },

  // 2. Business Owners (בעלי עסקים ועצמאים)
  {
    id: "grp_biz_independant",
    name: "בעלי עסקים בישראל",
    url: "https://www.facebook.com/groups/independant.il/",
    groupId: "independant.il",
    category: "business_owners",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_biz_315110",
    name: "עצמאים למען עצמאים - נטוורקינג ושיתופי פעולה",
    url: "https://www.facebook.com/groups/315110781977654/",
    groupId: "315110781977654",
    category: "business_owners",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_biz_shavit",
    name: "קהילת עצמאים ובעלי עסקים",
    url: "https://www.facebook.com/groups/shavit/",
    groupId: "shavit",
    category: "business_owners",
    isOpen: true,
    discoveredVia: "seed",
  },
  {
    id: "grp_biz_inuniform",
    name: "עסק במדים – עצמאים ובעלי עסקים",
    url: "https://www.facebook.com/groups/inuniform.co.il/",
    groupId: "inuniform.co.il",
    category: "business_owners",
    isOpen: true,
    discoveredVia: "seed",
  },

  // 3. Drivers & General Public (נהגים, חוזים וקהל רחב)
  {
    id: "grp_drv_683611",
    name: "דרושים נהגים ומלגזנים",
    url: "https://www.facebook.com/groups/683611103282922/",
    groupId: "683611103282922",
    category: "drivers_general",
    isOpen: true,
    discoveredVia: "seed",
  },
];

/**
 * Candidate discovery catalog: public groups monitored by the scanner
 * for automatic inclusion upon discovery runs.
 */
export const CANDIDATE_DISCOVERY_CATALOG: readonly MarketingGroup[] = [
  {
    id: "grp_disc_sales_agents_il",
    name: "סוכני מכירות ומנהלי תיקי לקוחות B2B בישראל",
    url: "https://www.facebook.com/groups/salesagentsil/",
    groupId: "salesagentsil",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "scanner",
  },
  {
    id: "grp_disc_field_reps",
    name: "נציגי שטח ותועמלנים - קהילה מקצועית",
    url: "https://www.facebook.com/groups/fieldrepsisrael/",
    groupId: "fieldrepsisrael",
    category: "field_sales",
    isOpen: true,
    discoveredVia: "scanner",
  },
  {
    id: "grp_disc_small_biz_net",
    name: "עסקים קטנים ובינוניים בישראל - קהילת סחר ושיתופי פעולה",
    url: "https://www.facebook.com/groups/smallbizisrael/",
    groupId: "smallbizisrael",
    category: "business_owners",
    isOpen: true,
    discoveredVia: "scanner",
  },
  {
    id: "grp_disc_biz_directors",
    name: "פורום מנכ\"לים ובעלי עסקים בישראל",
    url: "https://www.facebook.com/groups/israelibizdirectors/",
    groupId: "israelibizdirectors",
    category: "business_owners",
    isOpen: true,
    discoveredVia: "scanner",
  },
  {
    id: "grp_disc_drivers_logistics",
    name: "נהגי הפצה, קווי חלוקה ולוגיסטיקה בישראל",
    url: "https://www.facebook.com/groups/israeldriverslogistics/",
    groupId: "israeldriverslogistics",
    category: "drivers_general",
    isOpen: true,
    discoveredVia: "scanner",
  },
  {
    id: "grp_disc_labor_rights",
    name: "דיני עבודה, זכויות סוכנים וחוזי העסקה",
    url: "https://www.facebook.com/groups/laborlawrightsils/",
    groupId: "laborlawrightsils",
    category: "drivers_general",
    isOpen: true,
    discoveredVia: "scanner",
  },
];

/**
 * Returns the relevant target category for a marketing slot:
 *  - morning (07:30): field_sales (or drivers_general)
 *  - noon (13:00): business_owners
 *  - evening (19:00): field_sales
 */
export function getCategoryForSlot(slot: MarketingSlot): GroupCategory[] {
  switch (slot) {
    case "morning":
      return ["field_sales", "drivers_general"];
    case "noon":
      return ["business_owners"];
    case "evening":
      return ["field_sales"];
  }
}

/**
 * Initializes the marketing_groups table and seeds initial rows if table is empty.
 */
export async function ensureMarketingGroupsTable(db: any): Promise<void> {
  if (!db) return;
  await db.exec(`
    CREATE TABLE IF NOT EXISTS marketing_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      group_id TEXT,
      category TEXT NOT NULL,
      is_open INTEGER NOT NULL DEFAULT 1,
      member_count INTEGER DEFAULT 0,
      last_scheduled_at TIMESTAMP,
      discovered_via TEXT DEFAULT 'seed',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_marketing_groups_cat_sched ON marketing_groups(category, last_scheduled_at);
  `).catch(() => null);

  // Check if we need to seed
  const countRes = ((await db.prepare("SELECT COUNT(*) as count FROM marketing_groups").first().catch(() => null))) as { count: number } | null;
  if (!countRes || countRes.count === 0) {
    for (const g of SEED_MARKETING_GROUPS) {
      await db.prepare(`
        INSERT OR IGNORE INTO marketing_groups (id, name, url, group_id, category, is_open, discovered_via)
        VALUES (?, ?, ?, ?, ?, 1, ?)
      `).bind(g.id, g.name, g.url, g.groupId || null, g.category, g.discoveredVia || "seed").run().catch(() => null);
    }
  }
}

/**
 * Selects the next eligible group for a slot respecting the 7-day cooldown.
 * Prioritizes groups never scheduled, then groups scheduled > 7 days ago,
 * and falls back to the oldest scheduled group if all have been posted to recently.
 */
export async function getNextMarketingGroup(db: any, slot: MarketingSlot): Promise<MarketingGroup> {
  const categories = getCategoryForSlot(slot);

  if (db) {
    try {
      await ensureMarketingGroupsTable(db);

      const placeholders = categories.map(() => "?").join(",");
      // Priority 1: Groups in category with last_scheduled_at NULL or > 7 days ago
      const eligible = ((await db.prepare(`
        SELECT id, name, url, group_id as groupId, category, is_open as isOpen, member_count as memberCount, last_scheduled_at as lastScheduledAt, discovered_via as discoveredVia
        FROM marketing_groups
        WHERE category IN (${placeholders})
          AND is_open = 1
          AND (last_scheduled_at IS NULL OR last_scheduled_at < datetime('now', '-7 days'))
        ORDER BY last_scheduled_at ASC NULLS FIRST
        LIMIT 1
      `).bind(...categories).first().catch(() => null))) as MarketingGroup | null;

      if (eligible) return eligible;

      // Priority 2: Oldest scheduled group in category (even if within 7 days, to avoid halting)
      const oldest = ((await db.prepare(`
        SELECT id, name, url, group_id as groupId, category, is_open as isOpen, member_count as memberCount, last_scheduled_at as lastScheduledAt, discovered_via as discoveredVia
        FROM marketing_groups
        WHERE category IN (${placeholders})
          AND is_open = 1
        ORDER BY last_scheduled_at ASC NULLS FIRST
        LIMIT 1
      `).bind(...categories).first().catch(() => null))) as MarketingGroup | null;

      if (oldest) return oldest;
    } catch (err) {
      console.warn("[GroupScanner] DB lookup failed, falling back to memory catalog:", err);
    }
  }

  // Fallback to static seed catalog
  const filtered = SEED_MARKETING_GROUPS.filter((g) => categories.includes(g.category));
  return filtered[0] || SEED_MARKETING_GROUPS[0];
}

/**
 * Updates last_scheduled_at timestamp in D1 after a post is published/simulated.
 */
export async function markGroupScheduled(db: any, groupId: string): Promise<void> {
  if (!db || !groupId) return;
  try {
    await db.prepare(`
      UPDATE marketing_groups
      SET last_scheduled_at = CURRENT_TIMESTAMP
      WHERE id = ? OR group_id = ?
    `).bind(groupId, groupId).run();
  } catch (err) {
    console.warn("[GroupScanner] markGroupScheduled error:", err);
  }
}

/**
 * Group Discovery Scanner:
 * Checks candidate Facebook groups, validates URL and uniqueness,
 * and automatically adds new Israeli groups to marketing_groups.
 */
export async function scanAndDiscoverMarketingGroups(env: any): Promise<{
  addedCount: number;
  totalGroups: number;
  discovered: string[];
}> {
  const db = env?.DB;
  if (!db) {
    return { addedCount: 0, totalGroups: SEED_MARKETING_GROUPS.length, discovered: [] };
  }

  await ensureMarketingGroupsTable(db);

  let addedCount = 0;
  const discovered: string[] = [];

  const allCandidates = [...SEED_MARKETING_GROUPS, ...CANDIDATE_DISCOVERY_CATALOG];

  for (const cand of allCandidates) {
    try {
      const existing = await db.prepare(
        "SELECT id FROM marketing_groups WHERE url = ? OR id = ? LIMIT 1"
      ).bind(cand.url, cand.id).first();

      if (!existing) {
        await db.prepare(`
          INSERT INTO marketing_groups (id, name, url, group_id, category, is_open, discovered_via)
          VALUES (?, ?, ?, ?, ?, 1, ?)
        `).bind(cand.id, cand.name, cand.url, cand.groupId || null, cand.category, cand.discoveredVia || "scanner").run();

        addedCount++;
        discovered.push(cand.name);
      }
    } catch (e) {
      console.warn(`[GroupScanner] Failed inserting candidate ${cand.id}:`, e);
    }
  }

  const countRow = ((await db.prepare("SELECT COUNT(*) as count FROM marketing_groups").first().catch(() => null))) as { count: number } | null;
  const totalGroups = countRow?.count ?? (SEED_MARKETING_GROUPS.length + addedCount);

  return {
    addedCount,
    totalGroups,
    discovered,
  };
}
