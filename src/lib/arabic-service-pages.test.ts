import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ARABIC_SERVICE_PAGES } from "./arabic-service-routes.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert(!existsSync(join(root, "components/ArabicGoReadyNote.astro")), "ArabicGoReadyNote is gone");

const banned = "אין דפי /ar/ מאושרים לשאר השירותים המשפטיים";

for (const page of ARABIC_SERVICE_PAGES) {
  const he = readFileSync(join(root, "pages/services", `${page.slug}.astro`), "utf8");
  assert(!he.includes(banned), `${page.slug} dropped the GoReady-only sentence`);
  assert(!he.includes("/ar/goready"), `${page.slug} does not send Arabic visitors to GoReady`);
  assert(he.includes(page.arPath), `${page.slug} links ${page.arPath}`);
  assert(he.includes("ArabicServiceCta") || he.includes("العربية"), `${page.slug} has Arabic CTA`);

  const arFile = join(root, "pages/ar/services", `${page.slug}.astro`);
  assert(existsSync(arFile), `Arabic page exists for ${page.slug}`);
  const ar = readFileSync(arFile, "utf8");
  if (page.slug === "small-claim-filing") {
    assert(ar.includes("دعوى صغيرة") && ar.includes("LegalDisclaimer"), "small-claim-filing has full Arabic translation");
  } else {
    assert(ar.includes("ArabicServiceStub"), `${page.slug} Arabic page uses the stub layout`);
  }
}

const cta = readFileSync(join(root, "components/ArabicServiceCta.astro"), "utf8");
assert(cta.includes("العربية"), "Hebrew CTA label is العربية");
assert(!cta.includes("goready"), "CTA does not mention GoReady");

const stub = readFileSync(join(root, "components/ArabicServiceStub.astro"), "utf8");
assert(stub.includes("الخدمة الاحترافية باللغة العربية") || stub.includes("خدمة إعداد وفحص"), "Arabic stub provides professional service copy");
assert(stub.includes("CustomerAccountGate"), "Arabic stub uses the same login gate");
assert(stub.includes("noIndex"), "Arabic stubs stay noindex");

const goready = readFileSync(join(root, "pages/goready.astro"), "utf8");
const header = readFileSync(join(root, "components/Header.astro"), "utf8");
assert(existsSync(join(root, "pages/ar/goready.astro")), "GoReady still has its own Arabic route");
assert(header.includes('"/goready"'), "Header links /goready to /ar/goready/");
assert(!goready.includes("<ArabicServiceCta"), "GoReady has no duplicate العربية link in page body (header only)");
assert(!goready.includes("שירות בשפה הערבית"), "GoReady Arabic is in header, not a GoReady-only line");

console.log("arabic-service-pages tests ok");
