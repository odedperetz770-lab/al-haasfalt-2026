import assert from "node:assert/strict";
import { DEFAULT_SOURCE_STALE_DAYS, isLinkOnlySource, selectStaleSources, staleDaysFromEnv, staleSourcesEmail, type MirrorStatusRow } from "./stale-sources.ts";

const now = new Date("2026-11-12T08:00:00Z");
const row = (url: string, last_ok_at: string | null, extra: Partial<MirrorStatusRow> = {}): MirrorStatusRow => ({
  url, title: `T ${url}`, kind: "html", last_ok_at, fetched_at: last_ok_at, error: null, ...extra,
});

const rows = [
  row("https://a.example/fresh", "2026-11-10T00:00:00Z"),
  row("https://a.example/old", "2026-11-01T00:00:00Z", { error: "HTTP 500" }),
  row("https://a.example/never", null, { error: "timeout" }),
  row("https://www.gov.il/he/x", null),
  row("https://www.kolzchut.org.il/he/x", null),
  row("https://www.al-haasfalt.com/x", null, { kind: "local" }),
];
const stale = selectStaleSources(rows, now, 7, false);
assert.deepEqual(stale.map((r) => r.url), ["https://a.example/never", "https://a.example/old"]);
// Kol-Zchut counts only when its text is actually fetched.
assert.equal(selectStaleSources(rows, now, 7, true).length, 3);
// A wider window drops the 11-day-old row.
assert.deepEqual(selectStaleSources(rows, now, 14, false).map((r) => r.url), ["https://a.example/never"]);
assert.equal(isLinkOnlySource({ url: "https://gov.il/a", kind: "html" }), true);

// Nothing stale: no email.
assert.equal(staleSourcesEmail(selectStaleSources([rows[0]], now, 7, false), 7), null);
const mail = staleSourcesEmail(stale, 7)!;
assert.ok(mail.subject.includes("מקורות שלא התעדכנו 7 ימים"));
assert.ok(mail.html.includes("https://a.example/old") && mail.html.includes("HTTP 500") && mail.html.includes("אף פעם"));

assert.equal(staleDaysFromEnv(undefined), DEFAULT_SOURCE_STALE_DAYS);
assert.equal(staleDaysFromEnv("3"), 3);
assert.equal(staleDaysFromEnv("abc"), DEFAULT_SOURCE_STALE_DAYS);
assert.equal(staleDaysFromEnv("0"), DEFAULT_SOURCE_STALE_DAYS);

console.log("stale-sources: ok");
