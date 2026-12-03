/**
 * LEGAL TECH AI Division - Cloudflare Worker API Handlers
 * Endpoints for case lifecycle, step persistence, OCR ingestion, draft generation,
 * payment gating (5 ILS PayPal Live) and GovID self-representation guidance.
 */

import { processLegalDocumentOcr } from "./ocr-adapter";
import type { LegalArtifactType } from "./ocr-schemas";
import { generateLegalDraft } from "./drafting-engine";
import { getGovIdChecklistForCase } from "./checklist-engine";
import type { LegalTechCaseType } from "./types";
import { handleConciergeRequest } from "./concierge";
import { handleGenerateLegalPdfRequest, handleStreamPdfPreview } from "./pdf-watermark-generator";
import { handleGoReadyR2AnalyzeRequest } from "./goready-r2-analyzer";
import { handleInsolvencyTriageRequest } from "./insolvency-triage";
import { handleSessionCacheApi } from "./session-cache";
import { handleSmartTriageEndpoint } from "../backend/legal-tech-suite";
import { verifyExpiringToken } from "../quick-approve";
import { constantTimeEqual } from "../constant-time";
import { exceedsTextCaps } from "../input-limits";
import { linkSigningKey } from "../signing-key";
import { inspectUpload } from "../upload-security";
import { PRICES } from "../../config/prices";
import { noteGeminiFailure } from "../gemini-health";
import { OPS_ALERT_RECIPIENTS, BRANDED_FROM_DEFAULT } from "../ops-contacts";

/**
 * Helper to generate secure random identifiers.
 */
function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

const CASE_ID_RE = /^lt_case_[a-f0-9]{16}$/;
const CASE_COOKIE_PREFIX = "lt_tok_";
export const OCR_MAX_BYTES = 8 * 1024 * 1024;
const OCR_ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

function readCookie(header: string | null, name: string): string {
  const m = (header || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : "";
}

/** The case token comes from the body, an X-Case-Token header, or the HttpOnly cookie set by init-case (same-origin pages need no change). */
export function presentedCaseToken(request: Request, caseId: string, bodyToken?: unknown): string {
  if (typeof bodyToken === "string" && bodyToken) return bodyToken;
  const header = request.headers.get("X-Case-Token");
  if (header) return header;
  return readCookie(request.headers.get("Cookie"), `${CASE_COOKIE_PREFIX}${caseId}`);
}

/**
 * Requires the case to exist (404 otherwise) and its access_token to match
 * (403), compared in constant time. Returns null when authorized.
 */
export async function authorizeCase(request: Request, env: any, caseId: unknown, bodyToken?: unknown): Promise<Response | null> {
  const id = typeof caseId === "string" ? caseId : "";
  if (!CASE_ID_RE.test(id)) return Response.json({ ok: false, error: "הפנייה לא נמצאה" }, { status: 404 });
  if (!env?.DB) return Response.json({ ok: false, error: "השירות לא זמין כרגע." }, { status: 503 });
  const row = await env.DB.prepare("SELECT access_token, access_token_expires_at FROM lt_cases WHERE id = ?").bind(id).first();
  if (!row) return Response.json({ ok: false, error: "הפנייה לא נמצאה" }, { status: 404 });
  const presented = presentedCaseToken(request, id, bodyToken);
  const stored = typeof row.access_token === "string" ? row.access_token : "";
  if (!stored || !presented || !constantTimeEqual(stored, presented)) {
    return Response.json({ ok: false, error: "אין הרשאה לפנייה הזו." }, { status: 403 });
  }
  if (row.access_token_expires_at && new Date(String(row.access_token_expires_at)).getTime() < Date.now()) {
    return Response.json({ ok: false, error: "תוקף הגישה לפנייה הסתיים." }, { status: 403 });
  }
  return null;
}

function safeKeyName(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/\.{2,}/g, ".").replace(/^\.+/, "").slice(0, 80);
  return cleaned || "file";
}

/**
 * 1. POST /api/legal-tech/init-case
 * Creates a new case record in lt_cases.
 */
export async function handleInitCase(request: Request, env: any): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as any;
    const {
      case_type,
      service_slug,
      customer_name,
      customer_email,
      customer_phone,
      customer_id_number,
      claim_amount,
      user_id,
    } = body;

    if (!case_type) {
      return Response.json({ ok: false, error: "Missing required parameter: case_type" }, { status: 400 });
    }

    const caseId = randomId("lt_case");
    const accessToken = crypto.randomUUID();

    if (env?.DB) {
      await env.DB.prepare(`
        INSERT INTO lt_cases (
          id, case_type, service_slug, user_id, customer_name, customer_email,
          customer_phone, customer_id_number, claim_amount, status, access_token,
          disclaimer_accepted_at, privacy_accepted_at, terms_accepted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, datetime('now'), datetime('now'), datetime('now'))
      `).bind(
        caseId,
        case_type,
        service_slug || null,
        user_id || null,
        customer_name || null,
        customer_email || null,
        customer_phone || null,
        customer_id_number || null,
        claim_amount || null,
        accessToken
      ).run();
    }

    return new Response(JSON.stringify({ ok: true, caseId, accessToken, status: "DRAFT" }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        // Same-origin pages need no change: the browser sends this cookie back on later /api/legal-tech calls.
        "Set-Cookie": `${CASE_COOKIE_PREFIX}${caseId}=${accessToken}; Path=/api/legal-tech; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`,
      },
    });
  } catch (err: any) {
    console.error("[LegalTechApi] init-case error:", err);
    return Response.json({ ok: false, error: err.message || "Failed to initialize case" }, { status: 500 });
  }
}

/**
 * 2. POST /api/legal-tech/save-step
 * Persists step questionnaire answers into lt_case_answers.
 */
export async function handleSaveStep(request: Request, env: any): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as any;
    const { case_id, step_key, answers } = body;

    if (!case_id || !step_key || !answers) {
      return Response.json({ ok: false, error: "Missing case_id, step_key, or answers" }, { status: 400 });
    }
    const denied = await authorizeCase(request, env, case_id, body.access_token);
    if (denied) return denied;
    if (typeof answers !== "object" || Array.isArray(answers) || Object.keys(answers).length > 60 || exceedsTextCaps(answers, 20_000, 60_000)) {
      return Response.json({ ok: false, error: "הטקסט ארוך מדי." }, { status: 413 });
    }

    if (env?.DB) {
      // Loop over question keys in answers and upsert into lt_case_answers
      for (const [qKey, val] of Object.entries(answers)) {
        const answerId = randomId("ans");
        const answerValue = typeof val === "string" ? val : JSON.stringify(val);
        const answerType = typeof val === "number" ? "number" : typeof val === "boolean" ? "boolean" : "string";

        await env.DB.prepare(`
          INSERT INTO lt_case_answers (id, case_id, step_key, question_key, answer_value, answer_type, is_verified)
          VALUES (?, ?, ?, ?, ?, ?, 1)
          ON CONFLICT(case_id, step_key, question_key) DO UPDATE SET
            answer_value = excluded.answer_value,
            answer_type = excluded.answer_type,
            updated_at = datetime('now')
        `).bind(answerId, case_id, step_key, qKey, answerValue, answerType).run();
      }

      await env.DB.prepare(`
        UPDATE lt_cases SET updated_at = datetime('now') WHERE id = ?
      `).bind(case_id).run();
    }

    return Response.json({ ok: true, caseId: case_id, stepSaved: step_key });
  } catch (err: any) {
    console.error("[LegalTechApi] save-step error:", err);
    return Response.json({ ok: false, error: err.message || "Failed to save step" }, { status: 500 });
  }
}

/**
 * 3. POST /api/legal-tech/ocr-upload
 * Processes document upload, executes OCR adapter, saves artifact & extraction.
 */
export async function handleOcrUpload(request: Request, env: any): Promise<Response> {
  try {
    let caseId = "";
    let bodyToken: unknown = "";
    let artifactType: LegalArtifactType = "salary_slip";
    let mimeType = "application/pdf";
    let filename = "upload.pdf";
    let bytes: Uint8Array | null = null;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      caseId = (formData.get("case_id") as string) || "";
      bodyToken = formData.get("access_token");
      artifactType = ((formData.get("artifact_type") as string) || "salary_slip") as LegalArtifactType;
      const file = formData.get("file") as File | null;
      if (!file || typeof (file as any).arrayBuffer !== "function") {
        return Response.json({ ok: false, error: "No file provided" }, { status: 400 });
      }
      // Authorize before reading the bytes.
      const denied = await authorizeCase(request, env, caseId, bodyToken);
      if (denied) return denied;
      if (file.size > OCR_MAX_BYTES) {
        return Response.json({ ok: false, error: "הקובץ גדול מדי (עד 8MB)." }, { status: 413 });
      }
      mimeType = file.type || "application/octet-stream";
      filename = file.name || "upload.pdf";
      bytes = new Uint8Array(await file.arrayBuffer());
    } else {
      const body = (await request.json().catch(() => ({}))) as any;
      caseId = body.case_id || "";
      bodyToken = body.access_token;
      artifactType = body.artifact_type || "salary_slip";
      mimeType = body.mime_type || "application/pdf";
      filename = body.filename || "upload.pdf";
      const denied = await authorizeCase(request, env, caseId, bodyToken);
      if (denied) return denied;
      const base64Data = typeof body.base64_data === "string" ? body.base64_data : "";
      if (!base64Data) {
        return Response.json({ ok: false, error: "Empty file or payload" }, { status: 400 });
      }
      if (base64Data.length > Math.ceil((OCR_MAX_BYTES * 4) / 3) + 8) {
        return Response.json({ ok: false, error: "הקובץ גדול מדי (עד 8MB)." }, { status: 413 });
      }
      try {
        const bin = atob(base64Data);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } catch {
        return Response.json({ ok: false, error: "הקובץ לא תקין." }, { status: 400 });
      }
    }

    if (!bytes || bytes.byteLength === 0) {
      return Response.json({ ok: false, error: "Empty file or payload" }, { status: 400 });
    }

    // Real byte inspection: size cap, extension, magic bytes and declared type must agree, and only PDF / JPEG / PNG / WebP are kept.
    const inspected = inspectUpload({ filename, declaredType: mimeType, bytes, maxBytes: OCR_MAX_BYTES });
    if (inspected.code === "FILE_TOO_LARGE") {
      return Response.json({ ok: false, error: "הקובץ גדול מדי (עד 8MB)." }, { status: 413 });
    }
    if (inspected.decision !== "ACCEPT" || !inspected.detectedType || !OCR_ALLOWED_TYPES.has(inspected.detectedType)) {
      return Response.json({ ok: false, error: "סוג הקובץ לא נתמך. אפשר להעלות PDF, JPG, PNG או WebP." }, { status: 415 });
    }
    mimeType = inspected.detectedType;
    const cleanName = inspected.normalizedFilename;

    // The file is only stored here. Reading it (AI) happens after payment,
    // when the document is drafted (runPaidLegalTechDrafts).
    const artifactId = randomId("lt_art");
    const r2Key = `legal-tech/${caseId}/${artifactId}_${safeKeyName(cleanName)}`;
    if (env?.CV_FILES) {
      await env.CV_FILES.put(r2Key, bytes, { httpMetadata: { contentType: mimeType } });
    }
    if (env?.DB) {
      await env.DB.prepare(`
        INSERT INTO lt_ocr_artifacts (
          id, case_id, r2_key, original_filename, mime_type, file_size, ocr_provider, ocr_status, raw_ocr_response
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', 'PENDING', ?)
      `).bind(artifactId, caseId, r2Key, cleanName, mimeType, bytes.byteLength, artifactType).run();
    }

    return Response.json({ ok: true, artifactId, stored: true });
  } catch (err: any) {
    console.error("[LegalTechApi] ocr-upload error:", err);
    return Response.json({ ok: false, error: "שמירת הקובץ נכשלה. נסו שוב." }, { status: 500 });
  }
}

/**
 * 4. POST /api/legal-tech/generate-draft
 * Synthesizes questionnaire answers + OCR extractions into a complete legal draft.
 */
export async function handleGenerateDraft(request: Request, env: any): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as any;
    const { case_id } = body;
    if (!case_id) {
      return Response.json({ ok: false, error: "Missing case_id" }, { status: 400 });
    }
    const denied = await authorizeCase(request, env, case_id, body.access_token);
    if (denied) return denied;
    let caseRecord: any = null;
    let facts: string[] = [];
    let respondentName = "";
    let files = 0;
    if (env?.DB) {
      caseRecord = await env.DB.prepare("SELECT * FROM lt_cases WHERE id = ?").bind(case_id).first();
      if (!caseRecord) return Response.json({ ok: false, error: "הפנייה לא נמצאה" }, { status: 404 });
      const answers = await env.DB.prepare("SELECT * FROM lt_case_answers WHERE case_id = ?").bind(case_id).all();
      for (const row of answers.results || []) {
        if (row.question_key === "respondent_name" || row.question_key === "employer_name") respondentName = row.answer_value;
        else if (row.answer_value) facts.push(String(row.answer_value));
      }
      files = Number((await env.DB.prepare("SELECT count(*) AS n FROM lt_ocr_artifacts WHERE case_id = ?").bind(case_id).first())?.n ?? 0);
      if (!facts.length) {
        return Response.json({ ok: false, error: "חסר תיאור של מה שקרה. כתבו את העובדות במילים שלכם ונסו שוב." }, { status: 400 });
      }
      // Only a DRAFT moves to PAYMENT_PENDING: a paid / delivered case must never fall back to unpaid.
      await env.DB.prepare(`UPDATE lt_cases SET status = 'PAYMENT_PENDING', updated_at = datetime('now') WHERE id = ? AND status = 'DRAFT'`).bind(case_id).run();
    }
    const esc = (v: string) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
    // A summary of what was received, not a draft: the document itself is
    // written only after payment, from these details alone.
    const previewHtml = `<div dir="rtl">
      <p><strong>מה קיבלנו:</strong></p>
      <ul>
        <li>מגיש/ה: ${esc(caseRecord?.customer_name || "—")}</li>
        <li>הצד השני: ${esc(respondentName || "—")}</li>
        <li>תיאור העובדות: ${esc(facts.join(" ").slice(0, 400))}${facts.join(" ").length > 400 ? "…" : ""}</li>
        <li>מסמכים שצורפו: ${files}</li>
      </ul>
      <p>אחרי התשלום המסמך ייכתב לפי הפרטים האלה בלבד, וקישור להורדה יישלח למייל תוך כמה דקות.</p>
    </div>`;
    return Response.json({ ok: true, caseId: case_id, previewHtml, pendingPayment: true });
  } catch (err: any) {
    console.error("[LegalTechApi] generate-draft error:", err);
    return Response.json({ ok: false, error: err.message || "Failed to prepare the case" }, { status: 500 });
  }
}

/**
 * After payment: read the stored files and write the document. Uses only what
 * the customer entered; missing details stay as visible placeholders.
 */
export async function buildLegalTechDraft(env: any, caseId: string): Promise<{ title: string; html: string }> {
  const caseRecord: any = await env.DB.prepare("SELECT * FROM lt_cases WHERE id = ?").bind(caseId).first();
  if (!caseRecord) throw new Error("case not found");
  const facts: string[] = [];
  let respondentName = "[שם הצד השני — להשלים]";
  const answers = await env.DB.prepare("SELECT * FROM lt_case_answers WHERE case_id = ?").bind(caseId).all();
  for (const row of answers.results || []) {
    if (row.question_key === "respondent_name" || row.question_key === "employer_name") {
      if (row.answer_value) respondentName = row.answer_value;
    } else if (row.question_key === "dispute_description" || row.question_key === "facts") {
      if (row.answer_value) facts.push(row.answer_value);
    } else if (row.answer_value) {
      facts.push(`${row.step_key}: ${row.answer_value}`);
    }
  }
  const artifacts = await env.DB.prepare("SELECT * FROM lt_ocr_artifacts WHERE case_id = ? AND ocr_status = 'PENDING'").bind(caseId).all();
  for (const art of artifacts.results || []) {
    try {
      const obj = env.CV_FILES ? await env.CV_FILES.get(art.r2_key) : null;
      if (!obj) continue;
      const bytes = new Uint8Array(await obj.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      const result = await processLegalDocumentOcr(
        { mimeType: art.mime_type, base64Data: btoa(binary), filename: art.original_filename },
        (art.raw_ocr_response || "salary_slip") as LegalArtifactType,
        env,
      );
      await env.DB.prepare(`UPDATE lt_ocr_artifacts SET ocr_provider = ?, ocr_status = 'COMPLETED', raw_ocr_response = ? WHERE id = ?`)
        .bind(result.provider, result.rawText, art.id).run();
      if (result.rawText) facts.push(`מתוך המסמך שצורף (${art.original_filename}): ${String(result.rawText).slice(0, 3000)}`);
    } catch (e) {
      console.warn("[LegalTechApi] reading an attached file failed", art.id, e);
    }
  }
  if (!facts.length) throw new Error("no facts entered");
  const caseType = caseRecord.case_type as LegalTechCaseType;
  const draft = await generateLegalDraft(
    {
      caseType,
      title: `כתב טענות - ${caseType}`,
      parties: {
        applicant: {
          name: caseRecord.customer_name || "[שם מלא — להשלים]",
          idNumber: caseRecord.customer_id_number || "[מספר זהות — להשלים]",
          address: "[כתובת — להשלים]",
          phone: caseRecord.customer_phone || "[טלפון — להשלים]",
        },
        respondent: { name: respondentName },
      },
      facts,
      claimAmountIls: caseRecord.claim_amount || undefined,
    },
    env,
  );
  const aiFallbackUsed = draft.modelUsed === "open_rag_template";
  if (aiFallbackUsed) {
    const flaggedAt = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO lt_case_steps (case_id, step_number, step_data_json, updated_at)
       VALUES (?, 99, ?, ?)
       ON CONFLICT(case_id, step_number) DO UPDATE SET step_data_json = excluded.step_data_json, updated_at = excluded.updated_at`,
    )
      .bind(caseId, JSON.stringify({ aiFallbackUsed: true, modelUsed: draft.modelUsed, flaggedAt }), flaggedAt)
      .run()
      .catch(() => undefined);
    await noteGeminiFailure(
      env,
      new Error(`drafting-engine fell back to ${draft.modelUsed} for case ${caseId}`),
      `ניסוח מסמך (${caseType} / ${caseId}) — נפילה לתבנית דטרמיניסטית`,
      async (args) => {
        if (!env?.RESEND_API_KEY) return;
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: env.RESEND_FROM || BRANDED_FROM_DEFAULT,
            to: OPS_ALERT_RECIPIENTS,
            subject: args.subject,
            html: args.html,
          }),
        }).catch(() => undefined);
      },
    ).catch(() => undefined);
  }
  return { title: draft.title, html: draft.htmlContent };
}

/**
 * 5. POST /api/legal-tech/verify-payment
 * Enforces 5 ILS payment verification and unlocks court-ready deliverable.
 */
export async function handleVerifyPayment(_request: Request, _env: any): Promise<Response> {
  // Payment is confirmed only server-side, from the PayPal capture
  // (activatePaidLegalTechCase). This endpoint used to unlock a case on the
  // browser's word alone.
  return Response.json({ ok: false, error: "התשלום מאומת אוטומטית מול PayPal." }, { status: 410 });
}

/**
 * 6. GET /api/legal-tech/download
 * Delivers court-ready document only if case is paid.
 */
export async function handleDownloadDocument(request: Request, env: any): Promise<Response> {
  try {
    const url = new URL(request.url);
    const caseId = url.searchParams.get("case_id");

    if (!caseId) {
      return Response.json({ ok: false, error: "Missing case_id parameter" }, { status: 400 });
    }
    // The case id alone is not enough: the link in the customer's email carries
    // a signed token, so knowing (or guessing) a case id downloads nothing.
    const token = url.searchParams.get("t") || "";
    if (!(await verifyExpiringToken(linkSigningKey(env || {}), "lt-download", caseId, token))) {
      return Response.json({ ok: false, error: "הקישור לא תקין. השתמשו בקישור שנשלח אליכם במייל." }, { status: 403 });
    }

    if (env?.DB) {
      const caseRecord = await env.DB.prepare("SELECT * FROM lt_cases WHERE id = ?").bind(caseId).first();
      if (!caseRecord) {
        return Response.json({ ok: false, error: "Case not found" }, { status: 404 });
      }

      if (!["PAID", "READY", "DELIVERED", "DRAFT_FAILED", "AWAITING_APPROVAL"].includes(caseRecord.status)) {
        return Response.json(
          { ok: false, error: `Payment required (${PRICES.legal_tech_case} ₪ כולל מע״מ) before downloading the finalized legal document` },
          { status: 402 }
        );
      }

      const doc = await env.DB.prepare("SELECT * FROM lt_documents WHERE case_id = ? ORDER BY version DESC LIMIT 1")
        .bind(caseId)
        .first();

      if (doc && doc.html_content && doc.is_final) {
        return new Response(doc.html_content, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Disposition": `attachment; filename="legal_filing_${caseId}.html"`,
          },
        });
      }
    }

    return new Response(
      `<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>המסמך בהכנה</title></head><body style="font-family:sans-serif;max-width:640px;margin:60px auto;text-align:center"><h2>המסמך בהכנה</h2><p>התשלום התקבל והמסמך נכתב עכשיו. קישור להורדה יישלח למייל תוך כמה דקות.</p></body></html>`,
      { status: 202, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  } catch (err: any) {
    console.error("[LegalTechApi] download error:", err);
    return Response.json({ ok: false, error: err.message || "Failed to download document" }, { status: 500 });
  }
}

/**
 * 7. GET /api/legal-tech/checklist
 * Returns customized GovID filing steps and portal information.
 */
export async function handleGetChecklist(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const caseType = (url.searchParams.get("case_type") || "small_claim") as LegalTechCaseType;
  const guide = getGovIdChecklistForCase(caseType);
  return Response.json({ ok: true, caseType, guide });
}

/**
 * Activates a paid Legal Tech case upon verified PayPal capture or webhook.
 */
export async function activatePaidLegalTechCase(
  env: any,
  request: Request,
  caseId: string,
  channel: "paypal" | "test_bypass" | "free" | "bit" = "paypal",
  paypalOrder?: any
): Promise<void> {
  if (!env?.DB) return;
  const caseRow = await env.DB.prepare("SELECT * FROM lt_cases WHERE id = ?").bind(caseId).first();
  if (!caseRow) return;

  if (caseRow.status === "PAID" || caseRow.status === "DELIVERED") return;

  // 1. Mark case as PAID
  await env.DB.prepare(`
    UPDATE lt_cases SET status = 'PAID', completed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?
  `).bind(caseId).run();

  // 2. The document is written after payment (runPaidLegalTechDrafts in the worker).

  // 3. Record in lt_case_payments
  const paymentId = randomId("lt_pay");
  const orderId = paypalOrder?.id || "DIRECT_PAYMENT";
  const orderAmount = Number(paypalOrder?.amount?.value);
  const paidAmount = Number.isFinite(orderAmount) && orderAmount > 0 ? orderAmount : PRICES.legal_tech_case;
  await env.DB.prepare(`
    INSERT INTO lt_case_payments (
      id, case_id, order_id, payment_method, amount, currency, status, payer_email, payer_name, paid_at
    ) VALUES (?, ?, ?, ?, ?, 'ILS', 'COMPLETED', ?, ?, datetime('now'))
  `).bind(
    paymentId,
    caseId,
    orderId,
    channel,
    paidAmount,
    caseRow.customer_email || null,
    caseRow.customer_name || null
  ).run();

  // 4. The tax invoice for the real PayPal order is issued by the worker (issueInvoiceForCapturedOrder).

  // 5. Emails (payment notice, customer confirmation) are sent by the worker,
  // which owns the mail helpers; the document link follows once it is written.
}

/**
 * 7. GET /api/legal-tech/template?case_type=...
 * Returns open court template structure, governing laws, and mandatory annexes.
 */
export async function handleGetTemplate(request: Request, env?: any): Promise<Response> {
  const url = new URL(request.url);
  const caseType = (url.searchParams.get("case_type") || "small_claim") as LegalTechCaseType;
  const { getTemplateForCaseType, getStatutoryCitationsForCaseType } = await import("./rag-store");
  const template = await getTemplateForCaseType(caseType, env?.DB);
  const statutes = await getStatutoryCitationsForCaseType(caseType, env?.DB);

  return Response.json({
    ok: true,
    template,
    statutes,
  });
}

export const LEGAL_TECH_ORIGIN = "https://al-haasfalt.com";

export const LEGAL_TECH_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": LEGAL_TECH_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, X-Case-Token",
  Vary: "Origin",
};

/** The site origin, or the request's own origin only when it is localhost (dev). Never "*". */
export function legalTechAllowedOrigin(origin: string | null): string {
  if (origin === LEGAL_TECH_ORIGIN) return origin;
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin)) return origin;
  return LEGAL_TECH_ORIGIN;
}

export function legalTechCorsHeaders(request: Request): Record<string, string> {
  return { ...LEGAL_TECH_CORS_HEADERS, "Access-Control-Allow-Origin": legalTechAllowedOrigin(request.headers.get("Origin")) };
}

/**
 * Main Legal-Tech API Router with complete CORS and error handling
 */
export async function handleLegalTechApi(
  path: string,
  request: Request,
  env: any
): Promise<Response | null> {
  const method = request.method;

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: legalTechCorsHeaders(request),
    });
  }

  let response: Response | null = null;
  try {
    if (path === "/api/legal-tech/init-case" && method === "POST") {
      response = await handleInitCase(request, env);
    } else if (path === "/api/legal-tech/save-step" && method === "POST") {
      response = await handleSaveStep(request, env);
    } else if (path === "/api/legal-tech/ocr-upload" && method === "POST") {
      response = await handleOcrUpload(request, env);
    } else if (path === "/api/legal-tech/generate-draft" && method === "POST") {
      response = await handleGenerateDraft(request, env);
    } else if (path === "/api/legal-tech/verify-payment" && method === "POST") {
      response = await handleVerifyPayment(request, env);
    } else if (path === "/api/legal-tech/download" && method === "GET") {
      response = await handleDownloadDocument(request, env);
    } else if (path === "/api/legal-tech/checklist" && method === "GET") {
      response = await handleGetChecklist(request);
    } else if (path === "/api/legal-tech/template" && method === "GET") {
      response = await handleGetTemplate(request, env);
    } else if ((path === "/api/legal-tech/concierge" || path === "/api/legal-tech/route") && method === "POST") {
      response = await handleConciergeRequest(request, env);
    } else if (path === "/api/legal-tech/generate-pdf" && method === "POST") {
      response = await handleGenerateLegalPdfRequest(request, env);
    } else if (path === "/api/legal-tech/goready-analyzer" && method === "POST") {
      response = await handleGoReadyR2AnalyzeRequest(request, env);
    } else if (path === "/api/legal-tech/insolvency-triage" && method === "POST") {
      response = await handleInsolvencyTriageRequest(request, env);
    } else if (path === "/api/legal-tech/preview-pdf" && method === "POST") {
      response = await handleStreamPdfPreview(request, env);
    } else if (path === "/api/legal-tech/smart-triage" && method === "POST") {
      response = await handleSmartTriageEndpoint(request, env);
    } else if (path.startsWith("/api/legal-tech/session")) {
      response = await handleSessionCacheApi(request, env);
    }
  } catch (err: any) {
    console.error("[LegalTechApi] Unhandled exception:", err);
    response = Response.json(
      { ok: false, error: err?.message || "Internal server error in Legal Tech API" },
      { status: 500 }
    );
  }

  if (response) {
    const newHeaders = new Headers(response.headers);
    for (const [k, v] of Object.entries(legalTechCorsHeaders(request))) {
      newHeaders.set(k, v);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    });
  }

  return null;
}
