// One entry point for text generation. Everything runs on Claude (Oded's rule,
// 2026-10-02): the task picks the Claude model tier (ai-models.ts), files Claude
// cannot read are converted to text first (Word → text, audio/video → Whisper
// transcript), and a failure throws instead of silently switching provider.
//
// Claude is called over plain fetch rather than @anthropic-ai/sdk on purpose:
// scripts/verify-stack.mjs blocks that package from the production bundle
// (docs/TOOLING_VERDICT.md), and the Messages API is a single POST.

import { modelForTask, modelForTier, TASK_TIERS, type AiTask, type ModelEnv } from "./ai-models";
import { docxToText } from "./docx-text";
import { transcribeWithWhisper, type WorkersAi } from "./whisper";

export interface GenerateEnv extends ModelEnv {
  /** Not used for generation any more (everything runs on Claude); kept so existing env types still match. */
  GEMINI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  /** Workers AI binding: Whisper transcribes audio/video before Claude reads it. */
  AI?: WorkersAi;
}

export type AiProvider = "anthropic" | "gemini";

/** True when Claude can be called. */
export function aiConfigured(env: GenerateEnv): boolean {
  return Boolean(env.ANTHROPIC_API_KEY);
}

export function providerForModel(model: string): AiProvider {
  return model.startsWith("claude") ? "anthropic" : "gemini";
}

export interface GenerateAttachment {
  mimeType: string;
  /** Base64, no data: prefix. */
  data: string;
  filename?: string;
}

export interface GenerateArgs {
  /** Operator instructions. Stable across calls, so it caches well. */
  system?: string;
  /** The request itself, including any supplied source text. */
  prompt: string;
  maxTokens?: number;
  /** Ask for JSON back. Claude is instructed to and the reply is unwrapped. */
  json?: boolean;
  /** Evidence files. Images, PDFs and text go to Claude as they are; Word and audio/video are converted to text first. */
  attachments?: GenerateAttachment[];
}

export interface GenerateResult {
  text: string;
  model: string;
  provider: AiProvider;
  /** Historical: set when another provider served the call. No longer happens. */
  fallbackReason?: string;
}

const CLAUDE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);

/** Whether Claude can read every attachment (images, PDF, plain text). */
export function claudeAcceptsAttachments(attachments: GenerateAttachment[] | undefined): boolean {
  return (attachments ?? []).every(
    (a) => CLAUDE_IMAGE_TYPES.has(a.mimeType) || a.mimeType === "application/pdf" || a.mimeType === "text/plain",
  );
}

/**
 * Extracts balanced JSON substrings (objects or arrays) that successfully parse with JSON.parse.
 * Handles strings, escapes, and nesting accurately.
 */
function extractBalancedJsonCandidates(str: string): string[] {
  const candidates: string[] = [];
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "{" || ch === "[") {
      const closingChar = ch === "{" ? "}" : "]";
      let depth = 0;
      let inString = false;
      let escape = false;
      let endIdx = -1;

      for (let j = i; j < str.length; j++) {
        const c = str[j];
        if (inString) {
          if (escape) {
            escape = false;
          } else if (c === "\\") {
            escape = true;
          } else if (c === '"') {
            inString = false;
          }
        } else {
          if (c === '"') {
            inString = true;
          } else if (c === ch) {
            depth++;
          } else if (c === closingChar) {
            depth--;
            if (depth === 0) {
              endIdx = j;
              break;
            }
          }
        }
      }

      if (endIdx > i) {
        const cand = str.slice(i, endIdx + 1).trim();
        try {
          const parsed = JSON.parse(cand);
          if (typeof parsed === "object" && parsed !== null) {
            candidates.push(cand);
          }
        } catch {
          // Candidate failed strict JSON parse, ignore
        }
      }
    }
  }
  return candidates;
}

/** Pulls the main valid JSON object or array out of a reply, resilient to leading prose or example snippets with curly braces. */
export function unwrapJson(text: string): string {
  const trimmed = text.trim();
  // 1. Direct match: whole text is already valid JSON
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed === "object" && parsed !== null) return trimmed;
  } catch {}

  // 2. Markdown code fences: check each fenced block
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  const fencedBlocks: string[] = [];
  while ((match = fenceRegex.exec(text)) !== null) {
    const content = match[1].trim();
    try {
      const parsed = JSON.parse(content);
      if (typeof parsed === "object" && parsed !== null) return content;
    } catch {}
    fencedBlocks.push(content);
  }

  // Inside fenced blocks, check for valid candidates
  for (const block of fencedBlocks) {
    const blockCandidates = extractBalancedJsonCandidates(block);
    if (blockCandidates.length > 0) {
      blockCandidates.sort((a, b) => b.length - a.length);
      return blockCandidates[0];
    }
  }

  // 3. Scan full text for balanced, valid JSON candidates
  const candidates = extractBalancedJsonCandidates(text);
  if (candidates.length > 0) {
    candidates.sort((a, b) => b.length - a.length);
    return candidates[0];
  }

  // 4. Safe fallback for edge cases (e.g. slightly malformed JSON or trailing punctuation)
  const firstFence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (firstFence ? firstFence[1] : text).trim();
  if (body.startsWith("{") || body.startsWith("[")) return body;
  const start = body.search(/[{[]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  return start >= 0 && end > start ? body.slice(start, end + 1) : body;
}

export class AiGenerationError extends Error {
  // Explicit fields rather than constructor parameter properties: the unit
  // tests run under Node's type stripping, which rejects parameter properties.
  readonly provider: AiProvider;
  readonly status: number | null;
  readonly kind: "quota" | "auth" | "bad_request" | "other";

  constructor(message: string, provider: AiProvider, status: number | null, kind: "quota" | "auth" | "bad_request" | "other") {
    super(message);
    this.name = "AiGenerationError";
    this.provider = provider;
    this.status = status;
    this.kind = kind;
  }
}

const ANTHROPIC_API = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
/** Server-side refusal fallback, "default" form: Anthropic re-runs a declined request on its recommended model. */
const ANTHROPIC_FALLBACK_BETA = "server-side-fallback-2026-07-01";
/** Fable 5.1 on a hard legal file can think for minutes; the Worker waits on I/O without burning CPU. */
const CLAUDE_TIMEOUT_MS = 300_000;

function claudeSupportsServerFallback(model: string): boolean {
  return model === "claude-fable-5-1" || model === "claude-opus-5" || model.startsWith("claude-opus-5-");
}

function claudeContent(args: GenerateArgs): unknown {
  if (!args.attachments?.length) return args.prompt;
  const blocks: unknown[] = [];
  for (const a of args.attachments) {
    if (CLAUDE_IMAGE_TYPES.has(a.mimeType)) {
      blocks.push({ type: "image", source: { type: "base64", media_type: a.mimeType, data: a.data } });
    } else if (a.mimeType === "application/pdf") {
      blocks.push({
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: a.data },
        ...(a.filename ? { title: a.filename.slice(0, 200) } : {}),
      });
    } else if (a.mimeType === "text/plain") {
      const text = new TextDecoder().decode(Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)));
      blocks.push({
        type: "document",
        source: { type: "text", media_type: "text/plain", data: text },
        ...(a.filename ? { title: a.filename.slice(0, 200) } : {}),
      });
    }
  }
  // Documents before the question, as the Messages API recommends.
  blocks.push({ type: "text", text: args.prompt });
  return blocks;
}

interface AnthropicErrorBody {
  error?: { type?: string; message?: string };
}

function classifyAnthropicStatus(status: number): AiGenerationError["kind"] {
  if (status === 429) return "quota";
  if (status === 401 || status === 403) return "auth";
  if (status === 400 || status === 404 || status === 422) return "bad_request";
  return "other";
}

async function generateWithClaude(
  apiKey: string,
  model: string,
  args: GenerateArgs,
): Promise<GenerateResult> {
  const system = args.json
    ? `${args.system ?? ""}

החזר JSON תקין בלבד, בלי טקסט לפני או אחרי.`.trim()
    : args.system;

  // Adaptive thinking (Fable 5.1 always thinks; Opus 5 defaults to it) with
  // effort "high" - these are judgement-heavy tasks where depth matters more
  // than latency. No temperature/top_p: current models reject sampling params.
  // fallbacks "default": if a safety classifier declines, Anthropic re-runs the
  // request on its recommended model instead of returning an empty refusal.
  const usesThinking = !model.startsWith("claude-haiku");
  const requestedMax = args.maxTokens ?? 16000;
  // Adaptive thinking (with effort "high") counts toward max_tokens; enforce a safe floor so answers/JSON are never starved.
  const baseMax = usesThinking ? Math.max(requestedMax, 8000) : requestedMax;

  const callOnce = async (maxTokens: number) => {
    const body: Record<string, unknown> = {
      model,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: claudeContent(args) }],
    };
    // Haiku answers short grounded questions: no adaptive thinking (not supported there, and not needed).
    if (usesThinking) {
      body.thinking = { type: "adaptive" };
      body.output_config = { effort: "high" };
    }
    if (system) body.system = system;
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
    };
    if (claudeSupportsServerFallback(model)) {
      body.fallbacks = "default";
      headers["anthropic-beta"] = ANTHROPIC_FALLBACK_BETA;
    }

    let res: Response;
    try {
      res = await fetch(ANTHROPIC_API, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(CLAUDE_TIMEOUT_MS),
      });
    } catch (e) {
      throw new AiGenerationError(`Claude: שגיאת רשת — ${String(e).slice(0, 160)}`, "anthropic", null, "other");
    }

    if (!res.ok) {
      const raw = await res.text().catch(() => "");
      let message = raw.slice(0, 300);
      try {
        const parsed = JSON.parse(raw) as AnthropicErrorBody;
        if (parsed.error?.message) message = parsed.error.message.slice(0, 300);
      } catch {
        // Keep the raw body - a non-JSON error is still worth surfacing.
      }
      throw new AiGenerationError(
        `Claude: HTTP ${res.status} — ${message}`,
        "anthropic",
        res.status,
        classifyAnthropicStatus(res.status),
      );
    }

    const data = (await res.json()) as {
      stop_reason?: string;
      stop_details?: { category?: string | null } | null;
      content?: Array<{ type?: string; text?: string }>;
    };

    // A refusal comes back as HTTP 200, so stop_reason has to be checked before
    // the content is read or it looks like an empty answer.
    if (data.stop_reason === "refusal") {
      throw new AiGenerationError(
        `Claude סירב לבקשה${data.stop_details?.category ? ` (${data.stop_details.category})` : ""}`,
        "anthropic",
        200,
        "bad_request",
      );
    }

    const text = (data.content ?? [])
      .filter((b) => b.type === "text")
      .map((b) => b.text ?? "")
      .join("")
      .trim();
    if (!text) throw new AiGenerationError("Claude החזיר תשובה ריקה", "anthropic", null, "other");
    return { data, text };
  };

  let attempt = await callOnce(baseMax);
  // If output hit max_tokens, retry once with a larger token budget before failing.
  if (attempt.data.stop_reason === "max_tokens") {
    const retryCeiling = usesThinking ? 32000 : 16384;
    const retryMax = Math.min(retryCeiling, Math.max(baseMax * 2, usesThinking ? 16000 : 8192));
    if (retryMax > baseMax) {
      attempt = await callOnce(retryMax);
    }
  }
  if (attempt.data.stop_reason === "max_tokens" && args.json) {
    throw new AiGenerationError("Claude: התשובה נקטעה לפני סוף ה-JSON", "anthropic", 200, "other");
  }
  return { text: args.json ? unwrapJson(attempt.text) : attempt.text, model, provider: "anthropic" };
}

/**
 * Runs a task on Claude, at the model its tier is configured to use.
 *
 * Everything runs on Claude (Oded's rule). Files Claude cannot read are turned
 * into text first: Word documents are read on the server (docx-text.ts),
 * audio and video soundtracks are transcribed by Whisper on Workers AI
 * (whisper.ts). Anything still unreadable is left out and the prompt says so.
 * There is no other provider to fall back to: a failure throws, and the
 * deferred-job runner retries and alerts the office.
 *
 * Throws AiGenerationError with a classified `kind` so callers can tell a spent
 * quota from a rejected key from a bad request.
 */
export const STRICT_OPERATIONAL_BOUNDARIES = `STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.`;

export const LEGAL_GUARDRAIL_SYSTEM_INSTRUCTION =
  `הנחיות בטיחות משפטיות (סעיף 20 לחוק לשכת עורכי הדין): המערכת הינה 'העוזר הטכנולוגי החכם למסמכים ומידע משפטי' בשירות עצמי בלבד. אינך עורך דין ואינך מעניק ייעוץ משפטי. חל איסור מוחלט על הבטחות תוצאתיות ('בוודאות תזכה', 'חוזה חסין', 'ניצחון מובטח', 'תביעה בטוחה'). ערוך מידע עובדתי, ניטרלי וצורני בלבד. כלל ביסוס מחייב: כל עובדה במסמך באה רק ממה שהלקוח מסר (טופס, קבצים, הערות) או מהמקורות שצורפו כאן (לשון חוק, פסקי דין, מקורות הסבר). אין להניח מקצוע, תחום, סכום, תאריך או פרט שלא נמסר; כשחסר מידע — כתוב במפורש שחסר ומה צריך להשלים. אין לצטט חוק, סעיף או פסק דין שלא סופק כאן.

${STRICT_OPERATIONAL_BOUNDARIES}`;

export const MANDATORY_LEGAL_CLOSING_PARAGRAPH =
  "מידע זה מבוסס על ניתוח אוטומטי של חקיקה ופסיקה ציבורית פתוחה. מומלץ בחום להתייעץ עם איש מקצוע מוסמך בטרם חתימה או הגשת מסמכים רשמיים.";

const LEGAL_TASKS: readonly AiTask[] = [
  "legal_demand_letter",
  "contract_analysis",
  "goready_report",
  "small_claims_draft",
  "document_qa",
  "legal_qa",
  "ticket_ocr",
];

/**
 * Strips credit card patterns (16 digits), CVV, expiration dates,
 * and explicit national ID numbers before passing user text to external LLMs.
 */
export function scrubPiiForExternalLlm(text: string): string {
  if (!text) return text;
  return text
    // Credit card number (16 digits with spaces or hyphens)
    .replace(/\b(?:\d{4}[ -]?){3}\d{4}\b/g, "[CREDIT_CARD_MASKED]")
    // CVV (3-4 digits preceded by cvv/cvc)
    .replace(/\b(?:cvv|cvc)\s*[:=]?\s*\d{3,4}\b/gi, "[CVV_MASKED]")
    // Expiration date MM/YY or MM/YYYY preceded by תוקף
    .replace(/(?:תוקף|exp(?:iry)?)\s*[:=]?\s*\d{1,2}\/\d{2,4}\b/gi, "[EXP_MASKED]")
    // Explicit Israeli ID format (e.g. ת.ז 123456789 or 9 digits labeled ID)
    .replace(/(?:ת\.?ז\.?|תעודת זהות|id)\s*[:=]?\s*(\b\d{8,9}\b)/gi, "[ID_MASKED]");
}

export async function generateText(
  env: GenerateEnv,
  task: AiTask,
  args: GenerateArgs,
): Promise<GenerateResult> {
  const isLegalTask = LEGAL_TASKS.includes(task);
  const scrubbedPrompt = scrubPiiForExternalLlm(args.prompt);
  const effectiveArgs: GenerateArgs = isLegalTask
    ? {
        ...args,
        prompt: scrubbedPrompt,
        system: args.system
          ? `${args.system}\n\n${LEGAL_GUARDRAIL_SYSTEM_INSTRUCTION}`
          : LEGAL_GUARDRAIL_SYSTEM_INSTRUCTION,
      }
    : {
        ...args,
        prompt: scrubbedPrompt,
      };

  const model = modelForTask(env, task);
  if (!env.ANTHROPIC_API_KEY) {
    throw new AiGenerationError(`לא מוגדר ANTHROPIC_API_KEY (המשימה מוגדרת ל-${model})`, "anthropic", null, "auth");
  }
  const prepared = await prepareAttachmentsForClaude(env, effectiveArgs);
  let result: GenerateResult;
  try {
    result = await generateWithClaude(env.ANTHROPIC_API_KEY, model, prepared);
  } catch (err) {
    const isTransient =
      err instanceof AiGenerationError &&
      (err.kind === "quota" || err.status === 529 || err.status === 503 || err.status === 502 || err.status === null);
    const fallbackModel = TASK_TIERS[task] === "heavy" ? modelForTier(env, "standard") : null;
    if (isTransient && fallbackModel && fallbackModel !== model) {
      console.warn(`[ai-generate] transient error on ${model} (${err.status ?? "net"}), falling back to ${fallbackModel}`);
      const fb = await generateWithClaude(env.ANTHROPIC_API_KEY, fallbackModel, prepared);
      result = { ...fb, fallbackReason: `fallback:${model}->${fallbackModel}` };
    } else {
      throw err;
    }
  }
  return finalizeLegalResult(result, isLegalTask, effectiveArgs.json);
}

const WORD_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function base64ToBytes(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function textAttachment(text: string, filename: string): GenerateAttachment {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { mimeType: "text/plain", data: btoa(bin), filename };
}

/** Word → text, audio/video → Whisper transcript, other unreadable files → left out with a note in the prompt. */
export async function prepareAttachmentsForClaude(env: GenerateEnv, args: GenerateArgs): Promise<GenerateArgs> {
  if (claudeAcceptsAttachments(args.attachments)) return args;
  const out: GenerateAttachment[] = [];
  const notes: string[] = [];
  for (const a of args.attachments ?? []) {
    const name = a.filename || "קובץ";
    if (claudeAcceptsAttachments([a])) {
      out.push(a);
    } else if (a.mimeType === WORD_MIME || /\.docx$/i.test(a.filename ?? "")) {
      const text = await docxToText(base64ToBytes(a.data));
      if (text) out.push(textAttachment(text, `${name} (טקסט מקובץ Word)`));
      else notes.push(`לא ניתן היה לקרוא את קובץ ה-Word "${name}".`);
    } else if (a.mimeType.startsWith("audio/") || a.mimeType.startsWith("video/")) {
      const transcript = env.AI ? await transcribeWithWhisper(env.AI, base64ToBytes(a.data)) : "";
      if (transcript) out.push(textAttachment(transcript, `תמלול אוטומטי של "${name}" (ייתכנו שגיאות תמלול)`));
      else notes.push(`ההקלטה "${name}" לא תומללה (אין דיבור ברור או שהתמלול לא זמין). אל תסיק דבר מתוכנה.`);
    } else {
      notes.push(`הקובץ "${name}" (${a.mimeType}) לא נקרא. אל תסיק דבר מתוכנו.`);
    }
  }
  return {
    ...args,
    attachments: out,
    prompt: notes.length ? `${args.prompt}\n\nהערה על הקבצים: ${notes.join(" ")}` : args.prompt,
  };
}

function finalizeLegalResult(
  result: GenerateResult,
  isLegalTask: boolean,
  isJson?: boolean
): GenerateResult {
  if (!isLegalTask || typeof result.text !== "string") {
    return result;
  }

  let text = result.text;
  // Guardrail: scrub outcome promises. Also in JSON output: the replacements
  // contain no quotes or backslashes, so the JSON stays valid.
  text = text
    .replace(/בוודאות תזכה|בוודאות תזכו/g, "קיימת עילה לכאורה בהתאם לעובדות")
    .replace(/חוזה חסין לחלוטין|חוזה חסין/g, "חוזה שנבדק צורנית בהתאם לדין")
    .replace(/ניצחון מובטח|הצלחה מובטחת/g, "סעד אפשרי על פי הדין");
  // JSON is rendered into a page that carries the disclaimer itself
  // (decorateDeliveryDocument adds it to every delivered legal document).
  if (isJson) return { ...result, text };

  if (!text.includes(MANDATORY_LEGAL_CLOSING_PARAGRAPH)) {
    text = `${text}\n\n${MANDATORY_LEGAL_CLOSING_PARAGRAPH}`;
  }

  return { ...result, text };
}

/** Which provider each tier currently resolves to, for the admin screen. */
export function describeProviders(env: GenerateEnv): Array<{ task: AiTask; model: string; provider: AiProvider; keyPresent: boolean }> {
  const tasks: AiTask[] = ["legal_demand_letter", "contract_analysis", "goready_report", "small_claims_draft", "cv_rewrite", "document_qa", "right_timing", "video_summary", "cv_ocr"];
  return tasks.map((task) => {
    const model = modelForTask(env, task);
    const provider = providerForModel(model);
    return {
      task,
      model,
      provider,
      keyPresent: provider === "anthropic" ? Boolean(env.ANTHROPIC_API_KEY) : Boolean(env.GEMINI_API_KEY),
    };
  });
}
