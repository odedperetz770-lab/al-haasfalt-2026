// Database Access Key Security Gate (30-day ASPHALT-XXXX-XXXX access tokens)
import { PRICES } from "../config/prices";

export function generateDatabaseAccessKey(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // exclude easily confused 0/O, 1/I
  const randomChunk = (len: number) => {
    let result = "";
    for (let i = 0; i < len; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };
  return `ASPHALT-${randomChunk(4)}-${randomChunk(4)}`;
}

export async function createDatabaseAccessKey(
  db: D1Database,
  customerEmail: string,
  customerPhone?: string,
  paymentId?: string
): Promise<string> {
  const id = crypto.randomUUID();
  const accessKey = generateDatabaseAccessKey();

  await db.prepare(`
    INSERT INTO database_access_keys (id, access_key, customer_email, customer_phone, payment_id, expires_at)
    VALUES (?, ?, ?, ?, ?, datetime('now', '+30 days'))
  `).bind(id, accessKey, customerEmail, customerPhone || null, paymentId || null).run();

  return accessKey;
}

export async function verifyDatabaseAccessKey(
  db: D1Database,
  accessKey: string
): Promise<boolean> {
  if (!accessKey || typeof accessKey !== "string") return false;
  const cleanKey = accessKey.trim().toUpperCase();
  if (!cleanKey.startsWith("ASPHALT-")) return false;

  try {
    const row = await db.prepare(`
      SELECT id FROM database_access_keys
      WHERE access_key = ? AND expires_at > CURRENT_TIMESTAMP
    `).bind(cleanKey).first();

    return Boolean(row);
  } catch (e) {
    console.warn("[AccessGate] verify key error:", e);
    return false;
  }
}

export function renderDatabasePaywallPage(): string {
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>🔒 מאגר B2B נעול - דרוש קוד גישה | על האספלט</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;800;900&family=Heebo:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Heebo', sans-serif; background-color: #F8FAFC; color: #0F172A; }
    h1, h2, h3 { font-family: 'Rubik', sans-serif; }
  </style>
</head>
<body class="min-h-screen flex items-center justify-center p-4">
  <div class="max-w-xl w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl text-center space-y-8 relative overflow-hidden">
    
    <div class="relative z-10 space-y-4">
      <div class="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center text-4xl mx-auto border border-amber-200 shadow-xs">
        🔒
      </div>

      <span class="inline-block px-4 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 uppercase tracking-wider">
        גישה מוגנת · מאגר עסקים B2B
      </span>

      <h1 class="text-2xl md:text-3xl font-black text-slate-900 leading-tight">
        מאגר הנתונים נעול - נדרש קוד גישה ל-30 ימים
      </h1>

      <p class="text-xs md:text-sm text-slate-600 leading-relaxed font-normal">
        הגישה למאגר B2B המאומת (כולל פילוח לפי ענף וטריטוריה ופרטי קשר עסקיים) מוגנת. הזן קוד גישה בתוקף או רכוש מנוי גישה ב-${PRICES.database_access} ₪ כולל מע״מ לקטגוריה.
      </p>

      <!-- Key Input Box -->
      <div class="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4 text-right">
        <h3 class="text-xs font-bold text-slate-700">הזן קוד גישה שברשותך (פורמט: ASPHALT-XXXX-XXXX):</h3>
        <input type="text" id="paywall-key-input" placeholder="ASPHALT-H8K2-9P5X" class="w-full p-3 bg-white border border-slate-300 rounded-xl text-center font-mono text-lg tracking-wider uppercase font-bold text-slate-900 outline-none focus:border-amber-500 transition-all" />
        <button id="paywall-verify-btn" class="w-full py-3.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer">
          🔓 הפעל גישה למאגר
        </button>
      </div>

      <!-- Purchase Link -->
      <div class="pt-4 border-t border-slate-100 space-y-3">
        <p class="text-xs text-slate-500">אין לך קוד גישה בתוקף?</p>
        <a href="/services/match-employer/" class="inline-block w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 transition-all">
          🛒 רכישת מנוי גישה למאגר (${PRICES.database_access} ₪ כולל מע״מ לקטגוריה) &larr;
        </a>
      </div>
    </div>
  </div>

  <script>
    document.getElementById('paywall-verify-btn')?.addEventListener('click', async () => {
      const input = document.getElementById('paywall-key-input');
      const key = input?.value?.trim();
      if (!key) {
        alert('אנא הזן קוד גישה.');
        return;
      }
      try {
        const res = await fetch('/api/database/verify-key', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessKey: key })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          alert('✓ ' + data.message);
          window.location.reload();
        } else {
          alert('שגיאה: ' + (data.error || 'קוד גישה לא תקין'));
        }
      } catch (e) {
        alert('שגיאת תקשורת ברשת.');
      }
    });
  </script>
</body>
</html>`;
}
