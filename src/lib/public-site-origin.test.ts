import { readFileSync } from "node:fs";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const origin = readFileSync(new URL("./public-site-origin.ts", import.meta.url), "utf8");
const worker = readFileSync(new URL("../worker.ts", import.meta.url), "utf8");
const router = readFileSync(new URL("./match-platform/router.ts", import.meta.url), "utf8");
const btn = readFileSync(new URL("../components/GoogleSignInButton.astro", import.meta.url), "utf8");
const gate = readFileSync(new URL("../components/CustomerAccountGate.astro", import.meta.url), "utf8");

assert(origin.includes('MATCH_GOOGLE_CALLBACK_PATH = "/api/match/auth/google/callback"'), "callback path has no trailing slash");
assert(origin.includes("return SITE_URL.replace(/\\/+$/, \"\")"), "production origin is apex SITE_URL");
assert(origin.includes("www.al-haasfalt.com"), "www host is documented/handled");
assert(origin.includes("wwwToApexRedirect"), "www → apex helper exists");
assert(origin.includes('url.hostname = APEX_HOST'), "www redirect rewrites to apex host");
assert(worker.includes("wwwToApexRedirect"), "Worker applies www → apex");
assert(router.includes("matchGoogleRedirectUri(request)"), "Google start/callback use shared redirect helper");
assert(router.includes("canonicalSiteOrigin(request)"), "Google terms bounce uses apex origin");
assert(btn.includes("google-signin-compact"), "Google control is compact");
assert(!btn.includes("w-full"), "Google control is not a full-width card");
assert(btn.includes("GoogleGMark"), "Google control includes the G logo");
assert(gate.includes("אפשר להירשם באימייל וסיסמה בלי גוגל"), "gate copy allows register without Google");
assert(gate.includes("/api/match/auth/google/start"), "gate starts OAuth at /start");

console.log("public-site-origin tests ok");
