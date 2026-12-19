/**
 * Golden cases (QA 18.12.2026): runs a fixed, fictional case through the REAL AI step of a paid
 * service, without a payment, a service request, an email or any stored data, and returns the
 * output for scoring against the rubric (tests/golden/).
 *
 * Locked: the route answers 404 unless the GOLDEN_RUN_TOKEN secret is set AND the request carries
 * it in the x-golden-token header. Nothing is written to D1 or R2.
 */
import { generateSelfAuthoredDraft } from "./self-authored-claim";
import { analyzeGoReadySubmission, type GoReadyAnalysisFile } from "./goready-ai-analysis";
import { processDriverShieldTicket } from "./driver-shield-ocr";
import { describeModelConfig } from "./ai-models";
import { aiConfigured, type GenerateEnv } from "./ai-generate";
import { submittedCodeMatches } from "./payment-test-bypass";
import type { SmallClaimsCaseFacts } from "./small-claims-ai-draft";

export type GoldenService = "small_claim" | "statement_of_defense" | "goready" | "driver_ticket";

export interface GoldenRunBody {
  service: GoldenService;
  freeText?: string;
  facts?: SmallClaimsCaseFacts;
  legalDomain?: string;
  files?: Array<{ name: string; type: string; base64: string }>;
}

export interface GoldenEnv extends GenerateEnv {
  GOLDEN_RUN_TOKEN?: string;
}

const MAX_FILE_BYTES = 4 * 1024 * 1024;

function decodeFiles(files: GoldenRunBody["files"]): GoReadyAnalysisFile[] {
  return (files ?? []).slice(0, 4).map((f) => {
    const bin = atob(f.base64);
    if (bin.length > MAX_FILE_BYTES) throw new Error(`file ${f.name} is over 4 MB`);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { buffer: bytes.buffer, mimeType: f.type, filename: f.name };
  });
}

/** True only when the token secret is configured and the header matches it. */
export function goldenAuthorized(request: Request, env: GoldenEnv): boolean {
  const expected = (env.GOLDEN_RUN_TOKEN ?? "").trim();
  if (expected.length < 24) return false;
  const got = (request.headers.get("x-golden-token") ?? "").trim();
  return got.length > 0 && submittedCodeMatches(got, expected);
}

export async function handleGoldenRun(request: Request, env: GoldenEnv): Promise<Response> {
  if (!goldenAuthorized(request, env)) return new Response("Not found", { status: 404 });
  if (!aiConfigured(env)) return Response.json({ ok: false, error: "AI is not configured" }, { status: 503 });
  let body: GoldenRunBody;
  try {
    body = (await request.json()) as GoldenRunBody;
  } catch {
    return Response.json({ ok: false, error: "bad json" }, { status: 400 });
  }
  const started = Date.now();
  const models = describeModelConfig(env);
  try {
    const files = decodeFiles(body.files);
    let output: unknown;
    if (body.service === "small_claim" || body.service === "statement_of_defense") {
      const role = body.service === "small_claim" ? "plaintiff" : "defendant";
      output = await generateSelfAuthoredDraft(env, role, files, body.freeText ?? "", body.facts ?? {});
    } else if (body.service === "goready") {
      output = await analyzeGoReadySubmission(env, files, body.freeText ?? "", body.legalDomain);
    } else if (body.service === "driver_ticket") {
      const f = files[0];
      if (!f) return Response.json({ ok: false, error: "driver_ticket needs one ticket file" }, { status: 400 });
      output = await processDriverShieldTicket(f.buffer, f.mimeType, env);
    } else {
      return Response.json({ ok: false, error: "unknown service" }, { status: 400 });
    }
    return Response.json({ ok: true, service: body.service, ms: Date.now() - started, models, output });
  } catch (e) {
    return Response.json({ ok: false, service: body.service, ms: Date.now() - started, models, error: String(e).slice(0, 500) }, { status: 500 });
  }
}
