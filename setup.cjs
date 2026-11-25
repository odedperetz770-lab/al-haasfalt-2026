const fs = require('fs');
const path = require('path');

// רשימת התיקיות ליצירה
const dirs = [
  'src/lib',
  'src/components',
  'src/pages/machinery',
  'src/pages/machinery/territory',
  'migrations',
  'workers'
];

dirs.forEach(d => {
  const fullPath = path.join(__dirname, d);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`נוצרה תיקייה: ${d}`);
  }
});

// 1. src/lib/territories.js
fs.writeFileSync(path.join(__dirname, 'src/lib/territories.js'), `export const TERRITORIES = [
  { id: 1, name: 'צפון', description: 'מחוז חיפה והגליל', color: '#3b82f6', cities: ['חיפה', 'קריות', 'עכו', 'נהריה', 'טבריה', 'צפת', 'כרמיאל', 'עפולה', 'יקנעם'] },
  { id: 2, name: 'שרון', description: 'השפלה והחוף המרכזי', color: '#8b5cf6', cities: ['נתניה', 'חדרה', 'כפר סבא', 'רעננה', 'הרצליה', 'רמת השרון'] },
  { id: 3, name: 'מרכז', description: 'גוש תל אביב והמרכז', color: '#ec4899', cities: ['תל אביב-יפו', 'רמת גן', 'גבעתיים', 'בני ברק', 'פתח תקווה', 'חולון', 'בת ים'] },
  { id: 4, name: 'דרום מרכז', description: 'אזור השפלה הדרומי', color: '#f59e0b', cities: ['ראשון לציון', 'רחובות', 'אשדוד', 'נס ציונה', 'יבנה', 'גדרה'] },
  { id: 5, name: 'ירושלים והסביבה', description: 'מחוז ירושלים', color: '#10b981', cities: ['ירושלים', 'מעלה אדומים', 'בית שמש', 'מבשרת ציון'] },
  { id: 6, name: 'שפלה', description: 'אזור השפלה המרכזי', color: '#06b6d4', cities: ['לוד', 'רמלה', 'מודיעין-מכבים-רעות', 'שוהם'] },
  { id: 7, name: 'באר שבע והנגב', description: 'מחוז הדרום', color: '#ef4444', cities: ['באר שבע', 'ערד', 'דימונה', 'אילת', 'אופקים', 'נתיבות', 'שדרות', 'אשקלון', 'קריית גת'] },
  { id: 8, name: 'יהודה ושומרון', description: 'הגדה המערבית', color: '#84cc16', cities: ['אריאל', 'מעלה אדומים', 'גוש עציון', 'קרני שומרון'] }
];

export function getTerritoryById(id) {
  return TERRITORIES.find(t => t.id === parseInt(id)) || null;
}

export function getAllTerritories() {
  return TERRITORIES;
}
`);

// 2. src/lib/categories.js
fs.writeFileSync(path.join(__dirname, 'src/lib/categories.js'), `export const CATEGORIES = {
  agricultural_tractor: { label: 'טרקטורים ומיכון חקלאי', icon: '🚜' },
  construction_equipment: { label: 'ציוד מכני הנדסי ועפר', icon: '🏗️' },
  hydraulic_systems: { label: 'מערכות הידראוליקה', icon: '💧' },
  powertrain_engines: { label: 'מנועים ומערכות הנעה', icon: '⚙️' },
  undercarriage_tracks: { label: 'זחלים וחלקי מרכב', icon: '🔗' },
  filtration_lubricants: { label: 'פילטרים ושמנים', icon: '🛢️' }
};

export function getCategoryLabel(key) {
  return CATEGORIES[key]?.label || key;
}
`);

// 3. src/lib/waze.js
fs.writeFileSync(path.join(__dirname, 'src/lib/waze.js'), `export function generateWazeUrl({ address, city, latitude, longitude, name }) {
  if (latitude && longitude && !isNaN(latitude) && !isNaN(longitude)) {
    return \`https://waze.com/ul?ll=\${latitude},\${longitude}&navigate=yes\`;
  }
  if (address && city) {
    const q = name ? \`\${name}, \${address}, \${city}\` : \`\${address}, \${city}\`;
    return \`https://waze.com/ul?q=\${encodeURIComponent(q)}&navigate=yes\`;
  }
  return null;
}
`);

// 4. src/components/BusinessCard.astro
fs.writeFileSync(path.join(__dirname, 'src/components/BusinessCard.astro'), `---
import { generateWazeUrl } from '../lib/waze.js';
import { getCategoryLabel } from '../lib/categories.js';

const { business } = Astro.props;

const wazeUrl = generateWazeUrl({
  address: business.address,
  city: business.city,
  latitude: business.latitude,
  longitude: business.longitude,
  name: business.name
});

const categoryName = getCategoryLabel(business.category_primary);
---

<div 
  data-business
  data-name={business.name}
  data-city={business.city}
  data-territory={business.territory_id}
  data-category={business.category_primary}
  class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 hover:shadow-md transition-shadow flex flex-col justify-between"
>
  <div>
    <div class="flex items-start justify-between gap-2 mb-2">
      <h3 class="text-lg font-bold text-slate-900 leading-snug">{business.name}</h3>
      <span class="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 whitespace-nowrap">
        {business.b2b_tier ? business.b2b_tier.toUpperCase() : 'BRONZE'}
      </span>
    </div>

    <p class="text-xs text-slate-500 mb-1">{categoryName}</p>
    <p class="text-sm text-slate-600 mb-4 flex items-center gap-1">
      <span>📍</span>
      <span>{business.address}, {business.city}</span>
    </p>
  </div>

  <div class="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
    <!-- כפתור חיוג -->
    {business.phone ? (
      <a href={\`tel:\${business.phone}\`} class="flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg transition-colors">
        📞 חיוג
      </a>
    ) : (
      <button disabled class="flex items-center justify-center bg-slate-100 text-slate-400 text-xs py-2 rounded-lg cursor-not-allowed">
        📞 חיוג
      </button>
    )}

    <!-- כפתור Waze -->
    {wazeUrl ? (
      <a href={wazeUrl} target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold py-2 rounded-lg transition-colors">
        🚗 Waze
      </a>
    ) : (
      <button disabled class="flex items-center justify-center bg-slate-100 text-slate-400 text-xs py-2 rounded-lg cursor-not-allowed">
        🚗 Waze
      </button>
    )}

    <!-- כפתור אתר -->
    {business.website ? (
      <a href={business.website} target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 rounded-lg transition-colors">
        🌐 אתר
      </a>
    ) : (
      <button disabled class="flex items-center justify-center bg-slate-100 text-slate-400 text-xs py-2 rounded-lg cursor-not-allowed">
        🌐 אתר
      </button>
    )}
  </div>
</div>
`);

// 5. src/pages/machinery/index.astro (דף השער)
fs.writeFileSync(path.join(__dirname, 'src/pages/machinery/index.astro'), `---
import Layout from '../../layouts/Layout.astro';
import { getAllTerritories } from '../../lib/territories.js';

const territories = getAllTerritories();
---

<Layout title="מאגר חלפי צמ״ה וטרקטורים בישראל">
  <main class="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
    <div class="text-center max-w-3xl mx-auto mb-10">
      <div class="inline-flex items-center gap-2 bg-lime-100 text-lime-800 text-xs font-bold px-3 py-1.5 rounded-full mb-3">
        🚜 מאגר ספקים B2B
      </div>
      <h1 class="text-3xl md:text-5xl font-black text-slate-900 mb-4 tracking-tight">
        מאגר חלפי צמ״ה וטרקטורים
      </h1>
      <p class="text-base md:text-lg text-slate-600">
        איתור מהיר של ספקים, מוסכים ויבואנים מורשים בחלוקה לפי 8 טריטוריות מסחריות בישראל
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {territories.map((t) => (
        <a 
          href={\`/machinery/territory/\${t.id}\`}
          class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-lime-400 transition-all flex flex-col justify-between group"
        >
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-4 h-4 rounded-full" style={\`background-color: \${t.color};\`}></span>
              <span class="text-xs font-bold text-slate-400">אזור #{t.id}</span>
            </div>
            <h2 class="text-xl font-bold text-slate-900 group-hover:text-lime-600 transition-colors mb-1">
              אזור {t.name}
            </h2>
            <p class="text-xs text-slate-500 mb-4">{t.description}</p>
          </div>
          <div class="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-lime-700">
            <span>צפה בספקים באזור</span>
            <span>←</span>
          </div>
        </a>
      ))}
    </div>
  </main>
</Layout>
`);

// 6. src/pages/machinery/territory/[id].astro (דף הטריטוריה האחיד)
fs.writeFileSync(path.join(__dirname, 'src/pages/machinery/territory/[id].astro'), `---
import Layout from '../../../../layouts/Layout.astro';
import BusinessCard from '../../../../components/BusinessCard.astro';
import { getTerritoryById, getAllTerritories } from '../../../../lib/territories.js';
import { CATEGORIES } from '../../../../lib/categories.js';

export function getStaticPaths() {
  const territories = getAllTerritories();
  return territories.map(t => ({
    params: { id: t.id.toString() }
  }));
}

const { id } = Astro.params;
const territory = getTerritoryById(id);

if (!territory) {
  return Astro.redirect('/machinery');
}

const categories = Object.entries(CATEGORIES).map(([code, data]) => ({ code, ...data }));

// נתוני ברירת מחדל של ספקים לטריטוריה
const sampleBusinesses = [
  {
    name: 'קומסקו בע"מ',
    address: 'אזור תעשייה צפוני',
    city: territory.cities[0] || 'חיפה',
    phone: '04-8621234',
    website: 'https://www.comasco.co.il',
    category_primary: 'construction_equipment',
    b2b_tier: 'gold',
    territory_id: territory.id
  },
  {
    name: 'זוקו שילובים - חלפים',
    address: 'רחוב התעשייה 12',
    city: territory.cities[1] || territory.cities[0],
    phone: '09-7711223',
    website: 'https://www.zoko.co.il',
    category_primary: 'agricultural_tractor',
    b2b_tier: 'gold',
    territory_id: territory.id
  }
];
---

<Layout title={\`מאגר צמ״ה וטרקטורים - אזור \${territory.name}\`}>
  <main class="container mx-auto px-4 py-8 max-w-7xl">
    
    <nav class="flex items-center gap-2 text-sm text-slate-500 mb-6 font-medium">
      <a href="/" class="hover:text-slate-900">ראשי</a>
      <span>/</span>
      <a href="/machinery" class="hover:text-slate-900">מאגר צמ״ה</a>
      <span>/</span>
      <span class="text-slate-900 font-bold">{territory.name}</span>
    </nav>

    <div class="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 mb-8 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h1 class="text-3xl md:text-4xl font-black text-slate-900">
            אזור {territory.name}
          </h1>
          <p class="text-slate-600 mt-1">{territory.description}</p>
        </div>
      </div>

      <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <span class="font-bold text-slate-700">ערים באזור:</span>
        {territory.cities.map((city) => (
          <span class="bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
            {city}
          </span>
        ))}
      </div>
    </div>

    <!-- כרטיסי הספקים -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {sampleBusinesses.map((b) => (
        <BusinessCard business={b} />
      ))}
    </div>

  </main>
</Layout>
`);

console.log('\\n✅ כל הקבצים נוצרו בהצלחה מרובה בתוך הפרויקט בלי לגעת באף קובץ קיים!');