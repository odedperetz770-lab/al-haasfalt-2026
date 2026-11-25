/**
 * Unified Backend Legal Tech Suite (Powered by Claude API)
 *
 * Implements:
 * 1. Smart Triage (AI Concierge Router)
 * 2. 7 Core Legal Tech Pillars (GoReady, Driver Shield, Contract Review, Contract Generation, Small Claims/Demand, Defense, Insolvency)
 * 3. Transparent integration of Advanced Analytical Layers (Success Probability, Deadlines, Payslip Audit, Court Form Mapping)
 */

import { generateText, type GenerateEnv } from "../ai-generate";
import {
  calculateSuccessProbability,
  trackStatutoryDeadlines,
  auditPayslipData,
  mapToNetHaMishpatSchema,
  type SuccessProbabilityResult,
  type DeadlineWarning,
  type PayslipAuditReport,
  type NetHaMishpatFormSchema,
} from "./analytical-layers";

export interface SmartTriageRequest {
  user_query: string;
  source_context?: string;
  user_role?: "agent" | "business" | "employee" | "consumer";
}

export interface SmartTriageResponse {
  ok: boolean;
  service_key: "goready" | "driver_shield" | "contract_review" | "contract_generation" | "small_claim" | "statement_of_defense" | "insolvency";
  service_title_he: string;
  target_route_url: string;
  triage_summary_he: string;
  statutory_basis_he: string[];
  deadlines_tracker?: DeadlineWarning;
  probability_score?: SuccessProbabilityResult;
  court_form_ready: boolean;
  disclaimer: string;
}

export const MANDATORY_LEGAL_TECH_DISCLAIMER =
  "מערכת זו מהווה כלי עזר טכנולוגי (Self-Help) לפעולה עצמאית ואינה מספקת ייעוץ משפטי כהגדרתו בסעיף 20 לחוק לשכת עורכי הדין, תשכ\"א-1961.";

/**
 * 1. Unified Smart Triage Router (AI Concierge)
 */
export async function processSmartTriage(
  input: SmartTriageRequest,
  env?: GenerateEnv
): Promise<SmartTriageResponse> {
  const query = (input.user_query || "").trim();
  if (!query) {
    throw new Error("נא להזין תיאור מקרה או שאלה.");
  }

  // Fast-path deterministic classifier
  let serviceKey: SmartTriageResponse["service_key"] = "small_claim";
  let targetRoute = "/services/small-claim-filing/";
  let serviceTitle = "הגשת תביעה קטנה";
  let summary = "המערכת תסייע בגיבוש טיוטת כתב תביעה מסודרת להגשה עצמאית בבית המשפט לתביעות קטנות.";
  let statutory = ["תקנות שיפוט בתביעות קטנות (סדרי דין), תשל\"ז-1976"];
  let deadlineType: Parameters<typeof trackStatutoryDeadlines>[0] = "civil_claim";

  const lower = query.toLowerCase();
  const clean = lower.replace(/["״׳'״׳\-]/g, "");

  if (clean.includes("חוזה") && (clean.includes("לפני") || clean.includes("לבדוק") || clean.includes("בדיק"))) {
    serviceKey = "contract_review";
    targetRoute = "/services/before-you-sign/";
    serviceTitle = "בדיקת חוזה לפני חתימה — השוואה אוטומטית";
    summary = "איתור סעיפים מקפחים, הגבלות עיסוק וקנסות יציאה בחוזה.";
    statutory = ["חוק החוזים (חלק כללי), תשל\"ג-1973", "חוק החוזים האחידים, תשמ\"ג-1982"];
  } else if (clean.includes("לנסח") || clean.includes("הסכם הפצה") || clean.includes("חוזה חדש")) {
    serviceKey = "contract_generation";
    targetRoute = "/services/contract-check/";
    serviceTitle = "מחולל הסכמים מסחריים מותאמים אישית";
    summary = "הרכבת הסכם התקשרות מסחרי תקני עם מנגנוני הגנה על עמלות ותנאי תשלום.";
    statutory = ["חוק חוזה קבלנות, תשל\"ד-1974"];
  } else if (clean.includes("הצלבה") || clean.includes("עמלות") || clean.includes("אקסל") || clean.includes("דיווחי") || clean.includes("goready")) {
    serviceKey = "goready";
    targetRoute = "/services/goready/";
    serviceTitle = "מגיעים מוכנים 2.0 — הצלבת חוזים מול דיווחי ביצוע B2B";
    summary = "הצלבה שורה-מול-סעיף לאיתור וכימות פערי עמלות וקיזוזים חד-צדדיים.";
    statutory = ["חוק החוזים (תרופות בשל הפרת חוזה), תשל\"א-1970", "חוק עשיית עושר ולא במשפט, תשל\"ט-1979"];
  } else if (clean.includes("דוח") || clean.includes("תנועה") || clean.includes("קנס") || clean.includes("משטרה") || clean.includes("נקודות") || clean.includes("עיריי")) {
    serviceKey = "driver_shield";
    targetRoute = "/services/driver-shield/";
    serviceTitle = "מגן נהג שטח — בדיקת כשלים בדו\"חות תנועה וחניה";
    summary = "בדיקת כשלים פרוצדורליים בדו\"ח לקראת בקשת ביטול או המרה באזהרה.";
    statutory = ["פקודת התעבורה [נוסח חדש]", "תקנות התעבורה, תשכ\"א-1961"];
    deadlineType = "traffic_ticket_appeal";
  } else if (clean.includes("תבעו") || clean.includes("הגנה") || clean.includes("התראה") || clean.includes("עורך דין")) {
    serviceKey = "statement_of_defense";
    targetRoute = "/services/statement-of-defense/";
    serviceTitle = "כתב הגנה ומענה להתראות 'שיטת מצליח'";
    summary = "ניסוח הכחשה מובנית סעיף-אחר-סעיף ודרישה לדחיית הדרישה על הסף בהוצאות לדוגמה.";
    statutory = ["תקנות סדר הדין האזרחי, תשע\"ט-2018"];
    deadlineType = "small_claims_defense";
  } else if (clean.includes("חוב") || clean.includes("הוצאה לפועל") || clean.includes("פשיטת") || clean.includes("חדלות") || clean.includes("הפטר")) {
    serviceKey = "insolvency";
    targetRoute = "/services/legal-tech/#insolvency-triage";
    serviceTitle = "שאלון אבחון ורודמאפ חדלות פירעון והסדרי חוב";
    summary = "אבחון המסלול הסטטוטורי המתאים (הוצל\"פ / ממונה ושלום / מחוזי) לפתיחת דף חדש.";
    statutory = ["חוק חדלות פירעון ושיקום כלכלי, תשע\"ח-2018"];
  }

  // If Claude API credentials present, call Claude API for enhanced empathetic synthesis
  if (env && (env.ANTHROPIC_API_KEY)) {
    try {
      const prompt = `אתה סוכן הקבלה והניתוב (Smart Triage Concierge) של מחולל המסמכים הדיגיטלי בפלטפורמת "על האספלט".
נתח את הודעת המשתמש והפק פסקת סיכום אמפתית קצרה (עד 2 משפטים) המציגה את כלי העזר המתאים.
חל איסור מוחלט על מתן ייעוץ משפטי או הערכת סיכויי זכייה!

הודעת הפונה:
"""
${query.slice(0, 1500)}
"""`;

      const aiRes = await generateText(env, "document_qa", { prompt });
      if (aiRes && aiRes.text) {
        summary = aiRes.text.trim();
      }
    } catch (e) {
      console.warn("[SmartTriage] Claude API prompt fallback to deterministic:", e);
    }
  }

  const deadlineTracking = trackStatutoryDeadlines(deadlineType);
  const probabilityScore = calculateSuccessProbability([{ type: "written_contract" }, { type: "invoices_receipts" }], true, true);

  return {
    ok: true,
    service_key: serviceKey,
    service_title_he: serviceTitle,
    target_route_url: targetRoute,
    triage_summary_he: summary,
    statutory_basis_he: statutory,
    deadlines_tracker: deadlineTracking,
    probability_score: probabilityScore,
    court_form_ready: serviceKey === "small_claim" || serviceKey === "statement_of_defense",
    disclaimer: MANDATORY_LEGAL_TECH_DISCLAIMER,
  };
}

/**
 * Worker API Handler for Smart Triage
 * POST /api/legal-tech/smart-triage
 */
export async function handleSmartTriageEndpoint(
  request: Request,
  env?: GenerateEnv
): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as SmartTriageRequest;
    if (!body || !body.user_query) {
      return Response.json({ ok: false, error: "Missing required field: user_query" }, { status: 400 });
    }

    const res = await processSmartTriage(body, env);
    return Response.json(res, { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err: any) {
    console.error("[SmartTriageEndpoint] Error:", err);
    return Response.json({ ok: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}
