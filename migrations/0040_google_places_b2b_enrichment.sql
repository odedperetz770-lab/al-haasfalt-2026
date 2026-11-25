-- Migration 0040: Google Places B2B Discovered Enrichment
-- Total records: 830

INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יואב גוטפריד בע"מ', 'חיפה', 'north',
  'iron_metals', '048413062', 'ההסתדרות 38, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עגם מפעלי מתכת בע"מ', 'חיפה', 'north',
  'iron_metals', '046644600', 'העמלים 30, חיפה', 'http://www.agam.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ר. בנס מתכת בע"מ', 'חיפה', 'north',
  'iron_metals', '048428528', 'השיש 67, ת.ד 10237, קרית חיים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ב.י.ע.ד שיווק ברזל בע"מ', 'חיפה', 'north',
  'iron_metals', '048413171', 'השיש 61, חיפה', 'https://www.biad.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פלדום פיינגולד מתכות - מחסן חיפה', 'חיפה', 'north',
  'iron_metals', '048720123', '28, Ha''Amelim St 22, Haifa', 'http://pfm.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אופק תעשיות מתכת. פנלים מבודדים', 'חיפה', 'north',
  'iron_metals', '048405010', 'הדגן 3, חיפה', 'https://ofek-ind.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'להט חרושת ברזל בע"מ', 'חיפה', 'north',
  'iron_metals', '048721068', 'ההסתדרות 222, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פסח נוביצקי ושות'' בע"מ', 'חיפה', 'north',
  'iron_metals', '048213188', 'דרך בר יהודה 300, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות ר.א.ע ראיד קונה כל סוגי המתכות', 'חיפה', 'north',
  'iron_metals', '0522766841', 'י.ל. פרץ 10, חיפה', 'https://www.b144.co.il/B144_sip/4A1404134470655D4C1706114073605D4D.aspx',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ח.נ מתכות ישראל בע"מ- פסולת ברזל', 'חיפה', 'north',
  'iron_metals', '0529708621', 'המסגר 41, נתניה, 4201303', 'https://www.masad.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תהילים עבודות מתכת בע"מ', 'חיפה', 'north',
  'iron_metals', '0723921493', 'הסדנה 8, קריית ביאליק, 27513', 'https://www.tmetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'חיפה', 'north',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אקהויז ראובן מחסן ברזל בע"מ', 'חיפה', 'north',
  'iron_metals', '048722152', 'התעשייה 29, קרית אתא', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חֹד אסף תעשיות בע"מ | ייצור פלדה | מוצרי מתכת לתעשייה', 'חיפה', 'north',
  'iron_metals', '0723944106', 'מתחם קריית הפלדה, עכו', 'http://www.hodmetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הגשר הטורקי סחר מתכות', 'חיפה', 'north',
  'iron_metals', '048776606', 'הנס מולר 22-34, קריית ביאליק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יואב גוטפריד בע"מ', 'קריות', 'north',
  'iron_metals', '048413062', 'ההסתדרות 38, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל מעיליא', 'קריות', 'north',
  'iron_metals', '049972810', 'איזור תעשיה, מעיליא, 25140', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פולק כלי עבודה, גינון וציוד ניקיון', 'קריות', 'north',
  'iron_metals', '048722556', 'ההסתדרות 230, חיפה, 2620221', 'http://www.polack.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חֹד אסף תעשיות בע"מ | ייצור פלדה | מוצרי מתכת לתעשייה', 'קריות', 'north',
  'iron_metals', '0723944106', 'מתחם קריית הפלדה, עכו', 'http://www.hodmetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עגם מפעלי מתכת בע"מ', 'קריות', 'north',
  'iron_metals', '046644600', 'העמלים 30, חיפה', 'http://www.agam.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גל כיפוף בע"מ', 'קריות', 'north',
  'iron_metals', '048724021', 'ההסתדרות 220, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תהילים עבודות מתכת בע"מ', 'קריות', 'north',
  'iron_metals', '0723921493', 'הסדנה 8, קריית ביאליק, 27513', 'https://www.tmetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'קריות', 'north',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ב.י.ע.ד שיווק ברזל בע"מ', 'קריות', 'north',
  'iron_metals', '048413171', 'השיש 61, חיפה', 'https://www.biad.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הגשר הטורקי סחר מתכות', 'קריות', 'north',
  'iron_metals', '048776606', 'הנס מולר 22-34, קריית ביאליק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צוריאל מתכות ואביזרים', 'קריות', 'north',
  'iron_metals', '01700552155', 'בעלי מלאכה 13, חדרה, 3850064', 'http://www.tsuryel.zop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות "ארד" בע"מ', 'קריות', 'north',
  'iron_metals', '0723304488', 'דרך קיבוץ גלויות 9, תל אביב-יפו', 'https://aradmetals.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פלדום פיינגולד מתכות - מחסן חיפה', 'קריות', 'north',
  'iron_metals', '048720123', '28, Ha''Amelim St 22, Haifa', 'http://pfm.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'קריות', 'north',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל חדרה - מחזור ומסחר במתכות', 'קריות', 'north',
  'iron_metals', '0537101708', 'כביש 4 ליד תחנת דלק פז, חדרה', 'https://www.hadera-iron.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קלאס ברז כרמיאל - יבואני אביזרי אמבט ומטבח אופנתיים', 'כרמיאל', 'north',
  'iron_metals', '049980997', 'קלאס ברז כרמיאל ב-waze, הנפח 7, כרמיאל', 'https://classberez.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל יאסין בכרי', 'כרמיאל', 'north',
  'iron_metals', '0546820778', 'בענה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ג הצפון בע"מ', 'כרמיאל', 'north',
  'iron_metals', '049986461', 'החרושת 17, כרמיאל', 'http://www.mgtools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל תעשייתי חוטבא rhs', 'כרמיאל', 'north',
  'iron_metals', '0506454800', '804, עראבה, 3081200', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אדיר-הום \ קבוצת א.י.אדיר', 'עפולה', 'north',
  'iron_metals', '046407111', 'עמק יזרעאל עפולה, עפולה, 1842223', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות פינקלשטיין', 'עפולה', 'north',
  'iron_metals', '048722547', 'א.ת אלון תבור, הזית 1, עפולה, 1811102', 'https://www.finkelstein-metals.com/en/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'עפולה', 'north',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'עפולה', 'north',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שמעון פרץ קניית מתכות ופירוק מפעלים', 'עפולה', 'north',
  'iron_metals', '0546381443', 'הקישון 3, מגדל העמק', 'http://www.shimon-peretz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביר לי מתכות בע"מ', 'עפולה', 'north',
  'iron_metals', '046733021', 'פארק תעשיות, טבריה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל הכלנית', 'עפולה', 'north',
  'iron_metals', '048500060', 'אזור תעשיה, כלנית', 'http://k-iron.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ. קאסם חברה לכיפוף ברזל ומתכת בע"מ', 'עפולה', 'north',
  'iron_metals', '0527726229', 'ישוב כפר קאסם, כפר קאסם, 48810', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל חדרה - מחזור ומסחר במתכות', 'עפולה', 'north',
  'iron_metals', '0537101708', 'כביש 4 ליד תחנת דלק פז, חדרה', 'https://www.hadera-iron.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלבו 2000 בע"מ', 'עפולה', 'north',
  'iron_metals', '046735361', 'פארק תעשיות קדמת גליל רחוב לשם טבריה, 1410801', 'https://www.mobilecard.co.il/albo2000/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ מתכות - מחסן ברזל וכיפוף', 'עפולה', 'north',
  'iron_metals', '0546966469', 'הנגר 13, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תהילים עבודות מתכת בע"מ', 'עפולה', 'north',
  'iron_metals', '0723921493', 'הסדנה 8, קריית ביאליק, 27513', 'https://www.tmetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צוריאל מתכות ואביזרים', 'עפולה', 'north',
  'iron_metals', '01700552155', 'בעלי מלאכה 13, חדרה, 3850064', 'http://www.tsuryel.zop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ח.נ מתכות ישראל בע"מ- פסולת ברזל', 'עפולה', 'north',
  'iron_metals', '0529708621', 'המסגר 41, נתניה, 4201303', 'https://www.masad.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אשנר תעשיות מתכת - רוני שלום בע"מ', 'עפולה', 'north',
  'iron_metals', '046492313', 'החרמש 8, עפולה', 'https://ashnar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'נצרת', 'north',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביר לי מתכות בע"מ', 'נצרת', 'north',
  'iron_metals', '046733021', 'פארק תעשיות, טבריה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל הכלנית', 'נצרת', 'north',
  'iron_metals', '048500060', 'אזור תעשיה, כלנית', 'http://k-iron.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'נצרת', 'north',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל נצרת בע"ם', 'נצרת', 'north',
  'iron_metals', NULL, 'P7FR+RX, ריינה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ. קאסם חברה לכיפוף ברזל ומתכת בע"מ', 'נצרת', 'north',
  'iron_metals', '0527726229', 'ישוב כפר קאסם, כפר קאסם, 48810', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ח.נ מתכות ישראל בע"מ- פסולת ברזל', 'נצרת', 'north',
  'iron_metals', '0529708621', 'המסגר 41, נתניה, 4201303', 'https://www.masad.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזל חדרה - מחזור ומסחר במתכות', 'נצרת', 'north',
  'iron_metals', '0537101708', 'כביש 4 ליד תחנת דלק פז, חדרה', 'https://www.hadera-iron.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צוריאל מתכות ואביזרים', 'נצרת', 'north',
  'iron_metals', '01700552155', 'בעלי מלאכה 13, חדרה, 3850064', 'http://www.tsuryel.zop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ז.ר תעשיות מתכת בע"מ', 'נצרת', 'north',
  'iron_metals', '046574039', 'כביש עוקף, נצרת', 'http://www.zr-steel.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ מתכות - מחסן ברזל וכיפוף', 'נצרת', 'north',
  'iron_metals', '0546966469', 'הנגר 13, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ק. שלייסנר ברזל וגזים בע"מ', 'נצרת', 'north',
  'iron_metals', '039224444', 'אימבר 1, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסני נג''ם לברזל', 'נצרת', 'north',
  'iron_metals', '046576837', 'נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'זוהיר בדיע רמאדן', 'נצרת', 'north',
  'iron_metals', '046574039', 'חלת אל דיר, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'זר תעשיות מתכת בע"מ', 'נצרת', 'north',
  'iron_metals', '046011520', 'נוף הגליל', 'http://www.zr-steel.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שמאי מחסן ברזל חולון', 'חולון', 'center',
  'iron_metals', '036828325', 'תמנע 17, חולון, 5881312', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הראל מרדכי יבוא ושיווק ברזל בע"מ', 'חולון', 'center',
  'iron_metals', '035577111', 'רחוב המרכבה 16, חולון', 'http://harelmordechai.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסגריית בר ברזל', 'חולון', 'center',
  'iron_metals', '0506865953', 'תמנע 15, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'METAL עיצובים בברזל', 'חולון', 'center',
  'iron_metals', '0524695474', 'בצלאל 2, חולון, 5882711', 'http://metalerl.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דורון יציקות מתכת בע"מ', 'חולון', 'center',
  'iron_metals', '0525208045', 'הבנאי 29, חולון, 5885707', 'http://www.doronc.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'העלי מתכות - עבודות מתכת', 'חולון', 'center',
  'iron_metals', '0522455576', 'תמנע 11, חולון, 58813', 'http://www.hm2005.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'העלי מתכות 2005 בע"מ', 'חולון', 'center',
  'iron_metals', '035587734', 'תמנע 11, חולון', 'http://www.hm2005.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרפמן תעשיות מתכת בע"מ', 'חולון', 'center',
  'iron_metals', '036880029', '5 Glosca Zecharia, ראשון לציון, 7565005', 'https://sharf-man.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אברי למפל עיצוב בברזל בע"מ', 'חולון', 'center',
  'iron_metals', '035569325', 'אזור תעשיה, הבנאי 28, חולון', 'http://avrilampl.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'חולון', 'center',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות "ארד" בע"מ', 'חולון', 'center',
  'iron_metals', '0723304488', 'דרך קיבוץ גלויות 9, תל אביב-יפו', 'https://aradmetals.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן מחסן ברזל', 'חולון', 'center',
  'iron_metals', '089460825', 'גלגל 8, רחובות', 'https://www.shcohen.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ארגמן מתכת בע"מ', 'חולון', 'center',
  'iron_metals', '035507311', 'הפלד 34, חולון', 'http://www.argaman-metal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.א.ג. חיתוך וכיפוף מפעלי מתכת בע"מ', 'חולון', 'center',
  'iron_metals', '0506909861', 'דרך השבעה 30, אזור', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צבר ברזל שיווק והספקת מתכת בע"מ', 'חולון', 'center',
  'iron_metals', '039618779', 'משה שרת 29, ראשון לציון, 7570450', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'פתח תקווה', 'center',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ק. שלייסנר ברזל וגזים בע"מ', 'פתח תקווה', 'center',
  'iron_metals', '039224444', 'אימבר 1, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסגריית אגן ברזל', 'פתח תקווה', 'center',
  'iron_metals', '037436564', 'אריה שנקר 26, פתח תקווה', 'https://aganbarzel.com/?utm_source=gmb_shani&utm_medium=site&utm_campaign=site_gmb',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'על פלגי מים - מתכות בע"מ', 'פתח תקווה', 'center',
  'iron_metals', '0534599177', 'אימבר 16, פתח תקווה', 'https://www.palgei.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסגריית מ.א עבודות מתכת - פתח תקווה', 'פתח תקווה', 'center',
  'iron_metals', '0546477165', 'סגולה, Ha-Rekhev St 12, Petah Tikva', 'https://www.facebook.com/mmeprojects/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המשווק לתעשייה ולבניין בע"מ', 'פתח תקווה', 'center',
  'iron_metals', '039306350', 'חיים גרינברג 3, פתח תקווה, 4900505', 'http://www.hameshavek2014.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המרכז הישראלי לברזים', 'ראשון לציון', 'center',
  'iron_metals', '036823480', 'פאוול פרנקל 4, ראשון לציון', 'https://www.tapro.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פקר שפי ברזל בניין-אתר ראשון לציון', 'ראשון לציון', 'center',
  'iron_metals', '039427600', 'יצחק בן צבי 47, ראשון לציון', 'http://www.shefisteel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש.ד.י ברזים וקרמיקה', 'ראשון לציון', 'center',
  'iron_metals', '0505596499', 'טוליפמן 7, ראשון לציון', 'http://www.nativeran.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צבר ברזל שיווק והספקת מתכת בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '039618779', 'משה שרת 29, ראשון לציון, 7570450', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרפמן תעשיות מתכת בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '036880029', '5 Glosca Zecharia, ראשון לציון, 7565005', 'https://sharf-man.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שמאי מחסן ברזל חולון', 'ראשון לציון', 'center',
  'iron_metals', '036828325', 'תמנע 17, חולון, 5881312', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן מחסן ברזל', 'ראשון לציון', 'center',
  'iron_metals', '089460825', 'גלגל 8, רחובות', 'https://www.shcohen.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הראל מרדכי יבוא ושיווק ברזל בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '035577111', 'רחוב המרכבה 16, חולון', 'http://harelmordechai.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קונה מתכות', 'ראשון לציון', 'center',
  'iron_metals', '0546858369', 'שדרות יוסף לישנסקי, ראשון לציון, 61999', 'https://junksbusters.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טכנובר בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '039632333', 'לזרוב 10, ראשון לציון', 'https://www.technobar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'ראשון לציון', 'center',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות שטיל - נאמן בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '039612029', 'השר חיים משה שפירא 17, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'ראשון לציון', 'center',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות "ארד" בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '0723304488', 'דרך קיבוץ גלויות 9, תל אביב-יפו', 'https://aradmetals.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ. קאסם חברה לכיפוף ברזל ומתכת בע"מ', 'ראשון לציון', 'center',
  'iron_metals', '0527726229', 'ישוב כפר קאסם, כפר קאסם, 48810', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ מתכות - מחסן ברזל וכיפוף', 'נתניה', 'center',
  'iron_metals', '0546966469', 'הנגר 13, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ח.נ מתכות ישראל בע"מ- פסולת ברזל', 'נתניה', 'center',
  'iron_metals', '0529708621', 'המסגר 41, נתניה, 4201303', 'https://www.masad.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גל כפוף מרכז (2001) בע"מ', 'נתניה', 'center',
  'iron_metals', '098338056', 'אורט 10, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אורדן תעשיות מתכת ויציקות', 'נתניה', 'center',
  'iron_metals', '098304444', 'הפלדה 11, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צינומטל בע"מ', 'נתניה', 'center',
  'iron_metals', '098822904', 'צבי שכטרמן 23-33, נתניה', 'http://www.zinometal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קויבסקי מתכות בע"מ', 'נתניה', 'center',
  'iron_metals', '098612387', 'א.ת. ישן, צבי שכטרמן 10, נתניה', 'https://www.machine.co.il/show.asp?table=users&id=15193',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'תל אביב', 'center',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות "ארד" בע"מ', 'תל אביב', 'center',
  'iron_metals', '0723304488', 'דרך קיבוץ גלויות 9, תל אביב-יפו', 'https://aradmetals.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות הירשפלד ת.א. בע"מ', 'תל אביב', 'center',
  'iron_metals', '036827262', 'דרך קיבוץ גלויות 9, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הורביץ ברזל לבנין בע"מ', 'תל אביב', 'center',
  'iron_metals', '036870827', 'לח"י 52, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרלי חומרי בניין ברזל וקרמיקה בעמ', 'תל אביב', 'center',
  'iron_metals', '036874054', 'לח"י 52, תל אביב-יפו, 6762337', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שמאי מחסן ברזל חולון', 'תל אביב', 'center',
  'iron_metals', '036828325', 'תמנע 17, חולון, 5881312', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'תל אביב', 'center',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מדפי לה גרדיה', 'תל אביב', 'center',
  'iron_metals', '035447744', 'לה גווארדיה 7, תל אביב-יפו', 'https://www.madaflg.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן מחסן ברזל', 'תל אביב', 'center',
  'iron_metals', '089460825', 'גלגל 8, רחובות', 'https://www.shcohen.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ק. שלייסנר ברזל וגזים בע"מ', 'תל אביב', 'center',
  'iron_metals', '039224444', 'אימבר 1, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דיאגונל סדנה למתכת', 'תל אביב', 'center',
  'iron_metals', '0506666787', 'בן אביגדור 20, תל אביב-יפו', 'http://www.diagonalconst.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הראל מרדכי יבוא ושיווק ברזל בע"מ', 'תל אביב', 'center',
  'iron_metals', '035577111', 'רחוב המרכבה 16, חולון', 'http://harelmordechai.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות סיני', 'תל אביב', 'center',
  'iron_metals', '036815885', 'חזק 25, תל אביב-יפו', 'https://sinaymetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ. קאסם חברה לכיפוף ברזל ומתכת בע"מ', 'תל אביב', 'center',
  'iron_metals', '0527726229', 'ישוב כפר קאסם, כפר קאסם, 48810', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אספקת מתכת - בני ברק', 'תל אביב', 'center',
  'iron_metals', '035792624', 'הירקון 26, בני ברק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כיפוף אייל בע"מ', 'אשדוד', 'south',
  'iron_metals', '088528333', 'המדע 42, אשדוד, 7752850', 'http://www.kifufeyal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבדר יבוא ושיווק פלדות | ברזל מקצועי | פרופילי ברזל, פחים מגולוונים | איסכורית עוד', 'אשדוד', 'south',
  'iron_metals', '086869200', 'המדע 3, אשדוד, 7752809', 'http://www.a-albo.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברוש מסחר בברזל (אשדוד) בע"מ', 'אשדוד', 'south',
  'iron_metals', '088525377', 'העבודה 13, אשדוד', 'https://www.broshltd.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסגריית אבניה ברזל', 'אשדוד', 'south',
  'iron_metals', '0504144567', 'הפלדה, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שאול גואטה בע"מ', 'אשדוד', 'south',
  'iron_metals', '039564305', 'העוגן 9, אשדוד', 'http://www.gueta-ltd.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג.א.א. חומרי בנין ואינסטלציה (1997) בע"מ', 'אשדוד', 'south',
  'iron_metals', '088532222', 'העבודה 47, אשדוד', 'http://www.gaa-shop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן מחסן ברזל', 'אשדוד', 'south',
  'iron_metals', '089460825', 'גלגל 8, רחובות', 'https://www.shcohen.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ. שיימן עבודות מתכת בע"מ', 'אשדוד', 'south',
  'iron_metals', '088533789', 'העמל 3, אשדוד, 7760602', 'http://www.mshaiman.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מירובן סחר מתכות אזור תעשיה עד הלום', 'אשדוד', 'south',
  'iron_metals', '0768618213', 'א.ת, Gesher Ad Halom 8, Ashdod', 'https://www.miroben.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ש. אחזקה ועבודות מתכת', 'אשדוד', 'south',
  'iron_metals', '0506698800', 'העמל 8, יבנה', 'http://www.m-sh.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרץ מתכות בע"מ', 'אשדוד', 'south',
  'iron_metals', '0505367535', 'העצמאות 34, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ח.נ מתכות ישראל בע"מ- פסולת ברזל', 'אשדוד', 'south',
  'iron_metals', '0529708621', 'המסגר 41, נתניה, 4201303', 'https://www.masad.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'אשדוד', 'south',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חי מחסני ברזל בע"מ', 'אשדוד', 'south',
  'iron_metals', '088534443', 'המדע 64, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שמאי מחסן ברזל חולון', 'אשדוד', 'south',
  'iron_metals', '036828325', 'תמנע 17, חולון, 5881312', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כיפוף ברזל דרום', 'באר שבע', 'south',
  'iron_metals', '086275431', 'הזורע 3, באר שבע', 'http://www.barzel-darom.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכת עם ש.ח. (1997) בע"מ', 'באר שבע', 'south',
  'iron_metals', '086281244', 'פנחס החוצב 30, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ש ברזל', 'באר שבע', 'south',
  'iron_metals', '0509766826', 'הבדיל 1\30, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ב.ד מתכות בע"מ', 'באר שבע', 'south',
  'iron_metals', '086647648', 'אזור תעשיה עמק שרה, שיפון 11, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דג''ורנו חומרי בניין באר שבע', 'באר שבע', 'south',
  'iron_metals', '086270382', 'שדרות דויד בן גוריון 8, באר שבע', 'http://www.dejorno.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מני מטאל מסחר ופרוייקטים בע''''מ', 'באר שבע', 'south',
  'iron_metals', '086669577', 'פנחס החוצב 1, באר שבע', 'https://meni-metal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרופיל דרום בע"מ', 'באר שבע', 'south',
  'iron_metals', '086283335', 'דרך חברון,מתחם, סולל בונה, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכת דביר פרויקטים בתעשיה בע"מ', 'באר שבע', 'south',
  'iron_metals', '086651415', 'עמיעז 5, באר שבע, 8400769', 'https://dvirmetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פיתול ברזל אשקלון בע"מ', 'אשקלון', 'south',
  'iron_metals', '086751087', 'המרכבה 29, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל מתכת מדן בע"מ', 'אשקלון', 'south',
  'iron_metals', '086750760', 'הפנינים 1, אשקלון', 'https://digital-israel.co.il/kolmatehetmedan-2/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מיקי פרץ פסולת מתכות', 'אשקלון', 'south',
  'iron_metals', '0546688100', 'שדרות התעשייה 1, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עידן מתכות א.כ. בע"מ', 'אשקלון', 'south',
  'iron_metals', '086751245', 'המרכבה 15, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ. ברזילי עבודות מתכת בע"מ', 'אשקלון', 'south',
  'iron_metals', '086750830', 'האופה 20, אשקלון', 'http://www.mbarzilay.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכות אמיל דיין בע"מ', 'אשקלון', 'south',
  'iron_metals', '086713599', 'החרש 22, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מתכת אשקלון יצור מערכות שינוע מתקדמות לתעשיה בע"מ', 'אשקלון', 'south',
  'iron_metals', '086710805', 'חוצות היוצר 11, אשקלון', 'https://ashkelon-metal.wixsite.com/israel/blank-cb3i',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אורן תומא מפעלי מתכת ומנופים בע"מ', 'ירושלים', 'jerusalem',
  'iron_metals', '026783980', 'התעשייה 14, ירושלים', 'http://www.orentoma.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן מחסן ברזל', 'ירושלים', 'jerusalem',
  'iron_metals', '089460825', 'גלגל 8, רחובות', 'https://www.shcohen.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'ירושלים', 'jerusalem',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נ. כהן מתכת בע״מ', 'ירושלים', 'jerusalem',
  'iron_metals', '025830725', 'ירושלים', 'http://ncohen.zapages.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן', 'ירושלים', 'jerusalem',
  'iron_metals', '025656555', 'התעשייה 10 א, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פוליפח בית שמש בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '029912110', 'התעשייה, בית שמש', 'http://www.polipach.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מבנה דרום - מחסן ברזל ופאנל מבודד', 'בית שמש', 'jerusalem',
  'iron_metals', '0523331000', 'שדרות יגאל אלון 13, בית שמש', 'https://panel-chik.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש כהן מחסן ברזל', 'בית שמש', 'jerusalem',
  'iron_metals', '089460825', 'גלגל 8, רחובות', 'https://www.shcohen.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגלשטיין - מחסן ברזל ובניה קלה', 'בית שמש', 'jerusalem',
  'iron_metals', '036504500', 'אלכסנדר ינאי 24, פתח תקווה', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פולירן פרופילים בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '029928899', 'א.ת. ברוש, המלאכה 4, בית שמש, 99055', 'http://www.poliran.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקיים תעשיות', 'בית שמש', 'jerusalem',
  'iron_metals', '029916136', 'א.ת. מערבי, העמל 1, בית שמש, 9905401', 'http://elkayam.co/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הראל מרדכי יבוא ושיווק ברזל בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '035577111', 'רחוב המרכבה 16, חולון', 'http://harelmordechai.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסן ברזל ובניה קלה - איינס שווק ברזל בע״מ', 'בית שמש', 'jerusalem',
  'iron_metals', '035184664', '3426, תל אביב-יפו', 'http://www.ebarzel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אורן תומא מפעלי מתכת ומנופים בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '026783980', 'התעשייה 14, ירושלים', 'http://www.orentoma.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסגריית המושב', 'בית שמש', 'jerusalem',
  'iron_metals', '0525507809', 'המייסדים 7, עזריה', 'https://dalba.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אדירם תעשיות מתכת בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '089941110', 'הארזים 66, נתיבות, 8776506', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבדר יבוא ושיווק פלדות | ברזל מקצועי | פרופילי ברזל, פחים מגולוונים | איסכורית עוד', 'בית שמש', 'jerusalem',
  'iron_metals', '086869200', 'המדע 3, אשדוד, 7752809', 'http://www.a-albo.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כיפוף ברזל דרום', 'בית שמש', 'jerusalem',
  'iron_metals', '086275431', 'הזורע 3, באר שבע', 'http://www.barzel-darom.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ. קאסם חברה לכיפוף ברזל ומתכת בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '0527726229', 'ישוב כפר קאסם, כפר קאסם, 48810', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רלצו מוצרי חוטי מתכת בע"מ', 'בית שמש', 'jerusalem',
  'iron_metals', '029913864', 'א.ת. ישן, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף המגינים', 'חיפה', 'north',
  'spare_parts_automotive', '048527164', 'שדרות המגינים 81, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ים חלקי חילוף בע"מ', 'חיפה', 'north',
  'spare_parts_automotive', '048404241', 'חלוצי התעשיה 21, חיפה', 'https://yaam.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אחים יונס חלקי חילוף לרכב בע"מ', 'חיפה', 'north',
  'spare_parts_automotive', '048553843', 'דרך יפו 129, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ד.ש. לאופר יבוא ושווק בע"מ', 'חיפה', 'north',
  'spare_parts_automotive', '048405533', 'מול קניון הסינמול, ההסתדרות 68, חיפה, 3296054', 'http://www.ds-laufer.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ל. פיילר חלפים בע"מ', 'חיפה', 'north',
  'spare_parts_automotive', '048511138', 'דרך העצמאות 118, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו חלקים לרכב', 'חיפה', 'north',
  'spare_parts_automotive', '048660270', 'הרצל 88, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברוך חלפים', 'חיפה', 'north',
  'spare_parts_automotive', '0526742077', 'המוסכים 4, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בדיר חלפים וציוד בע"מ', 'חיפה', 'north',
  'spare_parts_automotive', '048511510', 'עין דור 15, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בלילה ניסים -אביזרי רכב בע"מ חיפה', 'חיפה', 'north',
  'spare_parts_automotive', '048666644', 'קיבוץ גלויות 34, חיפה', 'http://www.balila.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף לרכב בחיפה', 'חיפה', 'north',
  'spare_parts_automotive', '048411822', 'מקלף מרדכי 30, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביזרי רכב יוני', 'חיפה', 'north',
  'spare_parts_automotive', '048538012', 'דרך יפו 137, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אחים אזוגי', 'חיפה', 'north',
  'spare_parts_automotive', '0505955564', 'חטיבת גולני 31, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מעצמת חלפים', 'חיפה', 'north',
  'spare_parts_automotive', '048414465', 'התעשייה 59, קרית אתא', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'As חלפים', 'חיפה', 'north',
  'spare_parts_automotive', '048535550', 'קרן היסוד 18, טירת כרמל, 30200', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.מ. יורופ חלפים בע"מ', 'חיפה', 'north',
  'spare_parts_automotive', '048200391', 'דרך בר יהודה 5, נשר', 'https://jetty.co.il/em/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ים חלקי חילוף בע"מ', 'קריות', 'north',
  'spare_parts_automotive', '048404241', 'חלוצי התעשיה 21, חיפה', 'https://yaam.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז חלפים סביון', 'קריות', 'north',
  'spare_parts_automotive', '048751705', 'בעלי המלאכה 7, קריית ביאליק, 2751307', 'http://www.m-savion.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אפקס חלקי חילוף לרכב', 'קריות', 'north',
  'spare_parts_automotive', '048742272', 'יוסף לוי 12, קריית ביאליק, 2751112', 'http://www.apexparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מעצמת חלפים', 'קריות', 'north',
  'spare_parts_automotive', '048414465', 'התעשייה 59, קרית אתא', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בדיר חלפים וציוד בע"מ', 'קריות', 'north',
  'spare_parts_automotive', '048511510', 'עין דור 15, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אילן כלבו לרכב', 'קריות', 'north',
  'spare_parts_automotive', '048403838', 'שדרות אח"י אילת 65, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אחים יונס חלקי חילוף לרכב בע"מ', 'קריות', 'north',
  'spare_parts_automotive', '048553843', 'דרך יפו 129, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'און גל גור צפון', 'קריות', 'north',
  'spare_parts_automotive', '048423234', 'קרן היסוד 7, קרית אתא', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף המגינים', 'קריות', 'north',
  'spare_parts_automotive', '048527164', 'שדרות המגינים 81, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ד.ש. לאופר יבוא ושווק בע"מ', 'קריות', 'north',
  'spare_parts_automotive', '048405533', 'מול קניון הסינמול, ההסתדרות 68, חיפה, 3296054', 'http://www.ds-laufer.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו חלקים לרכב', 'קריות', 'north',
  'spare_parts_automotive', '048660270', 'הרצל 88, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קאר פארט - מנוע חיפוש חלקי חילוף לרכב', 'קריות', 'north',
  'spare_parts_automotive', '0772009883', 'דרך רמתיים 88, הוד השרון, 4510001', 'https://www.car-part.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דיטיאמ פרטס בעמ', 'קריות', 'north',
  'spare_parts_automotive', '0525144401', 'קצנשטיין, חיפה', 'https://dtmparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גרר ויקטור חלקי רכב משומשים בצפון', 'קריות', 'north',
  'spare_parts_automotive', '0545299759', 'יוסף לוי 20, חיפה, 2629120', 'https://www.facebook.com/profile.php?id=100046039809708&mibextid=ZbWKwL',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלרון קאר חלפים לרכב', 'קריות', 'north',
  'spare_parts_automotive', '048722216', 'דרך עכו, קריית ביאליק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הכל לרכב', 'כרמיאל', 'north',
  'spare_parts_automotive', '049880417', 'הפסגה 20, כרמיאל', 'http://larehev.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מצברים וחלפים כרמיאל והצפון - גד חלפים', 'כרמיאל', 'north',
  'spare_parts_automotive', '049887788', 'המלאכה 41, כרמיאל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף לרכב בכרמיאל', 'כרמיאל', 'north',
  'spare_parts_automotive', '049080006', 'המלאכה 28, כרמיאל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז חלקי חילוף לרכב כרמיאל', 'כרמיאל', 'north',
  'spare_parts_automotive', '049986939', 'החרושת 11, כרמיאל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוסך אלמוג כרמיאל', 'כרמיאל', 'north',
  'spare_parts_automotive', '0537241202', 'הכבאי 6, כרמיאל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאור פרטס חלקי חילוף אביזרים והתקנות לרכב', 'עפולה', 'north',
  'spare_parts_automotive', '046403571', 'המלאכה 8, עפולה', 'https://maorparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עפולה מרכז החלפים', 'עפולה', 'north',
  'spare_parts_automotive', '048403050', 'המגל 13, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג. שיווק', 'עפולה', 'north',
  'spare_parts_automotive', '0524668455', 'המגל 9, עפולה', 'https://www.facebook.com/%D7%92-%D7%A9%D7%99%D7%95%D7%95%D7%A7-%D7%95%D7%90%D7%97%D7%96%D7%A7%D7%95%D7%AA-842389462555436/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרונטק עפולה', 'עפולה', 'north',
  'spare_parts_automotive', '097931793', 'המלאכה 5, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו חלף', 'עפולה', 'north',
  'spare_parts_automotive', '046405329', 'קהילת ציון 10, עפולה', 'http://www.oto-helef.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'G-Road', 'עפולה', 'north',
  'spare_parts_automotive', '0526989111', 'המלאכה 8, עפולה', 'https://www.facebook.com/G.road.4x4/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוסך בן משה עובדיה ובניו בע״מ', 'עפולה', 'north',
  'spare_parts_automotive', '046527834', 'קהילת ציון 26, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרונט בכיכר', 'עפולה', 'north',
  'spare_parts_automotive', '0535322221', 'המלאכה 2, עפולה', 'http://www.fronbakikar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוטוליין - Motoline', 'עפולה', 'north',
  'spare_parts_automotive', '046228777', 'הפרסה 3, עפולה', 'https://www.motoline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לוסיא גלס', 'עפולה', 'north',
  'spare_parts_automotive', '046528911', 'המגל 12, עפולה', 'http://www.lucia-glass.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מורד חלקי חילוף - סניף עפולה', 'עפולה', 'north',
  'spare_parts_automotive', '046990008', 'קהילת ציון 24, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז שירות רעים עפולה | מורשה לרכבי מאזדה ופורד', 'עפולה', 'north',
  'spare_parts_automotive', '046593889', 'יהושע חנקין 17, עפולה', 'https://reimafula.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ו.ע.מ. משארקה - חלקי חילוף ואביזרים בע"מ', 'עפולה', 'north',
  'spare_parts_automotive', '046591583', 'קהלת ציון 19, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מכון הצפון - עפולה', 'עפולה', 'north',
  'spare_parts_automotive', '0507441969', 'חרוד 3, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שירות רם', 'עפולה', 'north',
  'spare_parts_automotive', '049531444', 'הולנד 16, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז החלפים אכסאל', 'נצרת', 'north',
  'spare_parts_automotive', '0507700739', 'רח'' ראשי, אכסאל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בולוס נצרת חלפים וציוד', 'נצרת', 'north',
  'spare_parts_automotive', '046468282', 'תופיק זיאד 36, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נסים ראשד חלקי חילוף', 'נצרת', 'north',
  'spare_parts_automotive', '046579461', 'רח'' 16031, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ס. (אבדולהאדי) חלקי חילוף בע"מ', 'נצרת', 'north',
  'spare_parts_automotive', '046568102', 'המוסכים,צומת המחצבה, נצרת', 'https://www.toyota-as.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עבד אלחלים חלקי חילוף', 'נצרת', 'north',
  'spare_parts_automotive', '046561536', 'דרך חיפה 7, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קאר פארטס חלקי חילוף ואביזרים לרכב מוסך, רדיאטטורים, שכר רכב, מצברים', 'נצרת', 'north',
  'spare_parts_automotive', '046415515', 'היצירה 88, נוף הגליל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף זרזיר', 'נצרת', 'north',
  'spare_parts_automotive', '0549111168', 'זרזיר', 'https://www.d.co.il/80183129/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף כל חלק', 'נצרת', 'north',
  'spare_parts_automotive', '0577775808', 'אזו"הת נצרת מחצבה 3, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאור פרטס חלקי חילוף אביזרים והתקנות לרכב', 'נצרת', 'north',
  'spare_parts_automotive', '046403571', 'המלאכה 8, עפולה', 'https://maorparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מועין מוסך וחלקי חילוף', 'נצרת', 'north',
  'spare_parts_automotive', '0529709289', 'ריינה', 'http://www.musach-mazda.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביזרי רכב בסאם סעידי', 'נצרת', 'north',
  'spare_parts_automotive', '0522488022', '1001 1, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לוקמאן', 'נצרת', 'north',
  'spare_parts_automotive', '0507401375', '4046 12, נצרת', 'https://cartisdigitali.com/acpnazrat/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף אלנור', 'נצרת', 'north',
  'spare_parts_automotive', '0542339227', 'נצרת נצרת אזור תעשיה, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף אבו יאסר כפר כנא', 'נצרת', 'north',
  'spare_parts_automotive', '0526522775', 'כביש רש"י, כפר כנא, 16930', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז שירות וחלקי חילוף האלוף', 'נצרת', 'north',
  'spare_parts_automotive', '0524450064', 'Unnamed Road, Nazareth', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נועם אלימלך חלפים לרכב', 'חולון', 'center',
  'spare_parts_automotive', '0537772227', 'שבזי 3, חולון, 5830111', 'http://www.abcar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גנים שרותי רכב פנסים ומראות', 'חולון', 'center',
  'spare_parts_automotive', '035757570', 'האורגים 7, חולון', 'http://www.ganemprats.art/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ליאם חלפים לרכב', 'חולון', 'center',
  'spare_parts_automotive', '0502600332', 'הפלד 30, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטוסטור', 'חולון', 'center',
  'spare_parts_automotive', '035503433', 'בצלאל 6, חולון', 'http://www.autostore.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו מודיעין חולון בע"מ', 'חולון', 'center',
  'spare_parts_automotive', '035599554', 'הפלד 46, חולון', 'http://www.auto-modein.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלפים4u', 'חולון', 'center',
  'spare_parts_automotive', '036330033', 'הבנאי 28, חולון', 'http://www.halafim4u.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ק סוכנויות רכב', 'חולון', 'center',
  'spare_parts_automotive', '0512626017', 'רחוב המרכבה 36, חולון, 5885935', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'משומר עולם הרכב בע"מ', 'חולון', 'center',
  'spare_parts_automotive', '0509333430', 'בר כוכבא 14, חולון, 5882704', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף לרכב תן גז', 'חולון', 'center',
  'spare_parts_automotive', '036334499', 'פליקס זנדמן 10, חולון', 'http://ten-gas.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ויצמן סחר חלפים', 'חולון', 'center',
  'spare_parts_automotive', '035508475', 'דרך השבעה 6, אזור', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו365 | Auto365 - אביזרים וחלקי חילוף לרכב מהיבואן', 'חולון', 'center',
  'spare_parts_automotive', '039407110', 'נפתלי פלטין, ראשון לציון', 'http://www.auto365.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ל סופרב אביזרים בע"מ', 'חולון', 'center',
  'spare_parts_automotive', '039600500', 'הסדנא 4, חולון, 5881513', 'https://www.superbltd.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פאר הרכב', 'חולון', 'center',
  'spare_parts_automotive', '035597102', 'הפלד 6, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'איציק הללה חלקי חילוף לרכב בבת ים - מוסך נייד - מצבר עד הבית - חשמלאי רכב', 'חולון', 'center',
  'spare_parts_automotive', '035544501', 'אהוד קינמון 29, בת ים', 'https://www.motorstore.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תמיר משה ח.מ.א.פ בע"מ', 'חולון', 'center',
  'spare_parts_automotive', '035563267', 'א.ת, הבנאי 19, חולון', 'http://www.hmap.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שחמון חלפים לרכב', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039300638', 'מבצע קדש 21, פתח תקווה', 'https://wa.me/972508448886',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'משה חלפים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039130997', 'האלוף דוד מרכוס 28, פתח תקווה', 'http://www.mosheparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שקד חלפים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039344448', 'הירקונים 37, פתח תקווה', 'http://www.shakedparts.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גומי השרון חלקי חילוף לרכב', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039301579', 'בר כוכבא 35, פתח תקווה', 'https://goomi.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דור חלפים בע"מ', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039234933', 'אריה שנקר 13, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'י.ב כפיר', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039238868', 'אמיל זולא 24, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סטאר חלפים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039133390', 'יהושע שטמפפר 35, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פ"ת חלפים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '0506886645', 'בר כוכבא 70, פתח תקווה', 'https://www.d.co.il/1150630/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יוניפרטס חלקים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039302356', 'בן ציון גליס 17, פתח תקווה', 'http://www.juniparts.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אורי גל חלפים בע"מ', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039301064', 'בר כוכבא 39, פתח תקווה', 'https://www.urigal.co.il/category/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שולי אביזרים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '0525550737', 'בן ציון גליס 65, פתח תקווה, 49513', 'https://shuli.org.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלפי הקריה פאי בע"מ', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039212255', 'אריה שנקר 11, פתח תקווה', 'https://wa.me/97239212255',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלפי המכבים', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039044510', 'בר כוכבא 74, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו סופלאי', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039317205', 'בר כוכבא 41, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מכוניות אורדן', 'פתח תקווה', 'center',
  'spare_parts_automotive', '039761800', 'עמל 64, פתח תקווה, 50293', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרותי רכב פנסים ומראות', 'ראשון לציון', 'center',
  'spare_parts_automotive', '0546251605', 'משה בקר 31, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו365 | Auto365 - אביזרים וחלקי חילוף לרכב מהיבואן', 'ראשון לציון', 'center',
  'spare_parts_automotive', '039407110', 'נפתלי פלטין, ראשון לציון', 'http://www.auto365.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלוף החלפים לרכב בע"מ', 'ראשון לציון', 'center',
  'spare_parts_automotive', '039669540', 'יעקב פריימן 20, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המאגר מרכז לחלפי רכב בע"מ', 'ראשון לציון', 'center',
  'spare_parts_automotive', '039487211', 'א.ת ישן פלוטיצקי 1 מתחם OTO, ראשון לציון', 'http://www.maagar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גנים שרותי רכב פנסים ומראות', 'ראשון לציון', 'center',
  'spare_parts_automotive', '035757570', 'האורגים 7, חולון', 'http://www.ganemprats.art/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'StereoTips - סטריאוטיפס מערכות סטריאו, שכפול מפתחות לרכב, ציפויים, אביזרים וחשמל לרכב', 'ראשון לציון', 'center',
  'spare_parts_automotive', '037576444', 'אצ"ל 29, ראשון לציון', 'https://stereotips.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף לרכב', 'ראשון לציון', 'center',
  'spare_parts_automotive', '039607714', 'בנימין שמוטקין 4, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המדייק ראשון לציון בע"מ', 'ראשון לציון', 'center',
  'spare_parts_automotive', '039504098', 'בנימין שמוטקין 35, ראשון לציון', 'https://wa.me/message/KKMGJTWBXS3VE1',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פומה חלפים מראות ופנסים', 'ראשון לציון', 'center',
  'spare_parts_automotive', '035796966', 'הכשרת היישוב 7, ראשון לציון', 'https://pumaparts.co.il/%D7%9E%D7%A8%D7%90%D7%95%D7%AA-%D7%9C%D7%A8%D7%9B%D7%91-%D7%A4%D7%95%D7%9E%D7%94-%D7%97%D7%9C%D7%A4%D7%99%D7%9D/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א. רונגד בע"מ', 'ראשון לציון', 'center',
  'spare_parts_automotive', '0722657846', 'יצחק בן צבי 36, ראשון לציון, 75633', 'http://www.rongad.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'האחים מוניס', 'ראשון לציון', 'center',
  'spare_parts_automotive', '035627167', 'גינצבורג 6, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נועם אלימלך חלפים לרכב', 'ראשון לציון', 'center',
  'spare_parts_automotive', '0537772227', 'שבזי 3, חולון, 5830111', 'http://www.abcar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ינוביץ ג׳יפ', 'ראשון לציון', 'center',
  'spare_parts_automotive', '035377738', 'אברהם בומה שביט 1, ראשון לציון', 'http://www.jeepland.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש.י. ארגמן חלפים בע"מ', 'ראשון לציון', 'center',
  'spare_parts_automotive', '039509910', 'משה בקר 32, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רד ליין', 'ראשון לציון', 'center',
  'spare_parts_automotive', '0522564280', 'שלום שבזי 5, ראשון לציון', 'http://www.redline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הכל לרכב', 'נתניה', 'center',
  'spare_parts_automotive', '0774423294', 'דוד פנקס 45, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ע.מ. חלפים בע"מ', 'נתניה', 'center',
  'spare_parts_automotive', '098603603', 'דוד פנקס 10, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מיקי חלפים לרכב בע"מ', 'נתניה', 'center',
  'spare_parts_automotive', '0773232664', 'דוד פנקס 41, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ס.ב.נ.ת חלקי חילוף', 'נתניה', 'center',
  'spare_parts_automotive', '098841182', 'א.ת ישן, דוד פנקס 14, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז הפנסים והמראות (יוסי חלפים)', 'נתניה', 'center',
  'spare_parts_automotive', '098823953', 'דוד פנקס 31, נתניה, 4237731', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חיים מצברים', 'נתניה', 'center',
  'spare_parts_automotive', '098995344', 'דוד פנקס 18, נתניה', 'https://www.facebook.com/haimtav/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יוסף חדד ובניו בע"מ', 'נתניה', 'center',
  'spare_parts_automotive', '098828328', 'דוד פנקס 13, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלמנוע-יבוא ושיווק חלקי חילוף בע"מ', 'נתניה', 'center',
  'spare_parts_automotive', '098828111', 'דוד פנקס 27, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יוסי חלפים הכל לרכב - חלקי חילוף לרכב בנתניה', 'נתניה', 'center',
  'spare_parts_automotive', '0547200871', 'דוד פנקס 32, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'איב חלפים', 'נתניה', 'center',
  'spare_parts_automotive', '099544294', 'צבי שכטרמן 26, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סטפן מצברים', 'נתניה', 'center',
  'spare_parts_automotive', '0505817212', 'שמורת נחל שניר, נתניה', 'https://lp.vp4.me/fc9t',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שטוף אוטו', 'נתניה', 'center',
  'spare_parts_automotive', '0737277531', 'המסגר 14, נתניה', 'https://israelbusinessguide.com/catalog/netaniya/car_wash__/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בנק החלפים נתניה', 'נתניה', 'center',
  'spare_parts_automotive', '0524248684', 'המסגר 8, נתניה, 4237714', 'https://www.bpart.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הניצוץ', 'נתניה', 'center',
  'spare_parts_automotive', '098625827', 'המסגר 7, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יוסי מצברים', 'נתניה', 'center',
  'spare_parts_automotive', '0522727631', 'דוד פנקס, נתניה', 'http://www.meruba.co.il/yossimatzber',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יגאל חלפים איכותיים לרכב ,תל אביב', 'תל אביב', 'center',
  'spare_parts_automotive', '0523598021', 'יצחק שדה 27, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צנטרל חלקי חילוף חדשים לרכב', 'תל אביב', 'center',
  'spare_parts_automotive', '035616222', 'יצחק שדה 21, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג''אן יבוא ושיווק חלפים לרכב בע"מ', 'תל אביב', 'center',
  'spare_parts_automotive', '036363111', 'המסגר 10, תל אביב-יפו, 6777659', 'http://www.jan.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מור חלפים', 'תל אביב', 'center',
  'spare_parts_automotive', '036420530', 'יצחק שדה 31, תל אביב-יפו', 'https://www.d.co.il/80182792/31230/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו ניסים', 'תל אביב', 'center',
  'spare_parts_automotive', '036825854', 'דרך שלמה 15, תל אביב-יפו', 'https://www.d.co.il/6276380/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו מור י.מ. בע"מ', 'תל אביב', 'center',
  'spare_parts_automotive', '035701731', 'הירקון 8, בני ברק', 'https://automor.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביב חלפים', 'תל אביב', 'center',
  'spare_parts_automotive', '036883137', 'דרך קיבוץ גלויות 87, תל אביב-יפו', 'http://www.aviv-parts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אורגינל חלפים', 'תל אביב', 'center',
  'spare_parts_automotive', '0526273544', 'בית אלפא 4, תל אביב-יפו', 'http://orginalparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Totalos - טוטלוס', 'תל אביב', 'center',
  'spare_parts_automotive', '036880063', 'דרך ההגנה 3, תל אביב-יפו', 'https://totalos.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דנון ובניו חלקי חילוף בע"מ', 'תל אביב', 'center',
  'spare_parts_automotive', '035614658', 'טברסקי 2, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרוחזאד', 'תל אביב', 'center',
  'spare_parts_automotive', '035622602', 'יצחק שדה 23, תל אביב-יפו', 'https://www.d.co.il/11146440/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו מודיעין סניף הירקון', 'תל אביב', 'center',
  'spare_parts_automotive', '035794411', 'הירקון 8, בני ברק', 'http://www.auto-modein.co.il/~%D7%A1%D7%A0%D7%99%D7%A4%D7%99%D7%9D',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נועם אלימלך חלפים לרכב', 'תל אביב', 'center',
  'spare_parts_automotive', '0537772227', 'שבזי 3, חולון, 5830111', 'http://www.abcar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ליאל-קור', 'תל אביב', 'center',
  'spare_parts_automotive', '0537313100', 'בית אלפא 7, תל אביב-יפו', 'http://www.liel-kor.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קוריאה פאלקון בע"מ', 'תל אביב', 'center',
  'spare_parts_automotive', '037162540', 'תושיה 19, תל אביב-יפו', 'https://koreafalcon.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בית הפנס', 'אשדוד', 'south',
  'spare_parts_automotive', '088660560', 'העבודה 61, אשדוד, 77600', 'https://saban-battery.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ס.ע חלפים אשדוד בע"מ', 'אשדוד', 'south',
  'spare_parts_automotive', '088527233', 'העבודה 65, אשדוד', 'https://www.d.co.il/70404880/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו לרכב (1987) בע"מ', 'אשדוד', 'south',
  'spare_parts_automotive', '088560111', 'העבודה 52, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטודיפו אשדוד - מתחם סטאר סנטר', 'אשדוד', 'south',
  'spare_parts_automotive', '088567151', 'מתחם סטאר סנטר אשדוד ים, אשדוד', 'https://sales.autodepot.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטוקלאס אשדוד / פויינטר', 'אשדוד', 'south',
  'spare_parts_automotive', '088531001', 'האורגים 4, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו הייטק', 'אשדוד', 'south',
  'spare_parts_automotive', '086528787', 'העבודה 16, אשדוד', 'https://autohitech.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רדיו סטיישן - מערכות ואבזור לרכב', 'אשדוד', 'south',
  'spare_parts_automotive', '088568363', 'העבודה 16, אשדוד', 'https://api.whatsapp.com/send/?phone=972526122161',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בי.אמ.גרופ', 'אשדוד', 'south',
  'spare_parts_automotive', '088530003', 'העמל 36, אשדוד, 77606', 'http://bmgroup.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מכניקאר - פחחות וצבע, כיוון פרונט, מכונאות רכב, מוסך, כיול רדאר - מכאניקר', 'אשדוד', 'south',
  'spare_parts_automotive', '0504455331', 'העבודה 46, אשדוד, 7760027', 'http://goodtire.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Menashko Tyers Ashdod■□ צמיגי מנשקו אשדוד', 'אשדוד', 'south',
  'spare_parts_automotive', '0535531111', 'הנחושת 2, אשדוד', 'https://www.facebook.com/Menashko.Tires',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרון חלקי חילוף לרכב', 'אשדוד', 'south',
  'spare_parts_automotive', '088585744', 'העבודה 38, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז הרכב אשדוד', 'אשדוד', 'south',
  'spare_parts_automotive', '0533244102', 'תחנת דלק מנטה, שדרות בני ברית, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טל מערכות', 'אשדוד', 'south',
  'spare_parts_automotive', '0526662012', 'א.ת. כבדה, בעלי המלאכה 15, אשדוד', 'https://www.tal-nigrar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סובארו אולימפיה אשדוד', 'אשדוד', 'south',
  'spare_parts_automotive', '088533244', 'העמל 49, אשדוד, 7760643', 'http://subaru-ashdod.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צמיגי אחים ברנס אשדוד בע"מ', 'אשדוד', 'south',
  'spare_parts_automotive', '088560480', 'האופים 6, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דוד לוי חלקי חילוף ואביזרים לרכב בע"מ', 'באר שבע', 'south',
  'spare_parts_automotive', '086275532', 'דרך חברון 40/6 "קרית עתידים" (ליד תחנת הקמח), באר שבע', 'https://www.facebook.com/DavidLeviBeerSheva',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'איציק כדורי חלפים ושרותי רכב בע"מ', 'באר שבע', 'south',
  'spare_parts_automotive', '086275635', 'דרך חברון 15, באר שבע', 'https://israelbusinessguide.com/catalog/beer_sheva/itzik_kaduri_______/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ר.ק. חלפי באר שבע', 'באר שבע', 'south',
  'spare_parts_automotive', '086281556', 'דרך חברון 6, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בכר חלפים לרכב - חלקי חילוף לרכב', 'באר שבע', 'south',
  'spare_parts_automotive', '086236969', 'הפחח 11, באר שבע', 'https://topazparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'וילי סטריאו - טכנולוגיות חדשניות לרכב בבאר שבע והדרום', 'באר שבע', 'south',
  'spare_parts_automotive', '089999018', 'פנחס החוצב 1, באר שבע', 'http://www.vili.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף לרכב בבאר שבע', 'באר שבע', 'south',
  'spare_parts_automotive', '086230089', 'המנוף 31, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גלרון אלקטרוניקה', 'באר שבע', 'south',
  'spare_parts_automotive', '086230414', 'אליהו נאוי 38, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו אאוטלט', 'באר שבע', 'south',
  'spare_parts_automotive', '01800212626', 'הגנן 5, באר שבע', 'https://www.facebook.com/profile.php?id=100034431830753',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רדיו סגל - רדיו ישראל', 'באר שבע', 'south',
  'spare_parts_automotive', '0507692445', 'דרך חברון 12, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז החלפים אלעוברה למשאיות וציוד כבד בע"מ', 'באר שבע', 'south',
  'spare_parts_automotive', '0549855921', 'הבדיל 43, באר שבע, 8413301', 'http://halafimcenter.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלפי השוק בע"מ', 'באר שבע', 'south',
  'spare_parts_automotive', '0723127468', 'השווקים 15, באר שבע', 'https://www.d.co.il/80077749/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אילן קארגלס באר שבע', 'באר שבע', 'south',
  'spare_parts_automotive', '086277994', 'המסגר 8, באר שבע', 'http://www.ilanglass.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז החלפים אל - הר בע"מ', 'באר שבע', 'south',
  'spare_parts_automotive', '086274528', 'דרך חברון 11, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מורד חלקי חילוף - סניף באר שבע', 'באר שבע', 'south',
  'spare_parts_automotive', '088641177', 'הפלס 16, באר שבע', 'https://www.muradltd.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'י.מ.האתגר בנגב מוסכים בע"מ', 'באר שבע', 'south',
  'spare_parts_automotive', '086278248', 'הנפח 1, באר שבע', 'https://www.toyota-haetgar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אור מצברים- - זמינות באשקלון מיידי בלי סיפורים', 'אשקלון', 'south',
  'spare_parts_automotive', '0528889946', 'דוד רמז 13, אשקלון', 'https://www.ormatzberim.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טי גי חלפים בע"מ', 'אשקלון', 'south',
  'spare_parts_automotive', '089109105', 'האומן 2, אשקלון, 7828902', 'http://www.tg-parts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דרך החלף בע"מ', 'אשקלון', 'south',
  'spare_parts_automotive', '086752444', 'א.ת. צפוני, הייצול 11, אשקלון, 7863509', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.מ חלפים למשאיות ורכבים', 'אשקלון', 'south',
  'spare_parts_automotive', '086163700', 'שדרות התעשייה 16, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'TopParts', 'אשקלון', 'south',
  'spare_parts_automotive', '0585599889', 'יריחו 3, אשקלון, 7859503', 'https://topparts.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו פאן', 'אשקלון', 'south',
  'spare_parts_automotive', '0537620208', 'שדרות התעשייה 8, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חלקי חילוף לרכב באשקלון', 'אשקלון', 'south',
  'spare_parts_automotive', '0502226836', 'צה"ל 29, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שוסטר חלפים בע"מ', 'אשקלון', 'south',
  'spare_parts_automotive', '086752104', 'המסגר 1, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אסי חלקי חילוף', 'אשקלון', 'south',
  'spare_parts_automotive', '086141610', 'הייצול 1, אשקלון, 7863501', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יגאל חלפים בע"מ', 'אשקלון', 'south',
  'spare_parts_automotive', '086758686', 'שדרות התעשייה 10, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יעד חלפים', 'אשקלון', 'south',
  'spare_parts_automotive', '0536671100', 'היצול 11, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צמיגי מנשקו אשקלון', 'אשקלון', 'south',
  'spare_parts_automotive', '086750229', 'המרכבה 2, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נס סאונד', 'אשקלון', 'south',
  'spare_parts_automotive', '0506534336', 'בר כוכבא 19, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רוניברסל – מערכות, ווי גרירה ואביזרים לרכב', 'אשקלון', 'south',
  'spare_parts_automotive', '086751383', 'רוניברסל בוויז, צה"ל 40, אשקלון, 7859822', 'https://www.roniversal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'היפר חלף ירושלים', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026783296', 'הרכב 15, ירושלים', 'http://hipe-helef.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אהרון זקן חלפים', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026782123', 'חרשי ברזל 1, ירושלים', 'https://www.d.co.il/704740/28050/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאיר וציון חלפים לרכב', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026783754', 'בעלי המלאכה 2, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ירוחם יחזקאל חלקי חילוף בע"מ', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026795388', 'בעלי המלאכה 7, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רינאווי חלקי חילוף', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026729671', 'שביל האריה 8, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רקורד פרטס', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '025374747', 'בית הדפוס 6, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רדיו צליל', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026513777', 'דרך יוֹסֵף וַיְץ 1, ירושלים', 'https://rzp.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הום קאר', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026543333', 'בית לחם 120, ירושלים', 'http://homecar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שי עוגן בלרס בע"מ', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '025389550', 'יפו 128, ירושלים', 'http://shayogen.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבי אביזרי רכב בע"מ', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026733306', 'בית לחם 120, ירושלים', 'https://www.d.co.il/9848230/27930/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ינאי חלפים לרכב', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '0538231055', 'האופה 4, ירושלים', 'https://sites.google.com/view/adamhalafim/%D7%91%D7%99%D7%AA',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטודיפו - ירושלים - האומן - 1', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026780205', 'א.ת. תלפיות, האומן 17, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סקלה אביזרי רכב בע״מ', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026793011', 'חרשי ברזל 6, ירושלים', 'http://www.scala.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג''קי י.מ. חלפים לרכב בע"מ', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026787896', 'בעלי המלאכה 2, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חשמלית, מצברי שנפ - סניף ירושלים', 'ירושלים', 'jerusalem',
  'spare_parts_automotive', '026783447', 'הסדנא 7, ירושלים', 'http://www.schnapp.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקצועני החלפים בית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0526866989', 'שדרות יגאל אלון 16, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המדביק מרכז לשירותי רכב בית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '029913754', 'הבנאי 1, בית שמש', 'https://www.galgalim.co.il/%D7%90%D7%99%D7%A0%D7%93%D7%A7%D7%A1/%D7%94%D7%9E%D7%93%D7%91%D7%99%D7%A7_%D7%91%D7%99%D7%AA_%D7%A9%D7%9E%D7%A9',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הכל לרכב', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0533111551', 'המסגר 18, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביזרי רכב CAR RBS - מולטידיה שמנים מיזוג אוויר לרכב', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '026483888', 'נחל לכיש 1, בית שמש, 9909301', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קבוצת שלמה נאור בע"מ', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '025335070', 'רחוב גרניט 21 איזור תעשייה, הר טוב, בית שמש', 'https://www.shlomo-naor.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טליה סיסטמס', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0747033817', 'החרש 9, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המדייק בית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0506962543', 'הצבע 9, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פנצ''רית יוסי בע"מ', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '029913354', 'אזור תעשיה צפוני, בית שמש', 'https://www.d.co.il/28195970/42570/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו דיפו בית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '029400930', 'שדרות יגאל אלון 1, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוסך הצומת בית שמש | מוסך בבית שמש | מוסכים בבית שמש | טיפול לרכב בבית שמש | בדיקת רכב לפני קניה בבית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0554527347', 'שדרות יגאל אלון 24, בית שמש', 'http://www.garrage-hazomet.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טוני אביזרים לרכב', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0505346695', 'ביאליק 50, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אוטו טסט בע"מ בית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '029913572', 'פארק תעשיות שורק 13, בית שמש, 99062', 'http://www.autotest.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז הציפויים בית שמש | אביזרי רכב בבית שמש | ציפוי חלונות לרכב בבית שמש | חלונות כהים לרכב בבית שמש | אביזרים לרכב בבית שמש', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '0554599722', 'שדרות יגאל אלון 22, בית שמש', 'https://www.coatings-center.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.עופר חלפים', 'בית שמש', 'jerusalem',
  'spare_parts_automotive', '029993844', 'המסגר 6, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ס. קו אספקת מכונות בע"מ', 'חיפה', 'north',
  'industrial_machines', '048417182', '26292, Sderot Hahistadrut 190, Haifa', 'http://www.masco.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קדמה מעבדת תיקונים למכ'' קפה בע"מ', 'חיפה', 'north',
  'industrial_machines', '0732674790', 'בונה אליעזר 5, חיפה, 3223703', 'https://www.coffee-ace.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'VLV- הנדסה ופיתוח לתעשייה', 'קריות', 'north',
  'industrial_machines', '049811221', 'החרוב 1, פארק התעשייה בר-לב', 'http://vlv.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מפעל סלטים שטראוס', 'כרמיאל', 'north',
  'industrial_machines', '0527988612', 'כרמיאל', 'https://www.strauss-group.co.il/visitor/%D7%9E%D7%A8%D7%9B%D7%96-%D7%9E%D7%91%D7%A7%D7%A8%D7%99%D7%9D-%D7%90%D7%97%D7%9C%D7%94',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנגוס דבאח חנות המפעל', 'כרמיאל', 'north',
  'industrial_machines', '046130000', 'המגל 16, כרמיאל', 'http://www.angus.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יעקב רווח עבודות מתכת מתוחכמות', 'עפולה', 'north',
  'industrial_machines', '0523064324', 'צבי פנקס 39, עפולה', 'http://www.yrm.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רמי הנדסת מכונות', 'נצרת', 'north',
  'industrial_machines', '0526010730', 'סלזיאן 1, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Miska - מיסקה מכונות מזון', 'נצרת', 'north',
  'industrial_machines', '046080158', '125, Safuriya 79, Nazareth', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קבוצת ניסקו ארדן שנאים', 'נצרת', 'north',
  'industrial_machines', '046328888', 'הסדנא 10 ת.ד. 540 א.ת. ציפורית, נוף הגליל, 1789024', 'http://www.ardantrafo.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תע"ש - מפעל יצחק', 'נצרת', 'north',
  'industrial_machines', '0534915001', 'Unnamed Road, Nof HaGalil', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אזור תעשייה ציפורית', 'נצרת', 'north',
  'industrial_machines', '0537685293', 'נוף הגליל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'AG steels Ltd - ע.ג. פלדות בע"מ', 'נצרת', 'north',
  'industrial_machines', '0524053076', 'החרושת 4, נוף הגליל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'במ הנדסת מכונות ,פנאומטיקה', 'חולון', 'center',
  'industrial_machines', '0502191066', 'הלהב 2, חולון', 'http://www.bm-pn.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבשלום כהן מכונות וכלים בע"מ -ירמיהו כהן מפעלי מתכת', 'חולון', 'center',
  'industrial_machines', '0544958575', 'הלהב 15-17 בנין טכנו פארק -קומה 2 אולם C28, חולון, 5885816', 'https://actools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שירות מרום חברת השירות הרשמית למוצרי חשמל', 'חולון', 'center',
  'industrial_machines', '0747222621', 'הצורף 3, חולון', 'https://marom-serv.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקטרו כהן חולון', 'חולון', 'center',
  'industrial_machines', '035503363', 'קרן היסוד 1, חולון, 5848930', 'http://www.electrocohen.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ.ש.ר אספקה טכנית בע"מ', 'חולון', 'center',
  'industrial_machines', '036532727', 'הבנאי 29, חולון', 'https://www.mmsr.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג''ויד טכנולוגיה', 'חולון', 'center',
  'industrial_machines', '0502289218', 'הבנאי 40 ביתן 38 (קומה א), חולון, 5885611', 'http://www.j-t.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סמארטליין רובוטיקס (לשעבר ב.פ פתרונות טכנולוגיים)', 'חולון', 'center',
  'industrial_machines', '036818892', 'הנגר 12, חולון', 'https://www.smartliner.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבי מכונות', 'חולון', 'center',
  'industrial_machines', '0549779977', 'המשביר 11, חולון', 'http://avi-m.com/contact/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מפזרי יעד', 'חולון', 'center',
  'industrial_machines', '035568621', 'הסתת 17, חולון', 'https://yaadmfz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בני מייזל מכונות בע"מ', 'חולון', 'center',
  'industrial_machines', '036084242', 'החופר 22, חולון', 'http://www.beni-machines.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ט.מ. שיווק מכונות כלים בע"מ', 'חולון', 'center',
  'industrial_machines', '036479560', 'הכישור 26, חולון, 5886708', 'http://www.mtm.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נטוגרף', 'חולון', 'center',
  'industrial_machines', '035222551', 'המרכבה 19, קומה 1, ביתן 80, חולון', 'http://netograph.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מטלפרס | Metalpress', 'חולון', 'center',
  'industrial_machines', '035550348', 'המלאכה 4, בת ים', 'https://www.metalpress.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אזור התעשייה א חולון', 'חולון', 'center',
  'industrial_machines', '036536030', 'חולון', 'http://www.holonindustry.org.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרותי גולן שרות למכונות להדחת כלים בע"מ', 'ראשון לציון', 'center',
  'industrial_machines', '0539425994', 'לזרוב 11, אזור תעשייה חדש, ראשון לציון', 'http://www.golan-services.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'זייפר בע"מ', 'נתניה', 'center',
  'industrial_machines', '098823313', 'השיש 14, נתניה', 'http://www.seifer.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מינרל בר', 'נתניה', 'center',
  'industrial_machines', '0775525690', 'האורזים 2, נתניה', 'http://www.mineralbar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'זייפר נתניה (1996) בע"מ', 'נתניה', 'center',
  'industrial_machines', '098650575', 'אריה רגב 17, נתניה', 'https://www.seifer.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג''י.אמ.טי. גרינברג - מכונות כלים בע"מ', 'תל אביב', 'center',
  'industrial_machines', '035600631', 'בניין אמות ביטוח, דרך מנחם בגין 48, קומה 9, תל אביב-יפו, 6618003', 'http://www.gmtweb.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ס. מאיר מכונות מזון - ציוד מתקדם למטבח המקצועי', 'אשדוד', 'south',
  'industrial_machines', '088564585', 'אזור תעשייה הצפוני, הקידמה 47, אשדוד', 'http://www.s-meir.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'י.ר אספקה טכנית וסחר מתכות בע"מ', 'אשדוד', 'south',
  'industrial_machines', '0509220292', 'המדע 63, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ריסייקום בעמ Recycom - Metal Recycling', 'אשדוד', 'south',
  'industrial_machines', '088568811', 'היציקה 23, אשדוד', 'http://www.recycom.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Solbar', 'אשדוד', 'south',
  'industrial_machines', '088632112', 'אשדוד', 'https://www.solbartech.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבור הורוביץ', 'אשדוד', 'south',
  'industrial_machines', '088658470', 'ים, Unnamed Road 8, אשדוד, 7765362', 'http://www.horoviz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אזור תעשייה צפוני אשדוד', 'אשדוד', 'south',
  'industrial_machines', NULL, 'המדע 16, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'D.P.I ישראל', 'ירושלים', 'jerusalem',
  'industrial_machines', '088512277', 'חוצות היוצר 4-16, אשקלון', 'http://www.direct-import.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מנועי בית שמש בע"מ', 'בית שמש', 'jerusalem',
  'industrial_machines', '029911661', 'איזור תעשיה מערבי, וירג''יניה 1, בית שמש, 9905529', 'https://www.bsel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אזור תעשייה צפוני', 'בית שמש', 'jerusalem',
  'industrial_machines', NULL, 'בית שמש, 9906101', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Vending machine', 'בית שמש', 'jerusalem',
  'industrial_machines', '0525414812', 'נחל לכיש 2, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אזור תעשייה ברוש מערב', 'בית שמש', 'jerusalem',
  'industrial_machines', NULL, 'בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ב.ג. גולד טכנולוגיות בע"מ', 'בית שמש', 'jerusalem',
  'industrial_machines', '026335001', 'התעשיה 3, איזור התעשיה הרטוב א, 9910001', 'http://www.gold-tech.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ד.ד יושר אספקה טכנית בע״מ', 'חיפה', 'north',
  'work_tools', '048666549', 'דרך בר יהודה 32, חיפה, 3262725', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פולק כלי עבודה, גינון וציוד ניקיון', 'חיפה', 'north',
  'work_tools', '048722556', 'ההסתדרות 230, חיפה, 2620221', 'http://www.polack.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המרכז לאספקה טכנית א.ה 2015 בע״מ', 'חיפה', 'north',
  'work_tools', '048401020', 'חלוצי התעשיה 53, חיפה, 2611903', 'http://www.tsc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלבו חגי - חומרי בניין,כלי עבודה,צבעים,מוצרי חשמל,אינסטלציה,שכפול מפתחות בחיפה', 'חיפה', 'north',
  'work_tools', '048333252', 'דרך צרפת 63, חיפה', 'http://kolbohaggai.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברגים חיפה (לב אספקה טכנית אונליין) - אספקה טכנית בחיפה', 'חיפה', 'north',
  'work_tools', '048729666', 'חלוצי התעשיה 16, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שזר (Shazar) | כלי עבודה וציוד טכני, מוצרי קמפינג, גריל וריהוט לבית 🔧', 'חיפה', 'north',
  'work_tools', '048725105', 'ההסתדרות 182, חיפה', 'https://www.shazartech.co.il/?utm_source=google&utm_medium=organic&utm_campaign=gmb',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אפעל תיקונים', 'חיפה', 'north',
  'work_tools', '046757100', 'הדשנים 8, חיפה', 'https://www.efaal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חומרי בניין נעים דוקטור האוס', 'חיפה', 'north',
  'work_tools', '048381074', 'שד'' הנשיא 130, חיפה, 3463202', 'https://www.d-house.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלמוג ציוד טכני', 'חיפה', 'north',
  'work_tools', '048815000', 'חלוצי התעשיה 31, חיפה, 32951', 'http://www.almog-tech.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבור "שיפוצניק"', 'חיפה', 'north',
  'work_tools', '046791916', 'ארלוזורוב 81, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ו הספקה טכנית כלי עבודה וגינון', 'חיפה', 'north',
  'work_tools', '046252857', 'הנפח 12, חיפה', 'http://iwtools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אמסלם אספקה טכנית בע״מ', 'חיפה', 'north',
  'work_tools', '048765093', 'יוסף לוי 12, קריית ביאליק', 'http://www.amsalem-tools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מא עד ת', 'חיפה', 'north',
  'work_tools', '048133164', 'טרומפלדור רחוב 37, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חנות חומרי בניין בחיפה - רוניס פלייס', 'חיפה', 'north',
  'work_tools', '048330680', 'כיכר מאירהוף 8, חיפה', 'http://ronisplace8.wixsite.com/ronisplace',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יערה חומרי בניין', 'חיפה', 'north',
  'work_tools', '048344727', 'חורב 29, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אמסלם אספקה טכנית בע״מ', 'קריות', 'north',
  'work_tools', '048765093', 'יוסף לוי 12, קריית ביאליק', 'http://www.amsalem-tools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל כלי אספקה טכנית בע"מ', 'קריות', 'north',
  'work_tools', '048773337', 'חרושת 19, קריית ביאליק', 'https://www.d.co.il/18445210/21150/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שזר (Shazar) | כלי עבודה וציוד טכני, מוצרי קמפינג, גריל וריהוט לבית 🔧', 'קריות', 'north',
  'work_tools', '048725105', 'ההסתדרות 182, חיפה', 'https://www.shazartech.co.il/?utm_source=google&utm_medium=organic&utm_campaign=gmb',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אפעל תיקונים', 'קריות', 'north',
  'work_tools', '046757100', 'הדשנים 8, חיפה', 'https://www.efaal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלמוג ציוד טכני', 'קריות', 'north',
  'work_tools', '048815000', 'חלוצי התעשיה 31, חיפה, 32951', 'http://www.almog-tech.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'י.מ. לבנאי', 'קריות', 'north',
  'work_tools', '048200775', 'שדרות ירושלים 3, קרית ים', 'https://easy.co.il/page/25247020',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאסטר טולס - כלי עבודה מהיבואן לצרכן', 'קריות', 'north',
  'work_tools', '0723938848', 'אזור תעשייה מילואות, קרית מוצקין', 'https://www.master-tools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המרכז לאספקה טכנית א.ה 2015 בע״מ', 'קריות', 'north',
  'work_tools', '048401020', 'חלוצי התעשיה 53, חיפה, 2611903', 'http://www.tsc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברגים חיפה (לב אספקה טכנית אונליין) - אספקה טכנית בחיפה', 'קריות', 'north',
  'work_tools', '048729666', 'חלוצי התעשיה 16, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן גד חומרי בניין', 'קריות', 'north',
  'work_tools', '048701755', 'שדרות משה גושן 55א, קרית מוצקין, 2631313', 'https://www.facebook.com/profile.php?id=100054653370196',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לירון פתרון לבניין ולבית', 'קריות', 'north',
  'work_tools', '0585050360', 'ז''בוטינסקי 61, קרית מוצקין', 'https://www.facebook.com/%D7%9C%D7%99%D7%A8%D7%95%D7%9F%20%D7%A4%D7%AA%D7%A8%D7%95%D7%9F%20%D7%9C%D7%91%D7%A0%D7%99%D7%99%D7%9F%20%D7%95%D7%9C%D7%91%D7%99%D7%AA-1400083630241594',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בורג המפרץ', 'קריות', 'north',
  'work_tools', '048817000', 'חלוצי התעשיה 3, חיפה', 'https://www.boreg-hamifratz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טכנו שלמה בע"מ , ציוד טכני , כלי עבודה', 'קריות', 'north',
  'work_tools', '049988003', 'החרושת 33, כרמיאל, 2165136', 'http://www.technoshlomo.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ו הספקה טכנית כלי עבודה וגינון', 'קריות', 'north',
  'work_tools', '046252857', 'הנפח 12, חיפה', 'http://iwtools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הספקה טכנית', 'כרמיאל', 'north',
  'work_tools', '049982845', 'החרושת 48, כרמיאל', 'http://www.supply.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טכנו שלמה בע"מ , ציוד טכני , כלי עבודה', 'כרמיאל', 'north',
  'work_tools', '049988003', 'החרושת 33, כרמיאל, 2165136', 'http://www.technoshlomo.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נמרוד אספקה טכנית בע"מ', 'עפולה', 'north',
  'work_tools', '046523284', '18262, HaSartat 22, Afula', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עמית שיווק', 'עפולה', 'north',
  'work_tools', '0504489175', 'הפרסה 6, עפולה, 1829305', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פיבין חומרי בניין בע"מ', 'עפולה', 'north',
  'work_tools', '0545660770', 'קהילת ציון 27, עפולה, 18301', 'http://www.pivinshop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'י.ס. ברגי העמק', 'עפולה', 'north',
  'work_tools', '0506009440', 'שדרות מנחם בגין 80, עפולה', 'https://www.birgeyhaemek.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ואכד מוחמד בע״מ', 'נצרת', 'north',
  'work_tools', '0507615909', 'הגליל, נצרת', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוסרי כלי עבודה - המרכז למשפץ Moseri Hardware Storage', 'חולון', 'center',
  'work_tools', '035585585', 'ההסתדרות 201, חולון', 'http://www.moseri.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כהן ששון ציוד טכני', 'חולון', 'center',
  'work_tools', '036138810', 'המלאכה 63, חולון', 'https://cohensason.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טכנו כהן אספקה טכנית בע"מ', 'חולון', 'center',
  'work_tools', '035504477', '5885708, הלהב 2, חולון', 'http://www.tco.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'משיח ציוד טכני', 'חולון', 'center',
  'work_tools', '035221464', 'השיקמה 1, אזור', 'https://mashiach-tech-build.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אשכנזי אספקה טכנית בע"מ', 'חולון', 'center',
  'work_tools', '035581580', 'רחוב המרכבה 15, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טכנו בורג', 'חולון', 'center',
  'work_tools', '035501815', 'החופר 34, חולון', 'http://www.technoboreg.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בית מסחר לחומרי אינסטלציה', 'חולון', 'center',
  'work_tools', '036511266', 'הגר"א 3, חולון, 5830604', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלמוג ציוד טכני - חולון', 'חולון', 'center',
  'work_tools', '037114040', 'תמנע 3, חולון, 5881305', 'https://www.almog-tech.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גל טל אלמוג - שיווק חומרי אינסטלציה ודודי שמש בע"מ', 'חולון', 'center',
  'work_tools', '035588598', '3, רחוב המרכבה 1, חולון', 'http://www.galtalalmog.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביאלי - הבית שלך בעולם הבנייה', 'חולון', 'center',
  'work_tools', '037946737', 'רחוב המרכבה 2, חולון, 5885017', 'https://www.avieli.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אחים קדוש בע"מ', 'חולון', 'center',
  'work_tools', '035041706', 'אריה שנקר 59, חולון', 'https://www.kadosh-online.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כהן לוי חומרי בניין', 'חולון', 'center',
  'work_tools', '035595595', 'רחוב המרכבה 33, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבי אספקה טכנית', 'חולון', 'center',
  'work_tools', '035528034', 'אהוד קינמון 43, בת ים, 5960211', 'https://www.facebook.com/avi.suppliess/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבור מאיר', 'חולון', 'center',
  'work_tools', '036516248', 'שדרות דב הוז 22, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הספקה לתעשייה כלי עבודה', 'פתח תקווה', 'center',
  'work_tools', '039244520', 'אריה שנקר 6, פתח תקווה', 'http://haspaka.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בראנד אספקה טכנית | כלי עבודה | ציוד ניקיון | מברגות', 'פתח תקווה', 'center',
  'work_tools', '039133355', 'ענבר 7, פתח תקווה, 49271', 'http://brandtools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הכל בו לתעשיה', 'פתח תקווה', 'center',
  'work_tools', '039341816', 'בן ציון גליס 17, פתח תקווה', 'https://www.akolbopro.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מחסני כלי עבודה | מותגים מהיבואן לצרכן', 'פתח תקווה', 'center',
  'work_tools', '039480480', 'בן ציון גליס 30, פתח תקווה, 4927930', 'https://www.alltoolsdepot.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הבית שלך טמבור כלי עבודה ואספקה טכנית', 'פתח תקווה', 'center',
  'work_tools', '035288001', 'השילוח 4, פתח תקווה', 'http://www.yhome.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טולס פוינט', 'פתח תקווה', 'center',
  'work_tools', '035288192', 'המפעלים 7, פתח תקווה, 4951377', 'http://toolspoint.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פטיש ומסמר', 'פתח תקווה', 'center',
  'work_tools', '0559910110', 'סלור 23, פתח תקווה', 'http://www.pmarket.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טייגר כלי עבודה בע"מ', 'פתח תקווה', 'center',
  'work_tools', '035702220', 'אלכסנדר ינאי 6, פתח תקווה, 44915', 'https://www.tigertools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'TOOLS ONLINE | המרכז לאספקה טכנית וכלי עבודה', 'פתח תקווה', 'center',
  'work_tools', '039133355', 'הירקונים 37, פתח תקווה', 'http://www.toolsonline.co.il/contact',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בדק בית בובי ובניו בע"מ', 'ראשון לציון', 'center',
  'work_tools', '039611161', 'אליהו איתן 3, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ורדי לוין טמבור', 'ראשון לציון', 'center',
  'work_tools', '039641168', 'דרור 2, ראשון לציון', 'http://www.vardi-levin.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.מ.ש.ר אספקה טכנית בע"מ', 'ראשון לציון', 'center',
  'work_tools', '036532727', 'הבנאי 29, חולון', 'https://www.mmsr.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבוריה', 'ראשון לציון', 'center',
  'work_tools', '035333455', 'אלי יבלון 5, ראשון לציון, 7550457', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חומרי בניין סנטר ראשון ארז', 'ראשון לציון', 'center',
  'work_tools', '039509177', 'יעקב פריימן 10, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חברת גוטמן ברזילי (1983) בע"מ', 'ראשון לציון', 'center',
  'work_tools', '036506767', 'אברהם בומה שביט 3 ראשון לציון, בניין C, קבלת ספקים כניסה 41-42 , משרדים וכניסת לקוחות 31-32, ראשון לציון', 'https://www.gbtools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ק. כהן שחר', 'ראשון לציון', 'center',
  'work_tools', '037449176', 'פלוטיצקי 3, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אינסולה - חומרי בנייה ועבודות גמר', 'ראשון לציון', 'center',
  'work_tools', '037775692', 'חזון אי"ש 1, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז המפתח - עוזי מלכה', 'ראשון לציון', 'center',
  'work_tools', '039648480', 'רוטשילד 93, ראשון לציון', 'https://www.your-locksmith.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חומרי בניין פגי', 'ראשון לציון', 'center',
  'work_tools', '039612329', 'אזור התעשיה החדש, ההגנה 18, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוטי פרץ חומרי בניין וקרמיקה בע"מ', 'ראשון לציון', 'center',
  'work_tools', '039563666', 'משה בקר 30, ראשון לציון', 'http://moti-p.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לדיקו', 'ראשון לציון', 'center',
  'work_tools', '039630000', 'לזרוב 31, ראשון לציון', 'http://www.ledico.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מנדלסון ראשון לציון', 'ראשון לציון', 'center',
  'work_tools', '039625222', 'רוז''נסקי 6, ראשון לציון, 7574513', 'https://www.mendelson.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מוסרי כלי עבודה - המרכז למשפץ Moseri Hardware Storage', 'ראשון לציון', 'center',
  'work_tools', '035585585', 'ההסתדרות 201, חולון', 'http://www.moseri.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.מ כלי גינון וכלי עבודה בנתניה', 'נתניה', 'center',
  'work_tools', '098628888', 'דרך דגניה 14, נתניה', 'https://www.am-tools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ויקטור כלי עבודה', 'נתניה', 'center',
  'work_tools', '098656890', 'הבונים 3, נתניה, 4250452', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עוזי חומרי בניין', 'נתניה', 'center',
  'work_tools', '098618461', 'שדרות בנימין 16, נתניה, 42311', 'https://easy.co.il/page/24506837',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברג ובניו מרכז הספקה טכנית נתניה', 'נתניה', 'center',
  'work_tools', '098823891', 'אזור התעשייה ק אליעזר, דוד פנקס 15, נתניה, 4237715', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סאלרי כלי עבודה', 'נתניה', 'center',
  'work_tools', '0557237323', 'אריה רגב 3, נתניה', 'http://www.buytools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקצועי אלבז חומרי בניין', 'נתניה', 'center',
  'work_tools', '098821193', 'צבי שכטרמן 1, נתניה', 'http://www.elbaz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברק חומרי בניין', 'נתניה', 'center',
  'work_tools', '098743434', 'שדרות חיים וייצמן 25, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלביקו', 'נתניה', 'center',
  'work_tools', '098651789', 'האר"י 20, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א. יעקובי- המרכז לתחזוקת הבית', 'נתניה', 'center',
  'work_tools', '097711390', 'זלמן שניאור 17, נתניה', 'https://www.facebook.com/people/%D7%90%D7%99%D7%A2%D7%A7%D7%95%D7%91%D7%99-%D7%98%D7%9E%D7%91%D7%95%D7%A8%D7%99%D7%94-%D7%91%D7%A0%D7%95%D7%A8%D7%93%D7%90%D7%95/100026820704602/?locale=he_IL',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כוורת המרכז למוצרי בניה ובית בע"מ', 'נתניה', 'center',
  'work_tools', '098851666', 'הבונים 17, נתניה', 'http://www.kaveret.online/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כליק אספקה וטכנולוגיות בע''''מ', 'נתניה', 'center',
  'work_tools', '098659997', 'דוד פנקס 15, נתניה', 'https://www.kliq.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סעדון יבוא שיווק והדברה בע"מ', 'נתניה', 'center',
  'work_tools', '098873565', 'אזור התעשיה הישן, הנגר 8, נתניה', 'http://www.saadonshop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א. שטרית', 'נתניה', 'center',
  'work_tools', '098357111', 'הבונים 13, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרוטכניקה תל אביב - אספקה טכנית וכלי עבודה', 'תל אביב', 'center',
  'work_tools', '035626050', 'יצחק שדה 25, תל אביב-יפו, 6721304', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דרור כלי עבודה', 'תל אביב', 'center',
  'work_tools', '036828652', 'פלורנטין 43, תל אביב-יפו', 'http://www.dror-tools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מושון הכל לבית', 'תל אביב', 'center',
  'work_tools', '036359606', 'פרישמן 42, תל אביב-יפו', 'https://m.facebook.com/mushonhakolabait/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקטרו ציון בע״מ - הטמבוריה', 'תל אביב', 'center',
  'work_tools', '036810221', 'קיבוץ גלויות 71 פינת, שוקן 27, תל אביב-יפו, 6653604', 'http://www.electrozion.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'השכרת כלי עבודה Power-Tools', 'תל אביב', 'center',
  'work_tools', '0524343983', 'נחלת יצחק 28, תל אביב-יפו, 6744822', 'https://power-tools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צור עשה זאת בעצמך', 'תל אביב', 'center',
  'work_tools', '035282857', 'שינקין 16, תל אביב-יפו, 65231', 'https://www.zurdiy.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן מעבירים אספקה טכנית בע"מ', 'תל אביב', 'center',
  'work_tools', '0545625380', 'בית הלל 20, תל אביב-יפו', 'https://www.benm.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז הצפון - כלי בית, בנין ואינסטלציה', 'תל אביב', 'center',
  'work_tools', '035441515', 'שלמה אבן גבירול 131, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הטמבוריה של שיע דיזנגוף טמבור דיזינגוף נורדאו טמבוריה תל אביב', 'תל אביב', 'center',
  'work_tools', '0773450406', 'דיזנגוף 278, תל אביב-יפו, 6311605', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הספקה לתעשייה כלי עבודה', 'תל אביב', 'center',
  'work_tools', '039244520', 'אריה שנקר 6, פתח תקווה', 'http://haspaka.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לוי יצחק - חומרי בנין ואינסטלציה', 'תל אביב', 'center',
  'work_tools', '035461972', 'בזל 33, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שורץ כלי עבודה', 'תל אביב', 'center',
  'work_tools', '035617685', 'שונצינו 12, תל אביב-יפו, 6721612', 'http://www.schwarcztools.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבוריה בנחלה שכפול מפתחות', 'תל אביב', 'center',
  'work_tools', '039030910', 'נחלת בנימין 53, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלל טכני', 'תל אביב', 'center',
  'work_tools', '036884072', 'לוינסקי פינת, צ''לנוב 72, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'משיח ציוד טכני', 'תל אביב', 'center',
  'work_tools', '035221464', 'השיקמה 1, אזור', 'https://mashiach-tech-build.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש. איצקוביץ ובניו (אשדוד) בע"מ', 'אשדוד', 'south',
  'work_tools', '088524694', 'העבודה 16, אשדוד', 'https://www.tskovich.co.il/%D7%92%D7%9C%D7%A8%D7%99%D7%94',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרגלית אספקה טכנית (1996) בע"מ', 'אשדוד', 'south',
  'work_tools', '088525992', 'העמל 17, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.א. תיקונים אשדוד בע"מ', 'אשדוד', 'south',
  'work_tools', '088534758', 'בעלי המלאכה 2, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אגרועוז בע''''מ', 'אשדוד', 'south',
  'work_tools', '0505167666', 'המתכת 10, אשדוד', 'http://www.agrooz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ל.ד הפצת ציוד טכני', 'אשדוד', 'south',
  'work_tools', '088560801', 'העבודה 32, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חומרי בניין כל בו לקבלן', 'אשדוד', 'south',
  'work_tools', '0535239103', 'כנרת 51, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טכנו-כים בע"מ', 'אשדוד', 'south',
  'work_tools', '088523256', 'העמל 25, אשדוד, 7760623', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'וורקר אשדוד - בגדי עבודה, נעלי עבודה ומוצרי בטיחות', 'אשדוד', 'south',
  'work_tools', '086732273', 'היהלומים 19 אשדוד, ים', 'https://www.worker.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אחים שמחי', 'אשדוד', 'south',
  'work_tools', '088552115', 'רשב"י 4, אשדוד', 'https://ahimsimhi.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שעל סנטר', 'אשדוד', 'south',
  'work_tools', '088531111', 'העבודה 11, אשדוד, 7752818', 'https://www.d.co.il/76798060/17610/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תקן ובנה', 'אשדוד', 'south',
  'work_tools', '0543136644', 'גיא אוני 4, חנות 18, אשדוד, 77644', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.מ נהריים', 'אשדוד', 'south',
  'work_tools', '0547118000', 'מרכז מסחרי, דב גור, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אייס סטאר סנטר אשדוד', 'אשדוד', 'south',
  'work_tools', '086225221', 'סטאר סנטר, ז''בוטינסקי 39, אשדוד', 'http://www.ace.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלי עבודה | עולם הכלים ציוד טכני לתעשייה ולבית', 'באר שבע', 'south',
  'work_tools', '086659239', 'הפועלים 19, באר שבע', 'https://www.toolsworld.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קמחי כלי עבודה', 'באר שבע', 'south',
  'work_tools', '086285389', 'הפלס 9, באר שבע', 'http://www.workimhi.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הפטיש - מבית א.ד מגן - חנות כלי עבודה וגינון, ציוד טכני ועוד', 'באר שבע', 'south',
  'work_tools', '086277970', 'הפועלים 14, באר שבע', 'http://www.ha-patish.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טומגרין בע"מ', 'באר שבע', 'south',
  'work_tools', '086277028', 'העצמאות 22-24, באר שבע', 'https://www.tomgrin.org/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מיני בית', 'באר שבע', 'south',
  'work_tools', '089454590', 'שאול המלך 28, באר שבע', 'https://www.facebook.com/%D7%9E%D7%99%D7%A0%D7%99-%D7%91%D7%99%D7%AA-1557647890932346/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בשירי מרדכי ובניו בע"מ', 'באר שבע', 'south',
  'work_tools', '086276455', 'שלושת בני עין חרוד 67, באר שבע, 8420463', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דמירל חומרי בנין בע"מ', 'באר שבע', 'south',
  'work_tools', '086233232', 'שדרות דויד בן גוריון 2, באר שבע, 84439', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הום מאסטר', 'באר שבע', 'south',
  'work_tools', '086793991', 'שדרות יעלים 42, באר שבע', 'https://www.hmaster.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קמחי ובניו חומרי בניין (2005) בע"מ', 'באר שבע', 'south',
  'work_tools', '086232172', 'הפלס 9, באר שבע, 8489009', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלביטון מרכז אורן', 'באר שבע', 'south',
  'work_tools', '086199200', 'שדרות יצחק רגר 185, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רשתות באר - שבע בע"מ', 'באר שבע', 'south',
  'work_tools', '0507234234', 'א.ת. זעירה, המוסכים, באר שבע', 'https://www.r-b7.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברגי הדרום - המרכז לכלי עבודה ואספקה טכנית', 'באר שבע', 'south',
  'work_tools', '086280998', 'הזורע 6, באר שבע, 8488948', 'https://birgei-hadarom.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'וורקר באר שבע - בגדי עבודה, נעלי עבודה ומוצרי בטיחות', 'באר שבע', 'south',
  'work_tools', '086233803', 'הפועלים 20, באר שבע', 'http://www.worker.co.il/%D7%97%D7%A0%D7%95%D7%99%D7%95%D7%AA_%D7%94%D7%9E%D7%A4%D7%A2%D7%9C-1/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לילו וטורי', 'באר שבע', 'south',
  'work_tools', '086274467', 'עמק שרה, הפלדה 12, באר שבע', 'http://www.li-lo.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עידן 88', 'אשקלון', 'south',
  'work_tools', '086797000', 'צה"ל 30, אשקלון', 'http://www.idan88.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אורלידור אספקה טכנית', 'אשקלון', 'south',
  'work_tools', '086454660', 'הפנינים 11, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סאבקו אספקה טכנית בע"מ', 'אשקלון', 'south',
  'work_tools', '089330222', 'חוצות היוצר 13, אשקלון', 'http://www.sabeco.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ח.י. עשוש שיווק בע"מ', 'אשקלון', 'south',
  'work_tools', '0775606460', 'החלוץ 4, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו אביטל AVITAL', 'אשקלון', 'south',
  'work_tools', '086714442', 'אלי כהן 37, אשקלון', 'http://www.orvezeva.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקטרו תיקונים', 'אשקלון', 'south',
  'work_tools', '0587152050', 'מול בית הסוהר, שדרות התעשייה 12, אשקלון, 78100', 'https://www.electrotk.org/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עד הבורג', 'אשקלון', 'south',
  'work_tools', '086490009', 'אורט 29, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו לחקלאי ולגינה - סניף אשקלון', 'אשקלון', 'south',
  'work_tools', '086754152', 'דוד רזיאל 1, אשקלון', 'http://www.colbogarden.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חומרי בניין | מ.א.ש. אור 2000 בע"מ', 'אשקלון', 'south',
  'work_tools', '086757772', 'צה"ל 26, אשקלון', 'http://mashor-2000.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקטרו-כח', 'אשקלון', 'south',
  'work_tools', '0505287798', 'צה"ל 3, אשקלון', 'https://electro-coah.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו לחקלאי ולגינה - לוגיסטיקה אשקלון', 'אשקלון', 'south',
  'work_tools', '0732474608', 'חוצות היוצר 15, אשקלון', 'http://www.colbogarden.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאש אור 2000 בע"מ חומרי בניין', 'אשקלון', 'south',
  'work_tools', '086623921', 'שדרות התעשייה 1, אשקלון', 'https://www.facebook.com/mashor2000.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלונים - אורי ששון', 'אשקלון', 'south',
  'work_tools', '086753003', 'הפלדה 23, אשקלון', 'https://www.alonimo.com/?utm_source=google&utm_medium=wix_google_business_profile&utm_campaign=10068615141769430689',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ש.ס שיווק אינסטלציה בע"מ', 'אשקלון', 'south',
  'work_tools', '086744333', 'מבקיעים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז הגינון והעץ אשקלון', 'אשקלון', 'south',
  'work_tools', '089707719', 'דוד רמז 21, אשקלון', 'http://merkaz-haginun.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אודי כלי עבודה', 'ירושלים', 'jerusalem',
  'work_tools', '026512579', 'גבעת שאול 46, ירושלים', 'http://www.getools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בסט-טולס בע"מ', 'ירושלים', 'jerusalem',
  'work_tools', '026722050', 'בית לחם 140, ירושלים', 'http://www.besttools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סופלייסנטר SupplyCenter', 'ירושלים', 'jerusalem',
  'work_tools', '026749955', 'יד חרוצים 5, ירושלים, 93420', 'http://supplycenter.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקטרו סליל החנות', 'ירושלים', 'jerusalem',
  'work_tools', '026780765', 'גנרל פייר קניג 37, ירושלים', 'http://www.electroslil.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ע.מ הספקה טכנית ירושלים בע"מ', 'ירושלים', 'jerusalem',
  'work_tools', '025909142', 'חרובית 10, מעלה אדומים', 'http://aspaka.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבור', 'ירושלים', 'jerusalem',
  'work_tools', '0776792002', 'יהודה הנשיא 5, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.נ.ח אספקה טכנית בע"מ', 'ירושלים', 'jerusalem',
  'work_tools', '026513371', 'כנפי נשרים 3, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אסא כלים וחומרי בניין', 'ירושלים', 'jerusalem',
  'work_tools', '026481022', 'הגלגל 1, ירושלים', 'https://asatools.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חנות טובול חומרי בניין | Tuboul Building Materials shop', 'ירושלים', 'jerusalem',
  'work_tools', '025656136', 'התעשייה 5, ירושלים, 9342123', 'https://tuboul.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גואטה ציון חומרי בניין בע"מ', 'ירושלים', 'jerusalem',
  'work_tools', '025829127', 'שבטי ישראל 45, ירושלים', 'https://guetatzion.wordpress.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אום ובורג שווק ויצור ברגים בע"מ', 'ירושלים', 'jerusalem',
  'work_tools', '026737799', 'החרושת 5, ירושלים', 'https://uomveboreg.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ארזה כ.נ.ל. חומרי בנין ואינסטלציה בע"מ', 'ירושלים', 'jerusalem',
  'work_tools', '025374581', 'עלי הכהן 22, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אלקטרו סליל מגרש', 'ירושלים', 'jerusalem',
  'work_tools', '026730625', 'אזור תעשייה תלפיות, חרשי ברזל 8, ירושלים, 9342132', 'https://www.d.co.il/77312760/16080/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אגריפס סנטר', 'ירושלים', 'jerusalem',
  'work_tools', '026247262', 'אגריפס 12, אגריפס 60, ירושלים', 'http://www.best4home.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הכל לבית', 'ירושלים', 'jerusalem',
  'work_tools', '025639621', 'הפלמ"ח 18, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מדגר הבית לקבלן בע"מ', 'בית שמש', 'jerusalem',
  'work_tools', '029999902', 'יגאל אלון 31 העמל 208 יהודה הנשיא 6, הבנאי 2, בית שמש', 'https://online.anyflip.com/tjbgm/enle/mobile/index.html',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Tool Box טול בוקס', 'בית שמש', 'jerusalem',
  'work_tools', '025002038', 'אביי 9 בית שמש, רמה ד, 9920428', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חנות הבית', 'בית שמש', 'jerusalem',
  'work_tools', '029969891', 'הרב ישראל גרוסמן 5, בית שמש, 9920102', 'https://chanuthabayit.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כלבו טמבור יחזקאל', 'בית שמש', 'jerusalem',
  'work_tools', '0505266588', 'דרך יצחק רבין 17, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סופר בניין אלברט בן הרוש בע"מ', 'בית שמש', 'jerusalem',
  'work_tools', '029918321', 'המסגר 5, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן הרוש ראובן כל בו לבניין ולבית', 'בית שמש', 'jerusalem',
  'work_tools', '029911533', 'בן צבי 24, בית שמש, 9903703', 'https://www.benharushr.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טמבור פיקס B', 'בית שמש', 'jerusalem',
  'work_tools', '0502601737', 'ישעיה הנביא, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ליאון מלך הטמבור', 'בית שמש', 'jerusalem',
  'work_tools', '026233777', 'שדרות האמוראים 35, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א. סופרי - בית מסחר לגנן ולחקלאי', 'בית שמש', 'jerusalem',
  'work_tools', '029917340', 'המסגר 10, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ג''קסהום - טמבור', 'בית שמש', 'jerusalem',
  'work_tools', '026566663', 'נווה שמיר רמת בית שמש ה, רועי קליין 31, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל-בו גינון וחקלאות', 'בית שמש', 'jerusalem',
  'work_tools', '029991017', 'המלאכה 21, בית שמש', 'https://www.ginoon.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ידע ומסחר אחים יפרח', 'בית שמש', 'jerusalem',
  'work_tools', '0537558495', 'המסגר 19, בית שמש, 9906019', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המקצוענים לבית', 'בית שמש', 'jerusalem',
  'work_tools', '025367787', 'נחל זוהר 3, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש. גבאי - מרכז האינסטלציה', 'בית שמש', 'jerusalem',
  'work_tools', '029996996', 'הבנאי 7, בית שמש', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טולס מאסטר', 'בית שמש', 'jerusalem',
  'work_tools', '0737525000', 'גרניט 30, הר טוב ב, Bet Shemesh', 'http://www.toolsmaster.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש סואעד - מעבד מורשה אבן קיסר', 'כרמיאל', 'north',
  'claddings', '0768164423', 'מתכת 20, כרמיאל', 'https://www.b144.co.il/B144_sip/4A1404134470655D4C1402174677645F4C.aspx',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש קדם', 'עפולה', 'north',
  'claddings', '046523911', 'החרמש 6, עפולה, 1829806', 'https://www.shaishkedem.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש יהודה', 'חולון', 'center',
  'claddings', '0508090769', 'המנור 50, חולון, 5886123', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבני ניצן - שיש ואבן טבעית', 'פתח תקווה', 'center',
  'claddings', '039345021', 'אלכסנדר ינאי 11, פתח תקווה', 'https://www.avney-nitzan.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש בני רוקח', 'ראשון לציון', 'center',
  'claddings', '039640910', 'דרך המכבים 44, ראשון לציון, 7535984', 'http://www.benyrokah.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש אריאל - שיש טבעי לריצוף וחיפוי', 'נתניה', 'center',
  'claddings', '099562233', 'יד חרוצים 20, נתניה', 'http://www.arielmarble.net/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבן בר', 'נתניה', 'center',
  'claddings', '0524508688', 'שדרות גיבורי ישראל 24, נתניה', 'https://www.stonebar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גרניט/חיזוק אריחי שיש/ספק אבן/חיפוי יבש/אבן מור בע"מ', 'נתניה', 'center',
  'claddings', '0503822238', 'אירוס הארגמן 60 8 נתניה IL 4201645, אירוס הארגמן 60, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש שגב: משטחי יוקרה למטבח - סניף אשדוד', 'אשדוד', 'south',
  'claddings', '088531488', 'העבודה 30, אשדוד, 7760013', 'https://www.segevltd.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבן ÈVÈN - שיש גרניט אלי ונתי בע"מ', 'באר שבע', 'south',
  'claddings', '086230151', 'המלאכה 13, באר שבע', 'http://www.even-marble.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אבן תבל בע"מ', 'אשקלון', 'south',
  'claddings', '01800071101', 'הגלגל 50, אשקלון', 'https://www.eventevel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש דן - משטחי שיש בירושלים', 'ירושלים', 'jerusalem',
  'claddings', '0723902686', 'מלאכה ב'', אורה, 9088000', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דיסקאבר חיפויים', 'בית שמש', 'jerusalem',
  'claddings', '029992889', 'רב חנן 3, בית שמש, 9920599', 'https://www.discover1.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ס.י.ש. עיבוד שבבי בע"מ', 'חיפה', 'north',
  'cnc_machining', '048426024', 'הרב יקותיאל 5, חיפה', 'https://www.sjh-ibud.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סקלה עיבוד שבבי מדוייק בע"מ', 'חיפה', 'north',
  'cnc_machining', '0509661566', 'קצנשטיין 39, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד מתכות ישראל צפון בע"מ', 'חיפה', 'north',
  'cnc_machining', '0527490268', 'חרושת 41, קריית ביאליק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאסטרן בע"מ - עיבוד שבבי | Masteran Ltd. - CNC Machining', 'חיפה', 'north',
  'cnc_machining', '049898044', 'Unnamed Road, רמות מנשה', 'http://masteran.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן תורה טק - עיבוד שבבי וכרסום CNC חדרה', 'חיפה', 'north',
  'cnc_machining', '0523763104', 'בעלי מלאכה 17, חדרה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'חיפה', 'north',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גומיכל עיבוד שבבי בע"מ', 'חיפה', 'north',
  'cnc_machining', '0522611632', 'האיצטדיון,מבנה 25, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד מתכות ישראל צפון בע"מ', 'קריות', 'north',
  'cnc_machining', '0527490268', 'חרושת 41, קריית ביאליק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ס.י.ש. עיבוד שבבי בע"מ', 'קריות', 'north',
  'cnc_machining', '048426024', 'הרב יקותיאל 5, חיפה', 'https://www.sjh-ibud.info/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סקלה עיבוד שבבי מדוייק בע"מ', 'קריות', 'north',
  'cnc_machining', '0509661566', 'קצנשטיין 39, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן תורה טק - עיבוד שבבי וכרסום CNC חדרה', 'קריות', 'north',
  'cnc_machining', '0523763104', 'בעלי מלאכה 17, חדרה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.י. דיוק C.N.C חריטה וכרסום ממוחשב', 'קריות', 'north',
  'cnc_machining', '0543437508', 'יצחק שדה 47, עפולה, 1852047', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שבבימטל תעשיות בע"מ', 'קריות', 'north',
  'cnc_machining', '048418810', 'זבולון 186, קרית אתא', 'https://www.shvaveymetal.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאסטרן בע"מ - עיבוד שבבי | Masteran Ltd. - CNC Machining', 'קריות', 'north',
  'cnc_machining', '049898044', 'Unnamed Road, רמות מנשה', 'http://masteran.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'קריות', 'north',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד שבבי בקרית ביאליק', 'קריות', 'north',
  'cnc_machining', NULL, 'חרושת 74, קריית ביאליק', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'תלעד שבב', 'קריות', 'north',
  'cnc_machining', '048428012', 'יגיע כפיים 5, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד שבבי | כרסום וחריטה ממוחשבים - יעקובוביץ'' חיים בע"מ', 'קריות', 'north',
  'cnc_machining', '098853440', 'המלאכה 22, נתניה, 4250557', 'https://www.jakoboviz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ר.מ עיבוד שבבי בע״מ | R.M Machining', 'קריות', 'north',
  'cnc_machining', '0504291341', 'צבי פנקס 32, עפולה', 'https://www.rm2014ltd.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Techno - Code LTD.', 'קריות', 'north',
  'cnc_machining', '048729672', 'חיפה, ישראל', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ד.ר. עיבוד שבבי בע"מ', 'קריות', 'north',
  'cnc_machining', '098618789', 'דוד פנקס 45, פינת, המרכבה 8, נתניה', 'http://www.mdrcnc.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חיתוך וכרסום עץ פלסטיק ועוד KCNC', 'קריות', 'north',
  'cnc_machining', '0545868723', 'קיבוץ שדה נחמיה שדה נחמיה קיבוץ, שדה נחמיה, 1214500', 'http://kcnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אקד מבלטים בע"מ', 'כרמיאל', 'north',
  'cnc_machining', '0525636567', 'מעלה כמון 29, כרמיאל, 2165005', 'http://www.akad.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'TAKUMI CNC', 'כרמיאל', 'north',
  'cnc_machining', '0544610000', 'הנפח 25, כרמיאל', 'http://www.refaelcnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.י. דיוק C.N.C חריטה וכרסום ממוחשב', 'עפולה', 'north',
  'cnc_machining', '0543437508', 'יצחק שדה 47, עפולה, 1852047', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ר.מ עיבוד שבבי בע״מ | R.M Machining', 'עפולה', 'north',
  'cnc_machining', '0504291341', 'צבי פנקס 32, עפולה', 'https://www.rm2014ltd.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ש.מ.ח בית מלאכה לעיבוד שבבי בע"מ', 'עפולה', 'north',
  'cnc_machining', '0505714109', 'קהלת ציון 24, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גי.סי.אס עיבוד שבבי בע"מ', 'עפולה', 'north',
  'cnc_machining', '048119066', 'חרוד 3, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד שבבי | כרסום וחריטה קונבנציונלי - קוטן פרדי', 'עפולה', 'north',
  'cnc_machining', '0527310075', 'פנקס צבי 39 אזור תעשייה עפולה, עילית', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.י. דיוק C.N.C חריטה וכרסום ממוחשב', 'נצרת', 'north',
  'cnc_machining', '0543437508', 'יצחק שדה 47, עפולה, 1852047', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'CreativeCut - שירותי חיתוך וחריטה בלייזר וכרסום ב CNC', 'חולון', 'center',
  'cnc_machining', '0504888822', 'הלהב 6, חולון, 5885710', 'https://www.creativecut.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'התבנית חולון , ייצור תבניות , ייצור מבלטים , חיתוך חוט , ארוזיה , עיבוד שבבי , חריטה וכרסום ، CNC', 'חולון', 'center',
  'cnc_machining', '0505502210', 'הבנאי 40, ביתן 16, חולון, 5885611', 'https://www.hatavnit.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברנבאום טכנולוגיה חריטה ועיבוד שבבי CNC', 'חולון', 'center',
  'cnc_machining', '0503588953', 'הבנאי 29, unit 153, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'B.C.Y הנדסה חיתוך וכיפוף פחים בע״מ', 'חולון', 'center',
  'cnc_machining', '0526907298', 'רחוב המרכבה 7, חולון, 5885107', 'http://bcy.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אחים סמי עיבוד שבבי', 'חולון', 'center',
  'cnc_machining', '0549895889', 'הסדנא 19, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'חולון', 'center',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'לייזר קאט תעשיות - חיתוך בלייזר וCNC', 'חולון', 'center',
  'cnc_machining', '036511222', 'הבנאי 21, חולון', 'http://www.lasercut.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד שבבי - כרמור טכנולוגיות, Karmor Technologies', 'חולון', 'center',
  'cnc_machining', '035598989', 'הלהב 6, חולון, 5885710', 'http://www.karmor.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Laser & CNC', 'חולון', 'center',
  'cnc_machining', '035406102', 'רחוב המרכבה 15, חולון', 'https://laser-cnc.co.il/הפרויקטים-שלנו/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'משה חיים עיבוד שבבי מדויק בע"מ', 'חולון', 'center',
  'cnc_machining', '035588995', 'החופר 34 ביתן 22-23, חולון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מיקרו דיוק עיבוד שבבי ממוחשב (1997) בע"מ', 'חולון', 'center',
  'cnc_machining', '035599699', 'האורגים 21, חולון', 'http://www.microdiuk.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'איזנברג עיבוד שבבי בע"מ', 'חולון', 'center',
  'cnc_machining', '035586222', 'יהושע טהון 50, חולון', 'http://www.ibudshvavi.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רולטק עיבוד שבבי', 'חולון', 'center',
  'cnc_machining', '039624336', 'החומה 5, ראשון לציון', 'http://www.roltec.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'LS עיבוד מתכות - חיתוך בלייזר, CNC חריטה והרכבה.', 'חולון', 'center',
  'cnc_machining', '0553087555', 'הפרת 1, יבנה, 8122701', 'https://www.lslaser.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסיקה משה חריטה וכרסום', 'פתח תקווה', 'center',
  'cnc_machining', '0505327503', 'הירקונים 35, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.אש מכניקה מדויקת בע"מ', 'פתח תקווה', 'center',
  'cnc_machining', '0544798796', 'צבי ברגמן 13, פתח תקווה', 'http://www.mashcnc.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הצ.ב.י. טכנולוגיות עיבוד שבבי בע"מ', 'פתח תקווה', 'center',
  'cnc_machining', '039242292', 'בן ציון גליס 65, פתח תקווה', 'https://hzvitec.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מולכו מומחה כרסום CNC בע״מ', 'פתח תקווה', 'center',
  'cnc_machining', '0542057434', 'אריה שנקר 3, פתח תקווה, 4952101', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אנדריי עיבוד שבבי בע"מ', 'פתח תקווה', 'center',
  'cnc_machining', '039342599', 'אבשלום גיסין 70, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'DHS חנן עיבוד שבבי מדוייק', 'פתח תקווה', 'center',
  'cnc_machining', '0737269290', 'נחשון 12, פתח תקווה', 'http://www.d-h-s.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'פתח תקווה', 'center',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א. בכר חריטה וכירסום בע"מ', 'פתח תקווה', 'center',
  'cnc_machining', '039314884', 'יגיע כפיים 7, פתח תקווה', 'https://www.a-bachar.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סהר עיבוד שבבי בע"מ', 'פתח תקווה', 'center',
  'cnc_machining', '0507666116', 'בלטימור 7, פתח תקווה, 4951327', 'https://www.b144.co.il/b144_sip/401C04134078655E48100616/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'התבנית חולון , ייצור תבניות , ייצור מבלטים , חיתוך חוט , ארוזיה , עיבוד שבבי , חריטה וכרסום ، CNC', 'ראשון לציון', 'center',
  'cnc_machining', '0505502210', 'הבנאי 40, ביתן 16, חולון, 5885611', 'https://www.hatavnit.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רותם עיבוד שבבי בע"מ', 'ראשון לציון', 'center',
  'cnc_machining', '0542668551', 'יצחק בן צבי 12, ראשון לציון', 'http://www.rotem-ltd.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'ראשון לציון', 'center',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'המגשר עיבוד שבבי בע"מ', 'ראשון לציון', 'center',
  'cnc_machining', '039514923', 'יוסף ספיר 6, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד שבבי | כרסום וחריטה ממוחשבים - יעקובוביץ'' חיים בע"מ', 'נתניה', 'center',
  'cnc_machining', '098853440', 'המלאכה 22, נתניה, 4250557', 'https://www.jakoboviz.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מ.ד.ר. עיבוד שבבי בע"מ', 'נתניה', 'center',
  'cnc_machining', '098618789', 'דוד פנקס 45, פינת, המרכבה 8, נתניה', 'http://www.mdrcnc.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פיורסקי עיבוד שבבי בע"מ', 'נתניה', 'center',
  'cnc_machining', '098870537', 'השיש 19, נתניה', 'https://paurski.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אברמוביץ חיתוכים במים ועיבוד שבבי בע"מ', 'נתניה', 'center',
  'cnc_machining', '097687170', 'אריה רגב 3, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עיבוד שבבי', 'נתניה', 'center',
  'cnc_machining', '0723222160', 'דוד פנקס 5, נתניה', 'http://mdrcnc.com/en/company-profile',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'תל אביב', 'center',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עמות עבוד מתכות ובניית תבניות בע"מ', 'אשדוד', 'south',
  'cnc_machining', '088532161', 'האורגים 6, אשדוד', 'https://sites.google.com/view/amotcnc/home',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'אשדוד', 'south',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חריטה וכרסום תעשייתי |השבב ל. א. בע"מ', 'באר שבע', 'south',
  'cnc_machining', '0502236179', 'הבדיל, עמק שרה 34, באר שבע, 8487433', 'https://www.hashvav.info/%20%20%20%20%20%20%20%20%20%20%20%20%20%D7%90%D7%99%D7%A0%D7%A1%D7%92%D7%A8%D7%9D-hashvav_l.a',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.מ. טכנולוגיות שיבוב בע"מ', 'באר שבע', 'south',
  'cnc_machining', '086238352', 'הגנן 16, באר שבע', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אליאור מכניקה עיבוד שבבי בע"מ - CNC , כרסום , חריטה, הרכבות', 'אשקלון', 'south',
  'cnc_machining', '0535380052', 'א.ת, גבעת ברנר, 6094800', 'http://bit.ly/EliorM',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'אשקלון', 'south',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'היי-טק מכניקה בע"מ - מפעל עיבוד שבבי', 'ירושלים', 'jerusalem',
  'cnc_machining', '025455914', 'האומן 15, ירושלים', 'http://www.hitechm.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרט cnc בירושלים', 'ירושלים', 'jerusalem',
  'cnc_machining', '0546963432', 'תובל 1, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן חמו אהרון עיבוד שבבי בע"מ', 'בית שמש', 'jerusalem',
  'cnc_machining', '029996111', 'היצירה 1, בית שמש, 9905101', 'http://www.benhamo.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כץ עיבוד שבבי ממוחשב ב CNC', 'בית שמש', 'jerusalem',
  'cnc_machining', '035619673', 'שונצינו 1, תל אביב-יפו', 'http://katz-cnc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שטרן קרמיקה | אולם תצוגה ענק של מוצרי קרמיקה בחיפה', 'חיפה', 'north',
  'ceramics_sanitary', '0737818404', 'קיבוץ גלויות 23, חיפה', 'https://sternceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שוהם קרמיקה', 'חיפה', 'north',
  'ceramics_sanitary', '048406047', 'הנפח 14, חיפה', 'http://www.shoc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז האינסטלציה תורג''מן', 'חיפה', 'north',
  'ceramics_sanitary', '048679121', 'הרצל 74, חיפה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חנות נגב סניף חיפה', 'חיפה', 'north',
  'ceramics_sanitary', '039436666', 'מקלף 55, צ׳ק פוסט החדש, חיפה', 'https://www.negev-new.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקלחונים בחיפה והקריות - כלים סניטריים - ️עלית דיזיין שיווק ️', 'חיפה', 'north',
  'ceramics_sanitary', '0776707387', '32°45''29.7"N 35°05''43.7"E, כפר חסידים א''', 'https://eliteshivok.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיש צ''יוטלי', 'חיפה', 'north',
  'ceramics_sanitary', '048722222', 'שד'' ההסתדרות 198, חיפה, 26119', 'https://www.chioteli.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ד. שפע קרמיקה בע"מ', 'חיפה', 'north',
  'ceramics_sanitary', '048403232', 'חלוצי התעשיה 35, חיפה', 'https://shefa-ceramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין', 'חיפה', 'north',
  'ceramics_sanitary', '048422997', 'שלמה בן יוסף 22, חיפה', 'https://www.perfectline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נוף כרמל קרמיקה', 'חיפה', 'north',
  'ceramics_sanitary', '0547304100', '672 Aba hushi 29 עיספיא, חיפה', 'https://www.nofcarmel.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מודי MODY | חיפה', 'חיפה', 'north',
  'ceramics_sanitary', '048282931', 'הבונים 7 נשר, חיפה', 'http://www.mody.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.ד. שפע קרמיקה בע"מ', 'קריות', 'north',
  'ceramics_sanitary', '048403232', 'חלוצי התעשיה 35, חיפה', 'https://shefa-ceramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שטרן קרמיקה | אולם תצוגה ענק של מוצרי קרמיקה בחיפה', 'קריות', 'north',
  'ceramics_sanitary', '0737818404', 'קיבוץ גלויות 23, חיפה', 'https://sternceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקלחונים בחיפה והקריות - כלים סניטריים - ️עלית דיזיין שיווק ️', 'קריות', 'north',
  'ceramics_sanitary', '0776707387', '32°45''29.7"N 35°05''43.7"E, כפר חסידים א''', 'https://eliteshivok.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שוהם קרמיקה', 'קריות', 'north',
  'ceramics_sanitary', '048406047', 'הנפח 14, חיפה', 'http://www.shoc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין', 'קריות', 'north',
  'ceramics_sanitary', '048422997', 'שלמה בן יוסף 22, חיפה', 'https://www.perfectline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ר.מ.א קרמיקה ודלתות', 'כרמיאל', 'north',
  'ceramics_sanitary', '049988401', 'היוצרים 19, כרמיאל', 'http://www.rma-ceramics.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרימיום קרמיקה', 'כרמיאל', 'north',
  'ceramics_sanitary', '0549950097', 'הבנאי 4, כרמיאל, 2165204', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סטודיו עברי', 'כרמיאל', 'north',
  'ceramics_sanitary', '049884301', 'המלאכה 36, כרמיאל, 2165709', 'http://www.s-ivry.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קבוצת חסון', 'עפולה', 'north',
  'ceramics_sanitary', '046580300', 'הכורם 1, עפולה', 'http://www.hasson.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין עפולה', 'עפולה', 'north',
  'ceramics_sanitary', '046591753', 'המגל 4, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נחום שיש וקרמיקה', 'עפולה', 'north',
  'ceramics_sanitary', '0583204779', 'רמז 5, עפולה', 'https://www.nahum-ceramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חסון אונליין - הכל לבית ולמקצוען', 'עפולה', 'north',
  'ceramics_sanitary', '046580318', 'הכורם 1, עפולה', 'https://www.hasson-shop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הום סנטר עפולה', 'עפולה', 'north',
  'ceramics_sanitary', '046523059', 'קהילת ציון 19, עפולה, 1830119', 'https://www.homecenter.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקלחונים בחיפה והקריות - כלים סניטריים - ️עלית דיזיין שיווק ️', 'עפולה', 'north',
  'ceramics_sanitary', '0776707387', '32°45''29.7"N 35°05''43.7"E, כפר חסידים א''', 'https://eliteshivok.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Ambat Shop - אמבט שופ', 'עפולה', 'north',
  'ceramics_sanitary', '033823943', 'מגדל העמק, 3009503', 'http://ambatshop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה סאיג ובניו', 'עפולה', 'north',
  'ceramics_sanitary', '046564596', 'הגביש 7, נוף הגליל', 'http://sayegh.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרסינה - מחסן לכלים סניטריים', 'עפולה', 'north',
  'ceramics_sanitary', '0529421197', 'פארק תעשיות, Ha-Tsur St 1, קדמת גליל', 'http://hrsena.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה בטאח', 'עפולה', 'north',
  'ceramics_sanitary', '046400145', 'מוקיבלה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צ. מחסני קרמיקה', 'עפולה', 'north',
  'ceramics_sanitary', NULL, 'חטיבה תשע 2, עפולה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה סאיג ובניו', 'נצרת', 'north',
  'ceramics_sanitary', '046564596', 'הגביש 7, נוף הגליל', 'http://sayegh.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה בשאראת בהיג'' בע"מ', 'נצרת', 'north',
  'ceramics_sanitary', '046508600', '115 3, יפיע', 'https://bisharat.app/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה מאסטרו Maestro CERAMICS', 'נצרת', 'north',
  'ceramics_sanitary', '046288800', 'החרושת 26, נוף הגליל', 'http://www.maestrocer.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרסינה - מחסן לכלים סניטריים', 'נצרת', 'north',
  'ceramics_sanitary', '0529421197', 'פארק תעשיות, Ha-Tsur St 1, קדמת גליל', 'http://hrsena.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקלחונים בחיפה והקריות - כלים סניטריים - ️עלית דיזיין שיווק ️', 'נצרת', 'north',
  'ceramics_sanitary', '0776707387', '32°45''29.7"N 35°05''43.7"E, כפר חסידים א''', 'https://eliteshivok.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Ambat Shop - אמבט שופ', 'נצרת', 'north',
  'ceramics_sanitary', '033823943', 'מגדל העמק, 3009503', 'http://ambatshop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה בירכא, מולא ובניו', 'נצרת', 'north',
  'ceramics_sanitary', '0508005746', '8533 503, ג''וליס', 'http://www.zooz360.co.il/main.asp?id=386',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה סאיג ובניו בע"מ', 'נצרת', 'north',
  'ceramics_sanitary', '046564597', '8015, נצרת', 'http://sayegh.co.il/index.php?todo=contact_us&lang=heb',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הום קרמיקה חולון', 'חולון', 'center',
  'ceramics_sanitary', '035588997', 'תמנע 3, חולון', 'http://www.home-ceramic.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרקו קרמיקה חולון', 'חולון', 'center',
  'ceramics_sanitary', '039400601', 'המלאכה 6, חולון', 'https://www.marco-online.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מקלחונים, ארונות אמבטיה - יהלום הבית', 'חולון', 'center',
  'ceramics_sanitary', '036126612', 'המלאכה 63, חולון', 'http://www.keramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרש', 'חולון', 'center',
  'ceramics_sanitary', '036533001', 'רחוב המרכבה 10, חולון', 'http://www.harash.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טופ-ליין קרמיקה, פתח תקוה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039308575', 'אלכסנדר ינאי 2, פתח תקווה', 'http://toponline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'OZ CERAMICA | עוז קרמיקה - פתח תקווה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '036790666', 'בן ציון גליס 26, פתח תקווה', 'https://www.oz-ceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיק דיפו, סגולה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039048603', 'בן ציון גליס 18, פתח תקווה', 'http://www.ceramicdepot.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'RJS Ceramics', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039345368', 'סטרומה 2, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דונטלו קרמיקה ביג דיל סגולה פתח תיקווה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '035468089', 'אלכסנדר ינאי 5, פתח תקווה, 4927705', 'https://www.big-dil.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ברזים (מקלחונים, ארונות אמבטיה, אסלות)', 'פתח תקווה', 'center',
  'ceramics_sanitary', '037501459', 'בן ציון גליס 18, פתח תקווה', 'https://www.brazim.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רפפורט סטיילס קרמיקה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039043355', 'א.ת. סגולה, אלכסנדר ינאי 26, פתח תקווה', 'https://www.stilesceramic.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרש קרמיקה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039309833', 'בן ציון גליס 15, פתח תקווה', 'http://www.harash.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז האינסטלציה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '035358673', 'יהושע שטמפפר 40, פתח תקווה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נגב עודפים, סגולה', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039436580', 'חיים סוטין 4, פתח תקווה', 'http://www.negev-new.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דור וצורי - ריצופים חיפויים וכלים סניטריים', 'פתח תקווה', 'center',
  'ceramics_sanitary', '036197418', 'הקישון 35, בני ברק', 'https://dorzuri.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כל בו לבניין אמרוסי', 'פתח תקווה', 'center',
  'ceramics_sanitary', '039302212', 'אלכסנדר ינאי 32, פתח תקווה', 'http://www.amrusi.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין', 'פתח תקווה', 'center',
  'ceramics_sanitary', '036143936', 'אלכסנדר ינאי 5, פתח תקווה', 'https://www.perfectline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עידן הקרמיקה', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039330940', 'אצ"ל 4, ראשון לציון', 'https://www.idan-aceramica.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אפרסק קרמיקה', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039560150', 'דרך המכבים 36, ראשון לציון', 'https://www.afarseknet.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'משיח קרמיקה', 'ראשון לציון', 'center',
  'ceramics_sanitary', '01800504090', 'לזרוב 27, ראשון לציון, 7565432', 'https://www.mashiah-ceramic.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרון קרמיקה', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039410924', 'יצחק בן צבי 45, יצחק בן צבי 41, ראשון לציון, 7563344', 'http://www.sharon-ceramic.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גוטשטיין קרמיקה', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039618061', 'יצחק בן צבי 37, ראשון לציון, 7563337', 'http://www.gutstein.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039414392', 'סחרוב 14 פינת החומה (צמוד לסונול, ראשון לציון', 'https://www.perfectline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ענתבי קרמיקה', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039619420', 'דוד סחרוב 8, ראשון לציון', 'http://antebiceramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הומבט הכל לבית ולאמבט', 'ראשון לציון', 'center',
  'ceramics_sanitary', '0503444498', 'הכשרת היישוב 10, ראשון לציון', 'http://www.homebath.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ambat4u (אמבט פור יו)', 'ראשון לציון', 'center',
  'ceramics_sanitary', '036544355', 'יצחק בן צבי 23, ראשון לציון', 'http://www.ambat4u.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בני פלח בע"מ', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039671239', 'יצחק בן צבי 35, ראשון לציון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מודי MODY | ראשון לציון', 'ראשון לציון', 'center',
  'ceramics_sanitary', '037941000', 'יצחק בן צבי 32, ראשון לציון', 'http://www.mody.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'יער פאביו', 'ראשון לציון', 'center',
  'ceramics_sanitary', '039191280', 'משה שרת 38, ראשון לציון, 7570457', 'http://fabio-sanitary.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דומוס בוטיק קרמיק בע"מ', 'ראשון לציון', 'center',
  'ceramics_sanitary', '089135920', 'בית דומוס, יצחק בן צבי 40, ראשון לציון, 7563342', 'https://www.domus-bc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'הדר קרמיקה', 'נתניה', 'center',
  'ceramics_sanitary', '098658123', 'יד חרוצים 16, נתניה', 'https://www.hadaraceramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'OZ CERAMICA | עוז קרמיקה - נתניה', 'נתניה', 'center',
  'ceramics_sanitary', '098870614', 'המלאכה 39, נתניה, 4250571', 'https://oz-ceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מודי MODY | נתניה', 'נתניה', 'center',
  'ceramics_sanitary', '098357080', 'המלאכה 22, נתניה', 'http://www.mody.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מרכז הקרמיקה והשיש נתניה', 'נתניה', 'center',
  'ceramics_sanitary', NULL, 'שער הגיא 8, נתניה, 4229108', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ניגא', 'נתניה', 'center',
  'ceramics_sanitary', '036157700', 'אזור התעשיה פולג, המלאכה 10, נתניה, 4250545', 'http://www.nyga.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ליין קרמיקה חרש', 'נתניה', 'center',
  'ceramics_sanitary', '098853808', 'שדרות גיבורי ישראל 7, נתניה', 'http://www.harash.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'היפוס - ארונות אמבטיה וכלים סניטרים | Hippos', 'נתניה', 'center',
  'ceramics_sanitary', '0738027374', 'הקדר 6, נתניה, 4237786', 'https://hippos.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה ירושלים', 'נתניה', 'center',
  'ceramics_sanitary', '098871711', 'צבי שכטרמן 4, נתניה', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אמבטלי', 'נתניה', 'center',
  'ceramics_sanitary', '0772071004', 'יד חרוצים 16, נתניה, 4250516', 'https://www.ambatli.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ונציה קרמיקה', 'נתניה', 'center',
  'ceramics_sanitary', '098828272', 'המלאכה 32, נתניה', 'https://www.venezia.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חביב קרמיקה', 'נתניה', 'center',
  'ceramics_sanitary', '0723953022', 'דרך הרכבת 8, נתניה', 'https://havivceramics.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין נתניה', 'נתניה', 'center',
  'ceramics_sanitary', '098854025', 'שדרות גיבורי ישראל 5, נתניה', 'https://www.perfectline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סנה פורצלן איטלקי', 'נתניה', 'center',
  'ceramics_sanitary', '0504588845', 'המלאכה 15, נתניה, 4250550', 'https://sne-porcelain.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרג''ון - יבוא ושיווק פרזול, פורמייקה, ומוצרי עץ', 'נתניה', 'center',
  'ceramics_sanitary', '098617059', 'הפלדה 11, נתניה, 4237821', 'https://farjun.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רחמים מיכאל ובניו בע"מ - חזי מיכאל המרכז לעיצוב הבית', 'תל אביב', 'center',
  'ceramics_sanitary', '035186055', 'התחייה 24, תל אביב-יפו', 'http://www.michael-mr.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרוני קרמיקה', 'תל אביב', 'center',
  'ceramics_sanitary', '035466704', 'התערוכה 3 פינת ככר פלומר (נמל ת"א הישן, תל אביב-יפו', 'http://www.sharonyceramic.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אמבטיקה, ניו סטאר כלים סניטריים בע"מ', 'תל אביב', 'center',
  'ceramics_sanitary', '035286762', 'המלך ג''ורג'' 21, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קדם - שיווק קרמיקה', 'תל אביב', 'center',
  'ceramics_sanitary', '036871442', 'לה גווארדיה 5, תל אביב-יפו, 6761314', 'http://kedem-ceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דור וצורי בנמל', 'תל אביב', 'center',
  'ceramics_sanitary', '036148626', 'התערוכה 3, יבנה 5, תל אביב-יפו', 'http://www.dorzuri.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דור וצורי - ריצופים חיפויים וכלים סניטריים', 'תל אביב', 'center',
  'ceramics_sanitary', '036197418', 'הקישון 35, בני ברק', 'https://dorzuri.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'י.ע.ר - קרמיקה אינסטלציה', 'תל אביב', 'center',
  'ceramics_sanitary', '036824884', 'תל גיבורים 9, תל אביב-יפו', 'https://www.yaharceramic.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'איציק ורועי בע"מ', 'תל אביב', 'center',
  'ceramics_sanitary', '036169797', 'אברבנאל 76, בני ברק', 'http://www.keramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מאיר המהיר טמבוריה מעולה', 'תל אביב', 'center',
  'ceramics_sanitary', '035180992', 'דרך קיבוץ גלויות 31, תל אביב-יפו, 6607826', 'https://www.meirhamair.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Clayla Tlv', 'תל אביב', 'center',
  'ceramics_sanitary', '0549051221', 'Dizengoff 187, שי"ר 6, תל אביב-יפו, 6346308', 'http://claylatlv.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סטודיו מאיר קרמיקה- KOSKO', 'תל אביב', 'center',
  'ceramics_sanitary', '036835777', 'גרינבוים 41, תל אביב-יפו', 'http://www.kosko.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Makina', 'תל אביב', 'center',
  'ceramics_sanitary', '035175915', 'גרינבוים 41, תל אביב-יפו, 68109', 'https://makina.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חומרי בניין בתל אביב יפו', 'תל אביב', 'center',
  'ceramics_sanitary', '036394514', 'ישראל מסלנט 50, תל אביב-יפו', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'כיור וברז', 'תל אביב', 'center',
  'ceramics_sanitary', '0502445859', 'תל גיבורים 28, תל אביב-יפו, 6810540', 'https://sinkthetap.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה אביב', 'אשדוד', 'south',
  'ceramics_sanitary', '088561831', 'האורגים 37, אשדוד', 'http://avivkolbo.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה שופ', 'אשדוד', 'south',
  'ceramics_sanitary', '088528181', 'העבודה 45, אשדוד, 7760028', 'https://ceramicshop.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרש קרמיקה', 'אשדוד', 'south',
  'ceramics_sanitary', '088525125', 'העבודה 59 א, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אסולין קרמיקה אשדוד', 'אשדוד', 'south',
  'ceramics_sanitary', '0502606090', 'האורגים 34, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עדן קרמיקה ליין', 'אשדוד', 'south',
  'ceramics_sanitary', '088563555', 'העבודה 27, אשדוד', 'https://www.facebook.com/%D7%A2%D7%93%D7%9F-%D7%A7%D7%A8%D7%9E%D7%99%D7%A7-%D7%9C%D7%99%D7%99%D7%9F-%D7%9E%D7%90%D7%96-1999-%D7%94%D7%93%D7%A3-%D7%94%D7%A8%D7%A9%D7%9E%D7%99-191291517679936/?ref=br_tf&epa=SEARCH_BOX',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'גאו קרמיקה', 'אשדוד', 'south',
  'ceramics_sanitary', '086346880', 'רבא 1, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אביב כלבו לבנין (1999) בע"מ', 'אשדוד', 'south',
  'ceramics_sanitary', '088562680', 'האורגים 33, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין אולם תצוגה אשדוד', 'אשדוד', 'south',
  'ceramics_sanitary', '088562894', 'הבושם 7, אשדוד', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסמר העיר', 'אשדוד', 'south',
  'ceramics_sanitary', '0775130517', 'חטיבת גבעתי 1, אשדוד, 77374', 'https://masmerashdod.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיקה', 'אשדוד', 'south',
  'ceramics_sanitary', '088569399', 'העבודה 11, אשדוד, 7752818', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'Home סטודיו לשיפוץ', 'אשדוד', 'south',
  'ceramics_sanitary', '0504463400', 'העבודה 40, אשדוד, 7760033', 'https://www.facebook.com/levanaglam/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'מסמר העיר בתעשייה', 'אשדוד', 'south',
  'ceramics_sanitary', '0775130517', 'העבודה 63, אשדוד', 'https://www.b144.co.il/B144_sip/4A1404134470655D4C170712437064544D.aspx',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פולינוי קרמיקה', 'אשדוד', 'south',
  'ceramics_sanitary', '089200518', 'אזור תעשיה כנות אדום 6, כנות, 7982500', 'http://www.polinoy.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'האני סנטר - ארונות אמבטיה בבאר שבע - מקלחונים בבאר שבע - כלים סניטריים - ריצוף חוץ בבאר שבע - קרמיקה לבית ולמטבח', 'באר שבע', 'south',
  'ceramics_sanitary', '086656250', 'המנוף 29, באר שבע', 'https://www.hani-center.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'היבואן - המרכז לעיצוב הבית, קרמיקה וכלים סניטריים מהיבואן לצרכן', 'באר שבע', 'south',
  'ceramics_sanitary', '086420288', 'הפלס 5, באר שבע, 8487419', 'https://hyvn.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיק דיפו באר שבע', 'באר שבע', 'south',
  'ceramics_sanitary', '086656384', 'הדגן 15, באר שבע', 'http://www.ceramicdepot.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חנות נגב באר שבע', 'באר שבע', 'south',
  'ceramics_sanitary', '039436666', 'הפועלים 21 אזור תעשייה עמק שרה, באר שבע', 'https://www.negev-new.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'נוי קרמיקה - המרכז לעיצוב הבית', 'באר שבע', 'south',
  'ceramics_sanitary', '086289666', 'הבדיל 20, באר שבע, 8487420', 'http://www.noy-c.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'טרבלסי קרמיקה סניף באר שבע', 'באר שבע', 'south',
  'ceramics_sanitary', '089940730', 'הנגרים 33, באר שבע', 'http://trc.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'צנרת דרום קרמיקה אשקלון', 'אשקלון', 'south',
  'ceramics_sanitary', '086770800', 'המרכבה 27, אשקלון', 'https://tzaneretdarom.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עשוש קרמיקה', 'אשקלון', 'south',
  'ceramics_sanitary', '086228828', 'צה"ל 31, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פורצלניטה קרמיקה', 'אשקלון', 'south',
  'ceramics_sanitary', '089515150', 'שדרות התעשייה 11, אשקלון', 'https://porcelanita.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'דר קרמיקה המרכז לעיצוב הבית באשקלון', 'אשקלון', 'south',
  'ceramics_sanitary', '0775433203', 'שדרות התעשייה 8, אשקלון, 7867808', 'https://www.drceramic.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.כהן עולם הצנרת', 'אשקלון', 'south',
  'ceramics_sanitary', '089105088', 'הנגר 2, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שרה קרמיקה', 'אשקלון', 'south',
  'ceramics_sanitary', '086754099', 'שדרות התעשייה 3, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיק דיפו סניף אשקלון', 'אשקלון', 'south',
  'ceramics_sanitary', '086757728', 'אזור התעשייה הצפוני, אשקלון', 'http://www.ceramicdepot.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'ס.א.נ. צנרת וקרמיקה בע"מ.', 'אשקלון', 'south',
  'ceramics_sanitary', '086751455', 'שדרות התעשייה 22, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין אשקלון', 'אשקלון', 'south',
  'ceramics_sanitary', '086756970', 'הפנינים 19, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סאן קרמיקה אשקלון', 'אשקלון', 'south',
  'ceramics_sanitary', '088549333', 'הפנינים 39, אשקלון', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'INSIDE CERAMICA | אינסייד קרמיקה - ירושלים', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '025373343', 'פתח תקווה 16, ירושלים', 'https://www.inside-ceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'OZ CERAMICA | עוז קרמיקה - ירושלים', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026781385', 'האומן 40, ירושלים', 'http://oz-ceramica.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בן יעקב קרמיקה', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026494500', 'דרך משה ברעם 26, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קרמיק דיפו ירושלים', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026710059', 'הסדנא 7, ירושלים', 'http://www.ceramicdepot.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חרש קרמיקה', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026789801', 'התעשייה 4, ירושלים', 'https://harash.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בר-עמי - BARAMI - מוצרי יוקרה לעיצוב הבית', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '025313444', 'האומן 25, ירושלים, 9342116', 'https://www.barami.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'MC Ceramic | אמ.סי קרמיקה | משה כהן קרמיקה', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '025099090', 'הרכב 55, ירושלים', 'http://mc-ceramic.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'אליצור טופולסקי קרמיקה', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026730734', 'הפרסה 2, ירושלים, 9342262', 'https://et-c.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'פרפקט ליין ירושלים', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026718952', 'האומן 30, ירושלים', 'https://www.perfectline.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שאולוף קרמיקה Design Center', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026522821', 'שלמה אלקבץ 30, ירושלים, 95472', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'חנות נגב סניף ירושלים', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '039436666', 'הסדנא 11, ירושלים', 'https://www.negev-new.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שילת לאמבט ולבית. SHILATHOME.COM', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '0527431955', 'התנופה 13, ירושלים', 'http://shilathome.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'א.א. שיווק אינסטלציה (אלישיב) בע"מ', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '025861840', 'ירמיהו 70, ירושלים', NULL,
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'שיווק לבניין קרמיקה', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '029965500', 'גבעת שאול 40, ירושלים', 'http://sivuklbinean.zapweb.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'oz ceramica- OUTLET', 'ירושלים', 'jerusalem',
  'ceramics_sanitary', '026256113', 'החרובית א.ת 24, מישור אדומים', 'https://oz-ceramica.co.il/departments/rehovot-department/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'בית הקרמיקה', 'בית שמש', 'jerusalem',
  'ceramics_sanitary', '029990821', 'האומן 18, בית שמש', 'http://www.beithaceramica.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'עוז שטרן קרמיקה ותאורה', 'בית שמש', 'jerusalem',
  'ceramics_sanitary', '029922291', 'צמוד לשופרסל דיל, העלייה 1, בית שמש', 'http://www.oz-stern.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'סטודיו קרמיקה חנות ומפעל', 'בית שמש', 'jerusalem',
  'ceramics_sanitary', '039771747', 'אזור תעשייה ברוש מערב, Bet Shemesh', 'https://studio4.co.il/?utm_source=google&utm_medium=organic&utm_campaign=gmb-beitshemesh',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'רזי השיש', 'בית שמש', 'jerusalem',
  'ceramics_sanitary', '025404888', 'הבנאי 1, בית שמש, 9906401', 'http://marblesecrets.co.il/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;
INSERT INTO local_businesses (
  id, business_name, city, region, category, phone, address, website,
  settlement_type, source_type, quality_score, is_verified, is_active, last_scraped_at
) VALUES (
  lower(hex(randomblob(16))), 'קלקטה קרמיקס', 'בית שמש', 'jerusalem',
  'ceramics_sanitary', '026506880', 'רחוב מנחם פרוש 12, בית שמש', 'http://www.calacattaceramics.com/',
  'city', 'GooglePlaces', 0.95, 1, 1, CURRENT_TIMESTAMP
) ON CONFLICT(business_name, city) DO UPDATE SET
  phone = COALESCE(NULLIF(excluded.phone, ''), local_businesses.phone),
  address = COALESCE(NULLIF(excluded.address, ''), local_businesses.address),
  website = COALESCE(NULLIF(excluded.website, ''), local_businesses.website),
  last_scraped_at = CURRENT_TIMESTAMP;