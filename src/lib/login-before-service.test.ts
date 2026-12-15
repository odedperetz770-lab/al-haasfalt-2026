import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith(".astro")) acc.push(p);
  }
  return acc;
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = walk(join(root, "pages"));

const interactive = [/<TopicPromptCards/, /file-dropzone/];

for (const file of pages) {
  const text = readFileSync(file, "utf8");
  if (!text.includes("<CustomerAccountGate")) continue;
  const idx = text.indexOf("<CustomerAccountGate");
  const before = text.slice(0, idx);
  for (const re of interactive) {
    assert(!re.test(before), `${file} has ${re} before CustomerAccountGate`);
  }
}

const driver = readFileSync(join(root, "pages/services/driver-shield.astro"), "utf8");
assert(driver.includes("data-gated-cta"), "driver-shield leftover track cards are wired");
assert(driver.indexOf("track-card") < driver.indexOf("<CustomerAccountGate"), "driver-shield track cards stay clickable above the gate");
assert(driver.indexOf("<CustomerAccountGate") < driver.indexOf("<SourcesTelemetryBar"), "driver-shield sources stay behind login");
assert(driver.includes('jumpHref="#driver-shield-form"'), "driver-shield jump lands on the card");
assert(!driver.includes("בהקמה"), "driver-shield is launched (no בהקמה banner)");
assert(!/PAYPAL_MODE\s*=\s*live/.test(driver), "driver-shield must not set PayPal live");

const gate = readFileSync(join(root, "components/CustomerAccountGate.astro"), "utf8");
assert(gate.includes("HashScroll"), "gate loads HashScroll for hidden-slot jumps");
assert(gate.includes("GoogleSignInButton"), "gate keeps compact Google login");
assert(gate.includes("אפשר להירשם באימייל וסיסמה בלי גוגל"), "gate says email/password register works without Google");
assert(gate.includes("asphalt:logged-in"), "gate notifies after login");

const layout = readFileSync(join(root, "layouts/BaseLayout.astro"), "utf8");
assert(layout.includes("GatedClick"), "sitewide GatedClick on every page");

const db = readFileSync(join(root, "pages/database/index.astro"), "utf8");
assert(db.includes("<CustomerAccountGate"), "database has account gate");
assert(db.includes("data-gated-cta"), "database leftover CTAs are wired");
assert(db.indexOf("open-join-db-btn") < db.indexOf("<CustomerAccountGate"), "join-map CTA stays visible above gate");

const helper = readFileSync(join(root, "lib/after-login.ts"), "utf8");
assert(helper.includes('AFTER_LOGIN_KEY = "afterLogin"'), "shared afterLogin storage helper");

const rt = readFileSync(join(root, "pages/services/right-timing.astro"), "utf8");
assert(rt.includes("<CustomerAccountGate"), "right-timing has account gate");
assert(rt.indexOf("<CustomerAccountGate") < rt.indexOf('id="timing-form"'), "right-timing login before natal form");
assert(rt.includes('jumpHref="#timing-form"'), "right-timing jump lands on the card");
assert(rt.includes("SourcesTelemetryBar"), "right-timing sources stay in collapsed telemetry");
assert(!/PAYPAL_MODE\s*=\s*live/.test(rt), "right-timing must not set PayPal live");

const disclosure = readFileSync(join(root, "components/HiddenKnowledgeDisclosure.astro"), "utf8");
assert(disclosure.includes("מקורות רשמיים"), "knowledge dump uses Hebrew reveal");
assert(!disclosure.includes("open={bare}"), "bare nested dump must not force details open");
assert(!disclosure.includes('class="contents"'), "bare dump must not use display:contents");
assert(disclosure.includes("hidden-knowledge-bare"), "bare dump uses a hideable wrapper");
assert(disclosure.includes(":global(.knowledge-base-widget)"), "closed details hide nested widgets");

const origin = readFileSync(join(root, "lib/public-site-origin.ts"), "utf8");
assert(origin.includes("/api/match/auth/google/callback/"), "OAuth comments list trailing-slash callback");
assert(origin.includes("/api/match/auth/google/start"), "OAuth comments name the start path");

// 13.12.2026 (lecture-command-v4): /services/lectures/ is an open landing page; its update form
// (category=lecture-updates) is shown without the account login form, by Oded's decision.
const lecturesPage = readFileSync(join(root, "pages/services/lectures.astro"), "utf8");
assert(!lecturesPage.includes("<CustomerAccountGate"), "lectures page has no login form");
assert(lecturesPage.includes('id="lecture-inquiry-form"'), "lectures page keeps the update form");
// 15.12.2026 (seo-2026-12-15, Part 1.1): /services/field-agent-calculator/ is a 100% free tool
// and does not require login; CustomerAccountGate was removed so the calculator HTML stays gate-free.
const calcPage = readFileSync(join(root, "pages/services/field-agent-calculator.astro"), "utf8");
assert(!calcPage.includes("<CustomerAccountGate"), "field-agent-calculator page has no login form");
assert(calcPage.includes('id="calc-form"'), "field-agent-calculator page keeps #calc-form");

const before = readFileSync(join(root, "pages/services/before-you-sign.astro"), "utf8");
assert(before.includes("<CustomerAccountGate"), "before-you-sign uses the shared login gate");
assert(before.includes("<BeforeSignIntakeForm"), "before-you-sign keeps the intake card");
assert(before.includes('jumpHref="#before-sign-form"'), "before-you-sign jump goes to the open card");
assert(before.indexOf("<CustomerAccountGate") < before.indexOf("<SourcesTelemetryBar"), "before-you-sign sources stay behind login");
assert(!before.includes("/goready"), "before-you-sign page must not link GoReady");

const contract = readFileSync(join(root, "pages/services/contract-construction.astro"), "utf8");
assert(contract.indexOf("<CustomerAccountGate") < contract.indexOf("<SourcesTelemetryBar"), "contract-construction sources stay behind login");

const conversion = readFileSync(join(root, "lib/conversion-architecture.ts"), "utf8").replace(/\r\n/g, "\n");
{
  // Upsells after a contract check are fine; GoReady is not one of them.
  const start = conversion.indexOf('"before-you-sign": {');
  const block = conversion.slice(start, conversion.indexOf('"candidate-screening": {', start));
  assert(start > -1 && !/goready/i.test(block), "before-you-sign conversion offers must not upsell GoReady");
}
assert(
  conversion.includes('"employer-claim": {\n    audience: "job_seeker",\n    offers: [],'),
  "employer-claim conversion offers must not upsell GoReady",
);

const employer = readFileSync(join(root, "pages/services/employer-claim.astro"), "utf8");
assert(employer.indexOf("<CustomerAccountGate") < employer.indexOf("<SourcesTelemetryBar"), "employer-claim sources stay behind login");
assert(!employer.includes("ConversionOffers"), "employer-claim must not cross-sell GoReady");

const gatedClick = readFileSync(join(root, "components/GatedClick.astro"), "utf8");
assert(gatedClick.includes("scrollToCardOrGate"), "jump scrolls to a visible card");
assert(gatedClick.includes("isEffectivelyHidden"), "jump does not register when the card is already open");

console.log("login-before-service tests ok");
