import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONSENT_KEY, consentBootstrap, toolFromPath, track } from "./analytics.ts";
import { ANALYTICS } from "../consts.ts";

assert.equal(toolFromPath("/tools/new-client/"), "new-client");
assert.equal(toolFromPath("/services/before-you-sign/"), "before-you-sign");
assert.equal(toolFromPath("/ar/services/cv-custom/"), "cv-custom");
assert.equal(toolFromPath("/blog/x/"), null);

const boot = consentBootstrap("G-TEST123");
assert.ok(boot.includes("analytics_storage:'denied'"), "consent defaults to denied");
assert.ok(boot.indexOf("'default'") < boot.indexOf("'config'"), "consent default comes before config");
assert.ok(boot.includes(JSON.stringify(CONSENT_KEY)), "reads the cookie banner's key");
assert.ok(!consentBootstrap("").includes("'config'"), "no config call without an ID");

// No gtag on the page -> track is a silent no-op.
track("whatsapp_click", { location: "test" });

// gtag.js is never in the static HTML: it is injected only after consent.
const layout = readFileSync(new URL("../layouts/BaseLayout.astro", import.meta.url), "utf8");
assert.ok(!layout.includes("gtag/js?id="), "no static gtag.js tag in the layout");
assert.ok(/\(ANALYTICS\.gtmContainerId \|\| ANALYTICS\.gaMeasurementId\) &&/.test(layout), "bootstrap gated on an ID");
const withId = consentBootstrap("G-TEST123");
const loaderAt = withId.indexOf("gtag/js?id=");
assert.ok(loaderAt > 0 && withId.slice(0, loaderAt).includes("__alhLoadGa=function"), "gtag.js only inside the consent loader");
assert.ok(/==='accepted'\)\{gtag\('consent','update',\{analytics_storage:'granted'\}\);window\.__alhLoadGa/.test(withId), "returning visitors who accepted load it at once");
assert.ok(ANALYTICS.gaMeasurementId === "" || /^G-[A-Z0-9]+$/.test(ANALYTICS.gaMeasurementId), "GA4 ID format");

const banner = readFileSync(new URL("../components/CookieBanner.astro", import.meta.url), "utf8");
assert.ok(banner.includes("grantAnalyticsConsent()"), "accept button grants analytics consent");
// Every tool with its own preview reports preview_open.
for (const f of ["../scripts/new-client-form.ts", "../components/DocumentPreviewModal.astro", "../components/CvPolishForm.astro", "../components/SmallClaimWizard.astro", "../components/wizard/ServiceWizard.astro", "../pages/services/contract-construction.astro", "../pages/services/legal-tech/index.astro"]) {
  assert.ok(readFileSync(new URL(f, import.meta.url), "utf8").includes("preview:open"), `${f} dispatches preview:open`);
}

console.log("analytics ok");
