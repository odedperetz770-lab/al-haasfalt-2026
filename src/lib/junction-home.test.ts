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
  assert.deepEqual(shetach.links.map((l) => l.href), ["/services/cv/", "/database/", "/services/lectures/"]);
  assert.equal(legal.href, "/legal/");
  assert.deepEqual(legal.links.map((l) => l.href), ["/services/driver-shield/", "/legal/#owed", "/services/small-claim-filing/", "/services/before-you-sign/"]);
});

test("junction component reads images/junction.webp when it exists, otherwise the asphalt photo; honours reduced motion", () => {
  const c = read("src/components/junction/JunctionScene.astro");
  assert.match(c, /existsSync\(join\(process\.cwd\(\), JUNCTION_IMAGE_PUBLIC_PATH\)\)/);
  assert.match(read("src/content/junction-page.ts"), /public\/images\/junction\.webp/);
  assert.match(read("src/content/junction-page.ts"), /lecture\/asphalt-1280\.webp/);
  assert.match(c, /prefers-reduced-motion: reduce[\s\S]*animation: none/);
  assert.match(c, /scale\(1\.12\)/);
  assert.ok(!c.includes("prefers-color-scheme"));
});

test("home page: no menu on the junction, old #legal link redirects to /legal/, no direct contact details", () => {
  const home = read("src/pages/index.astro");
  assert.match(home, /location\.hash === "#legal"\) location\.replace\("\/legal\/"\)/);
  assert.ok(!/wa\.me|tel:|mailto:/.test(home + read("src/components/junction/JunctionScene.astro") + read("src/content/junction-page.ts")));
  const header = read("src/components/Header.astro");
  assert.match(header, /site !== "junction" && <MobileMenu \/>/);
  assert.ok(!header.includes('href="/#legal"'));
});

test("legal page: group id=owed, five owed services, no CV or lecture items", () => {
  const owed = LEGAL_PAGE.groups.find((g) => g.id === "owed");
  assert.ok(owed);
  assert.deepEqual(owed!.items.map((i) => i.href), [
    "/services/small-claim-filing/", "/services/deposit-recovery/", "/services/flight-compensation/", "/services/consumer/spam/", "/services/consumer/technician/",
  ]);
  const all = LEGAL_PAGE.groups.flatMap((g) => g.items.map((i) => i.href));
  assert.ok(!all.some((h) => h.includes("/cv") || h.includes("lectures") || h.includes("/database")));
  assert.deepEqual(LEGAL_PAGE.groups.map((g) => g.title), ["קיבלתי דוח", "חייבים לי כסף", "קיבלתי מכתב דרישה", "לפני שחותמים", "מסמכים והסכמים", "מחשבונים"]);
  assert.match(read("src/pages/legal/index.astro"), /<LegalWhatHappened id="what-happened"/);
});

test("shetach page: lecture band right after the opening, no legal sections", () => {
  const s = read("src/pages/shetach/index.astro");
  assert.ok(s.indexOf("<LectureHomeBand />") > s.indexOf('id="home-road-signs"'));
  assert.ok(s.indexOf("<LectureHomeBand />") < s.indexOf('id="home-work"'));
  assert.ok(!s.includes("<LegalWhatHappened"));
  assert.ok(!s.includes("HomeServicesCarousel"));
  assert.ok(!s.includes("/tools/deadlines/") && !s.includes("/tools/debt-calculator/"));
});

test("footer: junction has a short footer; shetach and legal link to each other", () => {
  const f = read("src/components/Footer.astro");
  assert.match(f, /data-junction-footer/);
  assert.match(f, /site === "shetach" && <li><a href="\/legal\/"/);
  assert.match(f, /site === "legal" && <li><a href="\/shetach\/"/);
});
