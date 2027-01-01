import { generateText, unwrapJson, claudeAcceptsAttachments, AiGenerationError } from "./ai-generate.ts";
import { classifyGeminiError, noteGeminiFailure } from "./gemini-health.ts";
import { modelForTask } from "./ai-models.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

type Call = { url: string; headers: Record<string, string>; body: any };
let calls: Call[] = [];
let anthropicStatus = 200;
let anthropicStopQueue: Array<{ stop_reason: string; text: string }> = [];

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string>, body });
  if (url.startsWith("https://api.anthropic.com/")) {
    if (anthropicStatus !== 200) return new Response(JSON.stringify({ error: { message: "overloaded" } }), { status: anthropicStatus });
    const next = anthropicStopQueue.shift();
    if (next) {
      return new Response(
        JSON.stringify({ stop_reason: next.stop_reason, content: [{ type: "thinking", thinking: "" }, { type: "text", text: next.text }] }),
        { status: 200 },
      );
    }
    return new Response(
      JSON.stringify({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: '```json\n{"ok":true}\n```' }] }),
      { status: 200 },
    );
  }
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":"gemini"}' }] } }] }), { status: 200 });
}) as typeof fetch;

const env = { ANTHROPIC_API_KEY: "sk-test", GEMINI_API_KEY: "g-test" };

// Defaults: strongest Claude models on the paid, judgement-heavy work.
assert(modelForTask({}, "legal_demand_letter") === "claude-fable-5-2", "legal -> Fable 5.2");
assert(modelForTask({}, "goready_report") === "claude-fable-5-2", "GoReady -> Fable 5.2");
assert(modelForTask({}, "small_claims_draft") === "claude-fable-5-2", "small claims -> Fable 5.2");
assert(modelForTask({}, "document_qa") === "claude-fable-5-2", "contract Q&A -> Fable 5.2");
assert(modelForTask({}, "right_timing") === "claude-fable-5-2", "right timing -> the strongest model");
assert(modelForTask({}, "cv_rewrite") === "claude-fable-5-2", "CV rewrite -> the strongest model");
assert(modelForTask({}, "cv_ocr") === "claude-opus-5-6", "a scanned CV is read by Opus");
assert(modelForTask({ AI_MODEL_HEAVY: "claude-opus-5" }, "goready_report") === "claude-opus-5", "secret override still wins");

// Request shape sent to Anthropic.
calls = [];
const pdf = { mimeType: "application/pdf", data: "JVBERi0=", filename: "חוזה.pdf" };
const img = { mimeType: "image/png", data: "iVBORw0=" };
const r1 = await generateText(env, "goready_report", { prompt: "נתח", json: true, attachments: [pdf, img] });
assert(r1.provider === "anthropic" && r1.model === "claude-fable-5-2", `served by Fable, got ${r1.model}`);
assert(r1.text === '{"ok":true}', `JSON unwrapped from fence, got ${r1.text}`);
const req = calls[0];
assert(req.url === "https://api.anthropic.com/v1/messages", "Messages API");
assert(req.body.fallbacks === "default", "refusal fallback on");
assert(req.headers["anthropic-beta"] === "server-side-fallback-2026-07-01", "fallback beta header");
assert(req.body.thinking?.type === "adaptive" && req.body.output_config?.effort === "high", "adaptive thinking, high effort");
assert(!("temperature" in req.body) && !("budget_tokens" in (req.body.thinking ?? {})), "no rejected params");
const blocks = req.body.messages[0].content;
assert(blocks[0].type === "document" && blocks[0].source.media_type === "application/pdf", "PDF as document block");
assert(blocks[1].type === "image" && blocks[1].source.media_type === "image/png", "image block");
assert(blocks[2].type === "text", "question after the documents");

// Audio: transcribed by Whisper (Workers AI), then Claude reads the transcript. Gemini is never called.
calls = [];
const fakeAi = { run: async () => ({ text: "שלום, זו הקלטה" }) };
const r2 = await generateText({ ...env, AI: fakeAi }, "goready_report", { prompt: "x", json: true, attachments: [{ mimeType: "audio/mpeg", data: "AA==", filename: "שיחה.mp3" }] });
assert(r2.provider === "anthropic", "audio is served by Claude");
assert(calls.length === 1 && calls[0].url.includes("anthropic"), "only Claude is called");
const docBlock = calls[0].body.messages[0].content[0];
assert(docBlock.type === "document" && docBlock.source.data.includes("שלום, זו הקלטה"), "transcript sent as a text document");

// No transcription available: the file is left out and the prompt says so.
calls = [];
await generateText(env, "goready_report", { prompt: "x", attachments: [{ mimeType: "video/mp4", data: "AA==", filename: "v.mp4" }] });
const vc = calls[0].body.messages[0].content;
assert((typeof vc === "string" ? vc : vc.at(-1).text).includes("לא תומללה"), "untranscribed recording is named in the prompt");

// Anthropic down -> a clear error (the job runner retries and alerts); no other provider.
anthropicStatus = 529;
let outage = false;
try { await generateText(env, "legal_demand_letter", { prompt: "x" }); } catch (e) { outage = String(e).includes("529"); }
assert(outage, "outage surfaces as an error");
assert(calls.every((c) => c.url.startsWith("https://api.anthropic.com/")), "never calls Gemini");
anthropicStatus = 200;

// No Anthropic key -> clear error, even with a Gemini key.
let threw = false;
try {
  await generateText({ GEMINI_API_KEY: "g" }, "cv_rewrite", { prompt: "x" });
} catch {
  threw = true;
}
assert(threw, "no Claude key -> error, not Gemini");

// A non-Claude override is ignored.
assert(modelForTask({ AI_MODEL_CHEAP: "gemini-flash-latest" }, "email_routing") === "claude-haiku-4-5-20251001", "gemini override ignored");

// Helpers.
assert(unwrapJson('הנה:\n{"a":1}\nבהצלחה') === '{"a":1}', "JSON pulled out of prose");
assert(
  unwrapJson('הערה מקדימה {dummy: 123} וגם {"example": true}. להלן התשובה:\n{"main_record": "yes", "count": 42}\nבהצלחה') === '{"main_record": "yes", "count": 42}',
  "JSON extracted when preceded by notes with curly braces",
);
assert(
  unwrapJson('טקסט מקדים עם {note: "test"}\n```json\n{"fenced_data": [1, 2, 3]}\n```\nסוף.') === '{"fenced_data": [1, 2, 3]}',
  "JSON extracted from fenced block ignoring preceding braces",
);
assert(claudeAcceptsAttachments([pdf, img]) && !claudeAcceptsAttachments([{ mimeType: "video/mp4", data: "" }]), "attachment gate");

// Thinking models enforce >= 8000 max_tokens floor; Haiku keeps exact maxTokens.
calls = [];
await generateText(env, "contract_analysis", { prompt: "נתח", json: true, maxTokens: 1500 });
assert(calls[0].body.max_tokens >= 8000, `thinking model max_tokens floor enforced (got ${calls[0].body.max_tokens})`);
await generateText(env, "email_routing", { prompt: "קרא", json: true, maxTokens: 500 });
assert(calls[1].body.max_tokens === 500, `haiku preserves exact max_tokens (got ${calls[1].body.max_tokens})`);

// Truncation recovery: if stop_reason === "max_tokens", retry once with a larger token budget.
calls = [];
anthropicStopQueue = [
  { stop_reason: "max_tokens", text: '{"partial":' },
  { stop_reason: "end_turn", text: '{"risk_level":"low","explanation":"תקין"}' },
];
const retried = await generateText(env, "contract_analysis", { prompt: "סעיף ארוך", json: true, maxTokens: 8000 });
assert(calls.length === 2, `should retry once on max_tokens (got ${calls.length} calls)`);
assert(calls[1].body.max_tokens > calls[0].body.max_tokens, `retry should increase max_tokens (${calls[0].body.max_tokens} -> ${calls[1].body.max_tokens})`);
assert(retried.text === '{"risk_level":"low","explanation":"תקין"}', "retried call returns full JSON");

// If retry ALSO truncates at max_tokens, throw AiGenerationError without looping further.
calls = [];
anthropicStopQueue = [
  { stop_reason: "max_tokens", text: '{"partial":' },
  { stop_reason: "max_tokens", text: '{"still_partial":' },
];
let truncErr: unknown = null;
try {
  await generateText(env, "contract_analysis", { prompt: "סעיף ארוך מאוד", json: true, maxTokens: 16000 });
} catch (e) {
  truncErr = e;
}
assert(calls.length === 2, "must retry only once on max_tokens");
assert(truncErr instanceof AiGenerationError && String(truncErr.message).includes("נקטעה"), "throws AiGenerationError when retry also truncates");

// Real AI provider in health alerts: Claude errors report Claude (not Gemini); explicit Gemini errors report Gemini.
assert(classifyGeminiError(truncErr).provider === "Claude", "Claude error classified as Claude");
assert(classifyGeminiError("Gemini quota RESOURCE_EXHAUSTED 429").provider === "Gemini", "Gemini error classified as Gemini");
let lastAlert: { subject: string; html: string } | undefined;
const mockDb = {
  prepare: () => ({
    bind: () => ({
      first: async () => null,
      run: async () => ({}),
    }),
    run: async () => ({}),
  }),
} as unknown as D1Database;
await noteGeminiFailure({ DB: mockDb }, truncErr, "חוזה עבודה בבנייה — ניתוח סעיף", async (args) => { lastAlert = args; });
const capturedAlert = lastAlert as { subject: string; html: string } | undefined;
assert(capturedAlert !== undefined && capturedAlert.subject.includes("Claude") && !capturedAlert.subject.includes("Gemini"), `alert subject should name Claude, got: ${capturedAlert?.subject}`);
assert(capturedAlert !== undefined && capturedAlert.html.includes("Claude") && !capturedAlert.html.includes("GEMINI_API_KEY"), "alert body should match Claude provider");
