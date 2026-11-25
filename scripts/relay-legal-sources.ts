/**
 * GitHub relay for legal sources the Worker cannot load (Wikimedia and the
 * Knesset refuse Cloudflare's network). Asks the site which sources failed,
 * fetches each one from this runner with the site's own extraction code
 * (fetchSourceText), and posts the text back to /api/admin/sources/relay.
 *
 * Run: node --experimental-strip-types --import <test-resolve-hook> scripts/relay-legal-sources.ts
 * Env: ADMIN_SECRET (required), SITE_URL (default https://al-haasfalt.com)
 */
import { fetchSourceText } from "../src/lib/knowledge-bases/source-mirror.ts";

const SITE = (process.env.SITE_URL || "https://al-haasfalt.com").replace(/\/$/, "");
const SECRET = process.env.ADMIN_SECRET || "";
if (!SECRET) {
  console.error("ADMIN_SECRET is required");
  process.exit(1);
}
const headers = { "X-Admin-Secret": SECRET, "Content-Type": "application/json" };

const listRes = await fetch(`${SITE}/api/admin/sources/failing`, { headers });
if (!listRes.ok) {
  console.error("failing list:", listRes.status, await listRes.text());
  process.exit(1);
}
const { sources } = (await listRes.json()) as { sources: Array<{ url: string; kind: string }> };
console.log(`failing sources on the site: ${sources.length}`);

const items: Array<{ url: string; text: string; status: number | null }> = [];
let lastHost = "";
for (const src of sources) {
  const host = new URL(src.url).hostname;
  if (host === lastHost) await new Promise((r) => setTimeout(r, 1500));
  lastHost = host;
  const res = await fetchSourceText(src as Parameters<typeof fetchSourceText>[0]);
  console.log(res.ok ? "fetched" : "still failing", res.status ?? "-", res.text.length, decodeURIComponent(src.url).slice(0, 120), res.error ?? "");
  if (res.ok) items.push({ url: src.url, text: res.text, status: res.status });
}

let stored = 0;
for (let i = 0; i < items.length; i += 10) {
  const post = await fetch(`${SITE}/api/admin/sources/relay`, { method: "POST", headers, body: JSON.stringify({ items: items.slice(i, i + 10) }) });
  const body = (await post.json().catch(() => ({}))) as { stored?: number; rejected?: unknown[] };
  if (!post.ok) {
    console.error("relay post failed:", post.status, body);
    process.exit(1);
  }
  stored += body.stored ?? 0;
  if (body.rejected?.length) console.log("rejected:", JSON.stringify(body.rejected));
}
console.log(`relayed ${items.length}, stored ${stored}, still failing ${sources.length - items.length}`);
