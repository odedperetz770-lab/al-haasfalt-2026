const fs = require('fs');
const path = require('path');

// יצירת התיקיות הנדרשות
const dirs = [
  'src/lib',
  'src/components',
  'src/pages/database',
  'src/pages/database/[category]'
];

dirs.forEach(d => {
  const fullPath = path.join(__dirname, d);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`נוצרה תיקייה: ${d}`);
  }
});

// 1. src/lib/database-categories.js
fs.writeFileSync(path.join(__dirname, 'src/lib/database-categories.js'), `export const DB_CATEGORIES = {
  building_materials: {
    code: 'building_materials',
    name: 'חומרי בניין',
    icon: '🧱',
    description: 'ספקי חומרי גלם, בטון, בלוקים וחומרי בניין בסיסיים'
  },
  technical_supplies: {
    code: 'technical_supplies',
    name: 'אספקה טכנית וכלי עבודה',
    icon: '🛠️',
    description: 'כלי עבודה ידניים וחשמליים, ציוד טכני ואביזרים'
  },
  paint_waterproofing: {
    code: 'paint_waterproofing',
    name: 'צבע, איטום וגבס',
    icon: '🎨',
    description: 'ספקי צבע, יריעות איטום, לוחות גבס ופתרונות גמר'
  },
  metal_cnc: {
    code: 'metal_cnc',
    name: 'ברזל, מתכת ו-CNC',
    icon: '⚙️',
    description: 'עבודות מתכת, פרופילים, חיתוכי לייזר ו-CNC'
  },
  ceramics_plumbing: {
    code: 'ceramics_plumbing',
    name: 'קרמיקה ואינסטלציה',
    icon: '🚰',
    description: 'אריחי קרמיקה, כלים סניטריים, צנרת ואביזרי אינסטלציה'
  },
  electrical: {
    code: 'electrical',
    name: 'חשמל ותאורה',
    icon: '⚡',
    description: 'לוחות חשמל, כבלים, גופי תאורה וציוד חשמלי תעשייתי'
  },
  wood_garden: {
    code: 'wood_garden',
    name: 'עץ, רעפים וגינון',
    icon: '🌳',
    description: 'עץ בנייה, דקים, רעפים, צמחייה וציוד גינון'
  },
  storage_machinery: {
    code: 'storage_machinery',
    name: 'מידוף, אחסון וצמ"ה',
    icon: '🚜',
    description: 'מערכות מידוף תעשייתי, ציוד מכני הנדסי ופתרונות אחסון'
  }
};

export function getCategoryInfo(code) {
  return DB_CATEGORIES[code] || { code, name: code, icon: '📦', description: 'קטגוריה כללית' };
}

export function getAllCategories() {
  return Object.values(DB_CATEGORIES);
}
`);

// 2. src/components/CommercialBusinessCard.astro
fs.writeFileSync(path.join(__dirname, 'src/components/CommercialBusinessCard.astro'), `---
const { business } = Astro.props;
import { getCategoryInfo } from '../lib/database-categories.js';

const categoryInfo = getCategoryInfo(business.category_code || business.category);

// יצירת קישור Waze חכם ומדויק
const wazeQuery = encodeURIComponent(\`\${business.address || ''}, \${business.city || ''}\`);
const wazeUrl = \`https://waze.com/ul?q=\${wazeQuery}&navigate=yes\`;

// טיפול בכתובת אתר
let websiteUrl = business.website;
if (websiteUrl && !websiteUrl.startsWith('http://') && !websiteUrl.startsWith('https://')) {
  websiteUrl = \`https://\${websiteUrl}\`;
}
---

<div 
  class="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col gap-4"
  data-name={business.name.toLowerCase()}
  data-city={business.city.toLowerCase()}
  data-category={business.category_code || business.category}
  data-territory={business.territory_code || business.territory}
>
  <div class="flex items-start justify-between gap-3">
    <div class="flex-1">
      <h3 class="text-lg font-bold text-slate-900 leading-tight mb-1">{business.name}</h3>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-medium border border-amber-100">
          {categoryInfo.icon} {categoryInfo.name}
        </span>
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
          📍 {business.city}
        </span>
        {business.territory && (
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-medium border border-blue-100">
            אזור: {business.territory}
          </span>
        )}
      </div>
    </div>
  </div>

  <div class="space-y-1.5 text-sm text-slate-600">
    {business.address && <p class="flex items-start gap-2"><span class="shrink-0 mt-0.5">🏢</span> {business.address}</p>}
    {business.phone && <p class="flex items-center gap-2 font-medium text-slate-900"><span class="shrink-0">📞</span> {business.phone}</p>}
    {business.contact_person && <p class="flex items-center gap-2"><span class="shrink-0">👤</span> איש קשר: {business.contact_person}</p>}
  </div>

  <div class="grid grid-cols-3 gap-2 mt-2 pt-4 border-t border-slate-100">
    {business.phone ? (
      <a href={\`tel:\${business.phone.replace(/\\D/g, '')}\`} class="flex flex-col items-center justify-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold py-3 rounded-xl transition-colors border border-emerald-200">
        <span class="text-base">📞</span>
        <span class="text-xs">חיוג</span>
      </a>
    ) : (
      <button disabled class="flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 font-semibold py-3 rounded-xl border border-slate-200 cursor-not-allowed">
        <span class="text-base">📞</span>
        <span class="text-xs">אין טלפון</span>
      </button>
    )}

    <a href={wazeUrl} target="_blank" rel="noopener noreferrer" class="flex flex-col items-center justify-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-3 rounded-xl transition-colors border border-blue-200">
      <span class="text-base">🚗</span>
      <span class="text-xs font-bold">Waze</span>
    </a>

    {websiteUrl ? (
      <a href={websiteUrl} target="_blank" rel="noopener noreferrer" class="flex flex-col items-center justify-center gap-1 bg-slate-800 hover:bg-slate-900 text-white font-semibold py-3 rounded-xl transition-colors">
        <span class="text-base">🌐</span>
        <span class="text-xs">אתר</span>
      </a>
    ) : (
      <button disabled class="flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 font-semibold py-3 rounded-xl border border-slate-200 cursor-not-allowed">
        <span class="text-base">🌐</span>
        <span class="text-xs">אין אתר</span>
      </button>
    )}
  </div>
</div>
`);

// 3. src/pages/database/index.astro
fs.writeFileSync(path.join(__dirname, 'src/pages/database/index.astro'), `---
import Layout from '../../layouts/Layout.astro';
import CommercialBusinessCard from '../../components/CommercialBusinessCard.astro';
import { getAllCategories, getCategoryInfo } from '../../lib/database-categories.js';

const url = new URL(Astro.request.url);
const searchQuery = url.searchParams.get('search') || '';
const categoryFilter = url.searchParams.get('category') || '';
const page = parseInt(url.searchParams.get('page') || '1');
const limit = 48;
const offset = (page - 1) * limit;

const db = Astro.locals.DB || Astro.locals.runtime?.env?.DB;

let businesses = [];
let totalFiltered = 0;
let totalAll = 6202;

try {
  if (db) {
    const statsRes = await db.prepare("SELECT COUNT(*) as total FROM businesses WHERE is_active = 1").first();
    if (statsRes?.total) totalAll = statsRes.total;

    let bQuery = "SELECT * FROM businesses WHERE is_active = 1";
    const qParams = [];

    if (searchQuery) {
      bQuery += " AND (name LIKE ? OR city LIKE ? OR address LIKE ?)";
      qParams.push(\`%\${searchQuery}%\`, \`%\${searchQuery}%\`, \`%\${searchQuery}%\`);
    }
    if (categoryFilter) {
      bQuery += " AND (category_code = ? OR category = ?)";
      qParams.push(categoryFilter, categoryFilter);
    }

    bQuery += " ORDER BY verified DESC, id ASC LIMIT ? OFFSET ?";
    qParams.push(limit, offset);

    const res = await db.prepare(bQuery).bind(...qParams).all();
    businesses = res.results || [];

    let cQuery = "SELECT COUNT(*) as total FROM businesses WHERE is_active = 1";
    const cParams = [];
    if (searchQuery) {
      cQuery += " AND (name LIKE ? OR city LIKE ? OR address LIKE ?)";
      cParams.push(\`%\${searchQuery}%\`, \`%\${searchQuery}%\`, \`%\${searchQuery}%\`);
    }
    if (categoryFilter) {
      cQuery += " AND (category_code = ? OR category = ?)";
      cParams.push(categoryFilter, categoryFilter);
    }
    const cRes = await db.prepare(cQuery).bind(...cParams).first();
    totalFiltered = cRes?.total || 0;
  }
} catch (e) {
  console.error("Database query error:", e);
}

const totalPages = Math.ceil(totalFiltered / limit) || 1;

function createPageUrl(p) {
  const params = new URLSearchParams(url.searchParams);
  params.set('page', p.toString());
  return \`/database?\${params.toString()}\`;
}
---

<Layout title="מאגר העסקים המסחרי של ישראל | על האספלט">
  <main class="bg-slate-50 min-h-screen pb-16">
    <div class="bg-slate-900 text-white py-12 px-4">
      <div class="max-w-6xl mx-auto text-center">
        <h1 class="text-3xl md:text-5xl font-black mb-4">מאגר העסקים המסחרי של ישראל</h1>
        <p class="text-slate-300 text-lg mb-8">
          גישה ישירה ל-{totalAll.toLocaleString()} עסקים מאומתים עם ניווט Waze, טלפונים וכתובות.
        </p>

        <form action="/database" method="GET" class="max-w-4xl mx-auto bg-white rounded-2xl p-3 shadow-lg flex flex-col md:flex-row gap-3">
          <div class="flex-1 relative">
            <input 
              type="text" 
              name="search" 
              value={searchQuery}
              placeholder="חפש שם עסק, עיר או כתובת..." 
              class="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none text-slate-900"
            />
          </div>
          
          <select name="category" class="md:w-56 py-3 px-4 rounded-xl border border-slate-200 outline-none text-slate-900 bg-white">
            <option value="">כל הקטגוריות</option>
            {getAllCategories().map(cat => (
              <option value={cat.code} selected={categoryFilter === cat.code}>{cat.icon} {cat.name}</option>
            ))}
          </select>

          <button type="submit" class="bg-lime-500 hover:bg-lime-600 text-slate-900 font-black py-3 px-8 rounded-xl transition-colors">
            חפש במאגר
          </button>
        </form>
      </div>
    </div>

    <div class="max-w-6xl mx-auto px-4 mt-8">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-xl font-bold text-slate-900">
          מציג {businesses.length} עסקים (מתוך {totalFiltered.toLocaleString()} תוצאות)
        </h2>
        {(searchQuery || categoryFilter) && (
          <a href="/database" class="text-sm text-lime-700 hover:underline font-bold">נקה סינונים</a>
        )}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {businesses.map(b => (
          <CommercialBusinessCard business={b} />
        ))}
      </div>

      {totalPages > 1 && (
        <div class="flex justify-center items-center gap-2 mt-12">
          {page > 1 && (
            <a href={createPageUrl(page - 1)} class="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold">← הקודם</a>
          )}
          <span class="px-4 py-2 text-slate-600 font-medium">עמוד {page} מתוך {totalPages}</span>
          {page < totalPages && (
            <a href={createPageUrl(page + 1)} class="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold">הבא →</a>
          )}
        </div>
      )}
    </div>
  </main>
</Layout>
`);

console.log('\\n🎉 מערכת המאגר המסחרי (6,202 עסקים) נוצרה בהצלחה מלאה!');