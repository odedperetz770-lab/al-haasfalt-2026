import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const workerSrc = readFileSync(join(root, "src/worker.ts"), "utf8");
const legalApiSrc = readFileSync(join(root, "src/lib/legal-tech/api-handlers.ts"), "utf8");

test("Stage 2: contract-construction clause analysis uses Claude via generateText, not Llama 3 8B or generic medium fallback", () => {
  assert.ok(!workerSrc.includes("@cf/meta/llama-3-8b-instruct"), "Llama 3 8B must be removed from worker.ts");
  const idx = workerSrc.indexOf("/services/contract-construction/api/analyze-clause");
  assert.ok(idx > 0, "analyze-clause route must exist");
  const slice = workerSrc.slice(idx, idx + 3600);
  assert.ok(slice.includes('generateText(env, "contract_analysis"'), "must call Claude via generateText contract_analysis");
  assert.ok(!slice.includes('risk_level: "medium"'), "must not return a generic medium risk fallback");
  assert.ok(slice.includes("noteGeminiFailure("), "must alert office on AI failure");
  assert.ok(slice.includes("status: 502"), "must return clear 502 error to client on failure");
});

test("Stage 3: paid services mark aiFallbackUsed, log event, and alert office on deterministic fallback", () => {
  // 1. CV polish
  assert.ok(workerSrc.includes('שיפור קורות חיים (${serviceRequestId}) — AI לא זמין'));
  // 2. CV achievement variants
  assert.ok(workerSrc.includes('שדרוג שורת הישג (קו\\"ח) — נפילה לתבנית דוגמה'));
  assert.ok(workerSrc.includes('source: "sample", aiFallbackUsed: true'));
  // 3. GoReady
  assert.ok(workerSrc.includes("aiFallbackUsed: goReadyFallbackUsed"));
  // 4. Small claims & statement of defense
  assert.ok(workerSrc.includes("aiFallbackUsed: smallClaimsFallbackUsed"));
  // 5. Employer claim
  assert.ok(workerSrc.includes("aiFallbackUsed: employerFallbackUsed"));
  // 6. Right timing
  assert.ok(workerSrc.includes("out.aiFallbackUsed = isFallback || !valid"));
  assert.match(workerSrc, /\(\$\{row\.id\}\) — נפילה לתבנית דטרמיניסטית/); // service renamed to "בצומת החלטות"
  // 7. Legal drafting engine (api-handlers)
  assert.ok(legalApiSrc.includes('const aiFallbackUsed = draft.modelUsed === "open_rag_template"'));
  assert.ok(legalApiSrc.includes("noteGeminiFailure("));
});
