-- 0056_marketing_groups.sql
-- Table for open Facebook groups in Israel across 3 categories:
-- 1. field_sales (סוכני שטח ומכירות)
-- 2. business_owners (בעלי עסקים ועצמאים)
-- 3. drivers_general (נהגים, חוזים וקהל רחב)
-- Includes last_scheduled_at to ensure at least 7 days cooldown before repeating.

CREATE TABLE IF NOT EXISTS marketing_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  group_id TEXT,
  category TEXT NOT NULL, -- 'field_sales' | 'business_owners' | 'drivers_general'
  is_open INTEGER NOT NULL DEFAULT 1,
  member_count INTEGER DEFAULT 0,
  last_scheduled_at TIMESTAMP,
  discovered_via TEXT DEFAULT 'seed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_marketing_groups_cat_sched ON marketing_groups(category, last_scheduled_at);

-- Pre-seed the initial open groups requested by Oded
INSERT OR IGNORE INTO marketing_groups (id, name, url, group_id, category, is_open, discovered_via)
VALUES
  ('grp_sales_255576', 'סוכני מכירות שטח, אנשי מכירות שטח, תועמלנים', 'https://www.facebook.com/groups/255576674453569/', '255576674453569', 'field_sales', 1, 'seed'),
  ('grp_sales_247516', 'דרושים סוכני מכירות שטח', 'https://www.facebook.com/groups/247516247894690/', '247516247894690', 'field_sales', 1, 'seed'),
  ('grp_sales_374446', 'דרושים סוכני שטח', 'https://www.facebook.com/groups/374446764142/', '374446764142', 'field_sales', 1, 'seed'),
  ('grp_sales_146704', 'דרושים אנשי מכירות', 'https://www.facebook.com/groups/1467048906930922/', '1467048906930922', 'field_sales', 1, 'seed'),
  ('grp_sales_517027', 'דרושים מכירות', 'https://www.facebook.com/groups/517027562648160/', '517027562648160', 'field_sales', 1, 'seed'),
  ('grp_sales_335611', 'דרושים אנשי מכירות ושיווק', 'https://www.facebook.com/groups/33561199570/', '33561199570', 'field_sales', 1, 'seed'),
  ('grp_biz_independant', 'בעלי עסקים בישראל', 'https://www.facebook.com/groups/independant.il/', 'independant.il', 'business_owners', 1, 'seed'),
  ('grp_biz_315110', 'עצמאים למען עצמאים - נטוורקינג ושיתופי פעולה', 'https://www.facebook.com/groups/315110781977654/', '315110781977654', 'business_owners', 1, 'seed'),
  ('grp_biz_shavit', 'קהילת עצמאים ובעלי עסקים', 'https://www.facebook.com/groups/shavit/', 'shavit', 'business_owners', 1, 'seed'),
  ('grp_biz_inuniform', 'עסק במדים – עצמאים ובעלי עסקים', 'https://www.facebook.com/groups/inuniform.co.il/', 'inuniform.co.il', 'business_owners', 1, 'seed'),
  ('grp_drv_683611', 'דרושים נהגים ומלגזנים', 'https://www.facebook.com/groups/683611103282922/', '683611103282922', 'drivers_general', 1, 'seed');
