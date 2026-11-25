import { normalizeLocation } from "./normalization";

export type SettlementType = "city" | "village" | "kibbutz" | "moshav";

export interface LocalityDefinition {
  id: string;
  names: readonly string[];
  regionId: string;
  settlementType: SettlementType;
  sector?: "jewish" | "arab" | "druze" | "circassian";
  cluster?: string;
  lat?: number;
  lon?: number;
}

export function localityHebrewName(locality: LocalityDefinition): string {
  return locality.names.find((name) => /[\u0590-\u05FF]/.test(name)) ?? locality.names[0];
}

export function localitySearchLabel(locality: LocalityDefinition): string {
  const he = localityHebrewName(locality);
  if (locality.settlementType === "kibbutz" && !he.includes("קיבוץ")) return `קיבוץ ${he}`;
  if (locality.settlementType === "moshav" && !he.includes("מושב")) return `מושב ${he}`;
  return he;
}

/** Radius for Places locationBias / OSM around: cities wider, kibbutz/moshav tighter. */
export function localitySearchRadiusMeters(locality: LocalityDefinition): number {
  if (locality.settlementType === "city") return 14000;
  if (locality.settlementType === "village") return 8000;
  return 6000;
}

export const ISRAEL_LOCALITIES: readonly LocalityDefinition[] = [
  // NORTH — cities / towns
  { id: "haifa", names: ["Haifa", "חיפה", "حيفا"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.794, lon: 34.9896 },
  { id: "hadera", names: ["Hadera", "חדרה", "الخضيرة"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.434, lon: 34.9196 },
  { id: "krayot", names: ["Krayot", "קריות", "الكريوت"], regionId: "north", settlementType: "city", sector: "jewish", cluster: "krayot", lat: 32.83, lon: 35.08 },
  { id: "acre", names: ["Acre", "Akko", "עכו", "عكا"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.9281, lon: 35.0818 },
  { id: "nahariya", names: ["Nahariya", "נהריה", "نهاريا"], regionId: "north", settlementType: "city", sector: "jewish", lat: 33.0092, lon: 35.0952 },
  { id: "carmiel", names: ["Carmiel", "Karmiel", "כרמיאל", "كرميئيل"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.9186, lon: 35.2951 },
  { id: "tiberias", names: ["Tiberias", "טבריה", "طبريا"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.794, lon: 35.5313 },
  { id: "afula", names: ["Afula", "עפולה", "العفولة"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.6078, lon: 35.2897 },
  { id: "nazareth", names: ["Nazareth", "נצרת", "الناصرة"], regionId: "north", settlementType: "city", sector: "arab", lat: 32.6996, lon: 35.3035 },
  { id: "nof-hagalil", names: ["Nof HaGalil", "נוף הגליל", "נצרת עילית"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.7085, lon: 35.3244 },
  { id: "sakhnin", names: ["Sakhnin", "סח'נין", "סכנין", "سخنين"], regionId: "north", settlementType: "city", sector: "arab", lat: 32.8631, lon: 35.2953 },
  { id: "arraba", names: ["Arraba", "עראבה", "عرابة"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.8506, lon: 35.3389 },
  { id: "tamra", names: ["Tamra", "טמרה", "طمرة"], regionId: "north", settlementType: "city", sector: "arab", lat: 32.85, lon: 35.2 },
  { id: "shefa-amr", names: ["Shefa-Amr", "Shfaram", "שפרעם", "شفاعمرو"], regionId: "north", settlementType: "city", sector: "arab", lat: 32.8058, lon: 35.1697 },
  { id: "um-al-fahm", names: ["Umm al-Fahm", "אום אל-פחם", "أم الفحم"], regionId: "north", settlementType: "city", sector: "arab", lat: 32.5178, lon: 35.1517 },
  { id: "baqa-al-gharbiyye", names: ["Baqa al-Gharbiyye", "באקה אל-גרבייה", "باقة الغربية"], regionId: "north", settlementType: "city", sector: "arab", lat: 32.4194, lon: 35.0428 },
  { id: "yarka", names: ["Yarka", "ירכא", "يركا"], regionId: "north", settlementType: "village", sector: "druze", lat: 32.9536, lon: 35.2122 },
  { id: "kafr-yasif", names: ["Kafr Yasif", "כפר יאסיף", "كفر ياسيف"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.9547, lon: 35.1661 },
  { id: "kafr-manda", names: ["Kafr Manda", "כפר מנדא", "كفر مندا"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.8103, lon: 35.2603 },
  { id: "majd-al-krum", names: ["Majd al-Krum", "מג'ד אל-כרום", "مجد الكروم"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.9211, lon: 35.2536 },
  { id: "deir-al-asad", names: ["Deir al-Asad", "דיר אל-אסד", "دير الأسد"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.9364, lon: 35.2681 },
  { id: "bueine-nujeidat", names: ["Bu'eine Nujeidat", "בועיינה-נוג'ידאת", "البعينة نجيدات"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.805, lon: 35.367 },
  { id: "rameh", names: ["Rameh", "ראמה", "الرامة"], regionId: "north", settlementType: "village", sector: "arab", lat: 32.933, lon: 35.367 },
  { id: "hurfeish", names: ["Hurfeish", "חורפיש", "حرفيش"], regionId: "north", settlementType: "village", sector: "druze", lat: 33.0167, lon: 35.3167 },
  { id: "pekiin", names: ["Peki'in", "פקיעין", "البقيعة"], regionId: "north", settlementType: "village", sector: "druze", lat: 32.974, lon: 35.333 },
  { id: "kfar-kama", names: ["Kfar Kama", "כפר כמא", "كفر كما"], regionId: "north", settlementType: "village", sector: "circassian", lat: 32.721, lon: 35.441 },
  { id: "katzrin", names: ["Katzrin", "קצרין", "كتسرين"], regionId: "north", settlementType: "city", sector: "jewish", cluster: "golan", lat: 32.992, lon: 35.69 },
  { id: "majdal-shams", names: ["Majdal Shams", "מג'דל שמס", "مجدل شمس"], regionId: "north", settlementType: "village", sector: "druze", cluster: "golan", lat: 33.269, lon: 35.771 },
  { id: "masade", names: ["Mas'ade", "מסעדה", "مسعدة"], regionId: "north", settlementType: "village", sector: "druze", cluster: "golan", lat: 33.232, lon: 35.756 },
  { id: "buqata", names: ["Buq'ata", "בוקעאתא", "بقعاثا"], regionId: "north", settlementType: "village", sector: "druze", cluster: "golan", lat: 33.203, lon: 35.777 },
  { id: "safed", names: ["Safed", "צפת"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.9646, lon: 35.496 },
  { id: "yokneam", names: ["Yokneam", "יקנעם עילית"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.6564, lon: 35.1108 },
  { id: "migdal-haemek", names: ["Migdal HaEmek", "מגדל העמק"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.6742, lon: 35.24 },
  { id: "maalot-tarshiha", names: ["Ma'alot-Tarshiha", "מעלות-תרשיחא"], regionId: "north", settlementType: "city", sector: "jewish", lat: 33.0167, lon: 35.2667 },
  { id: "kiryat-ata", names: ["Kiryat Ata", "קריית אתא"], regionId: "north", settlementType: "city", sector: "jewish", cluster: "krayot", lat: 32.8014, lon: 35.1058 },
  { id: "tirat-carmel", names: ["Tirat Carmel", "טירת כרמל"], regionId: "north", settlementType: "city", sector: "jewish", lat: 32.7622, lon: 34.9711 },

  // NORTH — kibbutzim / moshavim (field-sales coverage, not a complete national list)
  { id: "yagur", names: ["Yagur", "יגור"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.7415, lon: 35.0764 },
  { id: "shaar-haamakim", names: ["Sha'ar HaAmakim", "שער העמקים"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.723, lon: 35.113 },
  { id: "gan-shmuel", names: ["Gan Shmuel", "גן שמואל"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.453, lon: 34.95 },
  { id: "maagan-michael", names: ["Ma'agan Michael", "מעגן מיכאל"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.558, lon: 34.917 },
  { id: "mishmar-haemek", names: ["Mishmar HaEmek", "משמר העמק"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.61, lon: 35.142 },
  { id: "ein-harod", names: ["Ein Harod", "עין חרוד"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.56, lon: 35.39 },
  { id: "degania-alef", names: ["Degania Alef", "דגניה א'"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.708, lon: 35.575 },
  { id: "lohamei-hagetaot", names: ["Lohamei HaGeta'ot", "לוחמי הגטאות"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.962, lon: 35.096 },
  { id: "evron", names: ["Evron", "עברון"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 33.0, lon: 35.12 },
  { id: "kabri", names: ["Kabri", "כברי"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 33.021, lon: 35.147 },
  { id: "ramat-yohanan", names: ["Ramat Yohanan", "רמת יוחנן"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.793, lon: 35.122 },
  { id: "hazorea", names: ["Hazorea", "הזורע"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.644, lon: 35.12 },
  { id: "ein-gev", names: ["Ein Gev", "עין גב"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 32.783, lon: 35.64 },
  { id: "kfar-blum", names: ["Kfar Blum", "כפר בלום"], regionId: "north", settlementType: "kibbutz", sector: "jewish", lat: 33.172, lon: 35.608 },
  { id: "nahalal", names: ["Nahalal", "נהלל"], regionId: "north", settlementType: "moshav", sector: "jewish", lat: 32.69, lon: 35.197 },
  { id: "kfar-tavor", names: ["Kfar Tavor", "כפר תבור"], regionId: "north", settlementType: "moshav", sector: "jewish", lat: 32.687, lon: 35.421 },

  // CENTER
  { id: "tel-aviv", names: ["Tel Aviv", "תל אביב", "תל אביב-יפו", "تل أبيب"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0853, lon: 34.7818 },
  { id: "rishon-lezion", names: ["Rishon LeZion", "ראשון לציון", "רשל\"צ"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.973, lon: 34.7925 },
  { id: "petah-tikva", names: ["Petah Tikva", "פתח תקווה", "פ\"ת"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0917, lon: 34.8872 },
  { id: "netanya", names: ["Netanya", "נתניה", "نتانيا"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.3215, lon: 34.8532 },
  { id: "holon", names: ["Holon", "חולון"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0158, lon: 34.7874 },
  { id: "bnei-brak", names: ["Bnei Brak", "בני ברק"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0807, lon: 34.8338 },
  { id: "ramat-gan", names: ["Ramat Gan", "רמת גן"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0684, lon: 34.8248 },
  { id: "herzliya", names: ["Herzliya", "הרצליה"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.1624, lon: 34.8447 },
  { id: "kfar-saba", names: ["Kfar Saba", "כפר סבא"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.175, lon: 34.907 },
  { id: "raanana", names: ["Ra'anana", "רעננה"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.1848, lon: 34.8713 },
  { id: "rehovot", names: ["Rehovot", "רחובות"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.8928, lon: 34.8113 },
  { id: "ramla", names: ["Ramla", "רמלה", "الرملة"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.9284, lon: 34.8642 },
  { id: "lod", names: ["Lod", "לוד", "اللد"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.9516, lon: 34.8961 },
  { id: "tayibe", names: ["Tayibe", "טייבה", "الطيبة"], regionId: "center", settlementType: "city", sector: "arab", lat: 32.2667, lon: 35.0 },
  { id: "tira", names: ["Tira", "טירה", "الطيرة"], regionId: "center", settlementType: "city", sector: "arab", lat: 32.234, lon: 34.95 },
  { id: "kafr-qasim", names: ["Kafr Qasim", "כפר קאסם", "كفر قاسم"], regionId: "center", settlementType: "city", sector: "arab", lat: 32.114, lon: 34.976 },
  { id: "jaljulia", names: ["Jaljulia", "ג'לג'וליה", "جلجولية"], regionId: "center", settlementType: "village", sector: "arab", lat: 32.154, lon: 34.953 },
  { id: "bat-yam", names: ["Bat Yam", "בת ים"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0171, lon: 34.7502 },
  { id: "modiin", names: ["Modi'in", "מודיעין-מכבים-רעות"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.8903, lon: 35.0104 },
  { id: "yavne", names: ["Yavne", "יבנה"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.8783, lon: 34.7402 },
  { id: "givatayim", names: ["Givatayim", "גבעתיים"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0724, lon: 34.8125 },
  { id: "or-yehuda", names: ["Or Yehuda", "אור יהודה"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.0297, lon: 34.8561 },
  { id: "kfar-yona", names: ["Kfar Yona", "כפר יונה"], regionId: "center", settlementType: "city", sector: "jewish", lat: 32.3167, lon: 34.9333 },
  { id: "gedera", names: ["Gedera", "גדרה"], regionId: "center", settlementType: "city", sector: "jewish", lat: 31.814, lon: 34.777 },
  { id: "naan", names: ["Na'an", "נען"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 31.883, lon: 34.859 },
  { id: "palmachim", names: ["Palmachim", "פלמחים"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 31.933, lon: 34.706 },
  { id: "shefayim", names: ["Shefayim", "שפיים"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 32.217, lon: 34.822 },
  { id: "gaash", names: ["Ga'ash", "געש"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 32.229, lon: 34.825 },
  { id: "maabarot", names: ["Ma'abarot", "מעברות"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 32.364, lon: 34.907 },
  { id: "givat-haim", names: ["Givat Haim", "גבעת חיים"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 32.392, lon: 34.932 },
  { id: "eynat", names: ["Einat", "עינת"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 32.082, lon: 34.933 },
  { id: "hulda", names: ["Hulda", "חולדה"], regionId: "center", settlementType: "kibbutz", sector: "jewish", lat: 31.832, lon: 34.883 },
  { id: "kfar-malal", names: ["Kfar Malal", "כפר מל\"ל"], regionId: "center", settlementType: "moshav", sector: "jewish", lat: 32.167, lon: 34.9 },
  { id: "tzofit", names: ["Tzofit", "צופית"], regionId: "center", settlementType: "moshav", sector: "jewish", lat: 32.195, lon: 34.92 },
  { id: "bnei-dror", names: ["Bnei Dror", "בני דרור"], regionId: "center", settlementType: "moshav", sector: "jewish", lat: 32.262, lon: 34.9 },
  { id: "beit-yizhak", names: ["Beit Yitzhak", "בית יצחק"], regionId: "center", settlementType: "moshav", sector: "jewish", lat: 32.33, lon: 34.89 },
  { id: "even-yehuda", names: ["Even Yehuda", "אבן יהודה"], regionId: "center", settlementType: "moshav", sector: "jewish", lat: 32.2725, lon: 34.8878 },

  // SOUTH
  { id: "beer-sheva", names: ["Be'er Sheva", "באר שבע", "ב\"ש", "بئر السبع"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.2518, lon: 34.7913 },
  { id: "ashdod", names: ["Ashdod", "אשדוד"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.8014, lon: 34.6435 },
  { id: "ashkelon", names: ["Ashkelon", "אשקלון", "عسقلان"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.6693, lon: 34.5715 },
  { id: "rahat", names: ["Rahat", "רהט", "رهط"], regionId: "south", settlementType: "city", sector: "arab", lat: 31.3925, lon: 34.7547 },
  { id: "kiryat-gat", names: ["Kiryat Gat", "קריית גת"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.61, lon: 34.7642 },
  { id: "dimona", names: ["Dimona", "דימונה"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.0692, lon: 35.0333 },
  { id: "arad", names: ["Arad", "ערד"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.2589, lon: 35.2128 },
  { id: "sderot", names: ["Sderot", "שדרות"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.5254, lon: 34.596 },
  { id: "netivot", names: ["Netivot", "נתיבות"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.4222, lon: 34.59 },
  { id: "ofakim", names: ["Ofakim", "אופקים"], regionId: "south", settlementType: "city", sector: "jewish", lat: 31.3167, lon: 34.62 },
  { id: "eilat", names: ["Eilat", "אילת", "إيلات"], regionId: "south", settlementType: "city", sector: "jewish", lat: 29.5581, lon: 34.9482 },
  { id: "kuseife", names: ["Kuseife", "כסייפה", "كسيفة"], regionId: "south", settlementType: "village", sector: "arab", lat: 31.245, lon: 35.094 },
  { id: "tel-sheva", names: ["Tel Sheva", "תל שבע", "تل السبع"], regionId: "south", settlementType: "village", sector: "arab", lat: 31.248, lon: 34.86 },
  { id: "hura", names: ["Hura", "חורה", "حورة"], regionId: "south", settlementType: "village", sector: "arab", lat: 31.3, lon: 34.933 },
  { id: "aroer", names: ["Ar'ara BaNegev", "ערערה בנגב", "عرعرة النقب"], regionId: "south", settlementType: "village", sector: "arab", lat: 31.33, lon: 35.02 },
  { id: "hatzerim", names: ["Hatzerim", "חצרים"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.241, lon: 34.717 },
  { id: "sde-boker", names: ["Sde Boker", "שדה בוקר"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 30.874, lon: 34.793 },
  { id: "yotvata", names: ["Yotvata", "יטבתה"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 29.896, lon: 35.06 },
  { id: "ketura", names: ["Ketura", "קטורה"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 29.968, lon: 35.061 },
  { id: "saad", names: ["Sa'ad", "סעד"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.47, lon: 34.534 },
  { id: "alumim", names: ["Alumim", "עלומים"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.452, lon: 34.514 },
  { id: "magen", names: ["Magen", "מגן"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.297, lon: 34.427 },
  { id: "urim", names: ["Urim", "אורים"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.304, lon: 34.523 },
  { id: "nir-am", names: ["Nir Am", "ניר עם"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.52, lon: 34.581 },
  { id: "yad-mordechai", names: ["Yad Mordechai", "יד מרדכי"], regionId: "south", settlementType: "kibbutz", sector: "jewish", lat: 31.588, lon: 34.557 },
  { id: "netiv-haasara", names: ["Netiv HaAsara", "נתיב העשרה"], regionId: "south", settlementType: "moshav", sector: "jewish", lat: 31.569, lon: 34.54 },
  { id: "tkuma", names: ["Tkuma", "תקומה"], regionId: "south", settlementType: "moshav", sector: "jewish", lat: 31.448, lon: 34.554 },

  // JERUSALEM
  { id: "jerusalem", names: ["Jerusalem", "ירושלים", "القدس"], regionId: "jerusalem", settlementType: "city", sector: "jewish", lat: 31.7683, lon: 35.2137 },
  { id: "beit-shemesh", names: ["Beit Shemesh", "בית שמש"], regionId: "jerusalem", settlementType: "city", sector: "jewish", lat: 31.7461, lon: 34.9887 },
  { id: "maale-adumim", names: ["Ma'ale Adumim", "מעלה אדומים"], regionId: "jerusalem", settlementType: "city", sector: "jewish", lat: 31.7767, lon: 35.2986 },
  { id: "mevasseret-zion", names: ["Mevasseret Zion", "מבשרת ציון"], regionId: "jerusalem", settlementType: "city", sector: "jewish", lat: 31.8, lon: 35.148 },
  { id: "abu-gosh", names: ["Abu Ghosh", "אבו גוש", "أبو غوش"], regionId: "jerusalem", settlementType: "village", sector: "arab", lat: 31.806, lon: 35.109 },
  { id: "ein-rafa", names: ["Ein Rafa", "עין ראפה", "عين رافة"], regionId: "jerusalem", settlementType: "village", sector: "arab", lat: 31.79, lon: 35.12 },
  { id: "ramat-rachel", names: ["Ramat Rachel", "רמת רחל"], regionId: "jerusalem", settlementType: "kibbutz", sector: "jewish", lat: 31.738, lon: 35.218 },
  { id: "kiryat-anavim", names: ["Kiryat Anavim", "קריית ענבים"], regionId: "jerusalem", settlementType: "kibbutz", sector: "jewish", lat: 31.81, lon: 35.12 },
  { id: "tzuba", names: ["Tzuba", "צובה"], regionId: "jerusalem", settlementType: "kibbutz", sector: "jewish", lat: 31.784, lon: 35.125 },
  { id: "maale-hachamisha", names: ["Ma'ale HaHamisha", "מעלה החמישה"], regionId: "jerusalem", settlementType: "kibbutz", sector: "jewish", lat: 31.817, lon: 35.109 },
  { id: "tzora", names: ["Tzora", "צרעה"], regionId: "jerusalem", settlementType: "kibbutz", sector: "jewish", lat: 31.776, lon: 34.967 },
  { id: "nachshon", names: ["Nachshon", "נחשון"], regionId: "jerusalem", settlementType: "kibbutz", sector: "jewish", lat: 31.827, lon: 34.956 },
];

export const NORTH_LOCALITIES: readonly LocalityDefinition[] = ISRAEL_LOCALITIES.filter((l) => l.regionId === "north");

export interface RegionAssignmentResult {
  regionId?: string;
  localityId?: string;
  confidence: number;
  mappingSource: "curated-locality-taxonomy";
  ambiguous: boolean;
  matchedName?: string;
}

export function assignRegion(locality: string | undefined, definitions: readonly LocalityDefinition[] = ISRAEL_LOCALITIES): RegionAssignmentResult {
  if (!locality) return { confidence: 0, mappingSource: "curated-locality-taxonomy", ambiguous: true };
  const normalized = normalizeLocation(locality);
  const matches = definitions.filter((entry) => entry.names.some((name) => normalizeLocation(name) === normalized));
  const regions = [...new Set(matches.map((match) => match.regionId))];
  if (matches.length === 0 || regions.length !== 1) return { confidence: 0, mappingSource: "curated-locality-taxonomy", ambiguous: true };
  return { regionId: regions[0], localityId: matches[0].id, confidence: 1, mappingSource: "curated-locality-taxonomy", ambiguous: false, matchedName: matches[0].names[0] };
}
