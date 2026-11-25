import assert from "node:assert/strict";
import { extraMaterialBlock, htmlToText, isUnsafeHost, parseLinks, readLink, GOREADY_MAX_LINKS } from "./goready-links.ts";

assert.deepEqual(parseLinks("https://a.example.com/x  https://a.example.com/x, ftp://x.com javascript:alert(1)"), ["https://a.example.com/x"]);
assert.equal(parseLinks(Array.from({ length: 9 }, (_, i) => `https://s${i}.example.com`)).length, GOREADY_MAX_LINKS);
assert.deepEqual(parseLinks("https://user:pw@example.com/"), []);
assert.deepEqual(parseLinks(""), []);

for (const h of ["localhost", "127.0.0.1", "10.0.0.5", "intranet", "printer.local", "[::1]", "svc.internal"]) assert.equal(isUnsafeHost(h), true, h);
for (const h of ["example.com", "www.court.gov.il"]) assert.equal(isUnsafeHost(h), false, h);

assert.equal(htmlToText("<html><head><title>x</title></head><body><script>bad()</script><p>שלום&nbsp;עולם</p><p>שורה שנייה</p></body></html>"), "שלום עולם\nשורה שנייה");

const page = (body: string, type = "text/html; charset=utf-8", status = 200) =>
  (async () => new Response(body, { status, headers: { "content-type": type } })) as unknown as typeof fetch;
const long = "<p>" + "טקסט ארוך של כתבה ציבורית. ".repeat(10) + "</p>";

const ok = await readLink("https://news.example.com/a", page(long));
assert.equal(ok.status, "read");
assert.ok((ok.text ?? "").includes("כתבה ציבורית"));

assert.equal((await readLink("https://www.youtube.com/watch?v=1", page(long))).status, "manual");
assert.equal((await readLink("https://drive.google.com/file/d/1", page(long))).status, "manual");
assert.equal((await readLink("http://127.0.0.1/admin", page(long))).status, "manual");
assert.equal((await readLink("https://news.example.com/a", page(long, "application/pdf"))).status, "manual");
assert.equal((await readLink("https://news.example.com/a", page(long, "text/html", 404))).status, "manual");
assert.equal((await readLink("https://news.example.com/a", page("<p>קצר</p>"))).status, "manual");
const boom = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
assert.equal((await readLink("https://news.example.com/a", boom)).status, "manual");

const block = extraMaterialBlock("אמרתי לו בטלפון", [ok, { url: "https://x.example.com", status: "manual", reason: "וידאו" }]);
assert.ok(block.includes("[תמלול שהלקוח הדביק]"));
assert.ok(block.includes("[תוכן מהקישור https://news.example.com/a]"));
assert.ok(!block.includes("x.example.com"), "manual links add nothing to the analysis text");
console.log("goready-links tests passed");
