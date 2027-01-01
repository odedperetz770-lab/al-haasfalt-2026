// Real geographic coordinates for major Israeli cities/towns, used to
// compute a real natal chart for the right-timing astrology engine
// (astrology-engine.ts). Coordinates are the city's real, public
// latitude/longitude (city-center precision - more than sufficient for
// planetary ecliptic-longitude calculations, where even a full degree of
// location error moves a planet's computed position by a negligible
// fraction of a degree).

export interface IsraeliCityGeo {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export const ISRAEL_CITIES_GEO: IsraeliCityGeo[] = [
  { id: "jerusalem", name: "ירושלים", lat: 31.7683, lon: 35.2137 },
  { id: "tel-aviv", name: "תל אביב-יפו", lat: 32.0853, lon: 34.7818 },
  { id: "haifa", name: "חיפה", lat: 32.7940, lon: 34.9896 },
  { id: "rishon-lezion", name: "ראשון לציון", lat: 31.9730, lon: 34.7925 },
  { id: "petah-tikva", name: "פתח תקווה", lat: 32.0917, lon: 34.8872 },
  { id: "ashdod", name: "אשדוד", lat: 31.8014, lon: 34.6435 },
  { id: "netanya", name: "נתניה", lat: 32.3215, lon: 34.8532 },
  { id: "beer-sheva", name: "באר שבע", lat: 31.2518, lon: 34.7913 },
  { id: "bnei-brak", name: "בני ברק", lat: 32.0807, lon: 34.8338 },
  { id: "holon", name: "חולון", lat: 32.0158, lon: 34.7874 },
  { id: "ramat-gan", name: "רמת גן", lat: 32.0684, lon: 34.8248 },
  { id: "rehovot", name: "רחובות", lat: 31.8928, lon: 34.8113 },
  { id: "bat-yam", name: "בת ים", lat: 32.0171, lon: 34.7502 },
  { id: "ashkelon", name: "אשקלון", lat: 31.6693, lon: 34.5715 },
  { id: "herzliya", name: "הרצליה", lat: 32.1624, lon: 34.8447 },
  { id: "kfar-saba", name: "כפר סבא", lat: 32.1750, lon: 34.9070 },
  { id: "hadera", name: "חדרה", lat: 32.4340, lon: 34.9196 },
  { id: "modiin", name: "מודיעין-מכבים-רעות", lat: 31.8928, lon: 35.0111 },
  { id: "nazareth", name: "נצרת", lat: 32.6996, lon: 35.3035 },
  { id: "raanana", name: "רעננה", lat: 32.1848, lon: 34.8713 },
  { id: "beit-shemesh", name: "בית שמש", lat: 31.7461, lon: 34.9887 },
  { id: "eilat", name: "אילת", lat: 29.5581, lon: 34.9482 },
  { id: "afula", name: "עפולה", lat: 32.6078, lon: 35.2897 },
  { id: "tiberias", name: "טבריה", lat: 32.7940, lon: 35.5313 },
  { id: "akko", name: "עכו", lat: 32.9281, lon: 35.0818 },
  { id: "karmiel", name: "כרמיאל", lat: 32.9186, lon: 35.2951 },
  { id: "nahariya", name: "נהריה", lat: 33.0092, lon: 35.0952 },
  { id: "dimona", name: "דימונה", lat: 31.0692, lon: 35.0333 },
  { id: "yavne", name: "יבנה", lat: 31.8783, lon: 34.7402 },
  { id: "kiryat-gat", name: "קרית גת", lat: 31.6100, lon: 34.7642 },
  { id: "kiryat-ata", name: "קרית אתא", lat: 32.8014, lon: 35.1058 },
  { id: "kiryat-motzkin", name: "קרית מוצקין", lat: 32.8362, lon: 35.0821 },
  { id: "kiryat-yam", name: "קרית ים", lat: 32.8497, lon: 35.0686 },
  { id: "kiryat-bialik", name: "קרית ביאליק", lat: 32.8342, lon: 35.0850 },
  { id: "lod", name: "לוד", lat: 31.9516, lon: 34.8961 },
  { id: "ramla", name: "רמלה", lat: 31.9284, lon: 34.8642 },
  { id: "givatayim", name: "גבעתיים", lat: 32.0724, lon: 34.8125 },
  { id: "kfar-yona", name: "כפר יונה", lat: 32.3167, lon: 34.9333 },
  { id: "or-yehuda", name: "אור יהודה", lat: 32.0333, lon: 34.8500 },
  { id: "migdal-haemek", name: "מגדל העמק", lat: 32.6742, lon: 35.2400 },
  { id: "sderot", name: "שדרות", lat: 31.5254, lon: 34.5960 },
  { id: "arad", name: "ערד", lat: 31.2589, lon: 35.2128 },
  { id: "safed", name: "צפת", lat: 32.9646, lon: 35.4960 },
  { id: "netivot", name: "נתיבות", lat: 31.4222, lon: 34.5900 },
  { id: "maalot-tarshiha", name: "מעלות-תרשיחא", lat: 33.0167, lon: 35.2667 },
  { id: "maale-adumim", name: "מעלה אדומים", lat: 31.7767, lon: 35.2986 },
  { id: "givat-shmuel", name: "גבעת שמואל", lat: 32.0783, lon: 34.8494 },
  { id: "yokneam", name: "יקנעם עילית", lat: 32.6564, lon: 35.1108 },
  { id: "tirat-carmel", name: "טירת כרמל", lat: 32.7622, lon: 34.9711 },
  { id: "even-yehuda", name: "אבן יהודה", lat: 32.2725, lon: 34.8878 },
  { id: "nof-hagalil", name: "נוף הגליל", lat: 32.7085, lon: 35.3244 },
  { id: "umm-al-fahm", name: "אום אל-פחם", lat: 32.5178, lon: 35.1517 },
  { id: "sakhnin", name: "סח'נין", lat: 32.8631, lon: 35.2953 },
  { id: "taybe", name: "טייבה", lat: 32.2667, lon: 35.0000 },
  { id: "tamra", name: "טמרה", lat: 32.8500, lon: 35.2000 },
  { id: "rahat", name: "רהט", lat: 31.3925, lon: 34.7547 },
  { id: "shfaram", name: "שפרעם", lat: 32.8058, lon: 35.1697 },
  { id: "hod-hasharon", name: "הוד השרון", lat: 32.1500, lon: 34.8880 },
  { id: "ness-ziona", name: "נס ציונה", lat: 31.9293, lon: 34.7987 },
  { id: "rosh-haayin", name: "ראש העין", lat: 32.0956, lon: 34.9566 },
  { id: "ramat-hasharon", name: "רמת השרון", lat: 32.1461, lon: 34.8394 },
  { id: "kiryat-ono", name: "קריית אונו", lat: 32.0549, lon: 34.8559 },
  { id: "yehud", name: "יהוד-מונוסון", lat: 32.0281, lon: 34.8900 },
  { id: "shoham", name: "שוהם", lat: 31.9961, lon: 34.9455 },
  { id: "elad", name: "אלעד", lat: 32.0522, lon: 34.9536 },
  { id: "modiin-illit", name: "מודיעין עילית", lat: 31.9324, lon: 35.0426 },
  { id: "beitar-illit", name: "ביתר עילית", lat: 31.6950, lon: 35.1660 },
  { id: "ariel", name: "אריאל", lat: 32.1066, lon: 35.1847 },
  { id: "mevaseret-zion", name: "מבשרת ציון", lat: 31.8019, lon: 35.1470 },
  { id: "givat-zeev", name: "גבעת זאב", lat: 31.8614, lon: 35.1681 },
  { id: "kiryat-shmona", name: "קריית שמונה", lat: 33.2079, lon: 35.5702 },
  { id: "beit-shean", name: "בית שאן", lat: 32.4971, lon: 35.4962 },
  { id: "ofakim", name: "אופקים", lat: 31.3167, lon: 34.6200 },
  { id: "kiryat-malakhi", name: "קריית מלאכי", lat: 31.7292, lon: 34.7481 },
  { id: "gedera", name: "גדרה", lat: 31.8144, lon: 34.7770 },
  { id: "zichron-yaakov", name: "זכרון יעקב", lat: 32.5739, lon: 34.9518 },
  { id: "binyamina", name: "בנימינה-גבעת עדה", lat: 32.5225, lon: 34.9450 },
  { id: "pardes-hanna", name: "פרדס חנה-כרכור", lat: 32.4711, lon: 34.9736 },
  { id: "or-akiva", name: "אור עקיבא", lat: 32.5000, lon: 34.9200 },
  { id: "caesarea", name: "קיסריה", lat: 32.5018, lon: 34.9045 },
  { id: "tira", name: "טירה", lat: 32.2341, lon: 34.9504 },
  { id: "qalansawe", name: "קלנסווה", lat: 32.2846, lon: 34.9833 },
  { id: "kafr-qasim", name: "כפר קאסם", lat: 32.1142, lon: 34.9764 },
  { id: "baqa", name: "באקה אל-גרבייה", lat: 32.4197, lon: 35.0428 },
  { id: "arraba", name: "עראבה", lat: 32.8000, lon: 35.3389 },
  { id: "dalyat-al-karmel", name: "דלית אל-כרמל", lat: 32.6925, lon: 35.0506 },
  { id: "isfiya", name: "עוספיא", lat: 32.7178, lon: 35.0661 },
  { id: "kiryat-tivo", name: "קריית טבעון", lat: 32.7156, lon: 35.1267 },
  { id: "nesher", name: "נשר", lat: 32.7662, lon: 35.0491 },
  { id: "ramat-yishai", name: "רמת ישי", lat: 32.7044, lon: 35.1775 },
  { id: "mazkeret-batya", name: "מזכרת בתיה", lat: 31.8531, lon: 34.8464 },
  { id: "gan-yavne", name: "גן יבנה", lat: 31.7872, lon: 34.7031 },
  { id: "azur", name: "אזור", lat: 32.0222, lon: 34.7997 },
  { id: "savion", name: "סביון", lat: 32.0458, lon: 34.8778 },
  { id: "kfar-saba-north", name: "כוכב יאיר", lat: 32.2206, lon: 34.9961 },
];

/**
 * Born in a place that is not on the list (a kibbutz, a moshav, abroad): the customer types the name and picks a region.
 * The region's centre is within a degree of any place in it. "abroad" has no known time zone, so its birth time is not used.
 */
export const BIRTH_REGION_ABROAD = "region-abroad";
export const BIRTH_REGIONS: IsraeliCityGeo[] = [
  { id: "region-north", name: "צפון", lat: 32.8, lon: 35.3 },
  { id: "region-center", name: "מרכז והשרון", lat: 32.1, lon: 34.9 },
  { id: "region-jerusalem", name: "ירושלים והסביבה", lat: 31.77, lon: 35.1 },
  { id: "region-south", name: "דרום", lat: 31.2, lon: 34.7 },
  { id: BIRTH_REGION_ABROAD, name: "חוץ לארץ", lat: 31.77, lon: 35.21 },
];

export function findIsraeliCityById(idOrName: string): IsraeliCityGeo | undefined {
  if (!idOrName) return undefined;
  const clean = idOrName.trim();
  const lower = clean.toLowerCase();
  const region = BIRTH_REGIONS.find((r) => r.id === lower);
  if (region) return region;
  // 1. Direct ID match
  const byId = ISRAEL_CITIES_GEO.find((c) => c.id.toLowerCase() === lower);
  if (byId) return byId;
  // 2. Direct Hebrew name match
  const byName = ISRAEL_CITIES_GEO.find((c) => c.name.trim() === clean);
  if (byName) return byName;
  // 3. Name match ignoring spaces and hyphens
  const norm = (s: string) => s.replace(/[-\s]/g, "").toLowerCase();
  const cleanNorm = norm(clean);
  const byNorm = ISRAEL_CITIES_GEO.find(
    (c) => norm(c.name) === cleanNorm || norm(c.id) === cleanNorm
  );
  if (byNorm) return byNorm;
  // 4. Substring / partial match
  const bySub = ISRAEL_CITIES_GEO.find(
    (c) => c.name.includes(clean) || clean.includes(c.name)
  );
  return bySub;
}

export const CITY_SEARCH_ITEMS = ISRAEL_CITIES_GEO.map((city) => ({
  value: city.id,
  label: city.name,
}));

export const CITY_NAME_ITEMS = ISRAEL_CITIES_GEO.map((city) => ({
  value: city.name,
  label: city.name,
}));
