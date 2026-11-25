/**
 * Manual Bit confirmation. A customer who pays by Bit sends Oded a WhatsApp message; nothing on the
 * server can see that money (Bit has no API here). So release is an explicit human act: Oded checks
 * his own Bit/bank, types the amount he actually received, ticks the confirmation box, and only then
 * does the request flip to PAID (same path as a PayPal capture: ops alert, customer email, drafting).
 * Nothing in this file decides that a payment happened.
 */
import { shell, escapeHtml } from "./admin-shell";
import { serviceName } from "./request-status";

export interface BitCandidate {
  kind: "sr" | "lt";
  id: string;
  orderNo: string | null;
  name: string;
  phone: string;
  email: string;
  service: string;
  status: string;
  createdAt: string;
}

/** Id used in the payments table; unique, so one Bit confirmation can never be applied twice. */
export function bitPaymentRef(id: string): string {
  return `BIT-${id}`;
}

/** Parses the amount Oded typed ("5", "5.00", "5 ₪"). Returns null unless it is a positive number. */
export function parseBitAmount(raw: string): number | null {
  if (/^\s*-/.test(raw)) return null;
  const n = Number(String(raw).replace(/[^\d.,]/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null;
}

/** Israeli mobile for wa.me: 05x-xxxxxxx -> 9725xxxxxxxx. */
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("972")) return d;
  if (d.startsWith("0")) return `972${d.slice(1)}`;
  return d;
}

export function renderBitConfirmPage(args: { rows: BitCandidate[]; q: string; flash?: { ok: boolean; text: string; waHref?: string } }): string {
  const { rows, q, flash } = args;
  const flashHtml = flash
    ? `<div class="card" style="border-right:4px solid ${flash.ok ? "#059669" : "#dc2626"}"><p style="margin:0;font-weight:700">${escapeHtml(flash.text)}</p>${
        flash.waHref ? `<p style="margin:.75rem 0 0"><a class="btn" href="${escapeHtml(flash.waHref)}" target="_blank" rel="noopener">עדכון הלקוח גם בוואטסאפ ←</a></p>` : ""
      }</div>`
    : "";
  const cards = rows
    .map((r) => {
      const wa = r.phone ? waNumber(r.phone) : "";
      const key = `${r.kind}:${r.id}`;
      return `<div class="card" id="c-${escapeHtml(r.id)}">
      <p style="margin:0 0 .25rem"><strong>${escapeHtml(r.name || "ללא שם")}</strong>
        ${r.orderNo ? `<span class="badge" style="margin-inline-start:.5rem">${escapeHtml(r.orderNo)}</span>` : ""}</p>
      <p class="muted" style="margin:0 0 .75rem">${escapeHtml(r.service)} · סטטוס: ${escapeHtml(r.status)} · ${escapeHtml(new Date(r.createdAt).toLocaleString("he-IL"))}</p>
      <p style="margin:0 0 .75rem">${r.phone ? `<a href="tel:${escapeHtml(r.phone)}">${escapeHtml(r.phone)}</a>` : "אין טלפון"}
        ${wa ? ` · <a href="https://wa.me/${escapeHtml(wa)}" target="_blank" rel="noopener">וואטסאפ</a>` : ""}
        ${r.email ? ` · ${escapeHtml(r.email)}` : " · אין מייל"}</p>
      <form method="POST" action="/admin/bit-confirm" style="display:grid;gap:.6rem">
        <input type="hidden" name="key" value="${escapeHtml(key)}" />
        <label>הסכום שנכנס בפועל ב-Bit (₪)
          <input name="amount" inputmode="decimal" required placeholder="לפי מה שמופיע אצלך בביט" style="width:100%;padding:.6rem;border:1px solid #cbd5e1;border-radius:8px" />
        </label>
        <label>שם השולח / אסמכתא (לא חובה)
          <input name="ref" placeholder="כפי שמופיע בהודעת הביט" style="width:100%;padding:.6rem;border:1px solid #cbd5e1;border-radius:8px" />
        </label>
        <label style="display:flex;gap:.5rem;align-items:flex-start;font-weight:600">
          <input type="checkbox" name="confirm" value="1" required style="margin-top:.35rem" />
          <span>בדקתי באפליקציית Bit / בחשבון שלי שהכסף נכנס, והלקוח הזה הוא מי ששילם.</span>
        </label>
        <button type="submit" class="btn" style="justify-self:start">אישור תשלום ושחרור השירות</button>
      </form>
    </div>`;
    })
    .join("");
  const body = `
    <p><a href="/admin">← חזרה לניהול</a> · <a href="/admin/payments">כל התשלומים</a></p>
    ${flashHtml}
    <div class="card">
      <h2 style="margin-top:0">אישור תשלום ב-Bit</h2>
      <p class="muted">הלקוח כתב לך שהעביר ב-Bit? בדוק קודם שהכסף באמת הגיע, ואז אשר כאן. האישור שלך הוא מה ששחרר את השירות: המערכת לא יכולה לראות העברות Bit בעצמה, ולכן לא תאשר שום דבר בלעדיך. אחרי האישור הלקוח מקבל מייל אישור וקישור להזמנה, ואתה מקבל התראה.</p>
      <form method="GET" action="/admin/bit-confirm" style="display:flex;gap:.5rem;flex-wrap:wrap">
        <input name="q" value="${escapeHtml(q)}" placeholder="חיפוש לפי שם, טלפון, מייל או מספר הזמנה" style="flex:1;min-width:220px;padding:.6rem;border:1px solid #cbd5e1;border-radius:8px" />
        <button type="submit" class="btn">חיפוש</button>
      </form>
    </div>
    ${rows.length ? cards : `<div class="card"><p class="muted" style="margin:0">אין כרגע הזמנות שממתינות לתשלום${q ? " שמתאימות לחיפוש" : ""}. אם הלקוח לא מילא טופס באתר, הוא לא ייראה כאן: בקש ממנו למלא את הטופס בשירות, ואז תמצא אותו.</p></div>`}
  `;
  return shell("אישור תשלום ב-Bit - ניהול", body, "אספלט", { wide: false });
}

export function bitServiceLabel(serviceType: string): string {
  return serviceName(serviceType);
}
