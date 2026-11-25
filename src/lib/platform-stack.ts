/**
 * Binding stack for Cursor and production. Do not add packages from a
 * "deep tools" brief unless they run on Cloudflare Workers (or as a
 * documented CLI-only check that never ships to the Worker).
 */

export const PLATFORM_STACK = {
  runtime: "cloudflare-workers",
  database: "d1",
  filesAndVideo: "r2",
  email: "resend",
  payments: "paypal",
  documentText: ["pdfjs-dist", "mammoth"],
  llmAssist: "gemini-flash-latest",
  frontend: "astro-static",
  leadDiscovery: ["google-places-api", "osm-overpass"],
} as const;

export type ToolingVerdict = "keep" | "cursor-only" | "reject";

export interface ToolingDecision {
  name: string;
  verdict: ToolingVerdict;
  why: string;
}

/**
 * Evaluation of the MCP / library list against live site goals:
 * sell field-sales services, take PayPal, open CRM cases in D1, MATCH
 * without leaking PII, legal modules behind a manager gate.
 */
export const TOOLING_DECISIONS: ToolingDecision[] = [
  {
    name: "Postgres MCP → Supabase",
    verdict: "reject",
    why: "There is no Supabase and no user_journey_state table. CRM/MATCH live in Cloudflare D1 (migrations/*.sql). A second Postgres would duplicate PII and break the Worker. Schema depth = read those SQL files + wrangler d1 — not a hosted Postgres MCP.",
  },
  {
    name: "Playwright MCP (Cursor agent)",
    verdict: "cursor-only",
    why: "Useful for the programmer to click MATCH/Last Mile/PayPal sandbox in a real browser. Must not be imported by src/worker.ts. Payment capture is verified server-side against PayPal; UI tests must not fake COMPLETED.",
  },
  {
    name: "Playwright / Puppeteer / Crawlee in production",
    verdict: "reject",
    why: "Workers have no Chrome. Lead ingest already uses Google Places + OSM Overpass with rate limits. Crawlee would target public web scrape (directories) which this project forbids.",
  },
  {
    name: "Context7 / docs MCP",
    verdict: "cursor-only",
    why: "Helps the agent read current Astro / pdfjs / WebRTC docs. Zero runtime effect. Official Astro guides are already in CLAUDE.md / AGENTS.md.",
  },
  {
    name: "Hunter.io / Apollo.io",
    verdict: "reject",
    why: "MATCH masks names and forbids dumping contact lists. Buying/enriching recruiter emails is a different product and conflicts with privacy + no-directory-scrape rules. Validate phones with IL pattern already in field-dictionary.",
  },
  {
    name: "pdf-parse",
    verdict: "reject",
    why: "Node-oriented, not the Worker path. pdfjs-dist is already used in resume-extract-client.ts.",
  },
  {
    name: "mammoth",
    verdict: "keep",
    why: "Already a dependency. Correct for .docx in CV / GoReady / before-you-sign on both client extract and Worker-safe usage.",
  },
  {
    name: "pdfjs-dist",
    verdict: "keep",
    why: "Already a dependency. High-fidelity PDF text in the browser/Worker-compatible build — this is the ATS/GoReady extract layer.",
  },
  {
    name: "OpenAI / Anthropic npm SDKs",
    verdict: "reject",
    why: "Gemini generateContent is already wired (CV OCR, GoReady, screening assist, driver-shield). A second vendor SDK adds keys, latency, and prompt drift. Deep analysis = structured sequential Gemini calls + manager review, not a new SDK.",
  },
  {
    name: "WhatsApp Business API",
    verdict: "reject",
    why: "Site rule: wa.me links only. Last Mile invites are generated for Oded/employer to send manually.",
  },
];

export const REJECTED_NPM = [
  "supabase",
  "@supabase/supabase-js",
  "pdf-parse",
  "crawlee",
  "puppeteer",
  "playwright",
  "openai",
  "@anthropic-ai/sdk",
  "apollo.io",
] as const;

export const HARD_GATES = {
  cvNeverAutoDispatch: "WAITING_MANAGER_APPROVAL before any client-facing CV PDF/email",
  screeningPublish: "admin POST /admin/screening/:id/publish only",
  matchIntros: "strong scores email Oded only — no dual-party auto-intro",
  goreadyIsolatedFromMatch: "MATCH scoring must not read GoReady fields",
} as const;
