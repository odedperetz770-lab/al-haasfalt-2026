/**
 * Notify Bing / IndexNow of URL updates. This is a ping, not a ranking guarantee.
 * Google URL Inspection → Request indexing is owner-side in Search Console (no public API for these pages).
 *
 * Usage: node scripts/indexnow-ping.mjs
 */
const host = "al-haasfalt.com";
const key = "ab05f1ce6052112f245383b2ca805625";
const keyLocation = `https://${host}/${key}.txt`;
const urlList = [
  "https://al-haasfalt.com/",
  "https://al-haasfalt.com/services/match/",
  "https://al-haasfalt.com/database/",
  "https://al-haasfalt.com/services/before-you-sign/",
  "https://al-haasfalt.com/services/match-candidate/",
  "https://al-haasfalt.com/services/match-employer/",
  "https://al-haasfalt.com/goready/",
  "https://al-haasfalt.com/blog/",
  "https://al-haasfalt.com/services/",
  "https://al-haasfalt.com/about/",
  "https://al-haasfalt.com/sitemap",
];

const body = JSON.stringify({ host, key, keyLocation, urlList });
const endpoints = [
  "https://api.indexnow.org/indexnow",
  "https://www.bing.com/indexnow",
];

for (const endpoint of endpoints) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body,
  });
  const text = await res.text();
  console.log(endpoint, res.status, text.slice(0, 200));
}
