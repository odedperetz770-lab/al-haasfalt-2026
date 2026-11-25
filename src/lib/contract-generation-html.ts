import { shell, escapeHtml } from "./admin-shell";
import type { ContractGenerationRow } from "./contract-generation-db";
import { generateContractHtml } from "./contract-generation-template";

const CONTRACT_DOC_STYLE = `
<style>
  .contract-doc { background:#fff; padding:1.5rem; border:1px solid rgba(10,25,47,0.1); border-radius:12px; }
  .contract-doc h1 { font-size:1.4rem; margin-top:0; }
  .contract-doc section { margin-bottom:1.25rem; }
  .contract-doc h2 { font-size:1rem; color:var(--navy); border-bottom:1px solid rgba(10,25,47,0.1); padding-bottom:0.3rem; }
  .contract-doc .tbd { color:#b91c1c; font-style:italic; }
  .contract-doc .todo { color:#b91c1c; font-weight:700; background:#fef2f2; padding:0 .2rem; border-radius:4px; }
  .contract-doc .notice-law small { color:#b45309; font-weight:700; }
  .contract-doc .disclaimer { background:#fffbea; border:1px solid #f5d78e; border-radius:8px; padding:0.75rem; font-size:0.85rem; color:#92620a; }
</style>`;

export function renderContractGenerationAdminDetail(row: ContractGenerationRow): string {
  const preview = row.generated_contract_html || generateContractHtml(row);
  const body = `
    <p><a href="/admin/requests/${row.service_request_id}">&larr; חזרה לבקשה</a></p>
    <div class="card">
      <h1 style="margin-top:0">בקשת הכנת חוזה - ${escapeHtml(row.employer_name)}</h1>
      <p class="muted">מוגש/ת ע"י: ${row.requested_by === "employer" ? "מעסיק" : "עובד/ת"} - ${escapeHtml(row.contact_name)} (${escapeHtml(row.contact_phone)})</p>
      <span class="badge">${escapeHtml(row.status)}</span>
    </div>
    <div class="card">
      <h2 style="margin-top:0">תצוגה מקדימה של הטיוטה (מורכבת אוטומטית מהנתונים שהוזנו)</h2>
      ${CONTRACT_DOC_STYLE}
      ${preview}
    </div>
    <div class="card">
      <h2 style="margin-top:0">הערות מנהל (לא מוצג ללקוח)</h2>
      <form method="POST" action="/admin/contract-generation/${row.id}/approve">
        <textarea name="adminNotes" rows="4" placeholder="הערות פנימיות...">${escapeHtml(row.admin_notes ?? "")}</textarea>
        <button type="submit" style="background:#059669; color:#fff">אישור הטיוטה ושליחה ללקוח</button>
      </form>
    </div>
  `;
  return shell(`הכנת חוזה - ${row.employer_name}`, body, "אספלט - הכנת חוזה עבודה");
}

export function renderContractGenerationPendingPage(): string {
  return shell(
    "הטיוטה בהכנה",
    `<div class="card"><h1 style="margin-top:0">הטיוטה עדיין בהכנה</h1><p>הטיוטה בהכנה ועוברת בדיקות איכות אוטומטיות. תקבלו עדכון במייל ברגע שתהיה מוכנה.</p></div>`,
    "אספלט - הכנת חוזה עבודה",
  );
}

export function renderContractGenerationDeliveryPage(row: ContractGenerationRow): string {
  const html = row.generated_contract_html || generateContractHtml(row);
  const body = `
    <div class="card">
      <h1 style="margin-top:0">הטיוטה שלך מוכנה</h1>
      <p class="muted">הטיוטה הופקה ועברה בדיקות איכות אוטומטיות.</p>
    </div>
    ${CONTRACT_DOC_STYLE}
    ${html}
  `;
  return shell(`הסכם העסקה - ${row.employer_name}`, body, "אספלט - הכנת חוזה עבודה");
}
