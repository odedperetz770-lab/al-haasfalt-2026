/**
 * Was the right document issued for every Invoice4U payment? (31.12.2026)
 *
 * The clearing log's CreateDocumentType is an internal code (0 on the live terminal for a real receipt), so it is never
 * read. The document itself is: its type, number and total. Runs from the every-minute cron for site-wide clearing and
 * for website orders, looks up to three times a minute apart, and tells Oded once. It never charges, never issues a
 * document, and never holds back a paid service: a failure here is only a mail.
 */
import { findInvoice4uCharge, readInvoice4uDocument, type Invoice4uDocument, type Invoice4uEnv } from "./invoice4u.ts";
import { DEFAULT_SERVICE_PRICES } from "./service-prices.ts";
import { logEvent, type Db } from "./site-orders/db.ts";
import { esc } from "./site-orders/emails.ts";

/**
 * Oded is an exempt dealer (עוסק פטור). Type 3 is what Invoice4U issues for this account ("חשבון קבלה", VAT 0%), and its
 * support confirmed in writing that it is right for him (1.1.2027). Type 2 is a plain receipt. The one place to change it.
 */
export const ALLOWED_DOCUMENTS: readonly number[] = [2, 3];
const NAMES: Record<number, string> = { 1: "חשבונית מס", 2: "קבלה", 3: "חשבון קבלה", 4: "חשבונית זיכוי", 5: "חשבון עסקה", 6: "הזמנת עבודה", 7: "הצעת מחיר", 8: "תעודת משלוח", 9: "הפקדה" };
export const documentName = (type: number): string => NAMES[type] ?? "מסמך לא מוכר";
const LOOKS = 3;
/** Invoice4U not answering is not a missing receipt: keep trying for half an hour first. */
const FAILURES = 30;

export const RECEIPT_TABLE = `CREATE TABLE IF NOT EXISTS receipt_checks (trace_id TEXT PRIMARY KEY, order_id TEXT NOT NULL, looks INTEGER NOT NULL DEFAULT 0, failures INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'wait', doc_type INTEGER, doc_number INTEGER, doc_total REAL, problem TEXT, checked_at TEXT)`;

/** null = fine. Otherwise what is wrong, in words. */
export function documentProblem(doc: Invoice4uDocument, expected: number): string | null {
  if (!ALLOWED_DOCUMENTS.includes(doc.type)) return `הופק מסמך מסוג "${documentName(doc.type)}" (מספר ${doc.number}) במקום קבלה`;
  if (Math.abs(doc.total - expected) > 0.05) return `בקבלה ${doc.number} רשום ${doc.total} ₪, ובהזמנה ${expected} ₪`;
  return null;
}

interface Due { trace_id: string; opened_at: string; order_id: string; amount: number; what: string }
const PENDING = (trace: string) => `NOT EXISTS (SELECT 1 FROM receipt_checks r WHERE r.trace_id = ${trace} AND r.status <> 'wait')`;

export interface ReceiptDeps {
  send(mail: { to: string; subject: string; html: string }): Promise<unknown>;
  now?: () => Date;
}
export async function runReceiptChecks(env: Invoice4uEnv & { DB?: unknown }, deps: ReceiptDeps): Promise<{ fine: number; alerts: number }> {
  const out = { fine: 0, alerts: 0 };
  if (!env.DB || env.I4U_DOCS !== "on") return out;
  const db = env.DB as Db;
  await db.prepare(RECEIPT_TABLE).bind().run();
  // Documents that were read and reported before their type was allowed (70001, 28.12.2026): fine now, without a new mail.
  await db.prepare(`UPDATE receipt_checks SET status = 'ok', problem = NULL WHERE status = 'bad' AND doc_type IN (${ALLOWED_DOCUMENTS.join(", ")}) AND doc_number > 0
    AND EXISTS (SELECT 1 FROM clearing_orders o WHERE o.id = receipt_checks.order_id AND abs(o.amount - receipt_checks.doc_total) <= 0.05)`).bind().run();
  const site = await db.prepare(`SELECT a.trace_id, a.opened_at, a.order_id, o.amount, o.custom_id AS what FROM clearing_attempts a JOIN clearing_orders o ON o.id = a.order_id WHERE a.charged = 1 AND ${PENDING("a.trace_id")} LIMIT 5`).bind().all<Due>();
  // The website-orders tables are created on their first use.
  const web = await db.prepare(`SELECT p.ref AS trace_id, p.created_at AS opened_at, p.order_id, p.amount, '' AS what FROM site_order_payments p WHERE p.provider LIKE 'invoice4u:%' AND p.status IN ('PAID', 'EXTRA') AND p.ref IS NOT NULL AND ${PENDING("p.ref")} LIMIT 5`).bind().all<Due>().catch(() => ({ results: [] as Due[] }));
  for (const d of [...site.results, ...web.results]) {
    const now = deps.now?.() ?? new Date();
    await db.prepare(`INSERT OR IGNORE INTO receipt_checks (trace_id, order_id) VALUES (?, ?)`).bind(d.trace_id, d.order_id).run();
    let doc: Invoice4uDocument | null = null, problem: string | null = null, done = true;
    try {
      const charge = await findInvoice4uCharge(env, { traceId: d.trace_id, openedAt: d.opened_at, now: now.getTime() });
      doc = charge && (await readInvoice4uDocument(env, charge, { openedAt: d.opened_at }));
      // A wrong sum that was charged already has its own alert, so here the document only has to match the charge.
      if (doc) problem = documentProblem(doc, charge!.currency === "ILS" && Math.abs(charge!.amount - d.amount) <= 0.05 ? d.amount : charge!.amount);
      else {
        await db.prepare(`UPDATE receipt_checks SET looks = looks + 1 WHERE trace_id = ?`).bind(d.trace_id).run();
        const row = await db.prepare(`SELECT looks FROM receipt_checks WHERE trace_id = ?`).bind(d.trace_id).first<{ looks: number }>();
        if ((done = (row?.looks ?? 0) >= LOOKS)) problem = "התשלום עבר, אבל לא נמצאה קבלה";
      }
    } catch (e) {
      console.warn("[receipt-check]", e instanceof Error ? e.message : "failed");
      await db.prepare(`UPDATE receipt_checks SET failures = failures + 1 WHERE trace_id = ?`).bind(d.trace_id).run();
      const row = await db.prepare(`SELECT failures FROM receipt_checks WHERE trace_id = ?`).bind(d.trace_id).first<{ failures: number }>();
      if ((done = (row?.failures ?? 0) >= FAILURES)) problem = "לא הצלחנו לקרוא את המסמך מ-Invoice4U. צריך לבדוק שם שהופקה קבלה";
    }
    if (!done) continue;
    const label = d.what ? (DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === d.what.split(":")[0])?.labelHe ?? d.what.split(":")[0]) : "אתר תדמית";
    if (problem) {
      // Marked only after the mail left, so a mail server that is down does not lose the alert.
      try {
        await deps.send({ to: "oded", subject: `[סליקה] צריך לבדוק קבלה: ${label}, ${d.amount} ₪`, html: `<div dir="rtl"><p>${esc(problem)}.</p><p>הזמנה ${esc(d.order_id)}. השירות ללקוח לא נעצר, ולא מחייבים אותו שוב. בודקים את המסמך ב-Invoice4U.</p></div>` });
      } catch {
        continue;
      }
      out.alerts++;
      if (!d.what) await logEvent(db, d.order_id, "system", "צריך לבדוק את המסמך", problem, now.toISOString());
    } else out.fine++;
    await db.prepare(`UPDATE receipt_checks SET status = ?, doc_type = ?, doc_number = ?, doc_total = ?, problem = ?, checked_at = ? WHERE trace_id = ?`).bind(problem ? "bad" : "ok", doc?.type ?? null, doc?.number ?? null, doc?.total ?? null, problem, now.toISOString(), d.trace_id).run();
  }
  return out;
}
