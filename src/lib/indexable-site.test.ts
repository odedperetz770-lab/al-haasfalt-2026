import { pathShouldNotBeInXmlSitemap, sitemapFilterPath } from "./indexable-site.ts";
import { MATCH_ENABLED, isMatchHref } from "./match-visibility.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assert(pathShouldNotBeInXmlSitemap("/match"), "alias /match stays out of XML sitemap");
assert(!pathShouldNotBeInXmlSitemap("/ar/goready"), "Arabic GoReady is indexable");
assert(!pathShouldNotBeInXmlSitemap("/ar/services"), "Arabic services hub is indexable");
assert(!pathShouldNotBeInXmlSitemap("/ar/cv"), "Arabic CV page is indexable");
assert(!pathShouldNotBeInXmlSitemap("/ar/services/small-claim-filing"), "Arabic small claim page is indexable");
assert(!pathShouldNotBeInXmlSitemap("/ar/services/cv-polish"), "Arabic cv-polish is indexable in sitemap");
assert(pathShouldNotBeInXmlSitemap("/ar/account"), "Arabic account stays noindex");
assert(pathShouldNotBeInXmlSitemap("/blog/2026-08-06-blog-post_80"), "Blogger duplicate stays out");
assert(pathShouldNotBeInXmlSitemap("/search-index.json"), "json assets stay out");
assert(pathShouldNotBeInXmlSitemap("/admin/login"), "admin stays out");
assert(pathShouldNotBeInXmlSitemap("/services/cv-senior/"), "noindex alias stays out");
assert(!pathShouldNotBeInXmlSitemap("/services/cv"), "unified CV stays in XML sitemap");
assert(!pathShouldNotBeInXmlSitemap("/services/executive-resume"), "executive CV page is a real page (23.10.2026)");
assert(!pathShouldNotBeInXmlSitemap("/"), "home is indexable");
assert(!pathShouldNotBeInXmlSitemap("/goready"), "canonical GoReady is indexable");
assert(!pathShouldNotBeInXmlSitemap("/blog"), "blog hub is indexable");
assert(pathShouldNotBeInXmlSitemap("/match/portal"), "MATCH personal portal stays out of XML sitemap");
assert(!pathShouldNotBeInXmlSitemap("/sitemap"), "HTML sitemap is indexable");
assert(sitemapFilterPath("https://al-haasfalt.com/match") === false, "MATCH hub page stays out of sitemap");
assert(sitemapFilterPath("https://al-haasfalt.com/services/match") === MATCH_ENABLED, "MATCH service page is in the sitemap only while MATCH is on");

console.log("indexable-site tests ok");
