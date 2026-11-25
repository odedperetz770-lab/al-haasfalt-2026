import { shell, escapeHtml } from "../admin-shell";

type PayRow = {
  id: string;
  kind: string;
  amount_ils: number;
  paypal_order_id: string | null;
  company_name: string | null;
  company_tax_id: string | null;
  billing_email: string | null;
  due_at: string | null;
  invoice_no: string | null;
  settled_at: string | null;
  created_at: string;
};

export function renderMatchFinanceQueue(rows: PayRow[]): string {
  const body = `
    <p><a href="/admin/match">&larr; חזרה ל-MATCH</a> · <a href="/admin">ניהול ראשי</a></p>
    <div class="card">
      <h2 style="margin-top:0">תור חשבוניות MATCH — שלי</h2>
      <p class="muted">MATCH חינם בתקופת ההשקה. כאן מופיעים תשלומים קודמים ובדיקות חוזה. מספר חשבונית אמת נרשם כאן.</p>
      ${rows.length === 0 ? `<p class="muted">אין תשלומים בשכבת MATCH עדיין.</p>` : `
      <table>
        <thead><tr><th>סוג</th><th>סכום</th><th>חברה / PayPal</th><th>ח.פ</th><th>לתשלום</th><th>חשבונית</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (r) => `<tr>
            <td>${escapeHtml(r.kind)}</td>
            <td>${r.amount_ils} ₪</td>
            <td>${escapeHtml(r.company_name || r.paypal_order_id || "-")}<br><span class="muted">${escapeHtml(r.billing_email || "")}</span></td>
            <td>${escapeHtml(r.company_tax_id || "-")}</td>
            <td>${r.due_at ? escapeHtml(r.due_at.slice(0, 10)) : "-"}</td>
            <td>${escapeHtml(r.invoice_no || "-")}</td>
            <td>
              <form method="POST" action="/admin/match-finance" style="display:flex;gap:6px;">
                <input type="hidden" name="id" value="${escapeHtml(r.id)}" />
                <input name="invoice_no" placeholder="מס׳ חשבונית" value="${escapeHtml(r.invoice_no || "")}" />
                <button type="submit" class="btn-primary">שמירה</button>
              </form>
            </td>
          </tr>`,
            )
            .join("")}
        </tbody>
      </table>`}
    </div>`;
  return shell("MATCH - חשבוניות", body, "אספלט — תור MATCH לשלי", { wide: true });
}
