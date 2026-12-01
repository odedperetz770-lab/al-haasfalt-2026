import assert from "node:assert/strict";
import {
  classifySource,
  collectPackSources,
  fetchSourceText,
  isKnessetOdata,
  odataToText,
  wikiParseApiUrl,
  wikiShortTitle,
  wikiTitleFromUrl,
  STATIC_LEGAL_SOURCE_FALLBACKS,
} from "./source-mirror.ts";

const INHERITANCE = "חוק הירושה";
const enc = encodeURIComponent(INHERITANCE.replace(/ /g, "_"));

// --- Wikisource URL conversion -------------------------------------------
// api.php?action=query&titles=X (no prop) returns page info only -> must become a title lookup.
assert.equal(wikiTitleFromUrl(`https://he.wikisource.org/w/api.php?action=query&titles=${enc}&format=json`), INHERITANCE);
assert.equal(wikiTitleFromUrl(`https://he.wikisource.org/wiki/${enc}`), INHERITANCE);
// An API URL that already asks for content is used as is.
assert.equal(wikiTitleFromUrl(`https://he.wikisource.org/w/api.php?action=query&titles=${enc}&prop=revisions&rvprop=content&format=json`), null);

const parseUrl = new URL(wikiParseApiUrl("https://he.wikisource.org", INHERITANCE));
assert.equal(parseUrl.pathname, "/w/api.php");
assert.equal(parseUrl.searchParams.get("action"), "parse");
assert.equal(parseUrl.searchParams.get("page"), INHERITANCE);
assert.equal(parseUrl.searchParams.get("prop"), "wikitext");
assert.equal(wikiShortTitle("חוק_הירושה,_התשכ״ה-1965"), "חוק הירושה");

// No pack source still uses the content-less api.php?action=query form, and the
// duplicate notice-to-employee API entry is gone.
const sources = collectPackSources();
for (const s of sources) {
  if (s.kind !== "wiki") continue;
  assert.ok(wikiTitleFromUrl(s.url), `wiki source must resolve to a page title: ${s.url}`);
  assert.ok(!/api\.php\?action=query/.test(s.url), `wiki source still uses api.php?action=query: ${s.url}`);
}
assert.equal(new Set(sources.map((s) => s.url)).size, sources.length);

// fetchWiki goes through action=parse for an old api.php?action=query URL and retries by the short name.
const realFetch = globalThis.fetch;
const longText = "סעיף 1. הגדרות\n" + "טקסט החוק ".repeat(60);
const seen: Array<{ url: string; accept: string }> = [];
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input);
  seen.push({ url, accept: init?.headers?.Accept ?? "" });
  const u = new URL(url);
  if (u.hostname.endsWith("wikisource.org")) {
    const page = u.searchParams.get("page");
    const body = page === "חוק הירושה" ? { parse: { wikitext: longText } } : { error: { code: "missingtitle" } };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (u.hostname === "knesset.gov.il") {
    if (!/json|xml/.test(init?.headers?.Accept ?? "")) return new Response("Unsupported media type", { status: 415 });
    const sets = Array.from({ length: 40 }, (_, i) => `KNS_EntitySet_${i}`);
    return new Response(JSON.stringify({ d: { EntitySets: sets } }), { status: 200, headers: { "content-type": "application/json;odata=verbose" } });
  }
  return new Response("", { status: 404 });
}) as typeof fetch;

try {
  const wiki = await fetchSourceText({
    url: `https://he.wikisource.org/w/api.php?action=query&titles=${encodeURIComponent("חוק_הירושה,_התשכ״ה-1965")}&format=json`,
    kind: "wiki",
  });
  assert.equal(wiki.ok, true, wiki.error);
  assert.ok(wiki.text.includes("טקסט החוק"));
  const wikiCalls = seen.filter((c) => c.url.includes("wikisource"));
  assert.equal(wikiCalls.length, 2);
  assert.ok(wikiCalls.every((c) => new URL(c.url).searchParams.get("action") === "parse"));
  assert.equal(new URL(wikiCalls[1].url).searchParams.get("page"), "חוק הירושה");

  // --- Knesset OData ---------------------------------------------------------
  const knesset = "https://knesset.gov.il/Odata/ParliamentInfo.svc/";
  assert.equal(isKnessetOdata(knesset), true);
  assert.equal(isKnessetOdata("https://main.knesset.gov.il/Activity/Legislation/Laws/Pages/LawPrimary.aspx"), false);
  assert.equal(classifySource(knesset), "odata");
  seen.length = 0;
  const od = await fetchSourceText({ url: knesset, kind: classifySource(knesset) });
  assert.equal(od.ok, true, od.error);
  assert.ok(seen[0].accept.includes("application/json"), "OData request must accept JSON");
  assert.ok(!seen[0].accept.includes("text/html"));
  assert.ok(od.text.includes("KNS_EntitySet_0"));
  // A row stored with the old "html" kind is still fetched as OData.
  const legacy = await fetchSourceText({ url: knesset, kind: "html" });
  assert.equal(legacy.ok, true);

  // --- Stage 6: Wikimedia UA, retry on 503/429, backup fallback & alert ---
  const savedFetch = globalThis.fetch;
  let attempts = 0;
  let seenUa = "";
  let seenApiUa = "";
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(input);
    const headers = init?.headers ?? {};
    seenUa = headers["User-Agent"] ?? "";
    seenApiUa = headers["Api-User-Agent"] ?? "";
    if (url.includes("wikisource.org")) {
      attempts++;
      if (attempts === 1) return new Response("busy", { status: 503 });
      return new Response(JSON.stringify({ parse: { wikitext: longText } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response("", { status: 404 });
  }) as typeof fetch;

  const retried = await fetchSourceText({
    url: "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94",
    kind: "wiki",
  });
  assert.equal(retried.ok, true);
  assert.equal(attempts, 2, "must retry on 503");
  assert.match(seenUa, /^AlHaasfaltBot\/\d+\.\d+ \(https:\/\/al-haasfalt\.com\/contact\/; contact@al-haasfalt\.com\)$/);
  assert.equal(seenApiUa, seenUa);

  // Backup fallback when Wikisource returns empty/403, preserving warning alert
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes("wikisource.org")) return new Response("forbidden", { status: 403 });
    if (url.includes("wikipedia.org")) {
      return new Response(JSON.stringify({ query: { pages: [{ extract: longText }] } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response("", { status: 404 });
  }) as typeof fetch;

  const backedUp = await fetchSourceText({
    url: "https://he.wikisource.org/wiki/%D7%A4%D7%A7%D7%95%D7%93%D7%AA_%D7%94%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94",
    kind: "wiki",
  });
  assert.equal(backedUp.ok, true);
  assert.ok(backedUp.warning && backedUp.warning.includes("גיבוי"), "must surface backup warning");

  // Alert preserved when primary returns < MIN_REAL_CHARS and no backup succeeds
  globalThis.fetch = (async () => new Response(JSON.stringify({ parse: { wikitext: "קצר" } }), { status: 200 })) as typeof fetch;
  const alerted = await fetchSourceText({
    url: "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%A9%D7%9B%D7%A8_%D7%9E%D7%99%D7%A0%D7%99%D7%9E%D7%95%D7%9D",
    kind: "wiki",
  });
  assert.equal(alerted.ok, false);
  assert.ok(alerted.error?.includes("לא נמצא תוכן אמיתי"));
  globalThis.fetch = savedFetch;
} finally {
  globalThis.fetch = realFetch;
}

// odataToText shapes
assert.equal(odataToText(JSON.stringify({ value: [{ name: "KNS_Bill", url: "KNS_Bill" }, { name: "KNS_Law", url: "KNS_Law" }] }), "application/json"), "OData entity sets:\nKNS_Bill\nKNS_Law");
const feed = odataToText(JSON.stringify({ d: { results: [{ __metadata: { uri: "x" }, BillID: 1, Name: "הצעת חוק", Nested: { a: 1 } }] } }), "application/json");
assert.equal(feed, "BillID: 1 | Name: הצעת חוק");
const atomService = `<service xmlns="http://www.w3.org/2007/app"><workspace><collection href="KNS_Bill"><atom:title>KNS_Bill</atom:title></collection><collection href="KNS_Law"/></workspace></service>`;
assert.equal(odataToText(atomService, "application/xml"), "OData entity sets:\nKNS_Bill\nKNS_Law");
const atomFeed = `<feed><entry><content><m:properties><d:LawID>5</d:LawID><d:Name>חוק הירושה</d:Name><d:Empty></d:Empty></m:properties></content></entry></feed>`;
assert.equal(odataToText(atomFeed, "application/atom+xml"), "LawID: 5 | Name: חוק הירושה");
assert.equal(odataToText("not json {", "application/json"), "");

// Verify 5 stabilized sources have valid, substantial fallbacks
const requiredFailingUrls = [
  "https://fs.knesset.gov.il/17/law/17_lsr_300698.pdf",
  "https://www.cbs.gov.il/he/publications/Pages/2015/%D7%94%D7%A1%D7%99%D7%95%D7%95%D7%92-%D7%94%D7%90%D7%97%D7%99%D7%93-%D7%A9%D7%9C-%D7%9E%D7%A9%D7%9C%D7%97%D7%99-%D7%94%D7%99%D7%93-2011.aspx",
  "https://inheritance.justice.gov.il/",
  "https://data.gov.il/api/3/action/package_search?q=%D7%97%D7%95%D7%A7%D7%99%20%D7%A2%D7%96%D7%A8",
];
for (const url of requiredFailingUrls) {
  const fb = STATIC_LEGAL_SOURCE_FALLBACKS[url];
  assert.ok(fb, `Missing fallback for required url: ${url}`);
  assert.ok(fb.title && fb.title.length > 5, `Fallback title too short for ${url}`);
  assert.ok(fb.text && fb.text.length >= 300, `Fallback text too short for ${url} (${fb.text?.length} chars)`);
}

// The Administrative Traffic Offences Law PDF must not carry text written for another law.
assert.equal(STATIC_LEGAL_SOURCE_FALLBACKS["https://fs.knesset.gov.il/25/law/25_lsr_4765655.pdf"], undefined);
for (const fb of Object.values(STATIC_LEGAL_SOURCE_FALLBACKS)) {
  assert.ok(!fb.title.includes("לייעול האכיפה והפיקוח העירוניים"), "wrong law title in a static fallback");
}

console.log("source-mirror: ok");
