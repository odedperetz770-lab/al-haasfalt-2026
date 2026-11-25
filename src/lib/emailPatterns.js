const KNOWN_CITY_DOMAINS = {
  'תל אביב': ['tel-aviv', 'telaviv'],
  'תל-אביב': ['tel-aviv', 'telaviv'],
  'תל אביב-יפו': ['tel-aviv', 'telaviv'],
  'ירושלים': ['jerusalem'],
  'חיפה': ['haifa'],
  'ראשון לציון': ['rishonlezion', 'rishon'],
  'ראשל"צ': ['rishonlezion'],
  'פתח תקווה': ['petah-tikva', 'petah-tiqwa'],
  'אשדוד': ['ashdod'],
  'נתניה': ['netanya'],
  'באר שבע': ['beer-sheva', 'beersheba'],
  'חולון': ['holon'],
  'בני ברק': ['bnei-brak'],
  'רמת גן': ['ramat-gan'],
  'בת ים': ['bat-yam'],
  'הרצליה': ['herzliya'],
  'כפר סבא': ['kfar-saba'],
  'רעננה': ['raanana'],
  'מודיעין': ['modiin'],
  'מודיעין-מכבים-רעות': ['modiin'],
  'רחובות': ['rehovot'],
  'אשקלון': ['ashkelon'],
  'הרצליה פיתוח': ['herzliya'],
  'גבעתיים': ['givatayim'],
  'רמת השרון': ['ramat-hasharon'],
  'הוד השרון': ['hod-hasharon'],
  'לוד': ['lod'],
  'רמלה': ['ramla'],
  'נצרת': ['nazareth'],
  'עכו': ['akko', 'acre'],
  'נהריה': ['nahariya'],
  'טבריה': ['tiberias'],
  'קריית אתא': ['kiryat-ata'],
  'קריית ביאליק': ['kiryat-bialik'],
  'קריית מוצקין': ['kiryat-motzkin'],
  'קריית ים': ['kiryat-yam'],
  'קריית אונו': ['kiryat-ono'],
  'קריית גת': ['kiryat-gat'],
  'אילת': ['eilat'],
  'עפולה': ['afula'],
  'כרמיאל': ['karmiel'],
};

function slugifyCity(cityName) {
  if (!cityName) return ['muni'];
  const trimmed = cityName.trim();
  if (KNOWN_CITY_DOMAINS[trimmed]) {
    return KNOWN_CITY_DOMAINS[trimmed];
  }

  const clean = trimmed
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');

  return clean ? [clean] : ['muni'];
}

export function generatePossibleEmails(city, dept) {
  const cityDomains = slugifyCity(city);
  const prefixes = dept?.englishPrefixes && dept.englishPrefixes.length > 0
    ? dept.englishPrefixes
    : ['pikuah', 'dohot', 'moked', 'hanaya'];

  const results = [];

  for (const domain of cityDomains) {
    for (const prefix of prefixes) {
      results.push(`${prefix}@${domain}.muni.il`);
      results.push(`${prefix}@${domain}.gov.il`);
    }

    results.push(`moked@${domain}.muni.il`);
    results.push(`dohot@${domain}.muni.il`);
    results.push(`pikuah@${domain}.gov.il`);
  }

  return Array.from(new Set(results));
}
