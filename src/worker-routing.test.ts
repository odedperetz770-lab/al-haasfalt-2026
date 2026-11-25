// Every non-/api path that src/worker.ts routes on must be listed in
// wrangler.jsonc assets.run_worker_first. Otherwise Cloudflare serves the
// static asset (or the 404 page) and the Worker handler never runs - this is
// how /goready/api/upload-document and the contract-construction clause
// analyzer silently 404'd in production.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Strip // and /* *\/ comments from JSONC without touching string contents. */
function stripJsonComments(src: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inString) {
      out += c;
      if (c === "\\") {
        out += src[++i] ?? "";
      } else if (c === '"') {
        inString = false;
      }
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
    } else if (c === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      out += "\n";
    } else if (c === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i++;
    } else {
      out += c;
    }
  }
  // Trailing commas are legal JSONC.
  return out.replace(/,(\s*[}\]])/g, "$1");
}

const wrangler = JSON.parse(stripJsonComments(readFileSync(join(root, "wrangler.jsonc"), "utf8")));
const patterns: string[] = wrangler?.assets?.run_worker_first ?? [];
assert(Array.isArray(patterns) && patterns.length > 0, "wrangler.jsonc assets.run_worker_first must be a non-empty array");

function covered(path: string): boolean {
  return patterns.some((pattern) => {
    if (pattern.endsWith("/*")) return path.startsWith(pattern.slice(0, -1));
    return path === pattern;
  });
}

const worker = readFileSync(join(root, "src/worker.ts"), "utf8");
const routed = new Set<string>();

// path === "/x" and path.startsWith("/x")
for (const m of worker.matchAll(/\bpath(?:\s*===\s*|\.startsWith\()"(\/[^"]*)"/g)) routed.add(m[1]);
// path.match(/^\/literal\/prefix\/(...)/) - keep the literal prefix up to the first group/class.
for (const m of worker.matchAll(/\bpath\.match\(\/\^((?:\\\/[A-Za-z0-9_-]*)+)/g)) {
  const prefix = m[1].replace(/\\\//g, "/");
  if (prefix.length > 1) routed.add(prefix);
}

// Paths the Worker inspects on purpose WITHOUT needing to own them: the static
// page is served by assets and the Worker branch only applies when it happens
// to run (see report: whether /database/* should go Worker-first is a product call).
const intentionallyStatic = new Set(["/database/"]);

const isApi = (p: string) => p === "/api" || p.startsWith("/api/");
const missing = [...routed].filter((p) => !isApi(p) && !intentionallyStatic.has(p) && !covered(p)).sort();

assert(routed.has("/goready/api/upload-document"), "extractor should see the goready upload route");
assert(routed.has("/services/contract-construction/api/analyze-clause"), "extractor should see the clause analyzer route");
assert(covered("/goready/api/upload-document"), "goready upload API must run Worker-first");
assert(covered("/services/contract-construction/api/analyze-clause"), "clause analyzer API must run Worker-first");
assert(covered("/api/match/dashboard"), "/api/* covers the match dashboard API");
assert(
  missing.length === 0,
  `worker.ts routes these paths but wrangler.jsonc assets.run_worker_first does not cover them:\n  ${missing.join("\n  ")}`,
);

console.log(`worker-routing: ${routed.size} routed paths checked against ${patterns.length} run_worker_first patterns`);

// /api/matches (src/lib/match-api-handler.ts) is unauthenticated and not user-scoped:
// it must stay unwired, and the MATCH dashboard must use the session-scoped route.
assert(!/match-api-handler/.test(worker), "worker.ts must not import the unauthenticated match-api-handler");
const dashboard = readFileSync(join(root, "src/pages/match/dashboard.astro"), "utf8");
assert(!dashboard.includes("fetch('/api/matches')"), "match dashboard must not call the unwired /api/matches");
assert(dashboard.includes("/api/match/dashboard"), "match dashboard uses the session-scoped /api/match/dashboard");
const matchRouter = readFileSync(join(root, "src/lib/match-platform/router.ts"), "utf8");
assert(/handleDashboard\(db: D1Database, request: Request\)[\s\S]{0,120}sessionUser\(db, request\)[\s\S]{0,80}unauthorized/.test(matchRouter), "/api/match/dashboard checks the MATCH session");
