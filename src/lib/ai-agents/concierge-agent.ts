/**
 * AI Routing Agent (The Legal Concierge Dispatcher)
 *
 * Dispatches raw colloquial user inquiries (Hebrew/English) to the appropriate
 * Al-HaAsfalt Legal Tech service without giving substantive legal advice or evaluating win rates.
 */

import { generateText, type GenerateEnv } from "../ai-generate";
import { routeUserInquiryDeterministic, MANDATORY_CONCIERGE_DISCLAIMER } from "../legal-tech/concierge";
import { SITE_CATALOG, catalogEntry, triageCatalog, isExcluded, DEFAULT_ROUTE_BY_AUDIENCE, type Audience, type CatalogEntry } from "./site-catalog";
import { fixFeeMinimum } from "../small-claim-rules";
import { CLARIFY_QUESTION, MAX_CLARIFY_OPTIONS } from "./catalog-match";

export interface ConciergeRouteRequest {
  message: string;
  user_id?: string;
  source_page?: string;
  session_id?: string;
  /** Chosen in the widget: legal / agent / employer. */
  audience?: Audience;
}

export interface ConciergeRouteResponse {
  ok: boolean;
  empathetic_sentence_he: string;
  category: string;
  target_service_name: string;
  target_service_route: string;
  confidence: number;
  statutory_citations: string[];
  next_steps_checklist: string[];
  disclaimer: string;
  execution_mode: "ai_dispatcher" | "deterministic_fast_path";
  latency_ms: number;
  audience: Audience;
  /** Plain explanation of why this service fits (shown to the visitor). */
  why_he: string;
  /** Set when the request is too vague or fits several services equally: one question, 2-4 options. */
  clarify?: {
    question: string;
    options: Array<{ category: string; name: string; url: string; why: string }>;
  };
}

const toClarifyOption = (e: CatalogEntry) => ({ category: e.category, name: e.name, url: e.url, why: e.why });


/** The model's "clarify" answer: accepted only with 2-4 distinct, valid, non-excluded catalog categories. */
function validClarifyOptions(raw: unknown, text: string): CatalogEntry[] | null {
  if (!Array.isArray(raw)) return null;
  const out: CatalogEntry[] = [];
  const urls = new Set<string>();
  for (const item of raw) {
    const cat = typeof item === "string" ? item : (item as { category?: unknown } | null)?.category;
    if (typeof cat !== "string" || isExcluded(cat, text)) return null;
    const e = catalogEntry(cat);
    if (!e) return null;
    if (urls.has(e.url)) continue;
    urls.add(e.url);
    out.push(e);
  }
  return out.length >= 2 && out.length <= MAX_CLARIFY_OPTIONS ? out : null;
}

export async function processConciergeRoute(
  payload: ConciergeRouteRequest,
  env?: GenerateEnv
): Promise<ConciergeRouteResponse> {
  const startTime = Date.now();
  const text = (payload?.message || "").trim();

  if (!text) {
    throw new Error("נא להזין תיאור מקרה או שאלה.");
  }

  // Fast-path deterministic baseline (<5ms)
  const audienceHint: Audience | null =
    payload.audience === "legal" || payload.audience === "agent" || payload.audience === "employer" ? payload.audience : null;

  // 1) Keyword pass over the whole site catalog (legal + agents + employers).
  const legacy = routeUserInquiryDeterministic(text);
  const legacyEntry = isExcluded(legacy.category, text) ? undefined : catalogEntry(legacy.category);
  const triaged = triageCatalog(text, audienceHint);
  let clarifyOptions: CatalogEntry[] | null = triaged.kind === "clarify" ? triaged.options : null;
  let entry: CatalogEntry | null = triaged.kind === "match" ? triaged.entry : clarifyOptions ? null : (legacyEntry ?? null);
  let confidence = entry ? Math.max(0.6, legacy.category === entry.category ? legacy.confidence : 0.75) : clarifyOptions ? 0.5 : 0.4;
  let why = entry?.why ?? "";
  let mode: "ai_dispatcher" | "deterministic_fast_path" = "deterministic_fast_path";

  // 2) AI dispatcher picks from the same catalog; the URL always comes from the catalog entry.
  // Fixed answers (support, price, lawyer, legal question) are approved text: the model never overrides them.
  const isFixed = triaged.kind === "match" && triaged.entry.category.startsWith("fixed_");
  if (env && (env.ANTHROPIC_API_KEY) && !isFixed) {
    try {
      const list = SITE_CATALOG.map((e) => `- ${e.category} [${e.audience}] ${e.name}: ${e.why}`).join("\n");
      const prompt = `
אתה העוזר של אתר "על האספלט" (פלטפורמה מובילה לסוכני שטח, מעסיקים בעולם המסחר, ופתרונות משפטיים לעבודה ומסחר).
תפקידך היחיד: לבחור את השירות הכי מתאים לפונה ולהסביר במשפט אחד פשוט למה.
הבחנות קריטיות:
- אי-תשלום שכר או עמלות שכבר עבדתם עליהן ("עמלות לא שולמו", "לא שילם לי", הלנת שכר) -> אך ורק wages_labor (זכויות מול המעסיק / דרישת שכר) או labor_letters (מכתב דרישת שכר), ולא בדיקת חוזה לפני חתימה.
- חוזה שכירות דירה פרטית, השכרת נכס או פיקדון שכירות -> אך ורק residential_lease או deposit_recovery.
- בדיקת חוזה עבודה או סוכן *לפני שחותמים* (חישוב עתידי, סעיפי רכב צמוד, אי-תחרות) -> אך ורק contracts (לפני שחותמים) או employer_contract (למעסיק).
- אין לבלבל בשום אופן בין חוזה שכירות דירה פרטית לבין חוזי עבודה וסקטור מסחרי בשטח!
הקהלים: legal = עניין משפטי של אזרח/עובד; agent = סוכן/ת שטח (קריירה, קורות חיים, משרות, מאגר B2B); employer = מעסיק (גיוס, מועמדים, חוזה לסוכן).
${audienceHint ? `הפונה בחר/ה: ${audienceHint}. העדף שירות מהקהל הזה אם הוא מתאים.` : ""}
כללים: אין ייעוץ משפטי ואין הערכת סיכויים. עברית פשוטה, לשון רבים בלבד (אתם/לכם/בחרו, בלי פנייה ביחיד זכר), בלי מונחים מסובכים. בחרו רק מהרשימה.

השירותים:
${list}

הודעת הפונה:
"""
${text.slice(0, 1500)}
"""

אם הבקשה כללית מדי או מתאימה לכמה שירותים באותה מידה, שאלו שאלה אחת בלבד בעזרת 2 עד 4 אפשרויות מהרשימה.
החזירו JSON בלבד: {"category": "<אחד מהרשימה>", "why_he": "משפט אחד בלשון רבים, עד 25 מילים, למה השירות מתאים לכם", "confidence": 0.0-1.0}
או, כשצריך להבהיר: {"category": "clarify", "options": ["<קטגוריה>", "<קטגוריה>"]}
`.trim();
      const aiRes = await generateText(env, "concierge_routing", { prompt, json: true });
      const parsed = JSON.parse(aiRes.text) as { category?: string; why_he?: string; confidence?: number; options?: unknown };
      // The model can still confuse a home rental with an employment contract; the keyword guard wins.
      const picked = parsed?.category && parsed.category !== "clarify" && !isExcluded(parsed.category, text) ? catalogEntry(parsed.category) : undefined;
      // A clear keyword match is never turned into a question: the model may only ask when the keywords could not decide.
      const aiOptions = parsed?.category === "clarify" && triaged.kind !== "match" ? validClarifyOptions(parsed.options, text) : null;
      if (aiOptions) {
        clarifyOptions = aiOptions;
        entry = null;
        why = "";
        mode = "ai_dispatcher";
      } else if (picked) {
        clarifyOptions = null;
        entry = picked;
        why = typeof parsed.why_he === "string" && parsed.why_he.trim() ? fixFeeMinimum(parsed.why_he.trim()) : picked.why;
        if (typeof parsed.confidence === "number") confidence = parsed.confidence;
        mode = "ai_dispatcher";
      }
    } catch (e) {
      console.warn("[ConciergeAgent] AI dispatcher fallback to deterministic:", e);
    }
  }

  const audience: Audience = entry?.audience ?? audienceHint ?? clarifyOptions?.[0]?.audience ?? "legal";
  const targetName = entry?.name ?? "כל השירותים";
  const targetUrl = entry?.url ?? DEFAULT_ROUTE_BY_AUDIENCE[audience];
  // On clarify the question travels only in `clarify`; why_he stays the neutral sentence for callers that ignore it.
  if (!why) why = "לא זיהינו נושא מדויק — כאן תמצאו את כל השירותים לפי הנושא.";
  const isLegal = audience === "legal";
  const empatheticSentence = why;
  const baseMatch = {
    category: entry?.category ?? (clarifyOptions ? "clarify" : "general_inquiry"),
    target_service_name: targetName,
    target_url: targetUrl,
    confidence,
    statutory_citations: isLegal && legacy.category === entry?.category ? legacy.statutory_citations : [],
    checklist_items: isLegal && legacy.category === entry?.category ? legacy.checklist_items : [],
  };

  const latencyMs = Date.now() - startTime;

  return {
    ok: true,
    empathetic_sentence_he: empatheticSentence,
    category: baseMatch.category,
    target_service_name: baseMatch.target_service_name,
    target_service_route: baseMatch.target_url,
    confidence: baseMatch.confidence,
    statutory_citations: baseMatch.statutory_citations,
    next_steps_checklist: baseMatch.checklist_items,
    disclaimer: MANDATORY_CONCIERGE_DISCLAIMER,
    execution_mode: mode,
    latency_ms: latencyMs,
    audience,
    why_he: empatheticSentence,
    ...(clarifyOptions ? { clarify: { question: CLARIFY_QUESTION, options: clarifyOptions.map(toClarifyOption) } } : {}),
  };
}

/**
 * Worker Handler for POST /api/concierge/route
 */
export async function handleConciergeRouteEndpoint(
  request: Request,
  env?: any
): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as ConciergeRouteRequest;

    if (!body || !body.message || !body.message.trim()) {
      return Response.json(
        { ok: false, error: "נא לספק תיאור של השאלה או המקרה." },
        { status: 400 }
      );
    }

    const result = await processConciergeRoute(body, env);
    await logConciergeQuery(env, body, result);

    return Response.json(result, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Response-Time-Ms": String(result.latency_ms),
      },
    });
  } catch (err: any) {
    console.error("[ConciergeRouteEndpoint] Error:", err);
    return Response.json(
      { ok: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Keeps what people ask and where they were sent, so routing can be reviewed
 * and the catalog keywords improved (D1 table concierge_log). Never blocks.
 */
async function logConciergeQuery(env: any, body: ConciergeRouteRequest, result: ConciergeRouteResponse): Promise<void> {
  const db = env?.DB;
  if (!db) return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS concierge_log (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, message TEXT, audience TEXT, category TEXT, mode TEXT, confidence REAL, source_page TEXT)`,
      )
      .run();
    await db
      .prepare(`INSERT INTO concierge_log (id, created_at, message, audience, category, mode, confidence, source_page) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        crypto.randomUUID(),
        new Date().toISOString(),
        (body.message || "").slice(0, 300),
        result.audience,
        result.category,
        result.execution_mode,
        result.confidence,
        (body.source_page || "").slice(0, 200),
      )
      .run();
  } catch (e) {
    console.warn("[ConciergeAgent] log failed", e);
  }
}
