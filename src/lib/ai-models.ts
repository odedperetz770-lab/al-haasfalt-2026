// One place that decides which model runs which task.
//
// Before this, five different Gemini model names were hardcoded across
// seventeen files (gemini-flash-latest, gemini-1.5-pro-latest,
// gemini-1.5-flash, gemini-1.5-pro), so nobody could tell which service ran on
// what, and changing model meant editing every call site.
//
// Tasks are grouped by what they actually need rather than by service name:
//   heavy    - legal drafting and contract analysis, where a weak model shows
//   standard - grounded Q&A, summaries, drafts over supplied text
//   cheap    - OCR, transcription and classification: high volume, low nuance
//
// Each tier can be overridden by a Cloudflare secret, so the model can change
// without a deploy. Running everything on the heavy tier is NOT the default on
// purpose: it multiplies cost on tasks that do not benefit, and the heavy
// models have tighter free-tier quotas, so it also exhausts the key sooner.

export type ModelTier = "heavy" | "standard" | "cheap" | "light";

export interface ModelEnv {
  /** Override for legal drafting / contract analysis. */
  AI_MODEL_HEAVY?: string;
  /** Override for grounded Q&A, summaries, drafts. */
  AI_MODEL_STANDARD?: string;
  /** Override for OCR / transcription / classification. */
  AI_MODEL_CHEAP?: string;
  /** Override for the free public Q&A ("יש לי שאלה"). */
  AI_MODEL_LIGHT?: string;
}

// Everything runs on Claude (Oded's decisions 2026-09-24 and 2026-10-02):
// heavy = Claude Fable 5.2, the strongest model Anthropic offers to everyone (checked in its models
// overview 1.1.2027), for the two main paid services (CV, "בצומת החלטות"), legal drafting and
// evidence analysis; standard = Claude Opus 5.6 for the rest of the judgement work;
// cheap and light = Claude Haiku for OCR, sorting and the free public Q&A.
// Each tier can still be pointed at another Claude model with a Cloudflare
// secret (AI_MODEL_*); a non-Claude value is ignored.
const DEFAULTS: Record<ModelTier, string> = {
  heavy: "claude-fable-5-2",
  standard: "claude-opus-5-6",
  // Everything runs on Claude (Oded's decision, 2026-10-01): cheap work on Haiku.
  cheap: "claude-haiku-4-5-20251001",
  // Free public Q&A: grounded in retrieved sources, so the smallest Claude model suffices and keeps the prepaid budget safe.
  light: "claude-haiku-4-5-20251001",
};


/** What each task needs. Add a task here rather than hardcoding a model. */
export const TASK_TIERS = {
  contract_analysis: "heavy",
  legal_demand_letter: "heavy",
  goready_report: "heavy",
  cv_rewrite: "heavy",
  small_claims_draft: "heavy",
  document_qa: "heavy",
  video_summary: "standard",
  // Oded, 1.1.2027: the two main paid services run on the strongest model.
  right_timing: "heavy",
  live_web_search: "standard",
  // Reading a scanned CV: a wrong digit or a lost job ends up in the paid file (same reason as ticket_ocr).
  cv_ocr: "standard",
  // Internal anonymised record of an uploaded CV; nothing the customer gets is built from it.
  cv_intake_record: "cheap",
  // QA 18.12.2026: on "cheap" the ticket number lost/gained digits and the owner's name landed in
  // measuring_device. The number goes into the appeal letter, so reading accuracy wins over cost.
  ticket_ocr: "standard",
  email_routing: "cheap",
  concierge_routing: "cheap",
  health_probe: "cheap",
  legal_qa: "standard",
  // Delivered documents in Arabic: a faithful translation of the finished Hebrew document.
  document_translation: "standard",
  // "כל מסמך ומסמך": proofreading (module C) and articles (module D).
  document_proofreading: "standard",
  article_writing: "standard",
  // CV builder: three measurable rewrites of one achievement line (short input, no-invention guard in the parser).
  cv_achievement_variants: "cheap",
  // Brochure websites (28.12.2026): reading one sentence about the business, and first texts the client edits.
  site_order_suggest: "cheap",
  site_order_texts: "standard",
} as const satisfies Record<string, ModelTier>;

export type AiTask = keyof typeof TASK_TIERS;

export function modelForTier(env: ModelEnv | undefined, tier: ModelTier): string {
  const override =
    tier === "heavy" ? env?.AI_MODEL_HEAVY
    : tier === "standard" ? env?.AI_MODEL_STANDARD
    : tier === "light" ? env?.AI_MODEL_LIGHT
    : env?.AI_MODEL_CHEAP;
  const chosen = override?.trim();
  // Everything runs on Claude: an override naming another provider is ignored.
  return chosen && chosen.startsWith("claude") ? chosen : DEFAULTS[tier];
}

/** The model to use for a task, honouring any env override for its tier. */
export function modelForTask(env: ModelEnv | undefined, task: AiTask): string {
  return modelForTier(env, TASK_TIERS[task]);
}


/** For the admin dashboard: what is actually configured right now. */
export function describeModelConfig(env: ModelEnv | undefined): Array<{ tier: ModelTier; model: string; overridden: boolean }> {
  return (["heavy", "standard", "cheap"] as ModelTier[]).map((tier) => {
    const model = modelForTier(env, tier);
    return { tier, model, overridden: model !== DEFAULTS[tier] };
  });
}

export const TIER_LABELS_HE: Record<ModelTier, string> = {
  heavy: "כבד — ניתוח חוזים, מכתבים משפטיים, כתבי טענות, דוח מגיעים מוכנים, שאלות על מסמכים, קורות חיים, בצומת החלטות",
  standard: "רגיל — סיכומים, טיוטות, קריאת קבצים סרוקים",
  cheap: "זול — סיווג מיילים, רישום פנימי",
  light: "קל — שאלות ותשובות חינמיות (יש לי שאלה), מבוסס מקורות בלבד",
};

export interface AvailableModel {
  id: string;
  displayName?: string;
  inputTokenLimit?: number;
  supportsGenerateContent: boolean;
}

