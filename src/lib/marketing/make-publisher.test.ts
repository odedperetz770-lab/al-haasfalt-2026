import assert from "node:assert/strict";
import { buildMakePayload, makeLiveStatus, makeWebhookUrl, sendToMake, isFbImageKey } from "./make-publisher.ts";

const HOOK = "https://hook.eu1.make.com/abc123";
const post = { postText: "פוסט בדיקה", articleUrl: "https://al-haasfalt.com/blog/x/", slot: "morning" as const };

assert.equal(makeWebhookUrl({ MAKE_WEBHOOK_URL: HOOK }), HOOK);
assert.equal(makeWebhookUrl({ MAKE_WEBHOOK_URL: "https://evil.example.com/x" }), null, "only make.com hosts");
assert.equal(makeLiveStatus({ MAKE_WEBHOOK_URL: HOOK }).ok, false, "switch off by default");
assert.equal(makeLiveStatus({ MAKE_WEBHOOK_URL: HOOK, FB_LIVE_POSTING: "on" }).ok, true);

const p = buildMakePayload(post, "https://al-haasfalt.com/api/marketing/fb-image/abcdefgh.png", true);
assert.deepEqual(Object.keys(p).sort(), ["image_url", "link", "message", "slot", "test"], "exact payload shape for Make");
assert.equal(p.test, true);
assert.throws(() => buildMakePayload({ ...post, postText: "הצטרפו ל-ASPHALT MATCH" }, null, true), /banned/);
assert.throws(() => buildMakePayload(post, "http://insecure/x.png", true), /https/);

const calls: Array<{ url: string; body: string }> = [];
const fakeFetch = (async (url: string, init: RequestInit) => {
  calls.push({ url, body: String(init.body) });
  return new Response("Accepted", { status: 200 });
}) as unknown as typeof fetch;

// Live payload with the switch off: nothing is sent.
const blocked = await sendToMake({ MAKE_WEBHOOK_URL: HOOK }, { ...p, test: false }, fakeFetch);
assert.equal(blocked.ok, false);
assert.equal(calls.length, 0);
// Test payload goes through even with the switch off (Make only records it).
const sent = await sendToMake({ MAKE_WEBHOOK_URL: HOOK }, p, fakeFetch);
assert.equal(sent.ok, true);
assert.equal(calls.length, 1);
assert.equal(JSON.parse(calls[0].body).test, true);

assert.ok(isFbImageKey("2026-10-16-morning"));
assert.ok(!isFbImageKey("../etc/passwd"));
console.log("make-publisher ok");
