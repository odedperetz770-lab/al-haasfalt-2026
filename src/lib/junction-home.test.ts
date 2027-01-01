// 13.12.2026: the home page is a junction (junction command). Source-level guards.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { siteForPath } from "../config/site-areas.ts";
import { JUNCTION } from "../content/junction-page.ts";
import { LEGAL_PAGE } from "../content/legal-page.ts";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("site area by path: / is the junction, legal services are legal, everything else is shetach", () => {
  assert.equal(siteForPath("/"), "junction");
  assert.equal(siteForPath("/shetach/"), "shetach");
  assert.equal(siteForPath("/legal/"), "legal");
  for (const p of ["/services/driver-shield/", "/services/small-claim-filing/", "/services/before-you-sign/", "/goready/", "/documents/letters/demand/", "/tools/deadlines/"]) {
    assert.equal(siteForPath(p), "legal", p);
  }
  for (const p of ["/services/cv/", "/database/", "/services/lectures/", "/blog/", "/documents/proofreading/", "/documents/articles/", "/about/", "/ar/goready/"]) {
    assert.equal(siteForPath(p), "shetach", p);
  }
});

test("junction signs and quick links are exactly Oded's list", () => {
  const [shetach, legal] = JUNCTION.signs;
  assert.equal(shetach.href, "/shetach/");
  assert.deepEqual(shetach.links.map((l) => l.href), ["/services/cv/", "/database/", "/services/lectures/", "/services/driver-shield/"]);
  assert.equal(legal.href, "/legal/");
  assert.deepEqual(legal.links.map((l) => l.href), ["/services/driver-shield/", "/legal/#owed", "/services/small-claim-filing/", "/services/before-you-sign/"]);
});

test("junction component uses sign backgrounds on the signs and asphalt photo (no duplicate blank signs); honours reduced motion", () => {
  const c = read("src/components/junction/JunctionScene.astro");
  assert.match(read("src/content/junction-page.ts"), /lecture\/asphalt-1280\.webp/);
  assert.match(c, /sign-shetach\.webp/);
  assert.match(c, /sign-legal\.webp/);
  assert.match(c, /prefers-reduced-motion: reduce[\s\S]*animation: none/);
  assert.match(c, /scale\(1\.12\)/);
  assert.ok(!c.includes("prefers-color-scheme"));
});

test("home page: field services only, old #legal link goes to /legal/, no direct contact details", () => {
  const home = read("src/pages/index.astro");
  assert.match(home, /location\.replace\("\/legal\/"\)/);
  assert.match(home, /<HomeHeader slot="header"/);
  assert.match(home, /homeV2/);
  const homeHeader = read("src/components/home-v2/HomeHeader.astro");
  assert.match(homeHeader, /\/services\/lectures\//);
  assert.match(homeHeader, /\/database\//);
  assert.match(homeHeader, /\/services\/cv\//);
  assert.ok(!/data-world-btn|"\/legal\/"|href: "\/services\/small-claim/.test(homeHeader));
  const hero = read("src/components/home-v2/FieldHero.astro") + read("src/components/home-v2/FieldBanner.astro");
  assert.ok(!/wa\.me|tel:|mailto:/.test(home + homeHeader + hero + read("src/data/home-v2.ts")));
});

test("legal page: six situational exits with Driver Shield, sued, owed, and no shetach items", () => {
  const owed = LEGAL_PAGE.groups.find((g) => g.id === "owed");
  assert.ok(owed);
  assert.deepEqual(owed!.items.map((i) => i.href), [
    "/documents/letters/demand/",
    "/services/small-claim-filing/",
    "/services/deposit-recovery/",
    "/services/flight-compensation/",
    "/services/consumer/spam/",
    "/services/consumer/technician/",
    "/tools/debt-calculator/",
  ]);
  const all = LEGAL_PAGE.groups.flatMap((g) => g.items.map((i) => i.href));
  assert.ok(!all.some((h) => h.includes("/cv") || h.includes("lectures") || h.includes("/database")));
  assert.deepEqual(
    LEGAL_PAGE.groups.map((g) => g.title),
    ["קיבלתי דוח", "חייבים לי כסף", "קיבלתי מכתב דרישה", "תבעו אותי", "לפני שחותמים", "בעבודה"],
  );
  const legalAstro = read("src/pages/legal/index.astro");
  assert.match(legalAstro, /<RoadJunctionSign/);
  assert.match(legalAstro, /\/services\/driver-shield\//);
  // Everything legal is reached from here only, so the smaller tools are linked too.
  for (const h of ["/documents/", "/templates/", "/tools/evidence-index/", "/tools/small-claims-fee/", "/ask/", "/submission-guides/"]) assert.ok(legalAstro.includes(`"${h}"`), h);
});

test("shetach page: five career exits, lecture band inside exit 5, no legal services", () => {
  const s = read("src/pages/shetach/index.astro");
  assert.ok(s.indexOf("על האספלט – מכירות שטח שבונות יחסים") > s.indexOf('heading="איפה אתה בדרך?"'));
  assert.ok(!s.includes("<LegalWhatHappened"));
  assert.ok(!s.includes("HomeServicesCarousel"));
  assert.ok(!s.includes("/tools/deadlines/") && !s.includes("/tools/debt-calculator/"));
  assert.ok(!/driver-shield|before-you-sign|"\/templates\/"|"\/legal\/"/.test(s));
});

test("footer: junction keeps short footer; footer has the field column and one small link to /legal/", () => {
  const f = read("src/components/Footer.astro");
  assert.match(f, /data-junction-footer/);
  assert.match(f, /href="\/shetach\/"/);
  assert.match(f, /href="\/legal\/"/);
  assert.match(f, /דף הבית/);
});
