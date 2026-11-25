import { MATCH_GOOGLE_OAUTH_CLIENT_ID, matchGoogleClientId } from "./google-oauth-client.ts";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assert(MATCH_GOOGLE_OAUTH_CLIENT_ID.endsWith(".apps.googleusercontent.com"), "client id looks like a Google web client");
assert(!MATCH_GOOGLE_OAUTH_CLIENT_ID.includes("secret"), "client id is not a secret string");
assert(matchGoogleClientId({}) === MATCH_GOOGLE_OAUTH_CLIENT_ID, "falls back to the site web client");
assert(
  matchGoogleClientId({ GOOGLE_CLIENT_ID: "other-client.apps.googleusercontent.com" }) === MATCH_GOOGLE_OAUTH_CLIENT_ID,
  "MATCH login does not follow a leftover Worker client id",
);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const gate = readFileSync(join(root, "components/CustomerAccountGate.astro"), "utf8");
assert(!gate.includes(MATCH_GOOGLE_OAUTH_CLIENT_ID), "login page must not print the client id");

const googleBtn = readFileSync(join(root, "components/GoogleSignInButton.astro"), "utf8");
assert(googleBtn.includes("google-signin-compact"), "Google control uses compact class");
assert(!googleBtn.includes("w-full"), "Google control is not a full-width card");
assert(googleBtn.includes("GoogleGMark"), "Google control uses the G logo");

const googleMark = readFileSync(join(root, "components/icons/GoogleGMark.astro"), "utf8");
assert(googleMark.includes('width="16"'), "Google G logo is 16px");
assert(googleMark.includes('height="16"'), "Google G logo height is 16px");

const router = readFileSync(join(root, "lib/match-platform/router.ts"), "utf8");
assert(router.includes("matchGoogleClientId"), "MATCH Google start/callback use the shared client helper");
assert(router.includes("async function handleRegister"), "password register exists");
assert(router.includes("recordCustomerAccountSignup"), "password/Google signup writes an admin customer_account row");
assert(!/async function handleRegister[\s\S]{0,800}GOOGLE_CLIENT_SECRET/.test(router), "register does not wait on Google secret");

console.log("google-oauth-client tests ok");
