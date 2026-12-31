// Central abuse gate for public POST endpoints. Pure classification (path +
// method -> limits and text caps) so it can be unit tested; the worker applies
// it with the D1 rate limiter before dispatching the route.
import { MAX_PUBLIC_TEXT_CHARS, MAX_CLAUSE_TEXT_CHARS } from "./input-limits";

export interface RateWindow {
  limit: number;
  windowSec: number;
  tag: string;
}

export interface GateRule {
  /** Stable route key used in the rate-limit key (route + client IP). */
  route: string;
  limits: RateWindow[];
  /** Max length of any single text field (chars). Undefined = no text cap here. */
  maxField?: number;
  /** Max total text across all fields. */
  maxTotal?: number;
  /** Per-field overrides, e.g. clauseText. */
  fieldCaps?: Record<string, number>;
}

const HOURLY_10: RateWindow = { limit: 10, windowSec: 3600, tag: "h" };
const HOURLY_30: RateWindow = { limit: 30, windowSec: 3600, tag: "h" };
const DAILY_100: RateWindow = { limit: 100, windowSec: 86400, tag: "d" };
const DAILY_20: RateWindow = { limit: 20, windowSec: 86400, tag: "d" };

const CONTACT_FORMS = new Set([
  "/api/submit-contact",
  "/api/submit-lecture-inquiry",
  "/api/submit-consulting-inquiry",
  "/api/submit-circle-inquiry",
  "/api/submit-home-lead",
  "/api/submit-refund-request",
  "/api/submit-right-timing",
]);

const AI_PUBLIC = new Set([
  "/api/legal-tech/concierge",
  "/api/legal-tech/route",
  "/api/concierge/route",
  "/api/legal-tech/smart-triage",
  "/insolvency-triage",
  "/api/legal-tech/insolvency-triage",
  "/api/services/insolvency/triage",
  "/api/legal-tech/goready-analyzer",
  "/api/services/small-claim/process",
  "/api/goready/analyze",
  "/api/services/goready/process-advanced",
  "/api/legal-tech/generate-pdf",
  "/api/legal-tech/preview-pdf",
]);

const CLAUSE_PATHS = new Set(["/services/contract-construction/api/analyze-clause", "/api/contract-construction/analyze-clause"]);
const APPEAL_PATHS = new Set(["/api/send-appeal", "/api/appeals/send", "/api/generate-appeal"]);

const stripSlash = (p: string) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);

export function classifyGate(rawPath: string, method: string): GateRule | null {
  if (method !== "POST") return null;
  const path = stripSlash(rawPath);
  if (CONTACT_FORMS.has(path)) return { route: path, limits: [HOURLY_30, DAILY_100], maxField: MAX_PUBLIC_TEXT_CHARS };
  if (path === "/api/account/code" || path === "/api/account/code/verify") {
    // Per-IP only; the per-email limits (3 codes / 15 min, wrong-code lock) live in the handlers.
    return { route: path, limits: [HOURLY_30], maxField: 500 };
  }
  if (path === "/api/drafts") return { route: path, limits: [HOURLY_10] };
  if (CLAUSE_PATHS.has(path)) {
    return { route: "analyze-clause", limits: [DAILY_20], maxField: MAX_PUBLIC_TEXT_CHARS, fieldCaps: { clauseText: MAX_CLAUSE_TEXT_CHARS } };
  }
  if (path === "/api/assistant/chat") return { route: path, limits: [HOURLY_30, DAILY_100], maxField: MAX_PUBLIC_TEXT_CHARS, maxTotal: MAX_PUBLIC_TEXT_CHARS * 3 };
  if (AI_PUBLIC.has(path)) return { route: path, limits: [DAILY_20], maxField: MAX_PUBLIC_TEXT_CHARS, maxTotal: MAX_PUBLIC_TEXT_CHARS * 3 };
  if (APPEAL_PATHS.has(path)) {
    // /api/send-appeal and /appeals/send are one route for limiting purposes.
    const route = path === "/api/generate-appeal" ? path : "/api/send-appeal";
    return { route, limits: [HOURLY_10], maxField: 10_000, maxTotal: 40_000 };
  }
  return null;
}

/** True when a parsed JSON body breaks the rule's text caps. */
export function violatesTextCaps(rule: GateRule, body: unknown): boolean {
  if (rule.maxField === undefined && !rule.fieldCaps) return false;
  const walk = (v: unknown, key: string, depth: number): { max: number; total: number; capHit: boolean } => {
    if (typeof v === "string") {
      const cap = rule.fieldCaps?.[key];
      return { max: v.length, total: v.length, capHit: cap !== undefined && v.length > cap };
    }
    if (depth > 6 || v === null || typeof v !== "object") return { max: 0, total: 0, capHit: false };
    let max = 0;
    let total = 0;
    let capHit = false;
    const entries: Array<[string, unknown]> = Array.isArray(v) ? v.map((x) => [key, x]) : Object.entries(v as Record<string, unknown>);
    for (const [k, val] of entries) {
      const r = walk(val, k, depth + 1);
      max = Math.max(max, r.max);
      total += r.total;
      capHit = capHit || r.capHit;
    }
    return { max, total, capHit };
  };
  const r = walk(body, "", 0);
  if (r.capHit) return true;
  if (rule.maxField !== undefined && r.max > rule.maxField) return true;
  if (rule.maxTotal !== undefined && r.total > rule.maxTotal) return true;
  return false;
}

/** Content-Length above this is refused before parsing (bytes). JSON bodies only; uploads are limited per handler. */
export const MAX_GATED_JSON_BYTES = 1_000_000;
