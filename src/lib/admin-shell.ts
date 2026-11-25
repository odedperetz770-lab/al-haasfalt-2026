// Shared HTML shell/escaping for hand-rendered Worker pages (admin, portals,
// secure links). Extracted from cv-polish-html.ts so other services' pages
// reuse the exact same page chrome instead of duplicating it - see that
// file's own top-of-file comment for why these routes are raw HTML at all
// (the site builds fully static; these need per-request D1 data).

import { DESIGN_TOKENS } from "./design-tokens";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const INTERNAL_PAYLOAD_KEYS = new Set([
  "consentVersion",
  "consentAt",
  "consentSource",
  "analysis",
  "reportGeneratedAt",
  "analysisSource",
]);

/** Two labeled cards so Oded can compare typed intake vs generated text. */
export function renderIntakeGeneratedPair(intakeHtml: string, generatedHtml: string): string {
  return `
    <div class="card" style="border-right:4px solid #2563eb">
      <h2 style="margin-top:0">מה שהלקוח הזין</h2>
      <p class="muted" style="font-size:0.8rem">העתק מהטופס / הקבצים שנשמרו. לא טקסט שנוצר במערכת.</p>
      ${intakeHtml}
    </div>
    <div class="card" style="border-right:4px solid #d97706">
      <h2 style="margin-top:0">מה שהמערכת כתבה</h2>
      <p class="muted" style="font-size:0.8rem">פלט מנוע (Gemini / עונתיות / כללים). אם זה זהה לכל לקוח — זה נפילה כללית, לא התאמה אישית.</p>
      ${generatedHtml}
    </div>`;
}

export function formatScalarPayloadRows(payload: Record<string, unknown>): string {
  const rows = Object.entries(payload)
    .filter(([key, value]) => !INTERNAL_PAYLOAD_KEYS.has(key) && value != null && value !== "" && typeof value !== "object")
    .map(([key, value]) => `<p><strong>${escapeHtml(key)}:</strong> ${escapeHtml(String(value))}</p>`);
  return rows.length ? rows.join("") : `<p class="muted">אין שדות טקסט שמורים מעבר לקבצים.</p>`;
}

export function shell(title: string, bodyHtml: string, headerLabel = "אספלט", options?: { wide?: boolean }): string {
  const mainMax = options?.wide ? "1120px" : "720px";
  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<style>
  :root { --navy:${DESIGN_TOKENS.primaryDark}; --gold:${DESIGN_TOKENS.accentGold}; --grey:${DESIGN_TOKENS.asphaltGrey}; --white:${DESIGN_TOKENS.bgLight}; }
  * { box-sizing: border-box; }
  body { margin:0; font-family:"Heebo",ui-sans-serif,system-ui,sans-serif; background:var(--white); color:var(--grey); line-height:1.6; }
  header { background:var(--navy); color:var(--white); padding:1.5rem 1rem; }
  header h1 { margin:0; font-size:1.25rem; }
  header a { color:var(--white); }
  main { max-width:${mainMax}; margin:0 auto; padding:2rem 1rem; }
  .card { background:var(--white); border:1px solid rgba(10,25,47,0.1); border-radius:12px; padding:1.5rem; margin-bottom:1.5rem; box-shadow:0 1px 3px rgba(10,25,47,0.06); }
  .badge { display:inline-block; background:var(--navy); color:var(--gold); font-weight:700; font-size:0.85rem; padding:0.25rem 0.75rem; border-radius:999px; }
  label { display:block; font-weight:600; margin-bottom:0.4rem; color:var(--grey); }
  input, select, textarea { width:100%; padding:0.6rem 0.75rem; border:1px solid rgba(10,25,47,0.2); border-radius:8px; font-family:inherit; font-size:1rem; margin-bottom:1rem; }
  textarea { resize:vertical; min-height:6rem; }
  button, .btn { display:inline-flex; align-items:center; justify-content:center; background:var(--gold); color:var(--navy); font-weight:700; border:none; border-radius:8px; padding:0.75rem 1.5rem; font-size:1rem; cursor:pointer; text-decoration:none; }
  button:hover, .btn:hover { filter:brightness(1.05); }
  button:disabled { opacity:0.5; cursor:not-allowed; }
  table { width:100%; border-collapse:collapse; }
  th, td { text-align:right; padding:0.6rem; border-bottom:1px solid rgba(10,25,47,0.08); font-size:0.9rem; }
  th { color:var(--grey); opacity:0.7; font-weight:600; }
  tr:hover td { background:rgba(10,25,47,0.02); }
  a { color:var(--grey); }
  .muted { color:var(--grey); opacity:0.65; font-size:0.9rem; }
  .status-msg { padding:0.75rem 1rem; border-radius:8px; margin-bottom:1rem; font-size:0.9rem; }
  .status-msg.error { background:#fef2f2; color:#b91c1c; }
  .status-msg.success { background:#f0fdf4; color:#15803d; }
</style>
</head>
<body>
<header><h1>${escapeHtml(headerLabel)}</h1></header>
<main>${bodyHtml}</main>
</body>
</html>`;
}
