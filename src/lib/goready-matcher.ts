/**
 * GoReady 2.0 - B2B Multi-Document Analyzer & Cross-Referencing Matcher Engine
 *
 * Implements:
 * 1. Multi-document intake & parsing (Contract / Base Document + Actual Data / CSV / Excel / Table rows).
 * 2. Contract clause extraction (commission tiers, offsets, payment terms, penalties).
 * 3. The Matcher: calculates numerical & qualitative discrepancies between contract and actual performance.
 * 4. Self-Help Argument Selector: formats findings as selectable cards with ILS gap valuations.
 * 5. Final Evidence & Calculation Brief compiler with A4 print/PDF layout and mandatory statutory disclaimers.
 */

import { generateText, type GenerateEnv } from "./ai-generate";
import { queryRelevantSections, formatSectionsForPrompt } from "./statutory-rag";

export type DisputeType =
  | "agent_distribution"
  | "supplier_nonpayment"
  | "commercial_breach"
  | "labor_dispute"
  | "small_claims";

export interface ContractTerms {
  agreementTitle?: string;
  commissionTiers?: string;
  paymentTermsDays?: number;
  offsetConditions?: string;
  penaltiesAndInterest?: string;
  governingLaw?: string;
  keyClauses: Array<{ clauseNum: string; topic: string; summary: string }>;
}

export interface DiscrepancyItem {
  id: string;
  title: string;
  category: "commission_gap" | "delayed_payment" | "unauthorized_offset" | "unpaid_invoice" | "breach_of_terms";
  contractClauseRef: string;
  expectedValue: string;
  actualValue: string;
  differenceIls: number;
  evidenceLineRef: string;
  description: string;
  impactSeverity: "high" | "medium" | "low";
}

export interface TimelineEvent {
  date: string;
  event: string;
  amountIls?: number;
  documentRef?: string;
}

export interface MatcherAnalysisResult {
  disputeType: DisputeType;
  contractTerms: ContractTerms;
  discrepancies: DiscrepancyItem[];
  timeline: TimelineEvent[];
  totalPotentialGapIls: number;
  modelUsed: string;
  /** "needs_manual_review" when the automatic analysis did not complete. */
  status?: "ok" | "needs_manual_review";
  statusMessage?: string;
}

export const GOREADY_MANUAL_REVIEW_MESSAGE =
  "הניתוח האוטומטי לא הושלם. הבקשה תעבור לבדיקה ידנית.";

/** Escapes a value for safe interpolation into HTML text or attribute values. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const GOREADY_PARTIAL_REVIEW_MESSAGE =
  "חלק מהממצאים דורשים בדיקה ידנית לפני מסירה.";

function extractNumbers(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const n = Number(m[0].replace(/,/g, ""));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

/**
 * Keeps only discrepancies whose amount is grounded in the user's input: it
 * appears there, or equals (within 1 ILS rounding) a sum, difference, product
 * or percentage (integer or one-decimal percent) of up to two input numbers,
 * optionally plus or minus a third input number (rate x quantity - paid).
 * Anything else is a number the model invented.
 */
export function filterDiscrepanciesByInputAmounts<T extends { differenceIls: number }>(
  items: T[],
  inputText: string
): { kept: T[]; dropped: number } {
  const nums = Array.from(new Set(extractNumbers(inputText))).slice(0, 150);
  const TOL = 1;
  const near = (x: number, y: number) => Math.abs(x - y) <= TOL;
  const pairValues: number[] = [];
  for (const x of nums) {
    pairValues.push(x);
    for (const y of nums) {
      pairValues.push(x + y, Math.abs(x - y), x * y);
      // y as a percent: integer or one decimal place
      if (Math.abs(y * 10 - Math.round(y * 10)) < 1e-9 && y <= 1000) pairValues.push((x * y) / 100);
    }
  }
  const grounded = (n: number): boolean => {
    const abs = Math.abs(n);
    if (!abs) return true;
    if (pairValues.some((v) => near(v, abs))) return true;
    return pairValues.some((v) => nums.some((c) => near(v - c, abs) || near(v + c, abs)));
  };
  const kept = items.filter((d) => grounded(Number(d.differenceIls) || 0));
  return { kept, dropped: items.length - kept.length };
}

export interface GoReadyFinalReport {
  disputeType: DisputeType;
  parties: {
    claimant: string;
    respondent: string;
  };
  summary: string;
  timeline: TimelineEvent[];
  selectedArguments: DiscrepancyItem[];
  totalClaimValueIls: number;
  annexes: Array<{ label: string; name: string }>;
  htmlContent: string;
}

export const GOREADY_DISCLAIMER_TEXT =
  "דוח זה הופק אוטומטית באמצעות מנוע מגיעים מוכנים 2.0 (Self-Help) באתר 'על האספלט' על בסיס הצלבת מסמכי היסוד ונתוני הביצוע שנבחרו על ידי המשתמש. הדוח מהווה כלי עזר חישובי וטיוטת ראיות להמחשה בלבד ואינו מהווה ייעוץ משפטי או חוות דעת מומחה מטעם בית משפט.";

/**
 * Helper to split a CSV line respecting quotes.
 */
function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim().replace(/^["']|["']$/g, ""));
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim().replace(/^["']|["']$/g, ""));
  return result;
}

/**
 * Robust CSV parser: parses comma- or tab-separated data into JSON records.
 */
export function parseCsvData(csvText: string): Array<Record<string, string | number>> {
  if (!csvText || typeof csvText !== "string") return [];

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  // Detect delimiter (comma or tab or semicolon)
  const firstLine = lines[0];
  const delimiter = firstLine.includes("\t")
    ? "\t"
    : firstLine.includes(";")
    ? ";"
    : ",";

  const headers = splitCsvLine(firstLine, delimiter);

  const records: Array<Record<string, string | number>> = [];

  for (let i = 1; i < lines.length; i++) {
    const rawCols = splitCsvLine(lines[i], delimiter);
    const row: Record<string, string | number> = {};

    headers.forEach((header, colIdx) => {
      const val = rawCols[colIdx] ?? "";
      // Clean numbers with commas or ILS symbols
      const cleanNumStr = val.replace(/[₪,\s]/g, "");
      const num = Number(cleanNumStr);
      if (cleanNumStr !== "" && !isNaN(num)) {
        row[header] = num;
      } else {
        row[header] = val;
      }
    });

    records.push(row);
  }

  return records;
}

/**
 * The Matcher Engine: cross-references Contract text with Actual tabular/invoice data.
 */
export async function matchContractWithActuals(
  contractText: string,
  actualsData: string | Array<Record<string, any>>,
  disputeType: DisputeType = "agent_distribution",
  env?: GenerateEnv
): Promise<MatcherAnalysisResult> {
  const actualsFormatted =
    typeof actualsData === "string"
      ? actualsData
      : JSON.stringify(actualsData, null, 2);

  const db = (env as any)?.DB ?? null;
  const groundedSections = await queryRelevantSections(db, `${disputeType} ${contractText}`, { limit: 3 });
  const statutoryContext = formatSectionsForPrompt(groundedSections);

  const prompt = `
אתה מנוע הצלבה וניתוח מסמכים מסחריים B2B (מגיעים מוכנים 2.0).
עליך להצליב בין מסמך היסוד (חוזה/הסכם) לבין הנתונים בפועל (דיווחי ביצוע/חשבוניות/Excel), ולאתר את כל הפערים הכספיים והפרות החוזה.

STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.

סוג הסכסוך: ${disputeType}

מסמך היסוד (הסכם התקשרות/חוזה):
"""
${contractText.slice(0, 10000)}
"""

הנתונים בפועל (דוחות מכירה / חשבוניות / תשלומים):
"""
${actualsFormatted.slice(0, 15000)}
"""

${statutoryContext}

עליך לבצע:
1. חילוץ תנאי ההסכם המרכזיים (סעיפי עמלות, תנאי שוטף, קיזוזים מותרים/אסורים).
2. בניית ציר זמן (Timeline) כרונולוגי של האירועים והחיובים.
3. הצלבה שורה-מול-סעיף וזיהוי פערים (Discrepancies) עם שווי כספי משוער בש״ח לכל פער, מבוסס על סעיפי החוק וההסכם.

החזר פלט JSON תקני בלבד במבנה הבא:
{
  "contractTerms": {
    "agreementTitle": "כותרת ההסכם",
    "commissionTiers": "תקציר מדרגות עמלה",
    "paymentTermsDays": 30,
    "offsetConditions": "תנאי קיזוז",
    "keyClauses": [
      { "clauseNum": "סעיף 4.2", "topic": "עמלות מכירה", "summary": "עמלה של 8% על כל מחזור מעל 50,000 ₪" }
    ]
  },
  "timeline": [
    { "date": "01/01/2026", "event": "חתימת הסכם הפצה", "documentRef": "חוזה ראשי" }
  ],
  "discrepancies": [
    {
      "id": "gap-1",
      "title": "הלנת עמלות מכירה חודש ינואר",
      "category": "commission_gap",
      "contractClauseRef": "סעיף 4.2 להסכם",
      "expectedValue": "עמלה של 8% (8,000 ₪)",
      "actualValue": "שולם 5% בלבד (5,000 ₪)",
      "differenceIls": 3000,
      "evidenceLineRef": "דוח מכירות ינואר 2026 שורה 14",
      "description": "הנתבע הפחית שרירותית את אחוז העמלה ללא הסכמה בכתב.",
      "impactSeverity": "high"
    }
  ]
}
`.trim();

  let analysis: any = null;
  let modelUsed = "deterministic_matcher";

  if (env && (env.ANTHROPIC_API_KEY)) {
    try {
      const response = await generateText(env, "goready_report", {
        prompt,
        json: true,
        maxTokens: 16000,
      });
      analysis = JSON.parse(response.text);
      modelUsed = response.model;
    } catch (e) {
      console.warn("[GoReadyMatcher] AI Matcher failed, using deterministic fallback:", e);
    }
  }

  // No AI result (offline / no key / failure): never fabricate findings.
  if (!analysis || !Array.isArray(analysis.discrepancies)) {
    return generateDeterministicMatch(disputeType);
  }

  const mapped: DiscrepancyItem[] = (analysis.discrepancies || []).map((d: any, idx: number) => ({
    id: d.id || `disc-${idx + 1}`,
    title: d.title || "פער בחישוב תמורה",
    category: d.category || "commission_gap",
    contractClauseRef: d.contractClauseRef || "סעיפי התמורה בהסכם",
    expectedValue: String(d.expectedValue || "לפי החוזה"),
    actualValue: String(d.actualValue || "בפועל"),
    differenceIls: Number(d.differenceIls) || 0,
    evidenceLineRef: d.evidenceLineRef || "דוחות הביצוע",
    description: d.description || "נמצאה אי התאמה בין הנתונים המדווחים להסכם.",
    impactSeverity: d.impactSeverity || "medium",
  }));

  // Drop rows whose amount does not appear in the user's own input.
  const { kept: discrepancies, dropped } = filterDiscrepanciesByInputAmounts(
    mapped,
    `${contractText}\n${actualsFormatted}`
  );

  const totalPotentialGapIls = discrepancies.reduce((sum, d) => sum + (d.differenceIls || 0), 0);
  const allDropped = mapped.length > 0 && discrepancies.length === 0 && dropped > 0;
  const needsReview = dropped > 0;

  return {
    disputeType,
    contractTerms: analysis.contractTerms || { keyClauses: [] },
    timeline: Array.isArray(analysis.timeline) ? analysis.timeline : [],
    discrepancies,
    totalPotentialGapIls,
    modelUsed,
    status: needsReview ? "needs_manual_review" : "ok",
    ...(needsReview ? { statusMessage: allDropped ? GOREADY_MANUAL_REVIEW_MESSAGE : GOREADY_PARTIAL_REVIEW_MESSAGE } : {}),
  };
}

/**
 * Offline / AI-failed result. Never invents findings: zero discrepancies and a
 * manual-review status.
 */
function generateDeterministicMatch(disputeType: DisputeType): MatcherAnalysisResult {
  return {
    disputeType,
    contractTerms: { keyClauses: [] },
    timeline: [],
    discrepancies: [],
    totalPotentialGapIls: 0,
    modelUsed: "none",
    status: "needs_manual_review",
    statusMessage: GOREADY_MANUAL_REVIEW_MESSAGE,
  };
}

/**
 * Compiles the final verified GoReady Evidence Brief after user actively selects arguments.
 */
export function compileFinalGoReadyReport(
  selectedDiscrepancyIds: string[],
  allDiscrepancies: DiscrepancyItem[],
  metadata: {
    disputeType: DisputeType;
    claimantName: string;
    respondentName: string;
    timeline: TimelineEvent[];
    summaryText?: string;
  }
): GoReadyFinalReport {
  const selectedArguments = allDiscrepancies.filter((d) =>
    selectedDiscrepancyIds.includes(d.id)
  );

  const totalClaimValueIls = selectedArguments.reduce(
    (sum, a) => sum + (a.differenceIls || 0),
    0
  );

  const annexes = selectedArguments.map((arg, idx) => ({
    label: `נספח ${String.fromCharCode(1488 + idx)}'`,
    name: `${arg.title} (${arg.evidenceLineRef})`,
  }));

  const report: GoReadyFinalReport = {
    disputeType: metadata.disputeType,
    parties: {
      claimant: metadata.claimantName,
      respondent: metadata.respondentName,
    },
    summary:
      metadata.summaryText ||
      `דוח ריכוז ראיות ותחשיב פערים מסחריים בין ${metadata.claimantName} לבין ${metadata.respondentName}. סך הפער הכספי שנבחר לתביעה: ₪${totalClaimValueIls.toLocaleString("he-IL")}.`,
    timeline: metadata.timeline || [],
    selectedArguments,
    totalClaimValueIls,
    annexes,
    htmlContent: "",
  };

  report.htmlContent = buildGoReadyReportHtml(report);
  return report;
}

/**
 * Builds A4 print-ready HTML/PDF format with persistent page disclaimers and timeline.
 */
export function buildGoReadyReportHtml(report: GoReadyFinalReport): string {
  const disputeLabels: Record<DisputeType, string> = {
    agent_distribution: "סכסוך סוכנים, הפצה ועמלות מסחריות",
    supplier_nonpayment: "אי-תשלום ספקים וחשבוניות פתוחות",
    commercial_breach: "הפרת חוזה מסחרי ותנאי התקשרות",
    labor_dispute: "סכסוך עבודה, הלנת שכר וזכויות עובדים",
    small_claims: "תביעה כספית / תביעות קטנות וסכסוך צרכני",
  };

  const timelineHtml = report.timeline
    .map(
      (t) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px; font-weight: bold; width: 110px;">${escapeHtml(t.date)}</td>
        <td style="padding: 8px;">${escapeHtml(t.event)}</td>
        <td style="padding: 8px; color: #475569; font-size: 10pt;">${escapeHtml(t.documentRef || "ריכוז ראיות")}</td>
      </tr>
    `
    )
    .join("");

  const argumentsHtml = report.selectedArguments
    .map(
      (arg, idx) => `
      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 16px; background: #fff;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 10px;">
          <h4 style="margin: 0; font-size: 11pt; color: #0f172a;">${idx + 1}. ${escapeHtml(arg.title)}</h4>
          <span style="font-weight: bold; color: #b91c1c; font-size: 11pt;">פער כספי: ₪${(Number(arg.differenceIls) || 0).toLocaleString("he-IL")}</span>
        </div>
        <div style="font-size: 10pt; color: #334155; line-height: 1.6;">
          <p style="margin: 0 0 6px 0;"><strong>סעיף ההסכם המחייב:</strong> ${escapeHtml(arg.contractClauseRef)}</p>
          <p style="margin: 0 0 6px 0;"><strong>תחשיב לפי החוזה (מצופה):</strong> ${escapeHtml(arg.expectedValue)}</p>
          <p style="margin: 0 0 6px 0;"><strong>הביצוע בפועל (סופק/שולם):</strong> ${escapeHtml(arg.actualValue)}</p>
          <p style="margin: 0 0 6px 0;"><strong>אסמכתה בריכוז הראיות:</strong> ${escapeHtml(arg.evidenceLineRef)}</p>
          <p style="margin: 6px 0 0 0; background: #f8fafc; padding: 8px; border-radius: 4px; font-size: 9.5pt;">${escapeHtml(arg.description)}</p>
        </div>
      </div>
    `
    )
    .join("");

  return `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>ריכוז ראיות ותחשיב מגיעים מוכנים - ${escapeHtml(report.parties.claimant)} נגד ${escapeHtml(report.parties.respondent)}</title>
  <style>
    @page {
      size: A4;
      margin: 20mm 15mm 20mm 15mm;
      @bottom-center {
        content: "${GOREADY_DISCLAIMER_TEXT}";
        font-size: 7.5pt;
        color: #64748b;
        font-family: sans-serif;
      }
    }
    body {
      font-family: 'David', 'Frank Ruehl', 'Times New Roman', serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #0f172a;
      direction: rtl;
      margin: 0;
      padding: 24px;
      background: #fff;
    }
    .header-box {
      border-bottom: 2px solid #1e293b;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .watermark-banner {
      border: 2px dashed #d97706;
      background: #fef3c7;
      color: #78350f;
      padding: 8px 12px;
      text-align: center;
      font-size: 9.5pt;
      font-weight: bold;
      border-radius: 6px;
      margin-bottom: 18px;
      font-family: sans-serif;
    }
    .section-title {
      font-size: 12pt;
      font-weight: bold;
      color: #1e293b;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
      margin-top: 22px;
      margin-bottom: 12px;
    }
    .total-box {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 12px 16px;
      border-radius: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 20px 0;
      font-weight: bold;
    }
    .footer-disclaimer {
      margin-top: 28px;
      padding: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 8pt;
      color: #475569;
      font-family: sans-serif;
      line-height: 1.4;
      text-align: center;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
      .page-break { page-break-before: always; }
    }
  </style>
</head>
<body>
  <div class="watermark-banner">
    ⚠️ תיק הכנה לדיון וסדר בראיות — מגיעים מוכנים 2.0 — הופק אוטומטית בשירות עצמי (Self-Help) להמחשה בלבד
  </div>

  <div class="header-box">
    <div style="display: flex; justify-content: space-between; align-items: flex-start;">
      <div>
        <h1 style="margin: 0 0 4px 0; font-size: 16pt;">מגיעים מוכנים 2.0 – דוח מצב לפני דיון</h1>
        <div style="font-size: 10pt; color: #475569;">ענף: ${escapeHtml(disputeLabels[report.disputeType] || report.disputeType)}</div>
      </div>
      <div style="text-align: left; font-size: 9pt; color: #64748b;">
        תאריך הפקה: ${new Date().toLocaleDateString("he-IL")}
      </div>
    </div>
    <div style="margin-top: 10px; font-size: 10.5pt; font-weight: bold;">
      הצדדים: ${escapeHtml(report.parties.claimant)} (תובע/מגיש) נגד ${escapeHtml(report.parties.respondent)} (צד שכנגד)
    </div>
  </div>

  <div class="section-title">א. תמצית הממצאים ושווי התביעה</div>
  <p style="margin: 0 0 12px 0; text-align: justify;">${escapeHtml(report.summary)}</p>

  <div class="total-box">
    <span>סך הפער הכספי המוכח מתוך הטיעונים שנבחרו:</span>
    <span style="font-size: 13pt; color: #b91c1c;">₪${(Number(report.totalClaimValueIls) || 0).toLocaleString("he-IL")}</span>
  </div>

  <div class="section-title">ב. ציר זמן כרונולוגי (Timeline)</div>
  <table style="width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-bottom: 20px;">
    <thead>
      <tr style="background: #f8fafc; border-bottom: 2px solid #cbd5e1; text-align: right;">
        <th style="padding: 8px;">תאריך</th>
        <th style="padding: 8px;">אירוע / חיוב</th>
        <th style="padding: 8px;">אסמכתה</th>
      </tr>
    </thead>
    <tbody>
      ${timelineHtml}
    </tbody>
  </table>

  <div class="section-title">ג. פירוט הטיעונים וההשוואה המספרית (סעיף מול נתוני ביצוע)</div>
  ${argumentsHtml}

  <div class="section-title">ד. ריכוז נספחי ראיות להגשה</div>
  <ul style="margin: 0 0 20px 0; padding-right: 20px; font-size: 9.5pt; color: #334155;">
    ${report.annexes.map((a) => `<li><strong>${escapeHtml(a.label)}:</strong> ${escapeHtml(a.name)}</li>`).join("")}
  </ul>

  <div class="footer-disclaimer">
    ${GOREADY_DISCLAIMER_TEXT}
  </div>
</body>
</html>
  `.trim();
}

/**
 * Worker Handler for POST /api/goready/analyze
 */
export async function handleGoReadyAnalyze(
  request: Request,
  env: any
): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as any;
    const { contractText, actualsData, disputeType } = body;

    if (!contractText || typeof contractText !== "string" || contractText.trim().length < 10) {
      return Response.json(
        { ok: false, error: "נא לספק את טקסט מסמך היסוד (חוזה/הסכם)." },
        { status: 400, headers: corsHeaders }
      );
    }

    const result = await matchContractWithActuals(
      contractText,
      actualsData || "",
      disputeType || "agent_distribution",
      env
    );

    return Response.json(
      {
        ok: true,
        ...result,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("[GoReadyAnalyze] error:", err);
    return Response.json(
      { ok: false, error: err?.message || "שגיאה בניתוח והצלבת המסמכים." },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * Worker Handler for POST /api/goready/compile-report
 */
export async function handleGoReadyCompileReport(
  request: Request,
  env: any
): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as any;
    const { selectedDiscrepancyIds, allDiscrepancies, metadata } = body;

    if (!Array.isArray(selectedDiscrepancyIds) || selectedDiscrepancyIds.length === 0) {
      return Response.json(
        { ok: false, error: "חובה לסמן לפחות טיעון אחד להכללה בדוח הראיות הסופי." },
        { status: 400, headers: corsHeaders }
      );
    }

    const report = compileFinalGoReadyReport(
      selectedDiscrepancyIds,
      allDiscrepancies || [],
      metadata || {
        disputeType: "agent_distribution",
        claimantName: "המבקש/ת",
        respondentName: "המשיב/ה",
      }
    );

    return Response.json(
      {
        ok: true,
        report,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("[GoReadyCompileReport] error:", err);
    return Response.json(
      { ok: false, error: err?.message || "שגיאה בהפקת דוח הראיות הסופי." },
      { status: 500, headers: corsHeaders }
    );
  }
}
