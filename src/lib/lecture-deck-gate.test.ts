// 28.11.2026: the lecture presentation is served only to a logged-in admin, returns there after login, and is never indexed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const worker = read("src/worker.ts");

test("deck gate: /lecture-deck/ is routed to the admin check before any asset", () => {
  assert.ok(worker.includes('if (path === "/lecture-deck" || path.startsWith("/lecture-deck/")) return handleLectureDeck(request, env);'));
  const at = worker.indexOf("async function handleLectureDeck");
  const fn = worker.slice(at, at + 1200);
  assert.ok(fn.includes("isAdminAuthorized(env.DB, request)"), "admin session required");
  assert.ok(fn.includes('Location: "/admin/login"'), "not logged in goes to the login screen");
  assert.ok(fn.includes('"Cache-Control", "private, no-store"') && fn.includes('"X-Robots-Tag", "noindex, nofollow, noarchive"'));
});

test("deck gate: login returns to the deck only via a fixed cookie value, never a free redirect", () => {
  assert.ok(worker.includes("ah_next=lecture-deck(?:;|$)/"));
  assert.ok(worker.includes('Location: backToDeck ? LECTURE_DECK_PATH : "/admin"'));
  assert.ok(worker.includes('const LECTURE_DECK_PATH = "/lecture-deck/";'));
});

// 07.12.2026: the old deck copy and its link were removed (Oded); the gate stays so the path never opens publicly.
test("deck: not in the sitemap; the lecture page no longer links to it", () => {
  assert.ok(read("src/lib/indexable-site.ts").includes('"/lecture-deck",'));
  const lec = read("src/pages/services/lectures.astro");
  assert.ok(!lec.includes('href="/lecture-deck/"'));
});
