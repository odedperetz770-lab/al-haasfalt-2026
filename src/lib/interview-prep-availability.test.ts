import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  INTERVIEW_PREP_LIVE,
  INTERVIEW_PREP_PATH,
  interviewPrepOfferAllowed,
  isInterviewPrepHref,
} from "./interview-prep-availability.ts";
import { allServices, candidateServices } from "../data/services.ts";
import { autoBannerServiceForPath, getRecommendationsForService, getToolsForArticle, recommendationGraph, SERVICE_RECOMMENDATIONS } from "../data/serviceRecommendations.ts";
import { offersFor } from "./conversion-architecture.ts";
import { relatedServicesForPost, topicServiceCta } from "./internal-links.ts";
import { pathShouldNotBeInXmlSitemap } from "./indexable-site.ts";

// The link matcher catches every form of the service path, and nothing else.
for (const href of ["/services/interview-prep/", "/services/interview-prep", "https://al-haasfalt.com/services/interview-prep/?x=1", "/services/interview-prep/#form"]) {
  assert.ok(isInterviewPrepHref(href), `matches ${href}`);
}
for (const href of ["/tools/interview-questions/", "/services/cv/", "/services/interview-prep-kit/", "", null, undefined]) {
  assert.ok(!isInterviewPrepHref(href), `does not match ${String(href)}`);
}
assert.equal(INTERVIEW_PREP_PATH, "/services/interview-prep/");

if (!INTERVIEW_PREP_LIVE) {
  // No service card (home "services" lists, /services/ hub, assistant sources).
  assert.ok(!allServices.some((s) => isInterviewPrepHref(s.href)), "no interview-prep card in allServices");
  assert.ok(!candidateServices.some((s) => isInterviewPrepHref(s.href)), "no interview-prep card for candidates");

  // No next-step banner, badge graph or blog tool points at it.
  for (const [id, recs] of Object.entries(SERVICE_RECOMMENDATIONS)) {
    assert.ok(!recs.some((r) => isInterviewPrepHref(r.href)), `${id}: next step points at interview prep`);
  }
  assert.ok(!Object.values(recommendationGraph()).flat().includes("interview"), "badge graph offers interview prep");
  assert.ok(!getToolsForArticle("איך לעבור ראיון עבודה", ["ראיון עבודה לסוכן שטח"]).some((r) => isInterviewPrepHref(r.href)), "blog tool block");
  assert.ok(!getRecommendationsForService("/services/cv/").some((r) => isInterviewPrepHref(r.href)), "CV next step");

  // The neutral notice page gets no automatic "next step" box suggesting other services.
  assert.equal(autoBannerServiceForPath("/services/interview-prep/"), null, "no auto banner on the notice page");

  // The interview-questions guide itself still works and keeps its own next steps (it is a different page).
  assert.ok(getRecommendationsForService("/tools/interview-questions/").length > 0, "guide keeps its next steps");

  // No cross-sell, on the CV page or anywhere else; the paused page offers nothing.
  assert.ok(!offersFor("cv-polish", "job_seeker").some((o) => isInterviewPrepHref(o.ctaHref)), "CV cross-sell");
  assert.equal(offersFor("interview-prep", "job_seeker").length, 0, "paused page has no offers");

  // Blog / CV-page related services (label "ראיון עבודה לסוכן שטח" is used on /services/cv/).
  for (const labels of [["ראיון עבודה לסוכן שטח"], ["ראיונות עבודה"], ["השמה של אנשי מכירות שטח"], ["מכירות שטח עבודה חדשה"]]) {
    const links = relatedServicesForPost(labels, "קורות חיים וראיון");
    assert.ok(!links.some((l) => isInterviewPrepHref(l.href)), `related services for ${labels[0]}`);
  }
  const cta = topicServiceCta(["ראיונות עבודה"], "ראיון");
  assert.ok(!cta || !isInterviewPrepHref(cta.href), "in-article CTA");

  // Out of the sitemap.
  assert.ok(pathShouldNotBeInXmlSitemap("/services/interview-prep/"), "sitemap");
  assert.ok(!pathShouldNotBeInXmlSitemap("/tools/interview-questions/"), "guide stays in the sitemap");

  // Every other link is still allowed.
  assert.ok(interviewPrepOfferAllowed("/services/cv/") && interviewPrepOfferAllowed("/tools/interview-questions/"));

  // Pages and server: the source keeps the code, and gates it on the flag.
  const src = join(process.cwd(), "src");
  const read = (p: string) => readFileSync(join(src, p), "utf8");
  const page = read("pages/services/interview-prep.astro");
  assert.match(page, /\{!live && \(/, "page shows the neutral notice when off");
  assert.match(page, /noIndex=\{!live\}/, "page is noindex when off");
  assert.match(page, /<InterviewPrepForm \/>/, "form code is kept, not deleted");
  assert.match(read("pages/shetach/index.astro"), /\{INTERVIEW_PREP_LIVE && \(\s*<li>\s*<a\s+href="\/services\/interview-prep\/"/, "home link gated");
  assert.match(read("pages/tools/interview-questions.astro"), /\{INTERVIEW_PREP_LIVE && \(\s*<p class="text-sm"><a href="\/services\/interview-prep\/"/, "guide link gated");
  assert.match(read("components/ContactForm.astro"), /INTERVIEW_PREP_LIVE \? \[\{ value: "\[סוכני שטח\] - הכנה לראיון שטח"/, "contact option gated");
  const worker = read("worker.ts");
  for (const route of ["/api/submit-interview-prep", "/api/submit-resume"]) {
    const at = worker.indexOf(`path === "${route}"`);
    assert.ok(at > 0, `${route} route exists`);
    assert.match(worker.slice(at, at + 400), /if \(!INTERVIEW_PREP_LIVE\) \{\s*return Response\.json\(\{ ok: false, error: "service_unavailable"/, `${route} refuses while off`);
  }
  assert.match(worker, /quote\.serviceId === "interview_prep" && !INTERVIEW_PREP_LIVE/, "no payment order while off");
}

console.log("interview-prep availability tests passed");
