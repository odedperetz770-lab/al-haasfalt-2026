import { matchApiAllowed } from "./match-visibility.ts";

function assert(c: unknown, m: string): void { if (!c) throw new Error(`match-api-gate: ${m}`); }

for (const p of ["/api/match/auth/login", "/api/match/auth/register/", "/api/match/auth/google/start", "/api/match/auth/google/status", "/api/match/auth/google/callback", "/api/match/me", "/api/match/public-listings", "/api/match/status/abc", "/api/account/code", "/api/submit-contact"]) {
  assert(matchApiAllowed(p, false), `${p} stays open`);
}
for (const p of ["/api/match/legal/reviews", "/api/match/legal/reviews/00000000-0000-0000-0000-000000000000/pay", "/api/match/dashboard", "/api/match/feed", "/api/match/invites", "/api/match/profile", "/api/match/admin/finance", "/api/match/cron/tick", "/api/match/auth/magic-link", "/api/match/auth/magic", "/api/match/auth/password-reset/request", "/api/match", "/api/match/"]) {
  assert(!matchApiAllowed(p, false), `${p} is blocked`);
}
assert(matchApiAllowed("/api/match/legal/reviews", true), "everything open when MATCH is enabled");
console.log("match-api-gate tests passed");
