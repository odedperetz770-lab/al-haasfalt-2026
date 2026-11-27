/**
 * GoReady 2.0 - Multi-Document Analyzer with R2 Storage Parsing
 *
 * Implements automated backend intake, PDF & CSV/Excel tabular extraction from R2,
 * clause cross-referencing against actuals, and compilation of discrepancy arguments.
 */

import {
  matchContractWithActuals,
  buildGoReadyReportHtml,
  parseCsvData,
  type DisputeType,
  type MatcherAnalysisResult,
  type GoReadyFinalReport,
} from "../goready-matcher";
import { queryRelevantSections, formatSectionsForPrompt } from "../statutory-rag";

export interface GoReadyR2AnalyzePayload {
  contractFileKey?: string;
  actualsFileKey?: string;
  contractRawText?: string;
  actualsRawData?: string;
  disputeType?: DisputeType;
  clientName?: string;
  counterpartyName?: string;
}

/**
 * Extracts plain text from R2 object (supports UTF-8 text, CSV, or buffered content)
 */
async function extractTextFromR2(r2Bucket: any, key: string): Promise<string> {
  if (!r2Bucket || !key) return "";
  const obj = await r2Bucket.get(key);
  if (!obj) {
    throw new Error(`File not found in R2 storage: ${key}`);
  }
  const text = await obj.text();
  return text || "";
}

export const GOREADY_EMPTY_INPUT_MESSAGE = "נא לספק את מסמך היסוד ואת נתוני הביצוע לניתוח.";

export class GoReadyEmptyInputError extends Error {
  constructor() {
    super(GOREADY_EMPTY_INPUT_MESSAGE);
    this.name = "GoReadyEmptyInputError";
  }
}

/**
 * Executes full GoReady 2.0 multi-document cross-referencing analysis.
 */
export async function runGoReadyMultiDocAnalysis(
  payload: GoReadyR2AnalyzePayload,
  env: any
): Promise<MatcherAnalysisResult & { briefHtml: string }> {
  const r2Bucket = env?.EVIDENCE_FILES || env?.CV_FILES || null;

  let contractText = payload.contractRawText || "";
  let actualsData = payload.actualsRawData || "";

  // 1. Fetch from R2 if keys provided
  if (!contractText && payload.contractFileKey && r2Bucket) {
    try {
      contractText = await extractTextFromR2(r2Bucket, payload.contractFileKey);
    } catch (e: any) {
      console.warn("[GoReadyR2] Failed to fetch contract from R2:", e.message);
    }
  }

  if (!actualsData && payload.actualsFileKey && r2Bucket) {
    try {
      actualsData = await extractTextFromR2(r2Bucket, payload.actualsFileKey);
    } catch (e: any) {
      console.warn("[GoReadyR2] Failed to fetch actuals from R2:", e.message);
    }
  }

  // No sample defaults: empty input is an error, never invented content.
  if (!contractText.trim() || !actualsData.trim()) {
    throw new GoReadyEmptyInputError();
  }

  const disputeType = payload.disputeType || "agent_distribution";

  // 2. Query statutory grounding for the dispute
  const db = env?.DB ?? null;
  const groundedSections = await queryRelevantSections(db, `${disputeType} ${contractText}`, { limit: 3 });
  const statutoryContext = formatSectionsForPrompt(groundedSections);

  // 3. Run cross-referencing matcher
  const analysisResult = await matchContractWithActuals(contractText, actualsData, disputeType, env);

  // 4. Compile final evidence brief using buildGoReadyReportHtml
  const finalReport: GoReadyFinalReport = {
    disputeType,
    parties: {
      claimant: payload.clientName || "התובע / הפונה",
      respondent: payload.counterpartyName || "הצד המפר / הנתבע",
    },
    summary: analysisResult.contractTerms?.agreementTitle || "ניתוח והצלבת מסמכים מסחריים",
    timeline: analysisResult.timeline || [],
    selectedArguments: analysisResult.discrepancies || [],
    totalClaimValueIls: analysisResult.totalPotentialGapIls || 0,
    annexes: [],
    htmlContent: "",
  };

  const briefHtml = buildGoReadyReportHtml(finalReport);

  return {
    ...analysisResult,
    briefHtml,
  };
}

/**
 * Worker API Handler: POST /api/legal-tech/goready-analyzer
 */
export async function handleGoReadyR2AnalyzeRequest(
  request: Request,
  env: any
): Promise<Response> {
  try {
    const raw = (await request.json().catch(() => ({}))) as GoReadyR2AnalyzePayload;
    // The public route accepts inline content only. R2 object keys are never read from a request body
    // (they would let a visitor read any stored file), so both key fields are dropped here.
    const { contractFileKey: _contractKey, actualsFileKey: _actualsKey, ...body } = raw || ({} as GoReadyR2AnalyzePayload);
    const result = await runGoReadyMultiDocAnalysis(body, env);

    return Response.json({
      ok: true,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[GoReadyR2] analysis error:", err);
    return Response.json(
      { ok: false, error: err?.message || "Failed to analyze multi-document case" },
      { status: err instanceof GoReadyEmptyInputError ? 400 : 500 }
    );
  }
}
