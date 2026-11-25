// Hand-rendered HTML for the CV Polish client portal and admin surfaces.
// These routes are served directly from the Worker (see worker.ts) rather
// than as Astro pages, because the site builds fully static (no SSR
// adapter) and these pages need per-request data from D1. Styled to match
// the site's Design System v2 palette (Navy/Gold/Asphalt Grey/White) but
// intentionally simpler than the marketing pages - this is a utility
// surface, not a page prospective clients browse.

import { DATABASE_TERRITORIES, daysLeft, DATABASE_ACCESS_DAYS, type DatabaseSubscriptionRow } from "./database-access";
import type { ServiceRequestRow, CvFileRow, FollowUpRow } from "./cv-polish-db";
import type { EventLogRow } from "./event-log";
import { MAX_REVISIONS } from "./cv-polish-config";
import { FOLLOW_UP_RESPONSE_OPTIONS, MAX_FOLLOW_UPS } from "./followup-config";
import { cvIntakeExtraHtml } from "./cv-intake-fields";
import { shell as sharedShell, escapeHtml, formatScalarPayloadRows, renderIntakeGeneratedPair } from "./admin-shell";
import { INTERVIEW_PREP_KIT } from "../data/interview-prep-kit";
import { SERVICE_LABELS } from "./google-operations/service-labels";
import { ODED_OPS_EMAIL, SHELLY_GMAIL } from "./ops-contacts";
import type { PaymentListRow } from "./payments-db";
import type { LabelMappingRow } from "./google-operations/d1-adapter";

const STATUS_LABELS: Record<string, string> = {
  NEW: "התקבל",
  IN_REVIEW: "בבדיקה",
  IN_PROGRESS: "בעבודה",
  WAITING_MANAGER_APPROVAL: "ממתין לאישור מנהל",
  PAID: "שולם",
  WAITING_FOR_CLIENT: "ממתין לתגובתך",
  COMPLETED: "הושלם",
  CLOSED: "סגור",
};

const SERVICE_TYPE_ICONS: Record<string, string> = {
  cv_polish: "📄",
  cv_executive: "💼",
  interview_prep: "🎤",
  before_sign: "✍️",
  candidate_screening: "🎥",
  match_candidate: "🔍",
  match_employer: "🏢",
  contract_generation: "📝",
  lecture_inquiry: "🎓",
  right_timing: "🔮",
  driver_shield: "🚔",
  home_lead: "🏠",
  consulting_inquiry: "💬",
  circle_inquiry: "🔵",
  goready: "⚖️",
  employer_claim: "📋",
  database_access: "🗂️",
  small_claim_filing: "🧾",
  statement_of_defense: "🛡️",
  customer_account: "👤",
  contact_inquiry: "✉️",
};

/** Dedicated deeper tools that go beyond the generic requests table for a service. */
const SERVICE_DEEP_LINKS: Record<string, { href: string; label: string }> = {
  match_candidate: { href: "/admin/match", label: "דשבורד MATCH המלא" },
  match_employer: { href: "/admin/match", label: "דשבורד MATCH המלא" },
};

const SERVICE_TYPE_LABELS: Record<string, string> = {
  cv_polish: "שדרוג קורות חיים",
  cv_executive: "קורות חיים לבכירים",
  interview_prep: "הכנה לראיון עבודה",
  before_sign: "לפני שחותמים",
  candidate_screening: "סינון מועמדים סופי",
  match_candidate: "MATCH - מחפש עבודה",
  match_employer: "MATCH - מעסיק",
  contract_generation: "הכנת חוזה עבודה",
  lecture_inquiry: "פנייה להזמנת הרצאה",
  right_timing: "הזמן הנכון",
  driver_shield: "מגן נהג",
  home_lead: "ליד מדף הבית",
  consulting_inquiry: "ייעוץ ארגוני",
  circle_inquiry: "מעגלי סוכנים",
  goready: "מגיעים מוכנים — תיק ראיות",
  employer_claim: "תביעת מעביד",
  database_access: "מאגר B2B",
  payment: "תשלום",
  small_claim_filing: "הגשת תביעה קטנה",
  statement_of_defense: "כתב הגנה בתביעה קטנה",
  customer_account: "הרשמה/חשבון",
  contact_inquiry: "פנייה מהאתר",
};

function waMeFromIlPhone(phone: string): string | null {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("972") && d.length >= 11) return `https://wa.me/${d}`;
  if (d.startsWith("0") && d.length >= 9) return `https://wa.me/972${d.slice(1)}`;
  return null;
}

function shell(title: string, bodyHtml: string, wide = false, brand = "אספלט — ניהול"): string {
  return sharedShell(title, bodyHtml, brand, { wide });
}

export function renderPortalPage(args: {
  serviceRequest: ServiceRequestRow;
  latestFile: CvFileRow | null;
  files?: CvFileRow[];
  token: string;
  errorMessage?: string;
  successMessage?: string;
}): string {
  const { serviceRequest, latestFile, files = [], token, errorMessage, successMessage } = args;
  const revisionsLeft = MAX_REVISIONS - serviceRequest.revision_count;
  const canRequestRevision = !!latestFile && latestFile.version_number >= 1 && revisionsLeft > 0 && serviceRequest.status === "WAITING_FOR_CLIENT";
  let aiFailedMsg = "";
  let canRetryNoCharge = false;
  try {
    const parsedPayload = JSON.parse(serviceRequest.payload_json || "{}");
    if (parsedPayload?.translationError) aiFailedMsg = String(parsedPayload.translationError);
    else if (parsedPayload?.aiJobFailed) aiFailedMsg = String(parsedPayload.aiJobFailed);
    canRetryNoCharge = Boolean(aiFailedMsg && (parsedPayload?.retryAiJob || parsedPayload?.aiJob));
  } catch { }

  const retryBtnHtml = canRetryNoCharge
    ? `<form method="POST" action="/cv-polish/portal/${encodeURIComponent(token)}/retry" style="margin-top:0.75rem"><button type="submit" class="btn">נסה שוב הפקה (ללא חיוב נוסף)</button></form>`
    : "";

  const messages = [
    errorMessage ? `<div class="status-msg error">${escapeHtml(errorMessage)}</div>` : "",
    aiFailedMsg ? `<div class="status-msg error">הפקת הקבצים או התרגום נכשלו ולכן לא נמסר קובץ בשפה שגויה (${escapeHtml(aiFailedMsg)}).${retryBtnHtml}<p style="margin-top:0.5rem">ניתן לנסות שוב ללא חיוב נוסף, או לפנות לתמיכה דרך <a href="https://al-haasfalt.com/contact/">עמוד יצירת הקשר</a> עם מספר ההזמנה.</p></div>` : "",
    successMessage ? `<div class="status-msg success">${escapeHtml(successMessage)}</div>` : "",
  ].join("");

  const docxFile = files.filter((f) => f.version_number >= 1 && f.mime_type.includes("wordprocessingml")).pop();
  const pdfFile = files.filter((f) => f.version_number >= 1 && f.mime_type === "application/pdf").pop();

  const portalStatusLabel = aiFailedMsg
    ? (docxFile && pdfFile ? "הקבצים מוכנים · שליחת הקישור במייל נכשלה" : "הפקה נכשלה — נדרש טיפול")
    : (docxFile && pdfFile) && (serviceRequest.status === "WAITING_FOR_CLIENT" || serviceRequest.status === "COMPLETED")
      ? "הופק ונמסר — מוכן להורדה"
      : serviceRequest.status === "PAID"
        ? "שולם — בהפקה אוטומטית"
        : serviceRequest.status === "WAITING_MANAGER_APPROVAL"
          ? "ממתין להשלמת תשלום"
          : (STATUS_LABELS[serviceRequest.status] ?? serviceRequest.status);

  const fileSection = (docxFile && pdfFile)
    ? `<p>הגרסה המשודרגת מוכנה: <strong>קורות חיים משודרגים להורדה</strong></p>
       <p class="muted">גרסה שהופקה אוטומטית במערכת — מבוססת על מה שהוזן, בלי המצאת הישגים.</p>
       <div style="display:flex;flex-wrap:wrap;gap:0.6rem;margin-top:0.75rem">
         ${docxFile ? `<a class="btn" href="/cv-polish/portal/${encodeURIComponent(token)}/download?format=docx" download="cv-upgraded-he.docx">הורדת קובץ Word (.docx)</a>` : ""}
         ${pdfFile ? `<a class="btn" href="/cv-polish/portal/${encodeURIComponent(token)}/download?format=pdf" download="${escapeHtml(pdfFile.original_filename || "cv-upgraded.pdf")}">הורדת קובץ PDF (.pdf)</a>` : ""}
       </div>
       <p class="muted" style="margin-top:0.5rem">קובץ ה־PDF כולל את התבנית והגוון שנבחרו; קובץ ה־Word (.docx) מופק בעימוד חד־טורי נוח לעריכה עם הגוון והתוכן המלא.</p>`
    : latestFile
    ? `<p>הגרסה הנוכחית: <strong>${latestFile.version_number === 0 ? "קורות החיים המקוריים שלך" : `טיוטת שדרוג ${latestFile.version_number} (מהקלט וממנוע ATS)`}</strong></p>
         <p class="muted">${latestFile.version_number === 0 ? "הטיוטה תישלח אחרי העיבוד האוטומטי." : "גרסה שהופקה במערכת — מבוססת על מה שהוזן, בלי המצאת הישגים."}</p>
         <a class="btn" href="/cv-polish/portal/${encodeURIComponent(token)}/download">הורדת הקובץ</a>`
    : `<p class="muted">עדיין לא הועלתה גרסה.</p>`;

  const revisionSection = canRequestRevision
    ? `<h2>בקשת תיקון</h2>
       <p class="muted">נותרו לך ${revisionsLeft} סבבי תיקונים.</p>
       <form method="POST" action="/cv-polish/portal/${encodeURIComponent(token)}/revision">
         <label for="message">מה תרצה שאשנה או אשפר?</label>
         <textarea id="message" name="message" required></textarea>
         <button type="submit">שלח בקשת תיקון</button>
       </form>`
    : latestFile && latestFile.version_number >= 1
      ? `<p class="muted">${revisionsLeft <= 0 ? "נוצלו כל סבבי התיקונים הזמינים (2)." : "אין כרגע אפשרות לבקש תיקון נוסף."}</p>`
      : "";

  const body = `
    <div class="card">
      <span class="badge">${escapeHtml(portalStatusLabel)}</span>
      <h2 style="margin-top:1rem">שלום ${escapeHtml(serviceRequest.contact_name)}</h2>
      ${messages}
      ${fileSection}
    </div>
    ${revisionSection ? `<div class="card">${revisionSection}</div>` : ""}

    <div class="card" style="border-[#F97316] border-2 bg-gradient-to-br from-white to-orange-50/30">
      <span class="badge" style="background:#F97316;color:#ffffff">נספח חובה - ערכת הכנה טקטית</span>
      <h2 style="margin-top:0.75rem;color:#0F172A;font-weight:800">${escapeHtml(INTERVIEW_PREP_KIT.title)}</h2>
      <p class="muted" style="margin-bottom:1.5rem">${escapeHtml(INTERVIEW_PREP_KIT.subtitle)}</p>

      <h3 style="color:#1F5FBF;font-size:1.1rem;margin-bottom:0.75rem">1. תסריטי זהב קצרים (Field Sales Roleplay Kit)</h3>
      <div style="display:grid;grid-template-cols:1fr;gap:1rem;margin-bottom:1.5rem">
        ${INTERVIEW_PREP_KIT.scripts.map((s) => `
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:1rem;box-shadow:0 2px 4px rgba(0,0,0,0.04)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem">
              <strong style="color:#0F172A;font-size:0.95rem">${escapeHtml(s.title)}</strong>
              <span style="background:#e0f2fe;color:#1F5FBF;font-size:0.75rem;font-weight:700;padding:2px 8px;border-radius:999px">${escapeHtml(s.scenario)}</span>
            </div>
            <p style="background:#f8fafc;border-right:3px solid #F97316;padding:0.75rem;font-size:0.9rem;color:#1e293b;line-height:1.5;margin-bottom:0.5rem">
              ${escapeHtml(s.script)}
            </p>
            <span style="font-size:0.8rem;color:#475569">💡 <strong>דגש מרכזי:</strong> ${escapeHtml(s.keyTakeaway)}</span>
          </div>
        `).join("")}
      </div>

      <h3 style="color:#1F5FBF;font-size:1.1rem;margin-bottom:0.75rem">2. כללי עשה/אל-תעשה לשיחה טלפונית ולראיון</h3>
      <div style="display:grid;grid-template-cols:1fr;gap:0.75rem;margin-bottom:1.5rem">
        ${INTERVIEW_PREP_KIT.phoneRules.map((rule) => `
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:0.85rem">
            <strong style="display:block;color:#0F172A;margin-bottom:0.4rem">${escapeHtml(rule.title)}</strong>
            <div style="color:#166534;font-size:0.85rem;margin-bottom:0.3rem">🟢 <strong>עשה:</strong> ${escapeHtml(rule.doText)}</div>
            <div style="color:#991b1b;font-size:0.85rem">🔴 <strong>אל תעשה:</strong> ${escapeHtml(rule.dontText)}</div>
          </div>
        `).join("")}
      </div>

      <h3 style="color:#1F5FBF;font-size:1.1rem;margin-bottom:0.75rem">3. דגשים לצילום וידאו סינון בשירות מגיעים מוכנים</h3>
      <div style="display:grid;grid-template-cols:1fr;gap:0.75rem">
        ${INTERVIEW_PREP_KIT.videoTips.map((tip) => `
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:0.85rem">
            <strong style="display:block;color:#0F172A;margin-bottom:0.4rem">${escapeHtml(tip.title)}</strong>
            <div style="color:#166534;font-size:0.85rem;margin-bottom:0.3rem">🟢 <strong>עשה:</strong> ${escapeHtml(tip.doText)}</div>
            <div style="color:#991b1b;font-size:0.85rem">🔴 <strong>אל תעשה:</strong> ${escapeHtml(tip.dontText)}</div>
          </div>
        `).join("")}
      </div>
    </div>
    <p class="muted">שאלות? אפשר לפנות דרך <a href="https://al-haasfalt.com/contact">עמוד יצירת הקשר</a>.</p>
  `;
  return shell("שדרוג קורות החיים שלך - על האספלט", body, false, "על האספלט — פורטל לקוחות");
}

export function renderAdminLoginPage(errorMessage?: string): string {
  const body = `
    <div class="card" style="max-width:360px;margin:2rem auto 0">
      <h2>כניסת ניהול</h2>
      ${errorMessage ? `<div class="status-msg error">${escapeHtml(errorMessage)}</div>` : ""}
      <form method="POST" action="/admin/login" autocomplete="on">
        <style>
          #admin-secret-field #secret { width:auto !important; max-width:none; }
          #admin-secret-field #toggle-secret { background:transparent !important; color:var(--navy) !important; box-shadow:none !important; }
        </style>
        <label for="secret">קוד גישה</label>
        <div id="admin-secret-field" dir="ltr" style="display:flex;align-items:stretch;margin-bottom:1rem;border:1px solid rgba(10,25,47,0.2);border-radius:8px;background:#fff;overflow:hidden">
          <input type="password" id="secret" name="secret" required autofocus dir="ltr" autocomplete="current-password" lang="en" style="margin:0;border:0;border-radius:0;flex:1 1 0%;min-width:0;width:auto !important;padding:0.6rem 0.75rem;text-align:left;letter-spacing:0.06em;unicode-bidi:isolate;background:transparent" />
          <button type="button" id="toggle-secret" aria-label="הצג סיסמה" aria-pressed="false" style="flex:0 0 2.75rem;width:2.75rem;min-width:2.75rem;margin:0;background:transparent;color:var(--navy);padding:0;font-size:1.1rem;line-height:1;box-shadow:none;border-radius:0">👁</button>
        </div>
        <button type="submit">כניסה</button>
      </form>
      <p class="muted" style="margin-top:1rem">קוד הגישה מוגדר בשרת. הוא לא מוצג בעמוד זה.</p>
    </div>
    <script>
      (function () {
        var input = document.getElementById("secret");
        var btn = document.getElementById("toggle-secret");
        if (!input || !btn) return;
        btn.addEventListener("click", function () {
          var show = input.type === "password";
          input.type = show ? "text" : "password";
          btn.setAttribute("aria-pressed", show ? "true" : "false");
          btn.setAttribute("aria-label", show ? "הסתר סיסמה" : "הצג סיסמה");
          btn.textContent = show ? "🙈" : "👁";
          input.focus();
        });
      })();
    </script>`;
  return shell("כניסת ניהול - על האספלט", body);
}

export interface AdminDashboardCrawlerStatus {
  timestamp: string;
  addedRecords: number;
  statusMessage: string;
}

export interface AdminDashboardGoogleConnection {
  provider: "gmail" | "google-calendar";
  account_email: string;
  status: string;
  reauthorization_required: number;
  created_at: string;
}

export interface AdminGmailPreview {
  subject: string;
  snippet: string;
  from: string;
  timestamp: string;
}

function led(ok: boolean, label: string): string {
  const color = ok ? "#059669" : "#b91c1c";
  return `<span class="badge" style="background:${color};color:#fff">${escapeHtml(label)}</span>`;
}

export function renderAdminDashboard(
  requests: ServiceRequestRow[],
  attentionItems: (FollowUpRow & { contact_name: string; service_type: string })[] = [],
  systemStatus?: {
    crawlerStatus?: AdminDashboardCrawlerStatus;
    googleConnections?: AdminDashboardGoogleConnection[];
    placesConfigured?: boolean;
    serviceFilter?: string;
    payments?: PaymentListRow[];
    paypalConfigured?: boolean;
    resendConfigured?: boolean;
    geminiConfigured?: boolean;
    geminiHealth?: Array<{ alert_key: string; first_seen_at: string; hits: number; detail: string | null }>;
    indexedLaws?: number;
    statutoryChunksCount?: number;
    statutoryLawsCount?: number;
    labelMappings?: LabelMappingRow[];
    subscriptions?: DatabaseSubscriptionRow[];
  },
): string {
  const serviceFilter = systemStatus?.serviceFilter ?? "";
  const visibleRequests = serviceFilter ? requests.filter((r) => r.service_type === serviceFilter) : requests;
  const counts = new Map<string, number>();
  for (const r of requests) counts.set(r.service_type, (counts.get(r.service_type) ?? 0) + 1);

  const rows = visibleRequests
    .map((r) => {
      const wa = waMeFromIlPhone(r.contact_phone);
      return `<tr>
        <td><a href="/admin/requests/${r.id}">${escapeHtml(r.contact_name)}</a></td>
        <td>${escapeHtml(SERVICE_TYPE_LABELS[r.service_type] ?? r.service_type)}</td>
        <td>${escapeHtml(r.contact_phone || "-")}</td>
        <td>${wa ? `<a href="${wa}" target="_blank" rel="noopener noreferrer">וואטסאפ</a>` : "-"}</td>
        <td>${escapeHtml(STATUS_LABELS[r.status] ?? r.status)}</td>
        <td class="muted">${new Date(r.created_at).toLocaleDateString("he-IL")}</td>
      </tr>`;
    })
    .join("");

  const attentionRows = attentionItems
    .map((f) => {
      const options = FOLLOW_UP_RESPONSE_OPTIONS[f.service_type] ?? [];
      const label = options.find((o) => o.value === f.response)?.label ?? f.response ?? "-";
      return `<tr>
        <td><a href="/admin/requests/${f.service_request_id}">${escapeHtml(f.contact_name)}</a></td>
        <td>${escapeHtml(SERVICE_TYPE_LABELS[f.service_type] ?? f.service_type)}</td>
        <td>${escapeHtml(label)}</td>
        <td class="muted">${f.responded_at ? new Date(f.responded_at).toLocaleDateString("he-IL") : "-"}</td>
      </tr>`;
    })
    .join("");

  const attentionSection = attentionItems.length > 0
    ? `<div class="card" style="border-color:#b91c1c">
        <h2 style="color:#b91c1c">דורש תשומת לב (${attentionItems.length})</h2>
        <table>
          <thead><tr><th>שם</th><th>שירות</th><th>תגובה</th><th>תאריך</th></tr></thead>
          <tbody>${attentionRows}</tbody>
        </table>
      </div>`
    : "";

  const crawlerStatus = systemStatus?.crawlerStatus;
  const placesConfigured = systemStatus?.placesConfigured ?? false;
  const scraperAuditSection = `
    <div class="card" style="border-right: 4px solid #10b981; background: #f0fdf4">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem">
        <h2 style="color:#065f46;margin:0">בקרת סורק בסיס הנתונים (Cron Trigger)</h2>
        <span class="badge" style="background:${placesConfigured ? "#059669" : "#0f766e"};color:#ffffff">${placesConfigured ? "Google Places + OSM" : "OSM פעיל · Places ממתין למפתח"}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:0.75rem;font-size:0.85rem">
        <div style="background:#ffffff;padding:0.75rem;border-radius:8px;border:1px solid #a7f3d0">
          <strong>תזמון Cron:</strong> יום ראשון, 03:00 UTC (שבועי)
        </div>
        <div style="background:#ffffff;padding:0.75rem;border-radius:8px;border:1px solid #a7f3d0">
          <strong>ריצה אחרונה:</strong> ${crawlerStatus ? `${new Date(crawlerStatus.timestamp).toLocaleString("he-IL")} (${escapeHtml(crawlerStatus.statusMessage)})` : "טרם רצה"}
        </div>
        <div style="background:#ffffff;padding:0.75rem;border-radius:8px;border:1px solid #a7f3d0">
          <strong>מקור גילוי:</strong> ${placesConfigured ? "Google Places + OpenStreetMap 🟢" : "OpenStreetMap Overpass פעיל · Google Places ממתין למפתח"}
        </div>
      </div>
    </div>
  `;

  const googleConnections = systemStatus?.googleConnections ?? [];
  const gmailConn = googleConnections.find((c) => c.provider === "gmail");
  const calendarConn = googleConnections.find((c) => c.provider === "google-calendar");
  const connectionBadge = (conn?: AdminDashboardGoogleConnection) => {
    if (!conn) return `<span class="badge" style="background:#6b7280;color:#fff">לא מחובר</span>`;
    if (conn.reauthorization_required) return `<span class="badge" style="background:#b91c1c;color:#fff">נדרש חיבור מחדש</span>`;
    return `<span class="badge" style="background:#059669;color:#fff">מחובר (${escapeHtml(conn.account_email)})</span>`;
  };

  const opsSection = `
    <div class="card" style="border-right:4px solid #1a2a4a">
      <h2 style="margin-top:0">מיילים תפעוליים</h2>
      <p class="muted">בקשות חדשות והתראות מערכת נשלחות לעודד. שלי מקבלת רק התראות על תשלום מאומת (להפקת חשבונית). מייל ללקוח נשאר ללקוח בלבד.</p>
      <p><strong>עודד:</strong> ${escapeHtml(ODED_OPS_EMAIL)}</p>
      <p><strong>שלי (תשלומים בלבד):</strong> ${escapeHtml(SHELLY_GMAIL)}</p>
      <p>${led(Boolean(systemStatus?.resendConfigured), systemStatus?.resendConfigured ? "Resend מוגדר" : "חסר RESEND_API_KEY")}</p>
      <p>${led(Boolean(systemStatus?.geminiConfigured), systemStatus?.geminiConfigured ? "Claude מוגדר" : "חסר ANTHROPIC_API_KEY — אין AI")}</p>
      <p class="muted">חיפוש חי בגוגל (grounding) הוא תכונה נפרדת של אותו מפתח. הבדיקה מריצה שאילתה אחת אמיתית ומדווחת אם היא נשלפה עם מקורות.</p>
      <form method="POST" action="/admin/grounding-check" onsubmit="this.querySelector('button').disabled=true;fetch(this.action,{method:'POST'}).then(r=>r.json()).then(d=>{this.querySelector('[data-grounding-out]').textContent=(d.available?'✓ ':'✗ ')+(d.detail||'');this.querySelector('button').disabled=false;}).catch(e=>{this.querySelector('[data-grounding-out]').textContent='הבדיקה נכשלה: '+e;this.querySelector('button').disabled=false;});return false;">
        <button type="submit">בדוק זמינות חיפוש חי</button>
        <span data-grounding-out class="muted" style="margin-inline-start:0.6rem"></span>
      </form>
      <p class="muted">מראה כל-זכות: עמודי זכויות אמיתיים שנשלפים ונשמרים אצלנו. מתרענן אוטומטית ביום ראשון; הכפתור מרענן עכשיו (לוקח כמה שניות לעמוד, לפי ה-Crawl-delay של האתר).</p>
      <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center">
        <form method="POST" action="/admin/kolzchut-sync" onsubmit="const o=this.querySelector('[data-kz-out]');o.textContent='מרענן…';this.querySelector('button').disabled=true;fetch(this.action,{method:'POST'}).then(r=>r.json()).then(d=>{o.textContent='נשמרו '+d.stored+'/'+d.attempted+(d.failed?(' · נכשלו '+d.failed):'');this.querySelector('button').disabled=false;}).catch(e=>{o.textContent='נכשל: '+e;this.querySelector('button').disabled=false;});return false;">
          <button type="submit">רענן מראה כל-זכות</button>
          <span data-kz-out class="muted" style="margin-inline-start:0.6rem"></span>
          <a href="/admin/kolzchut-status" style="margin-inline-start:0.6rem">מה שמור כרגע</a>
        </form>
        <form method="POST" action="/admin/law-chunks-sync" onsubmit="const o=this.querySelector('[data-chunks-out]');o.textContent='מרענן מאגר חקיקה…';this.querySelector('button').disabled=true;fetch(this.action,{method:'POST'}).then(r=>r.json()).then(d=>{o.textContent='סונכרנו '+d.chunksCount+' סעיפים מתוך '+d.lawsCount+' חוקים';this.querySelector('button').disabled=false;}).catch(e=>{o.textContent='נכשל: '+e;this.querySelector('button').disabled=false;});return false;">
          <button type="submit" style="background:#0f766e">רענן מאגר חקיקה פתוח</button>
          <span data-chunks-out class="muted" style="margin-inline-start:0.6rem"></span>
        </form>
      </div>
      <p><a href="/admin/launch-check"><strong>בדיקת מוכנות להשקה</strong></a> · <a href="/admin/prices">מחירי השירותים באתר</a> · <a href="/admin/article-studio">סטודיו מאמרים</a> · <a href="/admin/match">דשבורד MATCH</a> · <a href="/admin/crm-reset">ניקוי נתוני בדיקה (גיבוי ומחיקה)</a></p>
    </div>

    <div class="card" style="border-right:4px solid #4a8db7">
      <h2 style="margin-top:0">מקורות חוק ותקינות AI</h2>
      <p>${led(Number(systemStatus?.statutoryChunksCount ?? 0) > 0, `מאגר חקיקה פתוח (RAG): ${Number(systemStatus?.statutoryChunksCount ?? 0).toLocaleString("he-IL")} סעיפים מנוהלים (${Number(systemStatus?.statutoryLawsCount ?? 0)} חוקי יסוד)`)}</p>
      <p>${led(Number(systemStatus?.indexedLaws ?? 0) > 0, systemStatus?.indexedLaws ? `אינדקס חוקים מלא: ${Number(systemStatus.indexedLaws).toLocaleString("he-IL")} חוקים שמורים` : "אינדקס החוקים עוד ריק")}</p>
      <p class="muted">סעיפי חקיקה ישראלית קנונית (חוק החוזים, תרופות, הגנת השכר, תביעות קטנות) מפורקים לפי סעיף ומעוגנים ב-D1 לציטוט חסין הזיות.</p>
      <form method="POST" action="/admin/law-chunks-sync" onsubmit="const o=this.querySelector('[data-chunks-rag-out]');o.textContent='טוען…';this.querySelector('button').disabled=true;fetch(this.action,{method:'POST'}).then(r=>r.json()).then(d=>{o.textContent='סונכרנו '+d.chunksCount+' סעיפים מתוך '+d.lawsCount+' חוקים';this.querySelector('button').disabled=false;}).catch(e=>{o.textContent='נכשל: '+e;this.querySelector('button').disabled=false;});return false;">
        <button type="submit" style="background:#0f766e">סנכרן סעיפי חקיקה (RAG)</button>
        <span data-chunks-rag-out class="muted" style="margin-inline-start:0.6rem"></span>
        <a href="/admin/law-status" style="margin-inline-start:0.6rem">מצב האינדקס הכללי</a>
      </form>
      <p class="muted" style="margin-top:0.8rem">לחיפוש חוק ולבדיקת הציטוט שיוצא ממנו: <code>/admin/law-status?q=פיצויי פיטורים</code></p>
      <p><a href="/admin/ai-models">אילו מודלים רצים בכל משימה, ואילו מזהים המפתחות באמת תומכים</a></p>
      <p><a href="/admin/ai-test">בדיקה חיה: להריץ קריאה אמיתית ולראות לאיזה ספק ומודל היא הגיעה</a></p>
      ${(systemStatus?.geminiHealth ?? []).length
      ? `<h3 style="margin:1rem 0 0.3rem;font-size:0.95rem">תקלות Gemini שזוהו</h3>
             <table><thead><tr><th>סוג</th><th>ראשון</th><th>מקרים</th></tr></thead><tbody>${systemStatus!.geminiHealth!
        .map(
          (h) =>
            `<tr><td>${escapeHtml(h.alert_key)}</td><td>${escapeHtml(h.first_seen_at.slice(0, 16).replace("T", " "))}</td><td>${h.hits}</td></tr>`,
        )
        .join("")}</tbody></table>
             <p class="muted">כשמכסת Gemini נגמרת נשלחת התראה אחת ביום, ובמסך הבקשה נכתב במפורש שהפלט חסר בגלל ה-API ולא בגלל הקובץ של הלקוח.</p>`
      : `<p class="muted">לא זוהו תקלות Gemini. אם תיגמר המכסה — תישלח התראה במייל ותופיע כאן שורה.</p>`
    }
    </div>
  `;

  const payments = systemStatus?.payments ?? [];
  const completedPay = payments.filter((p) => p.status === "COMPLETED").length;
  const paymentsSection = `
    <div class="card" style="border-right:4px solid #f4a236">
      <h2 style="margin-top:0">תשלומים (PayPal)</h2>
      <p>${led(Boolean(systemStatus?.paypalConfigured), systemStatus?.paypalConfigured ? "PayPal מוגדר ב-Worker" : "חסרים מפתחות PayPal")}</p>
      <p class="muted">${completedPay} תשלומים מאומתים מתוך ${payments.length} אחרונים. כרטיס ו-PayPal בלבד. Apple Pay / Google Pay דרך PayPal לא זמינים לסוחר ישראלי.</p>
      <p><a href="/admin/bit-confirm" style="font-weight:800">אישור תשלום ב-Bit</a> · <a href="/admin/payments">כל התשלומים</a> · <a href="/admin/prices">עריכת מחירי השירותים</a></p>
      ${payments.slice(0, 6).length === 0 ? `<p class="muted">אין עדיין תשלומים ב-D1.</p>` : `
      <table>
        <thead><tr><th>סכום</th><th>סטטוס</th><th>פריט</th><th>תאריך</th></tr></thead>
        <tbody>${payments.slice(0, 6).map((p) => `<tr>
          <td>${escapeHtml(p.amount)} ${escapeHtml(p.currency)}</td>
          <td>${escapeHtml(p.status)}</td>
          <td>${escapeHtml(p.item_name || "-")}${p.service_request_id ? ` · <a href="/admin/requests/${p.service_request_id}">תיק</a>` : ""}</td>
          <td class="muted">${new Date(p.created_at).toLocaleString("he-IL")}</td>
        </tr>`).join("")}</tbody>
      </table>`}
    </div>
  `;

  const crmSection = `
    <div class="card" style="border-right: 4px solid #1A52A6; background: #F7EFEA">
      <h2 style="color:#1e3a8a;margin-top:0">Gmail לפי שירות</h2>
      <p style="font-size:0.85rem;color:#1F5FBF">חיבור אחד לחשבון Gmail של עודד. כל שירות מקבל תווית צבעונית. אחרי חיבור, לחצו על שירות כדי לראות את המיילים האחרונים בתווית.</p>
      <p class="muted">שלי מקבלת התראות תשלום בלבד דרך Resend אל ${escapeHtml(SHELLY_GMAIL)}. תוויות Gmail חלות על תיבת החשבון שמחובר ב-OAuth.</p>
      <div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:center;margin:0.75rem 0">
        <div>Gmail: ${connectionBadge(gmailConn)}</div>
        <div>Google Calendar: ${connectionBadge(calendarConn)}</div>
      </div>
      <a href="/admin/google/connect"><button type="button">${googleConnections.length > 0 ? "חבר מחדש / חבר חשבון נוסף" : "חבר את Gmail ו-Calendar"}</button></a>
      ${gmailConn ? `
      <form method="POST" action="/admin/google/setup-labels" style="display:inline-block;margin-inline-start:0.5rem" onsubmit="fetch(this.action,{method:'POST'}).then(r=>r.json()).then(d=>alert(JSON.stringify(d,null,2)));return false;">
        <button type="submit" style="background:#eab308">צור / רענן תוויות לכל שירות</button>
      </form>` : ""}
      <p style="margin-top:0.75rem"><a href="/admin/gmail">תיבות Gmail לפי שירות</a></p>
    </div>
  `;

  const subscriptions = systemStatus?.subscriptions ?? [];
  const nowMs = Date.now();
  const isPending = (g: DatabaseSubscriptionRow) => g.billing_type === "employer_net30" && !g.activated_at;
  const pendingSubs = subscriptions.filter(isPending);
  const activeSubs = subscriptions.filter((g) => !isPending(g) && daysLeft(g.expires_at, nowMs) > 0);
  const agentSubs = activeSubs.filter((g) => (g.billing_type ?? "agent_paypal") !== "employer_net30").length;
  const employerSubs = activeSubs.length - agentSubs;
  const territoryLabel = (id: string) => DATABASE_TERRITORIES.find((t) => t.id === id)?.label ?? id;
  const territoryColor = (id: string) => DATABASE_TERRITORIES.find((t) => t.id === id)?.color ?? "#35425a";
  const subscriptionRows = subscriptions
    .map((g) => {
      const left = daysLeft(g.expires_at, nowMs);
      const pct = Math.round((left / DATABASE_ACCESS_DAYS) * 100);
      const employer = g.billing_type === "employer_net30";
      const pending = isPending(g);
      return `<tr>
        <td><span class="badge" style="background:${territoryColor(g.region)};color:#fff">${escapeHtml(territoryLabel(g.region))}</span></td>
        <td>${employer ? "עסק · חשבונית (הזמנה ישנה)" : "תשלום מיידי באתר"}</td>
        <td>${escapeHtml(g.company_name || g.customer_email || (g.paypal_order_id ? `PayPal ${g.paypal_order_id}` : "-"))}</td>
        <td>
          ${pending && g.service_request_id ? `<form method="POST" action="/admin/database-orders/${escapeHtml(g.service_request_id)}/approve" style="margin:0" onsubmit="return confirm('לפתוח גישה ל־30 יום ולשלוח בקשת חשבונית?')"><button type="submit" style="padding:0.3rem 0.8rem;font-size:0.8rem">אשר גישה</button></form>` : `
          <div style="display:flex;align-items:center;gap:0.5rem;min-width:9rem">
            <div style="flex:1;height:6px;border-radius:99px;background:#e5e7eb;overflow:hidden"><div style="width:${pct}%;height:100%;background:${left > 5 ? "#059669" : left > 0 ? "#d97706" : "#9ca3af"}"></div></div>
            <strong style="font-size:0.8rem">${left > 0 ? `${left}/${DATABASE_ACCESS_DAYS}` : "ננעל"}</strong>
          </div>`}
        </td>
        <td class="muted">${new Date(g.created_at).toLocaleDateString("he-IL")}</td>
      </tr>`;
    })
    .join("");
  const subscriptionsSection = `
    <div class="card" id="database-subscriptions" style="border-right:4px solid #1f4e8c">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem">
        <h2 style="margin:0">מנויי מאגר B2B</h2>
          ${pendingSubs.length ? `<span class="badge" style="background:#d97706;color:#fff">ממתינים לאישור: ${new Set(pendingSubs.map((g) => g.service_request_id)).size} הזמנות</span>` : ""}
        <span>
          <span class="badge" style="background:#1a2a4a;color:#fff">פעילים: ${activeSubs.length}</span>
          <span class="badge" style="background:#fff;color:#1a2a4a;border:1px solid rgba(10,25,47,0.15)">סוכנים (מיידי): ${agentSubs}</span>
          <span class="badge" style="background:#fff;color:#1f4e8c;border:1px solid rgba(31,78,140,0.3)">עסקים (הזמנות ישנות בחשבונית): ${employerSubs}</span>
        </span>
      </div>
      ${subscriptions.length === 0 ? `<p class="muted">אין עדיין מנויים למאגר.</p>` : `
      <table>
        <thead><tr><th>טריטוריה</th><th>מסלול</th><th>לקוח</th><th>ימי תוקף / אישור</th><th>הוזמן</th></tr></thead>
        <tbody>${subscriptionRows}</tbody>
      </table>`}
    </div>
  `;

  const serviceCards = SERVICE_LABELS.filter((l) => l.serviceType !== "payment").map((label) => {
    const n = counts.get(label.serviceType) ?? 0;
    const active = serviceFilter === label.serviceType;
    const icon = SERVICE_TYPE_ICONS[label.serviceType] ?? "🔹";
    const tileName =
      label.serviceType === "customer_account"
        ? "חשבונות לקוח"
        : (SERVICE_TYPE_LABELS[label.serviceType] ?? label.displayName);
    return `<a href="/admin?service=${encodeURIComponent(label.serviceType)}" style="text-decoration:none;display:block;padding:0.9rem;border-radius:12px;background:${active ? "var(--navy)" : "#fff"};color:${active ? "#fff" : "var(--navy)"};border:1px solid ${active ? "var(--navy)" : "rgba(10,25,47,0.12)"};box-shadow:0 1px 2px rgba(10,25,47,0.05)">
      <div style="font-size:1.4rem;margin-bottom:0.3rem">${icon}</div>
      <div style="font-weight:700;font-size:0.85rem">${escapeHtml(tileName)}</div>
      <div style="font-size:0.8rem;opacity:0.75;margin-top:0.2rem">${n} בקשות</div>
    </a>`;
  }).join("");

  // Per-service summary header - only shown once a specific service is selected, so the
  // filtered view reads as its own dedicated screen rather than just a filtered table.
  let serviceSummary = "";
  if (serviceFilter) {
    const statusCounts = new Map<string, number>();
    for (const r of visibleRequests) statusCounts.set(r.status, (statusCounts.get(r.status) ?? 0) + 1);
    const statusChips = Array.from(statusCounts.entries())
      .map(([status, n]) => `<span class="badge" style="background:#fff;color:var(--navy);border:1px solid rgba(10,25,47,0.15)">${escapeHtml(STATUS_LABELS[status] ?? status)}: ${n}</span>`)
      .join(" ");
    const deepLink = SERVICE_DEEP_LINKS[serviceFilter];
    const icon = SERVICE_TYPE_ICONS[serviceFilter] ?? "🔹";
    serviceSummary = `
      <div class="card" style="border-right:4px solid var(--gold)">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem">
          <h2 style="margin:0">${icon} ${escapeHtml(SERVICE_TYPE_LABELS[serviceFilter] ?? serviceFilter)}</h2>
          <span class="badge">${visibleRequests.length} בקשות סה"כ</span>
        </div>
        <p style="margin:0.75rem 0">${statusChips || '<span class="muted">אין עדיין בקשות בשירות זה.</span>'}</p>
        ${deepLink ? `<p><a href="${deepLink.href}" class="btn" style="padding:0.5rem 1rem;font-size:0.85rem">${escapeHtml(deepLink.label)} ←</a></p>` : ""}
      </div>
    `;
  }

  const body = `
    <form method="GET" action="/admin/find" class="card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <label for="admin-find" style="font-weight:700">חיפוש הזמנה:</label>
      <input id="admin-find" name="q" placeholder="AS-123456 / מייל / טלפון" style="flex:1;min-width:200px;padding:8px;border:1px solid #cbd5e1;border-radius:8px">
      <button type="submit" class="btn-primary">חיפוש</button>
      <a href="/admin/flow" style="font-weight:700">📉 איפה לקוחות נוטשים</a>
    </form>
    ${attentionSection}
    <div class="card">
      <h2 style="margin-top:0">בקשות שירות — בזמן אמת</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0.6rem;margin-bottom:1.25rem">
        <a href="/admin" style="text-decoration:none;display:block;padding:0.9rem;border-radius:12px;background:${serviceFilter ? "#fff" : "var(--navy)"};color:${serviceFilter ? "var(--navy)" : "#fff"};border:1px solid ${serviceFilter ? "rgba(10,25,47,0.12)" : "var(--navy)"};box-shadow:0 1px 2px rgba(10,25,47,0.05)">
          <div style="font-size:1.4rem;margin-bottom:0.3rem">📊</div>
          <div style="font-weight:700;font-size:0.85rem">הכל</div>
          <div style="font-size:0.8rem;opacity:0.75;margin-top:0.2rem">${requests.length} בקשות</div>
        </a>
        ${serviceCards}
      </div>
      ${serviceSummary}
      ${visibleRequests.length === 0 ? `<p class="muted">אין בקשות בסינון הזה.</p>` : `
      <table>
        <thead><tr><th>שם</th><th>שירות</th><th>טלפון</th><th>וואטסאפ</th><th>סטטוס</th><th>תאריך</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`}
    </div>
    ${subscriptionsSection}
    ${paymentsSection}
    <details class="card" open>
      <summary style="cursor:pointer;font-weight:700">מערכת ותשתית — מיילים, Gmail, סורק</summary>
      ${opsSection}
      ${crmSection}
      ${scraperAuditSection}
    </details>
    <p>
      <a href="/admin/change-password" class="btn" style="padding:0.5rem 1rem;font-size:0.85rem;background:#fff;color:var(--navy);border:1px solid rgba(10,25,47,0.15)">שינוי סיסמת ניהול</a>
    </p>
    <form method="POST" action="/admin/logout"><button type="submit" style="background:transparent;color:var(--grey);border:1px solid rgba(10,25,47,0.2)">התנתקות</button></form>
  `;
  return shell("מערכת ניהול - על האספלט", body, true);
}

export function renderAdminPaymentsPage(payments: PaymentListRow[]): string {
  const rows = payments.map((p) => `<tr>
    <td>${escapeHtml(p.amount)} ${escapeHtml(p.currency)}</td>
    <td>${escapeHtml(p.status)}</td>
    <td>${escapeHtml(p.item_name || "-")}</td>
    <td>${p.service_request_id ? `<a href="/admin/requests/${p.service_request_id}">תיק</a>` : "-"}</td>
    <td class="muted">${escapeHtml(p.paypal_order_id)}</td>
    <td class="muted">${new Date(p.created_at).toLocaleString("he-IL")}</td>
  </tr>`).join("");
  const body = `
    <p><a href="/admin">← חזרה לניהול</a> · <a href="/admin/bit-confirm">אישור תשלום ב-Bit</a></p>
    <div class="card">
      <h2>תשלומים מאומתים</h2>
      <p class="muted">רק אחרי אישור PayPal בשרת (confirm-capture או webhook). לא סומכים על הלחיצה בדפדפן לבד.</p>
      ${payments.length === 0 ? `<p class="muted">אין תשלומים.</p>` : `
      <table>
        <thead><tr><th>סכום</th><th>סטטוס</th><th>פריט</th><th>תיק</th><th>הזמנה</th><th>תאריך</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`}
    </div>`;
  return shell("תשלומים - ניהול", body, true);
}

export function renderAdminGmailInbox(args: {
  serviceType: string;
  displayName: string;
  connected: boolean;
  accountEmail?: string;
  error?: string;
  messages: AdminGmailPreview[];
}): string {
  const { serviceType, displayName, connected, accountEmail, error, messages } = args;
  const nav = SERVICE_LABELS.map((l) => {
    const active = l.serviceType === serviceType;
    return `<a href="/admin/gmail?service=${encodeURIComponent(l.serviceType)}" class="btn" style="padding:0.35rem 0.65rem;font-size:0.8rem;background:${active ? "var(--navy)" : "#fff"};color:${active ? "#fff" : "var(--navy)"};border:1px solid rgba(10,25,47,0.15)">${escapeHtml(l.displayName.replace(/^אספלט\//, ""))}</a>`;
  }).join("");
  const rows = messages.map((m) => `<tr>
    <td>${escapeHtml(m.subject || "(ללא נושא)")}</td>
    <td class="muted">${escapeHtml(m.from)}</td>
    <td>${escapeHtml(m.snippet.slice(0, 140))}</td>
    <td class="muted">${m.timestamp ? new Date(m.timestamp).toLocaleString("he-IL") : "-"}</td>
  </tr>`).join("");
  const body = `
    <p><a href="/admin">← חזרה לניהול</a></p>
    <div class="card">
      <h2>${escapeHtml(displayName)}</h2>
      <p class="muted">תיבת Gmail המחוברת${accountEmail ? ` (${escapeHtml(accountEmail)})` : ""}. המיילים האלה מסומנים בתווית השירות אחרי שליחת התראה דרך Resend.</p>
      ${!connected ? `<div class="status-msg error">Gmail לא מחובר. חברו דרך <a href="/admin/google/connect">חיבור Google</a>.</div>` : ""}
      ${error ? `<div class="status-msg error">${escapeHtml(error)}</div>` : ""}
      <p style="display:flex;flex-wrap:wrap;gap:0.35rem">${nav}</p>
      ${messages.length === 0 ? `<p class="muted">אין מיילים בתווית הזו עדיין. אחרי חיבור Gmail, לחצו «צור / רענן תוויות» בדשבורד, ואז כל פנייה חדשה תסומן כאן.</p>` : `
      <table>
        <thead><tr><th>נושא</th><th>מאת</th><th>תקציר</th><th>תאריך</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`}
    </div>`;
  return shell(`Gmail — ${displayName}`, body, true);
}

export function renderAdminPricesPage(args: {
  prices: { serviceId: string; labelHe: string; amountIls: number; followsFlat?: boolean; chargedIls: number }[];
  flat: { amount: number | null; source: "admin" | "env" | "none" };
  /** The trial flat price is retired (19.11.2026): no flat switch, no per-row flat column. */
  flatRetired?: boolean;
  saved?: boolean;
  error?: string;
}): string {
  const flatOn = args.flat.amount != null;
  const rows = args.prices
    .map((p) => {
      const id = escapeHtml(p.serviceId);
      const follows = p.followsFlat !== false;
      return `<tr>
        <td><strong>${escapeHtml(p.labelHe)}</strong><div class="muted" dir="ltr">${id}</div></td>
        <td><input type="number" name="price_${id}" min="1" max="20000" step="1" value="${escapeHtml(String(p.amountIls))}" dir="ltr" required style="max-width:110px" /></td>
        ${args.flatRetired ? "" : `<td><label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" name="follow_${id}" value="1" style="width:auto;display:inline-block;margin:0 0 0 6px;vertical-align:middle" ${follows ? "checked" : ""} /> לפי המחיר האחיד</label></td>`}
        <td><strong>${escapeHtml(String(p.chargedIls))} ₪</strong></td>
      </tr>`;
    })
    .join("");
  const sourceNote =
    args.flat.source === "env"
      ? `<div class="status-msg error">כרגע המחיר האחיד (${escapeHtml(String(args.flat.amount))} ₪) מגיע מהגדרת השרת LAUNCH_TEST_PRICE_ILS. שמירה בעמוד הזה מעבירה את השליטה לכאן — ומאז מה שנבחר כאן קובע.</div>`
      : "";
  const body = `
    <p><a href="/admin">← חזרה לניהול</a></p>
    <div class="card">
      <h2>מחירי שירותים באתר</h2>
      <p class="muted">כל שינוי כאן נכנס לתוקף מיד: בסכום שנגבה בקופה, ובמחירים שמוצגים בעמודי השירות, בתפריט ובכפתורי התשלום. אין צורך לבנות את האתר מחדש.</p>
      ${args.saved ? `<div class="status-msg success">נשמר. המחירים החדשים כבר באתר ובקופה.</div>` : ""}
      ${args.error ? `<div class="status-msg error">${escapeHtml(args.error)}</div>` : ""}
      ${sourceNote}
      <form method="POST" action="/admin/prices">
        ${args.flatRetired ? `<div class="status-msg success">המחיר האחיד (5 ₪) בוטל ב-19.11.2026. כל שירות נגבה לפי המחיר שלו בטבלה.</div>` : `<fieldset style="border:1px solid #e2e8f0;border-radius:12px;padding:12px 16px;margin-bottom:16px">
          <legend><strong>1. מחיר אחיד</strong> — מחיר אחד לכל השירותים המסומנים</legend>
          <label style="display:block;margin:6px 0"><input type="radio" name="flat_mode" value="on" style="width:auto;display:inline-block;margin:0 0 0 6px;vertical-align:middle" ${flatOn ? "checked" : ""} /> פעיל: כל שירות שמסומן «לפי המחיר האחיד» נגבה
            <input type="number" name="flat_amount" min="1" max="20000" step="1" value="${escapeHtml(String(args.flat.amount ?? 5))}" dir="ltr" style="max-width:90px;display:inline-block" /> ₪</label>
          <label style="display:block;margin:6px 0"><input type="radio" name="flat_mode" value="off" style="width:auto;display:inline-block;margin:0 0 0 6px;vertical-align:middle" ${flatOn ? "" : "checked"} /> כבוי: כל שירות נגבה לפי המחיר שלו בטבלה</label>
        </fieldset>
        <p><strong>2. מחיר לכל שירות</strong> — שירות שהסימון «לפי המחיר האחיד» כבוי אצלו נגבה תמיד לפי המחיר שלו, גם כשהמחיר האחיד פעיל. כך אפשר לשלב: רוב השירותים במחיר אחיד, ושירות מסוים במחיר אחר.</p>`}
        <table>
          <thead><tr><th>שירות</th><th>מחיר משלו (₪ כולל מע״מ)</th>${args.flatRetired ? "" : "<th>מחיר אחיד</th>"}<th>נגבה עכשיו</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <button type="submit">שמירת מחירים</button>
      </form>
    </div>`;
  return shell("מחירי שירותים - ניהול", body, true);
}

export function renderAdminRequestDetail(args: {
  serviceRequest: ServiceRequestRow;
  files: CvFileRow[];
  followUps?: FollowUpRow[];
  events?: EventLogRow[];
  extraHtml?: string;
  errorMessage?: string;
  successMessage?: string;
}): string {
  const { serviceRequest: r, files, followUps = [], events = [], extraHtml = "", errorMessage, successMessage } = args;
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(r.payload_json || "{}") as Record<string, unknown>;
  } catch {
    payload = {};
  }
  const payloadText = (key: string) => (payload[key] == null || payload[key] === "" ? "-" : String(payload[key]));
  const isCvPolish = r.service_type === "cv_polish" || r.service_type === "cv_executive";
  const latestVersion = files.length > 0 ? Math.max(...files.map((f) => f.version_number)) : -1;
  const canUploadRevision = isCvPolish && latestVersion < 1 + MAX_REVISIONS; // max version = 0 + 1 (first) + 2 (revisions) = 3

  const messages = [
    errorMessage ? `<div class="status-msg error">${escapeHtml(errorMessage)}</div>` : "",
    successMessage ? `<div class="status-msg success">${escapeHtml(successMessage)}</div>` : "",
  ].join("");

  const fileRows = files
    .map(
      (f) => `<tr>
        <td>${f.version_number === 0 ? "מקורי" : `גרסה ${f.version_number}`}</td>
        <td>${escapeHtml(f.uploaded_by === "client" ? "לקוח" : "עודד")}</td>
        <td class="muted">${new Date(f.created_at).toLocaleString("he-IL")}</td>
        <td><a href="/admin/files/${f.id}">הצג / הורד</a></td>
      </tr>`,
    )
    .join("");

  // cv_polish payload: { salesDomain, desiredRole, workArea, experience, standoutQualities, underratedAchievements, freeText }
  // interview_prep payload: { targetDomain, standoutQualities, underratedAchievements, freeText }
  const servicePayloadHtml = isCvPolish
    ? `
      <p><strong>תחום מכירות:</strong> ${escapeHtml(payloadText("salesDomain"))}</p>
      <p><strong>תפקיד מבוקש:</strong> ${escapeHtml(payloadText("desiredRole"))}</p>
      <p><strong>אזור עבודה:</strong> ${escapeHtml(payloadText("workArea"))}</p>
      <p><strong>ניסיון:</strong> ${escapeHtml(payloadText("experience"))}</p>
      ${cvIntakeExtraHtml(payload, escapeHtml)}`
    : r.service_type === "interview_prep"
      ? `<p><strong>תחום יעד:</strong> ${escapeHtml(payloadText("targetDomain"))}</p>`
      : formatScalarPayloadRows(payload);

  const fileSectionHtml = isCvPolish
    ? `
    <div class="card">
      <h2>גרסאות קורות החיים</h2>
      <table>
        <thead><tr><th>גרסה</th><th>הועלה ע"י</th><th>תאריך</th><th></th></tr></thead>
        <tbody>${fileRows}</tbody>
      </table>
      <p class="muted">תיקונים שנוצלו: ${r.revision_count}/${MAX_REVISIONS}</p>
      ${canUploadRevision ? `
      <h3>העלאת גרסה חדשה</h3>
      <form method="POST" action="/admin/requests/${r.id}/upload-revision" enctype="multipart/form-data">
        <input type="file" name="cvFile" accept=".pdf,.docx" required />
        <button type="submit">העלה ושלח ללקוח</button>
      </form>` : `<p class="muted">הגעתם למספר הגרסאות המרבי (מקור + ${MAX_REVISIONS} תיקונים).</p>`}
    </div>`
    : `
    <div class="card">
      <h2>קובץ שהועלה</h2>
      <table>
        <thead><tr><th>&nbsp;</th><th>הועלה ע"י</th><th>תאריך</th><th></th></tr></thead>
        <tbody>${fileRows}</tbody>
      </table>
    </div>`;

  const responseOptions = FOLLOW_UP_RESPONSE_OPTIONS[r.service_type] ?? [];
  const canSendFollowUp = !!r.delivered_at && followUps.length < MAX_FOLLOW_UPS;
  const followUpRows = followUps
    .map((f) => {
      const optionLabel = responseOptions.find((o) => o.value === f.response)?.label;
      return `<tr>
        <td>מעקב ${f.sequence_number}</td>
        <td class="muted">${f.sent_at ? new Date(f.sent_at).toLocaleDateString("he-IL") : "-"}</td>
        <td>${f.response ? escapeHtml(optionLabel ?? f.response) : "טרם ענה"}</td>
        <td>${f.requires_attention ? `<span class="badge" style="background:#b91c1c">דורש תשומת לב</span>` : ""}</td>
      </tr>`;
    })
    .join("");
  const responseNotesHtml = followUps
    .filter((f) => f.response_note)
    .map((f) => `<p class="muted">הערת לקוח (מעקב ${f.sequence_number}): ${escapeHtml(f.response_note!)}</p>`)
    .join("");

  const followUpSectionHtml = `
    <div class="card">
      <h2>מעקב שירות</h2>
      <p>${r.delivered_at ? `נמסר בתאריך: ${new Date(r.delivered_at).toLocaleDateString("he-IL")}` : `<span class="muted">טרם סומן כנמסר</span>`}</p>
      ${!r.delivered_at ? `
      <form method="POST" action="/admin/requests/${r.id}/mark-delivered">
        <button type="submit">סמן כנמסר</button>
      </form>` : ""}
      ${files.some((f) => f.uploaded_by === "admin") ? `
      <form method="POST" action="/admin/requests/${r.id}/resend-document" style="margin-top:0.5rem" onsubmit="return confirm('לשלוח שוב את הקישור למסמך אל הלקוח?')">
        <button type="submit" style="background:transparent;color:var(--grey);border:1px solid rgba(10,25,47,0.2)">שליחה חוזרת של המסמך במייל</button>
      </form>` : ""}
      ${followUps.length > 0 ? `
      <table style="margin-top:1rem">
        <thead><tr><th>מעקב</th><th>נשלח</th><th>תגובה</th><th></th></tr></thead>
        <tbody>${followUpRows}</tbody>
      </table>
      ${responseNotesHtml}` : ""}
      ${canSendFollowUp
      ? `<form method="POST" action="/admin/requests/${r.id}/send-follow-up" style="margin-top:1rem">
             <button type="submit">שלח מעקב עכשיו</button>
           </form>`
      : r.delivered_at && followUps.length >= MAX_FOLLOW_UPS
        ? `<p class="muted" style="margin-top:1rem">נוצלו כל ${MAX_FOLLOW_UPS} סבבי המעקב.</p>`
        : ""}
    </div>`;

  const body = `
    <p><a href="/admin">&rarr; חזרה לרשימה</a></p>
    ${messages}
    <div class="card">
      <span class="badge">${escapeHtml(SERVICE_TYPE_LABELS[r.service_type] ?? r.service_type)}</span>
      <span class="badge" style="background:transparent;color:var(--grey);border:1px solid rgba(10,25,47,0.15)">${escapeHtml(STATUS_LABELS[r.status] ?? r.status)}</span>
      ${r.order_no ? `<span class="badge" style="background:#1a2a4a;color:#fff">הזמנה ${escapeHtml(r.order_no)}</span>` : ""}
      <h2 style="margin-top:1rem">${escapeHtml(r.contact_name)}</h2>
      <p>${escapeHtml(r.contact_phone)} &middot; ${escapeHtml(r.contact_email)}</p>
      ${servicePayloadHtml}
      <p style="color:#888; font-size:0.85em; margin-top:1rem">דיווח עצמי של המועמד - לא מאומת</p>
      <p><strong>מה מייחד אותו (לדבריו):</strong><br>${escapeHtml(payloadText("standoutQualities"))}</p>
      <p><strong>הישגים שלדעתו לא באים לידי ביטוי (לדבריו):</strong><br>${escapeHtml(payloadText("underratedAchievements"))}</p>
      <p><strong>מה הלקוח כתב:</strong><br>${escapeHtml(payloadText("freeText") !== "-" ? payloadText("freeText") : payloadText("notes"))}</p>
    </div>
    ${r.service_type === "goready" || r.service_type === "employer_claim" ? renderIntakeGeneratedPair(
    `${formatScalarPayloadRows(payload)}<p class="muted">קבצים: ראה טבלה למטה.</p>`,
    payload.analysis
      ? `<p><strong>מקור:</strong> ${escapeHtml(String(payload.analysisSource || (payload.analysis as { analysisSource?: string }).analysisSource || "לא סומן"))}</p>
           <pre style="white-space:pre-wrap;font-size:0.85rem">${escapeHtml(JSON.stringify(payload.analysis, null, 2).slice(0, 8000))}</pre>`
      : `<p class="muted">אין ניתוח שמור ב-payload. אם הסטטוס COMPLETED ובכל זאת ריק — הניתוח לא נכתב ל-D1.</p>`,
  ) : ""}
    ${fileSectionHtml}
    ${extraHtml}
    ${followUpSectionHtml}
    ${events.length > 0 ? `
    <div class="card">
      <h2>יומן אירועים</h2>
      <table>
        <thead><tr><th>מתי</th><th>סוג</th><th>גורם</th><th>פירוט</th></tr></thead>
        <tbody>
          ${events.map((ev) => {
    let meta = "";
    try {
      if (ev.metadata_json) meta = JSON.stringify(JSON.parse(ev.metadata_json));
    } catch {
      meta = ev.metadata_json ?? "";
    }
    return `<tr>
              <td class="muted">${new Date(ev.created_at).toLocaleString("he-IL")}</td>
              <td>${escapeHtml(ev.event_type)}</td>
              <td class="muted">${escapeHtml(ev.actor_type)}</td>
              <td class="muted" style="font-size:0.8em;word-break:break-word">${escapeHtml(meta.slice(0, 400))}</td>
            </tr>`;
  }).join("")}
        </tbody>
      </table>
    </div>` : ""}
    <div class="card">
      <h2>שינוי סטטוס</h2>
      <form method="POST" action="/admin/requests/${r.id}/status">
        <select name="status">
          ${Object.entries(STATUS_LABELS).map(([value, label]) => `<option value="${value}" ${value === r.status ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}
        </select>
        <button type="submit">עדכן סטטוס</button>
      </form>
    </div>
  `;
  return shell(`${r.contact_name} - אזור ניהול`, body);
}

/**
 * Customer-facing follow-up response page (GET /follow-up/{token}). One form,
 * one submit button per response option (each carries its own value) plus a
 * shared optional note field - no JS needed, matches the site's other
 * portal-style pages. Deliberately plain: this is a quiet, personal check-in,
 * not a marketing page.
 */
export function renderFollowUpResponsePage(args: {
  serviceRequest: ServiceRequestRow;
  followUp: FollowUpRow;
  errorMessage?: string;
}): string {
  const { serviceRequest: r, followUp: f, errorMessage } = args;
  const options = FOLLOW_UP_RESPONSE_OPTIONS[r.service_type] ?? [];
  const isInterviewPrep = r.service_type === "interview_prep";

  if (f.status === "RESPONDED") {
    const body = `
      <div class="card">
        <h2>תודה!</h2>
        <p>קיבלתי את התשובה שלך. אם ציינת שתרצה שאחזור אליך - אני אעשה זאת בהקדם.</p>
      </div>`;
    return shell("תודה - על האספלט", body);
  }

  const optionsHtml = options
    .map(
      (o) => `<button type="submit" name="response" value="${escapeHtml(o.value)}"
        style="display:block;width:100%;text-align:right;margin-bottom:0.6rem;background:var(--white);color:var(--navy);border:1px solid rgba(10,25,47,0.2);border-radius:8px;padding:0.75rem 1rem;font-size:1rem;cursor:pointer;font-family:inherit">
        ${escapeHtml(o.label)}
      </button>`,
    )
    .join("");

  const body = `
    <div class="card">
      <h2>שלום ${escapeHtml(r.contact_name)}</h2>
      <p>עודד כאן. רציתי לבדוק ${isInterviewPrep ? "איך היה הראיון" : "איך התקדם אצלך עם קורות החיים"}.</p>
      ${errorMessage ? `<div class="status-msg error">${escapeHtml(errorMessage)}</div>` : ""}
      <form method="POST" action="/follow-up/${encodeURIComponent(f.token)}/respond">
        ${optionsHtml}
        <label for="note" style="margin-top:1rem">רוצה להוסיף עוד משהו? (לא חובה)</label>
        <textarea id="note" name="note" rows="3"></textarea>
      </form>
    </div>
    <p class="muted">שאלות? אפשר לפנות דרך <a href="https://al-haasfalt.com/contact">עמוד יצירת הקשר</a>.</p>
  `;
  return shell("איך זה מתקדם? - על האספלט", body);
}
