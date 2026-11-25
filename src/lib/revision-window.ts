// Free 72-hour revision loop. Every paid order and every delivered document
// carries a tokenized /revise/<token> link: within 72 hours the customer can
// correct details or add evidence at no charge, and the case goes back to
// Oded's queue. Only the SHA-256 of the token is stored, so a D1 read never
// yields a working link.

import type { D1Database } from "@cloudflare/workers-types";
import { generateSecureToken } from "./secure-token";
import { shell, escapeHtml } from "./admin-shell";

export const REVISION_WINDOW_HOURS = 72;
export const MAX_REVISION_SUBMISSIONS = 3;
export const REVISION_MAX_FILE_BYTES = 10 * 1024 * 1024;

export interface RevisionWindowRow {
  id: string;
  service_request_id: string;
  token_hash: string;
  opened_by: string;
  created_at: string;
  expires_at: string;
  submission_count: number;
  last_submitted_at: string | null;
}

export async function hashRevisionToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function ensureRevisionWindowsTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS revision_windows (
        id TEXT PRIMARY KEY,
        service_request_id TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        opened_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        submission_count INTEGER NOT NULL DEFAULT 0,
        last_submitted_at TEXT
      )`,
    )
    .run();
}

/**
 * Returns a link token for the order's 72h window. If a window for this order
 * is still unexpired, the new token joins it (same expiry, same submission
 * count) instead of starting a fresh 72h - otherwise every confirmation or
 * delivery email would silently extend the free-revision period. Only token
 * hashes are stored, so an earlier email's raw token can't be re-sent; a
 * sibling row with the shared expiry is the reuse.
 */
export async function openRevisionWindow(
  db: D1Database,
  serviceRequestId: string,
  openedBy: "payment" | "delivery",
  nowMs = Date.now(),
  opts: { joinOnly?: boolean } = {},
): Promise<{ token: string; expiresAt: string; reused: boolean; closed?: boolean }> {
  await ensureRevisionWindowsTable(db);
  const nowIso = new Date(nowMs).toISOString();
  const current = await db
    .prepare(
      `SELECT expires_at, submission_count FROM revision_windows
       WHERE service_request_id = ? AND expires_at > ?
       ORDER BY expires_at DESC, submission_count DESC LIMIT 1`,
    )
    .bind(serviceRequestId, nowIso)
    .first<{ expires_at: string; submission_count: number }>();
  // The automatic re-send of a corrected document may only join an open window: it must never
  // start a fresh 72h with a fresh quota (endless free rewrites).
  if (!current && opts.joinOnly) return { token: "", expiresAt: new Date(nowMs).toISOString(), reused: false, closed: true };
  const token = generateSecureToken();
  const expiresAt = current?.expires_at ?? new Date(nowMs + REVISION_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
  await db
    .prepare(
      `INSERT INTO revision_windows (id, service_request_id, token_hash, opened_by, created_at, expires_at, submission_count)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(crypto.randomUUID(), serviceRequestId, await hashRevisionToken(token), openedBy, nowIso, expiresAt, Number(current?.submission_count ?? 0))
    .run();
  return { token, expiresAt, reused: !!current };
}

export async function resolveRevisionWindow(db: D1Database, token: string): Promise<RevisionWindowRow | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  await ensureRevisionWindowsTable(db);
  const row = await db
    .prepare(`SELECT * FROM revision_windows WHERE token_hash = ?`)
    .bind(await hashRevisionToken(token))
    .first<RevisionWindowRow>();
  return row ?? null;
}

/**
 * Read-only: the order's latest window (never opens one). Used by the download page
 * to show the counter; the latest = furthest expiry, then the highest count.
 */
export async function findRevisionWindowForRequest(db: D1Database, serviceRequestId: string): Promise<RevisionWindowRow | null> {
  await ensureRevisionWindowsTable(db);
  const row = await db
    .prepare(
      `SELECT * FROM revision_windows WHERE service_request_id = ?
       ORDER BY expires_at DESC, submission_count DESC LIMIT 1`,
    )
    .bind(serviceRequestId)
    .first<RevisionWindowRow>();
  return row ?? null;
}

export type RevisionWindowState = "open" | "expired" | "exhausted";

export function revisionWindowState(row: Pick<RevisionWindowRow, "expires_at" | "submission_count">, nowMs = Date.now()): RevisionWindowState {
  if (nowMs >= Date.parse(row.expires_at)) return "expired";
  if (row.submission_count >= MAX_REVISION_SUBMISSIONS) return "exhausted";
  return "open";
}

/**
 * Atomic: only counts the submission if the window is still open at write
 * time. Counts against every token of the same window (same order + expiry),
 * so links from several emails share one quota.
 */
export async function recordRevisionSubmission(db: D1Database, windowId: string, nowMs = Date.now()): Promise<boolean> {
  const now = new Date(nowMs).toISOString();
  const { results } = await db
    .prepare(
      `UPDATE revision_windows SET submission_count = submission_count + 1, last_submitted_at = ?
       WHERE service_request_id = (SELECT service_request_id FROM revision_windows WHERE id = ?)
         AND expires_at = (SELECT expires_at FROM revision_windows WHERE id = ?)
         AND expires_at > ? AND submission_count < ?
       RETURNING id`,
    )
    .bind(now, windowId, windowId, now, MAX_REVISION_SUBMISSIONS)
    .all<{ id: string }>();
  return (results ?? []).some((r) => r.id === windowId);
}

export function revisionUrl(origin: string, token: string): string {
  return new URL(`/revise/${token}`, origin).toString();
}

/** Email block appended to confirmation / delivery emails. */
/** What "fixing" means differs per service: no evidence talk where nothing is uploaded. */
export function revisionCopy(serviceType?: string): { title: string; body: string; button: string; text: string } {
  switch (serviceType) {
    case "right_timing":
      return {
        title: "פרט לא מדויק? 72 שעות לתקן — בלי תשלום נוסף",
        body: "תאריך או שעת לידה, עיר לידה או ניסוח הדילמה — מעדכנים כאן והדוח יחושב מחדש, עד",
        button: "עדכון פרטי הלידה / הדילמה",
        text: "פרט לא מדויק בפרטי הלידה או בדילמה? יש 72 שעות לעדכן בלי תשלום נוסף:",
      };
    case "cv_polish":
    case "cv_executive":
      return {
        title: "רוצים לעדכן משהו? 72 שעות לתקן — בלי תשלום נוסף",
        body: "גרסה עדכנית של קורות החיים, תפקיד יעד אחר או פרט שהשתנה — מעדכנים כאן עד",
        button: "עדכון קורות חיים / פרטים",
        text: "רוצים לעדכן את קורות החיים או את תפקיד היעד? יש 72 שעות לעדכן בלי תשלום נוסף:",
      };
    case "interview_prep":
    case "candidate_screening":
      return {
        title: "רוצים לעדכן פרט? 72 שעות לתקן — בלי תשלום נוסף",
        body: "פרט שהשתנה או מידע נוסף — מעדכנים כאן עד",
        button: "עדכון פרטים",
        text: "רוצים לעדכן פרט? יש 72 שעות לעדכן בלי תשלום נוסף:",
      };
    case "driver_shield":
      return {
        title: "טעות בפרטי הדוח? 72 שעות לתקן — בלי תשלום נוסף",
        body: "מספר דוח לא נכון, תאריך, או צילום ששכחתם לצרף — מעדכנים כאן עד",
        button: "עדכון פרטים / העלאת צילום",
        text: "טעות בפרטי הדוח או צילום חסר? יש 72 שעות לעדכן בלי תשלום נוסף:",
      };
    default:
      return {
        title: "טעות בפרטים? חסר מסמך? 72 שעות לתקן — בלי תשלום נוסף",
        body: "פרט שהשתנה או מסמך ששכחתם לצרף — מעדכנים כאן עד",
        button: "עדכון פרטים / הוספת מסמך",
        text: "טעות בפרטים או מסמך חסר? יש 72 שעות לעדכן בלי תשלום נוסף:",
      };
  }
}

export function revisionEmailBlockHtml(url: string, expiresAtIso: string, serviceType?: string): string {
  const until = new Date(expiresAtIso).toLocaleString("he-IL", {
    timeZone: "Asia/Jerusalem",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const c = revisionCopy(serviceType);
  return `<div dir="rtl" style="margin:18px 0;padding:14px 16px;border:1px solid #f4a236;border-radius:10px;background:#fffaf0;color:#1a2a4a;font-family:Heebo,Arial,sans-serif;">
  <p style="margin:0 0 6px;font-weight:800;">${escapeHtml(c.title)}</p>
  <p style="margin:0 0 10px;font-size:14px;">${escapeHtml(c.body)} ${escapeHtml(until)}.</p>
  <a href="${escapeHtml(url)}" style="display:inline-block;background:#f4a236;color:#1a2a4a;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">${escapeHtml(c.button)}</a>
</div>`;
}

export function revisionEmailBlockText(url: string, serviceType?: string): string {
  return `${revisionCopy(serviceType).text} ${url}`;
}

/**
 * Whether /documents/view may show the document. A completed order always; a
 * reopened one (PAID / IN_PROGRESS after a free-revision submit) keeps showing the
 * version the customer already received until the corrected one is sent, but only
 * if a delivery really happened (wasDocumentDelivered); a paid, not yet released
 * order keeps the "in preparation" page.
 */
export function canViewDeliveredDocument(status: string, wasDelivered: boolean): boolean {
  if (status === "COMPLETED") return true;
  return (status === "PAID" || status === "IN_PROGRESS") && wasDelivered;
}

/**
 * Screen-only panel on the delivered document page: submissions left, a live
 * countdown (inline script, reads data-expires) and the button to the revise form.
 * Hidden in print; never part of the Word / PDF files.
 */
export function revisionPanelHtml(args: {
  state: RevisionWindowState;
  expiresAt: string;
  submissionsLeft: number;
  reviseUrl: string;
  pending?: boolean;
}): string {
  // TODO: תוכן ממתין לאישור עודד (all customer-facing lines of this panel, incl. the countdown wording "שעתיים ו-5 דקות")
  const pending = args.pending
    ? `<p class="rv-pending">${escapeHtml("גרסה מתוקנת בהכנה. הגרסה הנוכחית נשארת זמינה עד שהחדשה תישלח.")}</p>`
    : "";
  const css = `<style>.rv-panel{box-sizing:border-box;max-width:760px;margin:24px auto;padding:16px 18px;background:#fff;border:1px solid #e4d9d3;border-radius:12px;color:#3b2a25;font-family:Heebo,Arial,sans-serif;font-size:16px;line-height:1.6;text-align:right}.rv-panel p{margin:0 0 8px}.rv-panel .rv-title{font-weight:700;color:#1A52A6}.rv-panel .rv-pending{font-weight:600}.rv-panel .rv-quiet{margin:0;color:#6b5a54}.rv-panel a.rv-btn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:48px;padding:0 20px;margin-top:6px;background:#1A52A6;color:#fff;border-radius:10px;font-size:16px;font-weight:700;text-decoration:none}@media print{.rv-panel{display:none!important}}</style>`;
  if (args.state !== "open") {
    const why = args.state === "expired" ? "חלון 72 השעות לתיקון בחינם נסגר." : "נוצלו כל התיקונים בחינם.";
    return `${css}<section class="rv-panel" dir="rtl" aria-label="תיקון בחינם">${pending}<p class="rv-quiet">${escapeHtml(why)}</p></section>`;
  }
  const left = Math.max(0, Math.min(MAX_REVISION_SUBMISSIONS, Math.floor(args.submissionsLeft)));
  const script = `<script>(function(){function t(){var els=document.querySelectorAll(".rv-panel [data-expires]");for(var i=0;i<els.length;i++){var e=els[i],ms=Date.parse(e.getAttribute("data-expires"))-Date.now();if(ms<=0){e.textContent="החלון נסגר"}else{var m=Math.floor(ms/60000),h=Math.floor(m/60),r=m%60,hs=h===1?"שעה":h===2?"שעתיים":h+" שעות",ms2=r===1?"דקה":r+" דקות";e.textContent=h>0?(r>0?hs+" ו-"+ms2:hs):ms2}}}t();setInterval(t,30000)})();</script>`;
  return `${css}<section class="rv-panel" dir="rtl" aria-label="תיקון בחינם">${pending}<p class="rv-title">${escapeHtml(`נשארו ${left} מתוך ${MAX_REVISION_SUBMISSIONS} תיקונים בחינם`)}</p><p>${escapeHtml("הזמן שנותר:")} <strong data-expires="${escapeHtml(args.expiresAt)}">--</strong></p><a class="rv-btn" href="${escapeHtml(args.reviseUrl)}">${escapeHtml("בקשת תיקון")}</a></section>${script}`;
}

export function renderRevisionPage(args: {
  token: string;
  state: RevisionWindowState;
  contactName: string;
  serviceName: string;
  caseId: string;
  expiresAt: string;
  submissionsLeft: number;
  errorMessage?: string;
  successMessage?: string;
  /** Form target; defaults to /revise/<token>. */
  action?: string;
}): string {
  const title = "עדכון פרטים בפנייה — על האספלט";
  if (args.state !== "open") {
    const why =
      args.state === "expired"
        ? "חלון 72 השעות לתיקון בחינם נסגר."
        : "נוצלו כל העדכונים בחלון הזה.";
    return shell(
      title,
      `<div class="card"><h2>${escapeHtml(why)}</h2>
        <p>צריך לשנות עוד משהו בפנייה #${escapeHtml(args.caseId)}? כתבו לנו דרך <a href="https://al-haasfalt.com/contact/">עמוד יצירת הקשר</a> עם מספר הפנייה.</p></div>`,
    );
  }
  const until = new Date(args.expiresAt).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });
  return shell(
    title,
    `<div class="card">
      <h2>שלום ${escapeHtml(args.contactName)}</h2>
      <p>פנייה #${escapeHtml(args.caseId)} · ${escapeHtml(args.serviceName)}</p>
      <p>כאן מתקנים פרט שגוי או מוסיפים ראיה. זה חינם עד ${escapeHtml(until)}. נשארו ${args.submissionsLeft} עדכונים.</p>
      ${args.successMessage ? `<div class="status-msg success">${escapeHtml(args.successMessage)}</div>` : ""}
      ${args.errorMessage ? `<div class="status-msg error">${escapeHtml(args.errorMessage)}</div>` : ""}
      <form method="POST" action="${escapeHtml(args.action ?? `/revise/${encodeURIComponent(args.token)}`)}" enctype="multipart/form-data">
        <label for="message">מה לתקן או להוסיף?</label>
        <textarea id="message" name="message" rows="5" maxlength="4000" required placeholder="למשל: מספר הדוח הנכון הוא ..., צירפתי קבלה מהתחנה"></textarea>
        <label for="file" style="margin-top:1rem">קובץ ראיה (לא חובה) — PDF, תמונה או Word עד 10MB</label>
        <input id="file" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx" />
        <button type="submit" style="margin-top:1rem">שליחת העדכון</button>
      </form>
    </div>`,
  );
}
