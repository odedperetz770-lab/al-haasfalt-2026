// Rule 3 (CLAUDE.md): no navy, gold/amber, strong orange or light blue.
// Colors written as hex are caught elsewhere; this test catches the ones hidden
// URL-encoded inside inline SVG data URIs (stroke='%231E40AF'), which is how
// blue and turquoise check marks reached the live home page cards (2026-11-05).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const BANNED = [
  "1E40AF", "1E3A8A", "0F172A", "1E293B", // navy
  "2563EB", "1D4ED8", "3B82F6", "0369A1", "075985", "0EA5E9", "38BDF8", // blue / light blue
  "0F766E", "14B8A6", "0D9488", // turquoise
  "92400E", "78350F", "B45309", "D97706", "F59E0B", // amber / gold
  "EA580C", "F97316", // strong orange
];

const src = fileURLToPath(new URL("..", import.meta.url));
const files: string[] = [];
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(astro|ts|tsx|css)$/.test(name) && !name.endsWith(".test.ts")) files.push(p);
  }
})(src);

const hits: string[] = [];
const re = new RegExp(`%23(${BANNED.join("|")})\\b`, "gi");
for (const f of files) {
  const text = readFileSync(f, "utf8");
  for (const m of text.matchAll(re)) hits.push(`${relative(src, f)}: %23${m[1]}`);
}

assert(hits.length === 0, `banned colors inside data URIs (rule 3):\n${hits.join("\n")}`);
console.log(`palette-encoded-colors: ok (${files.length} files)`);
