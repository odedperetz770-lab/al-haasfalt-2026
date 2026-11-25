// Hand-rendered HTML for "לפני שחותמים" (Before You Sign) admin, facilitator,
// and client-report surfaces. Same rationale/shared shell as
// cv-polish-html.ts and agent-circles-html.ts (static site, per-request D1
// data) - see admin-shell.ts.

import type { ServiceRequestRow } from "./cv-polish-db";
import type { BeforeSignRequestRow, BeforeSignDocumentRow, BeforeSignReviewItemRow, BeforeSignReportRow } from "./before-sign-db";
import { shell, escapeHtml } from "./admin-shell";
import {
  STATUS_LABELS,
  DOCUMENT_TYPE_OPTIONS,
  SEVERITY_LABELS,
  REVIEW_CATEGORIES,
  REPORT_SECTIONS,
  DISCLAIMER_TEXT,
  reviewCategoryLabel,
  reviewCategoryGroup,
  type BeforeSignStatus,
} from "./before-sign-config";
import { LEGAL_DISCLAIMER_PARAGRAPHS } from "./legal-disclaimer";
import { knowledgeAppendixHtml } from "./knowledge-report";

function documentTypeLabel(value: string): string {
  return DOCUMENT_TYPE_OPTIONS.find((d) => d.value === value)?.label ?? value;
}

function severityBadge(value: string): string {
  const label = SEVERITY_LABELS[value as keyof typeof SEVERITY_LABELS] ?? value;
  const color = value === "HIGH_ATTENTION" ? "#b91c1c" : value === "IMPORTANT" ? "#b45309" : value === "CHECK" ? "#1d4ed8" : "var(--grey)";
  return `<span class="badge" style="background:transparent;color:${color};border:1px solid currentColor">${escapeHtml(label)}</span>`;
}

function deadlineNote(deadline: string | null): string {
  if (!deadline) return "";
  const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) return `<span class="badge" style="background:transparent;color:#b91c1c;border:1px solid #b91c1c">המועד עבר</span>`;
  if (days <= 3) return `<span class="badge" style="background:transparent;color:#b91c1c;border:1px solid #b91c1c">נותרו ${days} ימים</span>`;
  if (days <= 7) return `<span class="badge" style="background:transparent;color:#b45309;border:1px solid #b45309">נותרו ${days} ימים</span>`;
  return `<span class="muted">נותרו ${days} ימים</span>`;
}

// ---------------------------------------------------------------------------
// Admin: before_sign service-request detail
// ---------------------------------------------------------------------------

/**
 * Whether the automatic check could read the file. Text is extracted in the
 * browser (PDF/DOCX); a scanned (image-only) PDF has none and there is no OCR,
 * so Oded must open that file and read it himself.
 */
export function documentTextStatus(extractedText: string | null | undefined): string {
  return (extractedText ?? "").trim().length >= 40 ? "✓ נקרא אוטומטית" : "⚠ סרוק / ללא טקסט — לפתוח ולקרוא ידנית";
}

export function renderBeforeSignRequestDetail(args: {
  serviceRequest: ServiceRequestRow;
  request: BeforeSignRequestRow;
  documents: BeforeSignDocumentRow[];
  reviewItems: BeforeSignReviewItemRow[];
  report: BeforeSignReportRow | null;
  reportUrl: string | null;
  errorMessage?: string;
  successMessage?: string;
}): string {
  const { serviceRequest: sr, request: r, documents, reviewItems, report, reportUrl, errorMessage, successMessage } = args;

  const messages = [
    errorMessage ? `<div class="status-msg error">${escapeHtml(errorMessage)}</div>` : "",
    successMessage ? `<div class="status-msg success">${escapeHtml(successMessage)}</div>` : "",
  ].join("");

  const documentRows = documents
    .map(
      (d) => `<tr>
        <td>${escapeHtml(documentTypeLabel(d.document_type))}</td>
        <td>${escapeHtml(d.original_filename)}</td>
        <td class="muted">${Math.round(d.file_size / 1024)}KB</td>
        <td>${escapeHtml(documentTextStatus(d.extracted_text))}</td>
        <td><a href="/admin/before-sign/documents/${d.id}" target="_blank" rel="noopener noreferrer">פתח מסמך</a></td>
      </tr>`,
    )
    .join("");

  const reviewRows = reviewItems
    .map(
      (item) => `<tr>
        <td>${escapeHtml(reviewCategoryLabel(item.category))}</td>
        <td>${escapeHtml(item.title)} ${severityBadge(item.severity)}</td>
        <td>
          <form method="POST" action="/admin/before-sign/${r.id}/review-items/${item.id}/delete" style="margin:0">
            <button type="submit" style="background:transparent;color:#b91c1c;border:1px solid #b91c1c;padding:0.3rem 0.6rem;font-size:0.8rem">מחק</button>
          </form>
        </td>
      </tr>`,
    )
    .join("");

  const categoryOptions = REVIEW_CATEGORIES.map((c) => `<option value="${c.value}">${escapeHtml(c.label)}</option>`).join("");
  const severityOptions = (Object.keys(SEVERITY_LABELS) as (keyof typeof SEVERITY_LABELS)[])
    .map((key) => `<option value="${key}">${escapeHtml(SEVERITY_LABELS[key])}</option>`)
    .join("");
  const statusOptions = (Object.keys(STATUS_LABELS) as BeforeSignStatus[])
    .map((key) => `<option value="${key}" ${key === r.status ? "selected" : ""}>${escapeHtml(STATUS_LABELS[key])}</option>`)
    .join("");

  const reportSection =
    report && report.status === "PUBLISHED" && reportUrl
      ? `<div class="card" style="border-color:#15803d">
          <h2 style="color:#15803d">הדוח פורסם</h2>
          <p>קישור מאובטח ללקוח:</p>
          <input readonly value="${escapeHtml(reportUrl)}" onclick="this.select()" />
        </div>`
      : `<div class="card">
          <h2>סימון הדוח כמוכן</h2>
          <p class="muted">לפני הפרסום, ודאו שנוצרו ממצאים ושסיכום המנהל מלא.</p>
          <form method="POST" action="/admin/before-sign/${r.id}/report/publish">
            <button type="submit">פרסם דוח ושלח ללקוח</button>
          </form>
        </div>`;

  const body = `
    <p><a href="/admin">&rarr; חזרה לרשימה</a></p>
    ${messages}
    <div class="card">
      <span class="badge">לפני שחותמים</span>
      ${deadlineNote(r.deadline)}
      <h2 style="margin-top:1rem">${escapeHtml(sr.contact_name)}</h2>
      <p>${escapeHtml(sr.contact_phone)} &middot; ${escapeHtml(sr.contact_email || "-")}</p>
      <p><strong>מעסיק:</strong> ${escapeHtml(r.employer_name ?? "-")} &middot; <strong>תפקיד:</strong> ${escapeHtml(r.role_title ?? "-")}</p>
      <p><strong>ענף:</strong> ${escapeHtml(r.industry ?? "-")} &middot; <strong>אזור:</strong> ${escapeHtml(r.work_region ?? "-")}</p>
      ${r.deadline ? `<p><strong>מועד אחרון:</strong> ${new Date(r.deadline).toLocaleDateString("he-IL")}</p>` : ""}
      <h3 style="margin-top:1rem">התמורה</h3>
      <p><strong>שכר בסיס:</strong> ${escapeHtml(r.salary_base ?? "-")} ${escapeHtml(r.salary_currency ?? "")}</p>
      <p><strong>עמלות:</strong> ${escapeHtml(r.commission_summary ?? "-")}</p>
      <p><strong>רכב:</strong> ${escapeHtml(r.vehicle_terms ?? "-")}</p>
      <p><strong>הטבות/שעות:</strong> ${escapeHtml(r.benefits_summary ?? "-")}</p>
      <h3 style="margin-top:1rem">מה מדאיג את המועמד</h3>
      <p>${escapeHtml(r.candidate_questions ?? "-")}</p>
      <h3 style="margin-top:1rem">מה נאמר בעל פה / הקשר נוסף</h3>
      <p>${escapeHtml(r.additional_context ?? "-")}</p>
      <h3 style="margin-top:1rem">סטטוס</h3>
      <form method="POST" action="/admin/before-sign/${r.id}/status">
        <select name="status">${statusOptions}</select>
        <button type="submit">עדכן סטטוס</button>
      </form>
    </div>

    <div class="card">
      <h2>מסמכים (${documents.length})</h2>
      ${documents.length === 0 ? `<p class="muted">לא הועלו מסמכים.</p>` : `
      <table>
        <thead><tr><th>סוג</th><th>קובץ</th><th>גודל</th><th>טקסט</th><th></th></tr></thead>
        <tbody>${documentRows}</tbody>
      </table>`}
    </div>

    ${documents.length > 0 ? `
    <div class="card">
      <h2>שאל שאלה על המסמכים (AI מבוסס על התוכן שהועלה בפועל)</h2>
      <p class="muted" style="font-size:0.85rem">התשובה מבוססת אך ורק על תוכן המסמכים שהלקוח העלה - לא על ידע משפטי כללי.</p>
      <div style="display:flex; gap:0.5rem; margin-top:0.75rem;">
        <input id="bs-ai-question" type="text" placeholder="לדוגמה: האם יש סעיף אי-תחרות בחוזה?" style="flex:1" />
        <button id="bs-ai-ask-btn" type="button">שאל</button>
      </div>
      <div id="bs-ai-answer" style="margin-top:0.75rem; display:none; padding:0.75rem; background:#f8fafc; border-radius:8px; border:1px solid rgba(10,25,47,0.08);"></div>
    </div>
    <script>
      (function() {
        const btn = document.getElementById('bs-ai-ask-btn');
        const input = document.getElementById('bs-ai-question');
        const answerEl = document.getElementById('bs-ai-answer');
        if (!btn || !input || !answerEl) return;
        btn.addEventListener('click', async function() {
          const question = input.value.trim();
          if (!question) return;
          btn.disabled = true;
          btn.textContent = 'שואל...';
          answerEl.style.display = 'block';
          answerEl.textContent = 'ממתין לתשובה...';
          try {
            const res = await fetch('/admin/before-sign/${r.id}/ask', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ question: question }),
            });
            const body = await res.json().catch(function() { return null; });
            if (res.ok && body && body.ok) {
              answerEl.textContent = body.answer;
            } else {
              answerEl.textContent = (body && body.error) || 'משהו השתבש. נסה שוב.';
            }
          } catch (e) {
            answerEl.textContent = 'משהו השתבש. נסה שוב.';
          } finally {
            btn.disabled = false;
            btn.textContent = 'שאל';
          }
        });
      })();
    </script>` : ""}

    <div class="card">
      <h2>ממצאי בדיקה</h2>
      ${reviewItems.length > 0 ? `
      <table>
        <thead><tr><th>קטגוריה</th><th>כותרת</th><th></th></tr></thead>
        <tbody>${reviewRows}</tbody>
      </table>` : `<p class="muted">עדיין לא נוצרו ממצאים.</p>`}
      <h3 style="margin-top:1.5rem">הוספת ממצא</h3>
      <form method="POST" action="/admin/before-sign/${r.id}/review-items">
        <label for="category">קטגוריה</label>
        <select id="category" name="category" required>${categoryOptions}</select>
        <label for="title">כותרת</label>
        <input type="text" id="title" name="title" required placeholder="לדוגמה: עמלה משולמת רק לאחר גביה מלאה" />
        <label for="summary">הסבר בשפה פשוטה</label>
        <textarea id="summary" name="summary" required></textarea>
        <label for="severity">רמת חשיבות</label>
        <select id="severity" name="severity">${severityOptions}</select>
        <label for="question_for_employer">שאלה שכדאי להפנות למעסיק (לא חובה)</label>
        <textarea id="question_for_employer" name="question_for_employer"></textarea>
        <label for="source_reference">מיקום בהסכם (לא חובה)</label>
        <input type="text" id="source_reference" name="source_reference" placeholder="לדוגמה: סעיף 4.2" />
        <button type="submit">הוסף ממצא</button>
      </form>
    </div>

    <div class="card">
      <h2>סיכום הדוח</h2>
      <form method="POST" action="/admin/before-sign/${r.id}/report">
        <label for="executive_summary">תקציר</label>
        <textarea id="executive_summary" name="executive_summary" rows="3">${escapeHtml(report?.executive_summary ?? "")}</textarea>
        <label for="questions_to_ask">שאלות נוספות שכדאי לשאול (מעבר לממצאים למעלה)</label>
        <textarea id="questions_to_ask" name="questions_to_ask" rows="3">${escapeHtml(report?.questions_to_ask ?? "")}</textarea>
        <label for="decision_notes">לפני שאתה חותם - הערות מסכמות</label>
        <textarea id="decision_notes" name="decision_notes" rows="3">${escapeHtml(report?.decision_notes ?? "")}</textarea>
        <button type="submit">שמור סיכום</button>
      </form>
    </div>

    ${reportSection}
  `;
  return shell(`${sr.contact_name} - לפני שחותמים`, body);
}

// ---------------------------------------------------------------------------
// Client-facing report
// ---------------------------------------------------------------------------

// Report structure - 11 named sections per the product brief §5:
// 1 Executive Summary, 2 Compensation, 3 Commission Model, 4 Targets,
// 5 Territory/Customers, 6 Vehicle & Expenses, 7 Employment Terms,
// 8 Important Questions Before Signing, 9 Items Requiring Clarification,
// 10 Practical Decision Notes, 11 Disclaimer. Sections 2-7 are built by
// grouping the reviewer's structured findings via REPORT_SECTIONS'
// group mapping; a section with no findings and no matching intake field
// is omitted rather than rendered empty.
function findingCard(item: BeforeSignReviewItemRow): string {
  return `<div class="card" style="margin-bottom:1rem">
    <h3 style="margin:0 0 0.5rem">${escapeHtml(item.title)} ${severityBadge(item.severity)}</h3>
    <p>${escapeHtml(item.summary)}</p>
    ${item.source_reference ? `<p class="muted" style="font-size:0.8rem">${escapeHtml(item.source_reference)}</p>` : ""}
  </div>`;
}

export function renderBeforeSignReportPage(args: {
  request: BeforeSignRequestRow;
  report: BeforeSignReportRow;
  reviewItems: BeforeSignReviewItemRow[];
}): string {
  const { request: r, report, reviewItems } = args;

  const questionsFromItems = reviewItems.filter((i) => i.question_for_employer).map((i) => i.question_for_employer as string);
  const allQuestions = [...questionsFromItems, ...(report.questions_to_ask ? [report.questions_to_ask] : [])];
  const clarificationItems = reviewItems.filter((i) => i.severity === "IMPORTANT" || i.severity === "HIGH_ATTENTION");

  // Sections 2-7: compensation / commission model / targets / territory /
  // vehicle & expenses / employment terms.
  const topicSectionsHtml = REPORT_SECTIONS.map(({ key, label, groups }) => {
    const items = reviewItems.filter((i) => {
      const g = reviewCategoryGroup(i.category);
      return g && groups.includes(g);
    });
    // Intake-form fields that belong to this section, shown even if the
    // reviewer hasn't added a structured finding for it yet.
    const introLines: string[] = [];
    if (key === "compensation" && r.salary_base) introLines.push(`<p><strong>שכר בסיס:</strong> ${escapeHtml(r.salary_base)} ${escapeHtml(r.salary_currency ?? "")}</p>`);
    if (key === "commission_model" && r.commission_summary) introLines.push(`<p><strong>כפי שהוסבר למועמד:</strong> ${escapeHtml(r.commission_summary)}</p>`);
    if (key === "vehicle_expenses" && r.vehicle_terms) introLines.push(`<p><strong>רכב:</strong> ${escapeHtml(r.vehicle_terms)}</p>`);
    if (key === "employment_terms" && r.benefits_summary) introLines.push(`<p><strong>הטבות/שעות:</strong> ${escapeHtml(r.benefits_summary)}</p>`);

    if (items.length === 0 && introLines.length === 0) return "";
    return `<div class="card">
      <h2>${escapeHtml(label)}</h2>
      ${introLines.join("")}
      ${items.map(findingCard).join("")}
    </div>`;
  }).join("");

  const verbalHtml = r.additional_context
    ? `<div class="card">
        <h2>מה נאמר בעל פה ולא מופיע בהסכם</h2>
        <p class="muted" style="font-size:0.8rem">מבוסס על מה שסופר לנו - לא מאומת מול ההסכם עצמו.</p>
        <p>${escapeHtml(r.additional_context)}</p>
      </div>`
    : "";

  const body = `
    <!-- 1. Executive Summary -->
    <div class="card">
      <span class="badge">דוח - לפני שחותמים</span>
      <h2 style="margin-top:1rem">${escapeHtml(r.role_title ?? "התפקיד")} ${r.employer_name ? `אצל ${escapeHtml(r.employer_name)}` : ""}</h2>
      ${report.executive_summary ? `<p style="margin-top:0.75rem">${escapeHtml(report.executive_summary)}</p>` : `<p class="muted" style="margin-top:0.75rem">תקציר מנהלים טרם נכתב.</p>`}
    </div>

    <!-- 2-7. Compensation / Commission Model / Targets / Territory / Vehicle & Expenses / Employment Terms -->
    ${topicSectionsHtml}
    ${verbalHtml}

    <!-- 8. Important Questions Before Signing -->
    <div class="card">
      <h2>שאלות חשובות לפני חתימה</h2>
      ${allQuestions.length ? `<ul>${allQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>` : `<p class="muted">לא הוגדרו שאלות נוספות.</p>`}
    </div>

    <!-- 9. Items Requiring Clarification -->
    <div class="card">
      <h2>נקודות הדורשות הבהרה</h2>
      ${clarificationItems.length
        ? `<p class="muted" style="font-size:0.85rem">הנקודות הבאות סומנו כחשובות להבהרה מול המעסיק לפני חתימה.</p>${clarificationItems.map(findingCard).join("")}`
        : `<p class="muted">לא סומנו נקודות הדורשות הבהרה מיוחדת.</p>`}
    </div>

    <!-- 10. Practical Decision Notes -->
    ${report.decision_notes ? `
    <div class="card">
      <h2>הערות מעשיות לקראת ההחלטה</h2>
      <p>${escapeHtml(report.decision_notes)}</p>
    </div>` : ""}

    ${knowledgeAppendixHtml("before-you-sign")}

    <!-- 11. Disclaimer -->
    <div class="card" style="border-color:rgba(10,25,47,0.2)">
      <h2>הבהרה</h2>
      <p class="muted">
        ${escapeHtml(DISCLAIMER_TEXT)}
        ${LEGAL_DISCLAIMER_PARAGRAPHS.map((p) => `<br />${escapeHtml(p)}`).join("")}
        <br />(גרסת הבהרה: ${escapeHtml(report.disclaimer_version)})
      </p>
    </div>
  `;
  return shell(`דוח - ${r.role_title ?? "לפני שחותמים"}`, body, "לפני שחותמים");
}

export function renderBeforeSignReportPendingPage(): string {
  return shell(
    "הדוח בהכנה - לפני שחותמים",
    `<div class="card"><h2>הדוח עדיין בהכנה</h2><p class="muted">נעדכן אותך במייל ברגע שהדוח יהיה מוכן.</p></div>`,
    "לפני שחותמים",
  );
}
