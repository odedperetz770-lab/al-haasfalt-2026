import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Stage 6 (13.11.2026): after a successful send, ContactForm called syncMatchSubform(), which does not
// exist. The ReferenceError fell into the catch, so every successful send showed the error message.
// Every function the client script calls by a sync*/show* name must be defined in the same file.
const src = readFileSync(new URL("../components/ContactForm.astro", import.meta.url), "utf8");
const script = src.slice(src.indexOf("<script"));
const called = new Set([...script.matchAll(/\b((?:sync|show)[A-Z]\w*)\s*\(/g)].map((m) => m[1]));
for (const name of called) {
  const defined = new RegExp(String.raw`function\s+${name}\s*\(|(?:const|let)\s+${name}\s*=|import\s*\{[^}]*\b${name}\b`).test(script);
  assert.ok(defined, `ContactForm calls ${name}() but does not define or import it`);
}
console.log("ok");
