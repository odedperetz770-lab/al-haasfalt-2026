import { readFileSync } from "node:fs";
import { isAcceptedAdminLoginSecret } from "./admin-login-secret.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// Only the Cloudflare ADMIN_SECRET is accepted; no hardcoded fallback.
assert(isAcceptedAdminLoginSecret("s3cret-value", "s3cret-value"), "ADMIN_SECRET accepted");
assert(!isAcceptedAdminLoginSecret("wrong", "s3cret-value"), "wrong value refused");
assert(!isAcceptedAdminLoginSecret("", "s3cret-value"), "empty refused");
assert(!isAcceptedAdminLoginSecret("anything", undefined), "missing ADMIN_SECRET refuses everything");
assert(!isAcceptedAdminLoginSecret("", ""), "empty ADMIN_SECRET refuses empty input");

const src = readFileSync(new URL("./admin-login-secret.ts", import.meta.url), "utf8");
assert(!/FALLBACK_SECRET/.test(src), "no fallback constant in admin-login-secret.ts");
assert(!/=\s*"[^"]{6,}"/.test(src), "no hardcoded secret string literal");

console.log("admin-login-secret: ok");
