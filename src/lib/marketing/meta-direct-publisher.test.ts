import {
  checkPostingWindowIsrael,
  isJpegImageUrl,
  META_CONTENT_POOL,
  pickNextMetaItem,
  runMetaDirectPublish,
  validateMetaCaption,
} from "./meta-direct-publisher.ts";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

// 1. Every pool item passes anti-spam validation and uses a valid JPEG image for FB + IG
assert(META_CONTENT_POOL.some((i) => i.kind === "sales_blog"), "pool includes field-sales blog");
assert(META_CONTENT_POOL.some((i) => i.kind === "ceramics_blog"), "pool includes ceramics blog");
assert(META_CONTENT_POOL.some((i) => i.kind === "service"), "pool includes flagship services");
for (const item of META_CONTENT_POOL) {
  const v = validateMetaCaption(item);
  assert(v.ok, `pool item ${item.slug} failed validation: ${v.errors.join(", ")}`);
  assert(isJpegImageUrl(item.imageUrl), `pool item ${item.slug} must use JPEG for Instagram API`);
}

// 2. Engagement-bait captions are rejected
const bad = validateMetaCaption({
  ...META_CONTENT_POOL[0],
  caption: "תייגו 5 חברים ושתפו וזכו במתנה!",
});
assert(!bad.ok, "engagement bait must be rejected");

// 3. Shabbat & Friday guard
const saturdayNoon = new Date("2026-12-26T10:00:00Z"); // Saturday 12:00 Israel
assert(!checkPostingWindowIsrael(saturdayNoon).allowed, "Saturday must be blocked");
const fridayNoon = new Date("2026-12-25T10:00:00Z"); // Friday 12:00 Israel
assert(!checkPostingWindowIsrael(fridayNoon).allowed, "Friday must be blocked");
const sundayNoon = new Date("2026-12-27T10:00:00Z"); // Sunday 12:00 Israel
assert(checkPostingWindowIsrael(sundayNoon).allowed, "Sunday noon Israel must be allowed");
const sundayNight = new Date("2026-12-27T21:00:00Z"); // Sunday 23:00 Israel
assert(!checkPostingWindowIsrael(sundayNight).allowed, "Night hours must be blocked");

// 4. 30-day no-repeat rotation
const now = new Date("2026-12-27T10:00:00Z");
const firstSlug = META_CONTENT_POOL[0].slug;
const second = pickNextMetaItem({ [firstSlug]: "2026-12-20T10:00:00Z" }, now);
assert(second && second.slug !== firstSlug, "recently posted item must be skipped within 30d");

// 5. Default DRY RUN lock makes zero external network calls
let fetchCalled = false;
const dryRes = await runMetaDirectPublish(
  { META_DIRECT_LIVE: "off", FB_PAGE_ID: "123", FB_PAGE_ACCESS_TOKEN: "tok" },
  {
    now: sundayNoon,
    fetchImpl: (async () => {
      fetchCalled = true;
      return new Response("{}");
    }) as typeof fetch,
  },
);
assert(dryRes.ok && dryRes.mode === "dry_run", `expected dry_run, got ${JSON.stringify(dryRes)}`);
assert(!fetchCalled, "DRY RUN must never call fetch");

// 6. Live mode calls official Facebook Page /photos + Instagram /media -> /media_publish
const calls: string[] = [];
const liveRes = await runMetaDirectPublish(
  { META_DIRECT_LIVE: "on", FB_PAGE_ID: "999", FB_PAGE_ACCESS_TOKEN: "tok", IG_USER_ID: "888" },
  {
    now: sundayNoon,
    fetchImpl: (async (url: string | URL | Request) => {
      const u = String(url);
      calls.push(u);
      return new Response(JSON.stringify({ id: "meta_ok_123" }), { status: 200 });
    }) as typeof fetch,
  },
);
assert(liveRes.ok && liveRes.mode === "live", `expected live ok, got ${JSON.stringify(liveRes)}`);
assert(liveRes.facebook?.id === "meta_ok_123", "facebook id captured");
assert(liveRes.instagram?.id === "meta_ok_123", "instagram id captured");
assert(calls.length === 3, `expected 3 official Graph API calls (FB + IG create + IG publish), got ${calls.length}`);
assert(calls[0].includes("/999/photos") && calls[1].includes("/888/media") && calls[2].includes("/888/media_publish"), "exact official Graph endpoints");

console.log("meta-direct-publisher tests passed");
