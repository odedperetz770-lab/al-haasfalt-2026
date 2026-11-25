import { escapeHtml } from "./admin-shell";
import type { GoReadyAnalysisResult } from "./goready-ai-analysis";
import { LEGAL_DISCLAIMER_PARAGRAPHS, LEGAL_DISCLAIMER_TITLE } from "./legal-disclaimer";
import { knowledgeAppendixHtml } from "./knowledge-report";

export interface GoReadyReportData {
  serviceRequestId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  createdAt: string;
  freeText: string;
  analysis: GoReadyAnalysisResult;
  files: Array<{
    filename: string;
    mimeType: string;
    size: number;
    url?: string;
  }>;
  legalDomain?: string;
  courtVenue?: string;
  courtLocation?: string;
  courtAddressee?: string;
  claimAmount?: number;
  hearingSummary?: string;
  documentKind?: "goready" | "employer-claim" | "small-claim-filing" | "statement-of-defense";
  analysisSource?: "claude" | "gemini" | "rule-based";
  /** What the system scanned for this report (files, links, pasted transcript, legal sources). */
  sourcesScanned?: {
    files: string[];
    links: Array<{ url: string; status: "read" | "manual"; reason?: string; chars?: number }>;
    transcript: boolean;
    legal: string[];
  };
}

/** "Sources scanned" card: what the status report is built from, and what was left for a manual check. */
function sourcesCardHtml(src: NonNullable<GoReadyReportData["sourcesScanned"]>): string {
  const li = (t: string) => `<li style="margin:0.15rem 0;">${t}</li>`;
  const files = src.files.length ? `<p style="margin:0.4rem 0 0;"><strong>קבצים (${src.files.length}):</strong></p><ul style="margin:0.2rem 0 0; padding-inline-start:1.2rem;">${src.files.map((f) => li(escapeHtml(f))).join("")}</ul>` : "";
  const links = src.links.length
    ? `<p style="margin:0.6rem 0 0;"><strong>קישורים (${src.links.length}):</strong></p><ul style="margin:0.2rem 0 0; padding-inline-start:1.2rem;">${src.links
        .map((l) =>
          li(
            `<span dir="ltr">${escapeHtml(l.url)}</span> — ${
              l.status === "read" ? `<span style="color:#15803D; font-weight:700;">נקרא (${(l.chars ?? 0).toLocaleString("he-IL")} תווים)</span>` : `<span style="color:#B45309; font-weight:700;">לא נקרא אוטומטית: ${escapeHtml(l.reason ?? "ייבדק ידנית")}</span>`
            }`,
          ),
        )
        .join("")}</ul>`
    : "";
  const transcript = src.transcript ? `<p style="margin:0.6rem 0 0;"><strong>תמלול:</strong> נקרא, כמו שהדבקתם אותו.</p>` : "";
  const legal = src.legal.length ? `<p style="margin:0.6rem 0 0;"><strong>מקורות משפטיים שנסרקו לצורך ההצלבה:</strong></p><ul style="margin:0.2rem 0 0; padding-inline-start:1.2rem;">${src.legal.map((l) => li(escapeHtml(l))).join("")}</ul>` : "";
  return `
    <div class="section-card">
      <div class="section-title"><span>🔎</span> מקורות שנסרקו לדוח המצב</div>
      <div class="summary-text" style="border-right-color:#0A192F; font-size:0.9rem;">
        הדוח בנוי רק ממה שמופיע כאן. מה שלא נקרא אוטומטית (למשל וידאו או עמוד שדורש התחברות) לא נכנס לניתוח, וצוין כדי שתדעו להשלים אותו בעצמכם.
        ${files}${links}${transcript}${legal}
      </div>
    </div>`;
}

export function renderGoReadyReportPage(data: GoReadyReportData): string {
  const caseId = `GR-${data.serviceRequestId.slice(0, 8).toUpperCase()}`;
  const formattedDate = new Date(data.createdAt).toLocaleDateString("he-IL", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const analysis = data.analysis;
  /** "מוצג ת/N" for an uploaded file (same numbering as the exhibits index), or the customer's own words. */
  const sourceTag = (source?: string): string => {
    if (!source) return ` <span style="font-size:0.75rem; color:#94A3B8;">(לא צוין מקור)</span>`;
    const i = data.files.findIndex((f) => f.filename === source);
    const label = i >= 0 ? `מוצג ת/${i + 1}` : source;
    return ` <span style="font-size:0.75rem; font-weight:700; color:#1F5FBF; background:#F7EFEA; border-radius:999px; padding:0 0.45rem; white-space:nowrap;">מקור: ${escapeHtml(label)}</span>`;
  };

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>החומר שלכם, מסודר - ${caseId} | על האספלט מגיעים מוכנים</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    :root {
      --primary: #0F172A;
      --navy-light: #1E293B;
      --gold: #D97706;
      --gold-light: #FEF3C7;
      --text: #1E293B;
      --text-muted: #64748B;
      --bg-page: #F8FAFC;
      --border: #E2E8F0;
      --green: #16A34A;
      --green-bg: #DCFCE7;
      --red: #DC2626;
      --red-bg: #FEE2E2;
    }

    /* Self-hosted Heebo first (CLAUDE.md: fonts from /fonts/heebo/), so the report and its PDF never depend on
       Google Fonts; the Google stylesheet above stays as a fallback. */
    @font-face { font-family: "Heebo"; font-weight: 300 900; font-display: swap; src: url(/fonts/heebo/heebo-hebrew.woff2) format("woff2"); unicode-range: U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
    @font-face { font-family: "Heebo"; font-weight: 300 900; font-display: swap; src: url(/fonts/heebo/heebo-latin.woff2) format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Heebo", ui-sans-serif, system-ui, sans-serif;
      background: var(--bg-page);
      color: var(--text);
      line-height: 1.6;
    }

    .no-print-bar {
      background: var(--primary);
      color: #fff;
      padding: 0.85rem 1.5rem;
      position: sticky;
      top: 0;
      z-index: 50;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }
    .no-print-bar a {
      color: #94A3B8;
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .no-print-bar a:hover { color: #fff; }
    .btn-print {
      background: #F59E0B;
      color: #0F172A;
      font-weight: 800;
      font-size: 0.9rem;
      padding: 0.5rem 1.25rem;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      box-shadow: 0 2px 4px rgba(0,0,0,0.15);
      transition: all 0.2s;
    }
    .btn-print:hover {
      background: #D97706;
      color: #fff;
    }

    .report-container {
      max-width: 900px;
      margin: 2rem auto 4rem auto;
      background: #fff;
      padding: 3rem;
      border-radius: 16px;
      border: 1px solid var(--border);
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
    }

    .header-box {
      border-bottom: 2px solid var(--primary);
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .header-logo {
      font-size: 1.4rem;
      font-weight: 900;
      color: var(--primary);
      letter-spacing: -0.5px;
    }
    .header-logo span {
      color: #EA580C;
    }
    .header-meta {
      text-align: left;
      font-size: 0.85rem;
      color: var(--text-muted);
    }
    .case-badge {
      display: inline-block;
      background: var(--gold-light);
      color: var(--gold);
      font-weight: 800;
      padding: 0.3rem 0.8rem;
      border-radius: 6px;
      font-size: 0.85rem;
      margin-top: 0.25rem;
      border: 1px solid rgba(217, 119, 6, 0.2);
    }

    .doc-title {
      font-size: 1.75rem;
      font-weight: 900;
      color: var(--primary);
      margin: 0 0 0.5rem 0;
      line-height: 1.25;
    }
    .letter-addressee {
      font-size: 1.15rem;
      font-weight: 800;
      color: var(--primary);
      margin: 0 0 0.75rem 0;
      padding: 0.85rem 1rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--gold-light);
    }
    .doc-subtitle {
      font-size: 1rem;
      color: var(--text-muted);
      margin: 0 0 2rem 0;
    }

    .section-card {
      margin-bottom: 2.25rem;
      background: #fff;
    }
    .section-title {
      font-size: 1.15rem;
      font-weight: 800;
      color: var(--primary);
      border-bottom: 2px solid #F1F5F9;
      padding-bottom: 0.5rem;
      margin-bottom: 1rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .section-title span { font-size: 1.3rem; }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      background: #F8FAFC;
      border: 1px solid var(--border);
      padding: 1.25rem;
      border-radius: 12px;
      margin-bottom: 1.5rem;
    }
    .meta-item {
      font-size: 0.875rem;
    }
    .meta-label {
      font-weight: 700;
      color: var(--text-muted);
      display: block;
      font-size: 0.75rem;
      text-transform: uppercase;
      margin-bottom: 0.2rem;
    }
    .meta-value {
      font-weight: 600;
      color: var(--primary);
    }

    .summary-text {
      font-size: 0.95rem;
      line-height: 1.7;
      color: #334155;
      background: #FAFAFA;
      padding: 1.25rem;
      border-radius: 10px;
      border-right: 4px solid #EA580C;
    }

    /* Long source URLs (law texts) must wrap on a phone instead of widening the page. */
    body, li, p, td { overflow-wrap: anywhere; }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
      margin-top: 0.5rem;
    }
    table.data-table th {
      overflow-wrap: anywhere;
      background: #F1F5F9;
      color: var(--primary);
      font-weight: 800;
      padding: 0.75rem 0.85rem;
      border: 1px solid var(--border);
      text-align: right;
    }
    table.data-table td {
      overflow-wrap: anywhere;
      word-break: break-word;
      padding: 0.75rem 0.85rem;
      border: 1px solid var(--border);
      vertical-align: top;
    }
    table.data-table tr:nth-child(even) td {
      background: #FBFCFD;
    }

    .contradiction-box {
      border: 1px solid #FECACA;
      background: #FFF5F5;
      border-radius: 10px;
      padding: 1rem 1.25rem;
      margin-bottom: 0.85rem;
    }
    .contradiction-title {
      font-weight: 800;
      color: #991B1B;
      font-size: 0.9rem;
      margin-bottom: 0.35rem;
    }
    .contradiction-evidence {
      font-size: 0.825rem;
      color: #7F1D1D;
      font-weight: 600;
    }

    .assessment-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    @media (max-width: 640px) {
      .assessment-grid { grid-template-columns: 1fr; }
    }
    .strength-box {
      background: #F0FDF4;
      border: 1px solid #BBF7D0;
      border-radius: 10px;
      padding: 1rem;
    }
    .risk-box {
      background: #FEF2F2;
      border: 1px solid #FECACA;
      border-radius: 10px;
      padding: 1rem;
    }
    .box-heading {
      font-weight: 800;
      font-size: 0.875rem;
      margin-bottom: 0.5rem;
    }
    .strength-box .box-heading { color: #166534; }
    .risk-box .box-heading { color: #991B1B; }
    .box-list {
      margin: 0;
      padding-right: 1.25rem;
      font-size: 0.825rem;
      line-height: 1.5;
    }
    .strength-box .box-list { color: #14532D; }
    .risk-box .box-list { color: #7F1D1D; }

    .timeline-list {
      position: relative;
      padding-right: 1.5rem;
      margin: 0;
      list-style: none;
    }
    .timeline-list:before {
      content: "";
      position: absolute;
      right: 5px;
      top: 5px;
      bottom: 5px;
      width: 2px;
      background: #CBD5E1;
    }
    .timeline-item {
      position: relative;
      margin-bottom: 1.25rem;
    }
    .timeline-item:before {
      content: "";
      position: absolute;
      right: -1.5rem;
      top: 4px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #F59E0B;
      border: 2px solid #fff;
      box-shadow: 0 0 0 2px #F59E0B;
    }
    .timeline-date {
      font-weight: 800;
      font-size: 0.8rem;
      color: var(--gold);
    }
    .timeline-desc {
      font-size: 0.875rem;
      color: #334155;
      font-weight: 500;
    }

    .quotes-box {
      background: #F8FAFC;
      border-radius: 10px;
      padding: 1rem;
      border: 1px dashed #CBD5E1;
    }
    .quote-item {
      font-style: italic;
      font-size: 0.85rem;
      color: #334155;
      padding: 0.4rem 0;
      border-bottom: 1px solid #E2E8F0;
    }
    .quote-item:last-child { border-bottom: none; }

    .disclaimer-box {
      margin-top: 3rem;
      padding: 1rem 1.25rem;
      background: #F8FAFC;
      border-top: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.775rem;
      color: var(--text-muted);
      line-height: 1.5;
    }

    @media print {
      body { background: #fff; }
      .no-print-bar { display: none !important; }
      .report-container {
        margin: 0;
        padding: 0;
        border: none;
        box-shadow: none;
        max-width: 100%;
      }
      .section-card { page-break-inside: avoid; }
    }
  </style>
</head>
<body>

  <!-- Sticky Top Action Bar (Hidden when printing) -->
  <div class="no-print-bar">
    <div style="display:flex; align-items:center; gap:1.5rem;">
      <a href="/goready/">&larr; חזרה לעמוד מגיעים מוכנים</a>
      <span style="font-size:0.85rem; font-weight:700; color:#FCD34D;">
        ✅ החומרים סודרו - המסמך מוכן
      </span>
    </div>
    <button class="btn-print" onclick="window.print()">
      <span>🖨️</span>
      <span>הדפס / שמור כ-PDF לעו"ד</span>
    </button>
  </div>

  <div class="report-container">

    <!-- Official Header -->
    <div class="header-box">
      <div>
        <div class="header-logo">על האספלט <span>מגיעים מוכנים</span></div>
        <div style="font-size:0.85rem; font-weight:700; color:#64748B;">
          כלי לסידור ראיות, לשירות עצמי
        </div>
      </div>
      <div class="header-meta">
        <div>תאריך הפקה: <strong>${formattedDate}</strong></div>
        <div class="case-badge">מספר פנייה: ${caseId}</div>
      </div>
    </div>

    <!-- Title -->
    <h1 class="doc-title">${
      data.documentKind === "employer-claim"
        ? "החומר שלכם, מסודר: ציר זמן, סכומים ונספחים"
        : data.documentKind === "small-claim-filing"
          ? "טיוטת כתב תביעה קטנה"
          : data.documentKind === "statement-of-defense"
            ? "טיוטת כתב הגנה בתביעה קטנה"
            : "דוח מצב: מה זוהה בחומר שלכם, ציר זמן, סכומים וסתירות"
    }</h1>
    ${data.courtAddressee ? `<p class="letter-addressee">${escapeHtml(data.courtAddressee)}</p>` : ""}
    <p class="doc-subtitle">
      ${
        data.documentKind === "employer-claim"
          ? "החומר שהעליתם, מסודר, לכתיבת כתב התביעה בעצמכם ולהגשה על ידיכם. אינו ייעוץ משפטי ואינו משרד עורכי דין."
          : data.documentKind === "small-claim-filing"
            ? "טיוטת כתב תביעה קטנה לבדיקה עצמית ולהגשה על ידי הלקוח בנט המשפט. אינו ייעוץ משפטי ואינו משרד עורכי דין."
            : data.documentKind === "statement-of-defense"
              ? "טיוטת כתב הגנה לבדיקה עצמית ולהגשה על ידי הלקוח בנט המשפט תוך 30 יום מהמצאת כתב התביעה. אינו ייעוץ משפטי ואינו משרד עורכי דין."
              : "המערכת סרקה את החומר שהעליתם (מסמכים, תמונות, תמלולים וקישורים) ואת המקורות המשפטיים הרלוונטיים, והפיקה דוח מצב: מה זוהה, מה חסר ומה כדאי להכין לדיון. אינו ייעוץ משפטי."
      }
    </p>
    <p class="muted" style="font-size:0.85rem;color:#64748B;margin:-1rem 0 1.5rem;">
      מקור הניתוח: ${escapeHtml(data.analysisSource === "claude" ? "Claude על הקבצים והטקסט שהוגשו" : data.analysisSource === "gemini" ? "Gemini על הקבצים והטקסט שהוגשו" : data.analysisSource === "rule-based" ? "מנוע כללים לפי שמות קבצים + הטקסט החופשי (לא קריאת תוכן הקבצים)" : "לא סומן")}
    </p>

    ${data.freeText ? `
    <div class="section-card">
      <div class="section-title"><span>✍️</span> מה שהלקוח הזין (טקסט חופשי מהטופס)</div>
      <div class="summary-text" style="border-right-color:#1A52A6; white-space:pre-wrap;">${escapeHtml(data.freeText)}</div>
    </div>` : `
    <div class="section-card">
      <div class="section-title"><span>✍️</span> מה שהלקוח הזין</div>
      <p style="font-size:0.875rem; color:#64748B;">לא נשמר טקסט חופשי בטופס. ההתאמה (אם יש) מבוססת על הקבצים בלבד.</p>
    </div>`}

    ${data.sourcesScanned ? sourcesCardHtml(data.sourcesScanned) : ""}

    <!-- Case Metadata Grid -->
    <div class="meta-grid">
      <div class="meta-item">
        <span class="meta-label">שם המבקש/ת</span>
        <span class="meta-value">${escapeHtml(data.contactName)}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">טלפון נייד</span>
        <span class="meta-value">${escapeHtml(data.contactPhone)}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">כתובת אימייל</span>
        <span class="meta-value">${escapeHtml(data.contactEmail)}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">מספר מוצגים מצורפים</span>
        <span class="meta-value">${data.files.length} קבצים מאומתים</span>
      </div>
      ${data.courtVenue ? `
      <div class="meta-item">
        <span class="meta-label">ערכאה</span>
        <span class="meta-value">${escapeHtml(data.courtVenue)}</span>
      </div>` : ""}
      ${data.courtLocation ? `
      <div class="meta-item">
        <span class="meta-label">מקום הגשה</span>
        <span class="meta-value">${escapeHtml(data.courtLocation)}</span>
      </div>` : ""}
      ${typeof data.claimAmount === "number" ? `
      <div class="meta-item">
        <span class="meta-label">סכום נטען</span>
        <span class="meta-value">${data.claimAmount.toLocaleString("he-IL")} ₪</span>
      </div>` : ""}
    </div>

    ${data.hearingSummary ? `
    <div class="section-card">
      <div class="section-title">
        <span>👂</span> שימוע — כפי שנמסר בטופס
      </div>
      <div class="summary-text">${escapeHtml(data.hearingSummary).replace(/\n/g, "<br>")}</div>
    </div>
    ` : ""}

    <!-- Section 1: Executive Case Summary -->
    <div class="section-card">
      <div class="section-title">
        <span>📋</span> פרק א': מה שהמערכת כתבה — תמצית מנהלים
      </div>
      <div class="summary-text">
        ${escapeHtml(analysis.summary || "הפנייה נקלטה ומכילה מסמכים, צילומי מסך וראיות עובדתיות. להלן עיבוד הראיות והתחשיבים הכספיים שחולצו.")}
      </div>
    </div>

    <!-- Section 2: Financial Claims Breakdown -->
    <div class="section-card">
      <div class="section-title">
        <span>🧮</span> פרק ב': סכומים שמופיעים בחומר שלכם
      </div>
      ${analysis.financialClaims && analysis.financialClaims.length > 0 ? `
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:35%;">מה</th>
              <th style="width:25%;">סכום</th>
              <th style="width:40%;">מאיזה מסמך</th>
            </tr>
          </thead>
          <tbody>
            ${analysis.financialClaims.map(c => `
              <tr>
                <td><strong>${escapeHtml(c.claimType)}</strong></td>
                <td style="color:#B45309; font-weight:800;">${escapeHtml(c.calculatedAmount)}</td>
                <td style="font-size:0.8rem; color:#475569;">${escapeHtml(c.basis)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      ` : `
        <div class="summary-text" style="border-right-color:#94A3B8;">
          לא נמצאו סכומים מפורשים בחומר שהעליתם.
        </div>
      `}
    </div>

    <!-- Section 3: Evidentiary Contradictions -->
    <div class="section-card">
      <div class="section-title">
        <span>⚠️</span> פרק ג': סתירות עובדתיות בין המסמכים
      </div>
      ${analysis.contradictions && analysis.contradictions.length > 0 ? `
        <div>
          ${analysis.contradictions.map(c => `
            <div class="contradiction-box">
              <div class="contradiction-title">⚠️ ${escapeHtml(c.description)}</div>
              <div class="contradiction-evidence">🔎 איפה: ${escapeHtml(c.evidenceRefs)}</div>
            </div>
          `).join("")}
        </div>
      ` : `
        <p style="font-size:0.875rem; color:#64748B;">לא נמצאו סתירות בין המסמכים.</p>
      `}
    </div>

    <!-- Section 4: Chronological Evidence Timeline -->
    ${analysis.parties?.length ? `
    <div class="section-card">
      <div class="section-title">
        <span>👥</span> מי מופיע בחומר
      </div>
      <ul class="box-list">
        ${analysis.parties.map((p) => `<li><strong>${escapeHtml(p.name)}</strong>${p.role ? ` — ${escapeHtml(p.role)}` : ""}${sourceTag(p.source)}</li>`).join("")}
      </ul>
      <p style="font-size:0.8rem; color:#64748B; margin-top:0.5rem;">התפקיד כפי שהוא מתואר בחומר עצמו, לא קביעה של המערכת.</p>
    </div>` : ""}

    <div class="section-card">
      <div class="section-title">
        <span>⏱️</span> פרק ד': ציר זמן
      </div>
      <p style="font-size:0.8rem; color:#64748B; margin:0 0 0.5rem;">ליד כל אירוע ומקור: מאיזה מוצג הוא נלקח. פריט בלי מקור — כדאי לבדוק אותו מול החומר לפני שמסתמכים עליו.</p>
      ${analysis.timeline && analysis.timeline.length > 0 ? `
        <ul class="timeline-list">
          ${analysis.timeline.map(t => `
            <li class="timeline-item">
              <div class="timeline-date">${escapeHtml(t.date)}</div>
              <div class="timeline-desc">${escapeHtml(t.event)}${sourceTag(t.source)}</div>
            </li>
          `).join("")}
        </ul>
      ` : `
        <p style="font-size:0.875rem; color:#64748B;">לא נמצאו תאריכים בחומר.</p>
      `}
    </div>

    <!-- Section 5: What is missing (organizing only; no legal assessment — section 20 of the Bar Association Law) -->
    <div class="section-card">
      <div class="section-title">
        <span>📝</span> פרק ה': מה חסר בחומרים
      </div>
      ${analysis.legalAssessment?.missingEvidence?.length
        ? `<ul class="box-list">${analysis.legalAssessment.missingEvidence.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.875rem; color:#64748B;">לא נמצא משהו שחסר.</p>`}
      <p style="font-size:0.8rem; color:#64748B; margin-top:0.5rem;">המערכת מסדרת את החומר בלבד. היא לא מעריכה סיכויים ולא ממליצה מה לטעון.</p>
    </div>

    <!-- Section 6: Exhibits Index -->
    <div class="section-card">
      <div class="section-title">
        <span>📁</span> פרק ו': אינדקס מוצגים וראיות מצורפות (Exhibits Index)
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:15%;">סימון מוצג</th>
            <th style="width:50%;">שם הקובץ</th>
            <th style="width:20%;">סוג הראיה</th>
            <th style="width:15%;">גודל קובץ</th>
          </tr>
        </thead>
        <tbody>
          ${data.files.map((f, i) => `
            <tr>
              <td><strong>מוצג ת/${i + 1}</strong></td>
              <td>${escapeHtml(f.filename)}</td>
              <td style="font-size:0.8rem; color:#64748B;">${escapeHtml(f.mimeType)}</td>
              <td style="font-size:0.8rem;">${(f.size / 1024).toFixed(1)} KB</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <!-- Section 7: Key Quotes -->
    ${analysis.keyQuotes && analysis.keyQuotes.length > 0 ? `
      <div class="section-card">
        <div class="section-title">
          <span>💬</span> פרק ז': ציטוטים מדויקים מתוך החומר
        </div>
        <div class="quotes-box">
          ${analysis.keyQuotes.map(q => `
            <div class="quote-item">"${escapeHtml(typeof q === "string" ? q : q.text)}"${sourceTag(typeof q === "string" ? undefined : q.source)}</div>
          `).join("")}
        </div>
      </div>
    ` : ""}

    ${knowledgeAppendixHtml(
      data.documentKind === "employer-claim"
        ? "employer-claim"
        : data.documentKind === "small-claim-filing"
          ? "small-claim-filing"
          : data.documentKind === "statement-of-defense"
            ? "statement-of-defense"
            : "goready",
      analysis.groundingUsed ?? [],
    )}

    <!-- Legal Disclaimer -->
    <div class="disclaimer-box">
      <strong>${escapeHtml(LEGAL_DISCLAIMER_TITLE)}:</strong>
      ${LEGAL_DISCLAIMER_PARAGRAPHS.map((p) => escapeHtml(p)).join(" ")}
      המסמך מיועד ללקוח לבדיקה עצמית של מצבו ואפשרויותיו — אינו תחליף לייצוג.
      ${data.courtVenue ? `<br><strong>ערכאה שנבחרה:</strong> ${escapeHtml(data.courtVenue)}` : ""}
      ${data.courtLocation ? `<br><strong>מקום:</strong> ${escapeHtml(data.courtLocation)}` : ""}
      ${data.courtAddressee ? `<br><strong>כותרת מכתב:</strong> ${escapeHtml(data.courtAddressee)}` : ""}
      ${data.legalDomain ? `<br><strong>תחום:</strong> ${escapeHtml(data.legalDomain)}` : ""}
    </div>

  </div>

</body>
</html>`;
}
