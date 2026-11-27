import { readFileSync } from "node:fs";
import { passwordMeetsPolicy } from "./match-platform/crypto.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const gate = readFileSync(new URL("../components/CustomerAccountGate.astro", import.meta.url), "utf8");
const portal = readFileSync(new URL("../pages/match/portal.astro", import.meta.url), "utf8");
const reveal = readFileSync(new URL("../components/PasswordRevealField.astro", import.meta.url), "utf8");
const account = readFileSync(new URL("../pages/account/index.astro", import.meta.url), "utf8");
const registerPage = readFileSync(new URL("../pages/register.astro", import.meta.url), "utf8");
const matchLogin = readFileSync(new URL("../pages/match/login.astro", import.meta.url), "utf8");
const ceramics = readFileSync(new URL("../pages/trainings/ceramics.astro", import.meta.url), "utf8");
const router = readFileSync(new URL("./match-platform/router.ts", import.meta.url), "utf8");
const privacyAgree = readFileSync(new URL("../components/PrivacyAgree.astro", import.meta.url), "utf8");

assert(gate.includes("/api/match/auth/register"), "gate register hits MATCH API");
assert(privacyAgree.includes("בשליחת הפנייה אתם מסכימים ל"), "contact PrivacyAgree copy unchanged");
assert(privacyAgree.includes("קראתי ואני מסכים/ה ל"), "register consent uses short Hebrew agreement");
assert(privacyAgree.includes('href="/terms/"'), "register consent links /terms/");
assert(privacyAgree.includes('href="/privacy/"'), "consent links /privacy/");
assert(privacyAgree.includes("checkboxRequired"), "register terms are not HTML-required until submit");
assert(privacyAgree.includes("!isRegister"), "register checkbox required only on submit");
assert(gate.includes("acceptedTerms: true"), "gate register sends acceptedTerms");
assert(gate.includes('variant="register"'), "gate reuses PrivacyAgree register copy");
assert(portal.includes("acceptedTerms: true"), "portal register sends acceptedTerms");
assert(portal.includes('variant="register"'), "portal reuses PrivacyAgree register copy");
assert(router.includes("terms_required"), "register API rejects without terms");
assert(router.includes("accepted_terms_at"), "register persists accepted_terms_at");
assert(gate.includes("/api/match/auth/login"), "gate login hits MATCH API");
assert(gate.includes('autocomplete="username"'), "email is the username");
assert(!gate.includes('name="username"'), "no separate username field");
assert(gate.includes("PasswordRevealField"), "gate has password eye");
assert(gate.includes("GoogleSignInButton"), "gate offers compact Google");
assert(gate.includes("אפשר להירשם באימייל וסיסמה בלי גוגל"), "gate allows email/password without Google");
assert(!/data-cag-register\s+disabled/.test(gate), "gate register is not permanently disabled");
assert(!/data-cag-register[^>]*(disabled|not-allowed)/.test(gate), "gate register has no disabled/not-allowed chrome");
assert(gate.includes("cursor-pointer"), "gate actions stay clickable");
assert(gate.includes("data-cag-actions"), "gate keeps login/register/google in one row");
assert(gate.includes("px-2.5 py-1 text-xs"), "gate login/register are compact");
assert(!gate.includes("rounded-2xl"), "gate is not an oversized card");
assert(gate.includes("/api/match/auth/google/start"), "gate Google start path");
assert(portal.includes("/api/match/auth/register"), "portal register hits MATCH API");
assert(portal.includes("אפשר להירשם באימייל וסיסמה בלי גוגל"), "portal allows email/password without Google");
assert(!/id="btn-register"\s+disabled/.test(portal), "portal register is not permanently disabled");
assert(!/id="btn-register"[^>]*(disabled|not-allowed)/.test(portal), "portal register has no disabled/not-allowed chrome");
assert(portal.includes("px-2.5 py-1 text-xs"), "portal login/register are compact");
assert(portal.includes("GoogleSignInButton"), "portal uses compact Google control");
assert(portal.includes("PasswordRevealField"), "portal uses password eye");
assert(portal.includes('autocomplete="username"'), "portal email is username");
assert(reveal.includes("data-password-toggle"), "shared eye control");
assert(account.includes("CustomerAccountGate"), "account page uses the shared gate");
assert(registerPage.includes('Astro.redirect("/account/", 301)'), "/register redirects to /account/ (no registration, Oded 26.11)");
assert(registerPage.includes("px-2.5 py-1 text-xs") || gate.includes("px-2.5 py-1 text-xs"), "register reuses compact gate chrome");
assert(matchLogin.includes("CustomerAccountGate"), "/match/login uses the shared compact gate");
assert(matchLogin.includes("/match/portal/"), "match login continues to the personal MATCH board");
assert(ceramics.includes("CustomerAccountGate"), "ceramics training uses the shared gate");
assert(router.includes('/api/match/auth/google/status'), "google status endpoint exists");
assert(passwordMeetsPolicy("Secret12"), "MATCH password policy 8+ letter and digit");
assert(!passwordMeetsPolicy("short1"), "MATCH rejects short passwords");

// /register probes the session: a guest must get the form, not the logged-in content.
assert(gate.includes('probePath !== "/account" && probePath !== "/register"'), "gate probes /register like /account");
assert(/else if \(path === "\/register"\) \{\s*showAuth\(\);/.test(gate), "gate shows the auth form on /register when not logged in");
assert(/\} else \{\s*\/\* [^\n]*\*\/\s*showLoggedIn\(\);/.test(gate), "/account still shows the content when not logged in");
assert(gate.includes('wait.classList.remove("hidden")'), "gate shows the wait line while probing /register");
console.log("customer-login-ux tests ok");
