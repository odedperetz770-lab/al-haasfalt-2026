/**
 * /admin/launch-check — one screen that says whether the live Worker can take
 * real customers: every binding and secret the paid services depend on.
 * Pure rendering + status model here; the live probes run in worker.ts.
 */

export type CheckLevel = "ok" | "warn" | "fail";

export interface LaunchCheck {
  area: string;
  label: string;
  level: CheckLevel;
  detail: string;
}

const COLORS: Record<CheckLevel, { bg: string; fg: string; icon: string; text: string }> = {
  ok: { bg: "#ecfdf5", fg: "#065f46", icon: "✅", text: "תקין" },
  warn: { bg: "#fffbeb", fg: "#92400e", icon: "⚠️", text: "לתשומת לב" },
  fail: { bg: "#fef2f2", fg: "#991b1b", icon: "❌", text: "חסר" },
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function summarize(checks: LaunchCheck[]): CheckLevel {
  if (checks.some((c) => c.level === "fail")) return "fail";
  if (checks.some((c) => c.level === "warn")) return "warn";
  return "ok";
}

export function renderLaunchCheckPage(checks: LaunchCheck[], generatedAt: string): string {
  const overall = summarize(checks);
  const headline =
    overall === "ok" ? "המערכת מוכנה לקבל לקוחות" : overall === "warn" ? "המערכת עובדת — יש פריטים לתשומת לב" : "יש פריטים חסרים לפני השקה";
  const rows = checks
    .map((c) => {
      const col = COLORS[c.level];
      return `<tr>
        <td style="white-space:nowrap;color:#64748b">${esc(c.area)}</td>
        <td><strong>${esc(c.label)}</strong><div style="color:#475569;font-size:13px;margin-top:2px">${esc(c.detail)}</div></td>
        <td><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${col.bg};color:${col.fg};font-weight:800;font-size:13px;white-space:nowrap">${col.icon} ${col.text}</span></td>
      </tr>`;
    })
    .join("");
  const top = COLORS[overall];
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>בדיקת מוכנות להשקה</title></head>
<body style="margin:0;background:#f8fafc;font-family:Heebo,Arial,sans-serif;color:#0f172a">
<div style="max-width:880px;margin:0 auto;padding:20px">
  <p style="margin:0 0 8px"><a href="/admin" style="color:#2563eb">← חזרה לניהול</a></p>
  <h1 style="margin:0 0 6px;font-size:24px">בדיקת מוכנות להשקה</h1>
  <div style="padding:14px 16px;border-radius:14px;background:${top.bg};color:${top.fg};font-weight:800;margin:12px 0">${top.icon} ${esc(headline)}</div>
  <table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
    <tbody>${rows.replace(/<tr>/g, '<tr style="border-top:1px solid #f1f5f9">').replace(/<td/g, '<td style="padding:10px 12px;vertical-align:top"')}</tbody>
  </table>
  <p style="color:#64748b;font-size:12px;margin-top:10px">נבדק: ${esc(generatedAt)} · הבדיקה אמיתית מול השרת החי (לא מטמון).</p>
</div></body></html>`;
}
