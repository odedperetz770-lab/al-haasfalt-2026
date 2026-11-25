import assert from "node:assert/strict";
import { buildTikTokPack, pointsFrom, tiktokSlideHtml, isTtImageKey } from "./tiktok-pack.ts";
import type { PoolItem } from "./fb-pool.ts";

const item: PoolItem = {
  kind: "field",
  url: "https://al-haasfalt.com/blog/x/",
  title: "איך סוגרים עסקה בפגישה ראשונה",
  text: "פגישה ראשונה מכריעה יותר ממה שנדמה לנו. שואלים לפני שמציגים. מי שמקשיב סוגר מהר יותר, והמחיר עולה רק בסוף ב-5 ₪ בלבד.",
  art: "road",
};

const pack = buildTikTokPack(item);
assert.equal(pack.slides[0].kind, "hook");
assert.equal(pack.slides[0].text, item.title);
assert.equal(pack.slides.at(-1)?.kind, "cta");
assert.ok(pack.slides.filter((s) => s.kind === "point").length >= 2);
// Only the item's own sentences, and no prices.
assert.ok(!pack.slides.some((s) => /₪/.test(s.text)));
assert.match(pack.caption, /https:\/\/al-haasfalt\.com\/blog\/x\//);
assert.match(pack.caption, /#על_האספלט/);

assert.deepEqual(pointsFrom("קצר."), []);
assert.ok(pointsFrom("א".repeat(300) + ". " + "ב".repeat(40) + ".", 3, 130).every((p) => p.length <= 131));

const html = tiktokSlideHtml({ kind: "hook", text: "<b>x</b> כותרת" }, 0, 5, { hebrew: "data:a", latin: "data:b" });
assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
assert.match(html, /1\/5/);

assert.equal(isTtImageKey("2026-10-17-abcdef12"), true);
assert.equal(isTtImageKey("../x"), false);
console.log("tiktok-pack tests passed");

// Make path: guards identical to Facebook.
import { buildTikTokMakePayload, sendTikTokToMake, tiktokLiveStatus, tiktokWebhookUrl } from "./tiktok-pack.ts";
const HOOK = "https://hook.eu2.make.com/abc";
assert.equal(tiktokWebhookUrl({ TIKTOK_MAKE_WEBHOOK_URL: HOOK }), HOOK);
assert.equal(tiktokWebhookUrl({ TIKTOK_MAKE_WEBHOOK_URL: "https://evil.example.com/x" }), null);
assert.equal(tiktokLiveStatus({ TIKTOK_MAKE_WEBHOOK_URL: HOOK }).ok, false);
assert.equal(tiktokLiveStatus({ TIKTOK_MAKE_WEBHOOK_URL: HOOK, TIKTOK_LIVE_POSTING: "on" }).ok, true);
const stored = { caption: "כיתוב", title: "כותרת", url: "https://al-haasfalt.com/x/", images: ["https://al-haasfalt.com/a.png", "https://al-haasfalt.com/b.png"] };
const tp = buildTikTokMakePayload(stored, false);
assert.equal(tp.image_2, "https://al-haasfalt.com/b.png");
assert.throws(() => buildTikTokMakePayload({ ...stored, images: ["http://x/a.png"] }, false));
assert.throws(() => buildTikTokMakePayload({ ...stored, caption: "ASPHALT MATCH" }, false));
let calls = 0;
const fake = (async () => { calls++; return new Response("ok"); }) as unknown as typeof fetch;
assert.equal((await sendTikTokToMake({ TIKTOK_MAKE_WEBHOOK_URL: HOOK }, tp, fake)).ok, false);
assert.equal(calls, 0, "live send blocked while switch is off");
assert.equal((await sendTikTokToMake({ TIKTOK_MAKE_WEBHOOK_URL: HOOK }, { ...tp, test: true }, fake)).ok, true);
assert.equal(calls, 1);
console.log("tiktok make tests passed");
