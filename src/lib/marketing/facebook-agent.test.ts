import test from "node:test";
import assert from "node:assert/strict";
import {
  generateFacebookPost,
  facebookLiveStatus,
  publishFacebookPost,
  FB_GROUPS_ENABLED,
  MARKETING_SLOTS,
  MANDATORY_BADGE_TEXT,
  detectCurrentSlot,
  getIsraelTimeInfo,
  generatePostSvgCard,
  SLOT_TEMPLATES,
  type MarketingSlot,
} from "./facebook-agent.ts";

test("Facebook Marketing Agent: all slots generate valid content with no ASPHALT MATCH", () => {
  const slots: MarketingSlot[] = ["morning", "noon", "evening"];

  for (const slot of slots) {
    const post = generateFacebookPost(slot, new Date());

    assert.ok(post.postText.length > 50, `Post text for ${slot} must not be empty`);
    assert.ok(post.firstComment.length > 30, `First comment for ${slot} must not be empty`);
    assert.ok(post.svgImage.includes("<svg"), `SVG for ${slot} must be valid SVG`);

    // Mandatory badge check
    assert.ok(
      post.svgImage.includes(MANDATORY_BADGE_TEXT),
      `SVG for ${slot} must contain mandatory badge text`,
    );

    // No blanket price claim: a post names a price only for its own service.
    assert.ok(
      !/כל השירותים|כל שירותי האתר|נעולים ב-/.test(post.postText) && !post.firstComment.includes("תעריף הרצה מיוחד"),
      `Post text for ${slot} must not carry a blanket price claim`,
    );

    // STRICT BAN: no ASPHALT MATCH
    assert.equal(
      post.postText.includes("ASPHALT MATCH"),
      false,
      `Post text for ${slot} MUST NOT contain ASPHALT MATCH`,
    );
    assert.equal(
      post.firstComment.includes("ASPHALT MATCH"),
      false,
      `First comment for ${slot} MUST NOT contain ASPHALT MATCH`,
    );
  }
});

test("Facebook Marketing Agent: all templates pass strict rules", () => {
  const slots: MarketingSlot[] = ["morning", "noon", "evening"];

  for (const slot of slots) {
    const templates = SLOT_TEMPLATES[slot];
    assert.ok(templates.length >= 2, `${slot} must have at least 2 templates`);

    for (const t of templates) {
      assert.ok(t.title.length > 5);
      assert.ok(t.articleUrl.startsWith("https://al-haasfalt.com/"));
      assert.ok(t.hook.length > 10);
      assert.ok(t.insight.length > 10);
      assert.ok(t.ctaText.length > 10);
      assert.ok(t.firstCommentHook.length > 5);

      // Check for zero ASPHALT MATCH
      const allText = `${t.title} ${t.hook} ${t.insight} ${t.ctaText} ${t.firstCommentHook}`;
      assert.equal(allText.includes("ASPHALT MATCH"), false, `Template ${t.slug} must not mention ASPHALT MATCH`);
    }
  }
});

test("Facebook Marketing Agent: SVG generation supports all 5 styles", () => {
  const styles = ["desk", "card", "contract", "pov", "tool"] as const;

  for (const style of styles) {
    const svg = generatePostSvgCard(style, "בדיקת כותרת ארוכה בעברית", "סלוט בדיקה");
    assert.ok(svg.includes("<svg"), `Style ${style} must produce valid SVG`);
    assert.ok(svg.includes("width=\"1200\""), `Style ${style} width 1200`);
    assert.ok(svg.includes("height=\"630\""), `Style ${style} height 630`);
  }
});

test("Facebook Marketing Agent: Israel time info and slot detection", () => {
  const morningDate = new Date("2026-10-15T04:35:00Z"); // 07:35 IDT (UTC+3) or 06:35 IST
  const timeInfo = getIsraelTimeInfo(morningDate);
  assert.ok(timeInfo.year >= 2024);
  assert.ok(timeInfo.dateStr.match(/^\d{4}-\d{2}-\d{2}$/));
});

test("Facebook Marketing Agent: groups off means no group is assigned (page only)", async () => {
  const post = generateFacebookPost("noon", new Date());

  const result = await publishFacebookPost({}, post, { dryRun: true });
  assert.ok(result.ok);
  if (FB_GROUPS_ENABLED) {
    assert.ok(result.post.assignedGroup?.url.startsWith("https://www.facebook.com/groups/"));
  } else {
    assert.equal(result.post.assignedGroup, undefined);
  }
});


test("live posting needs token, page id and FB_LIVE_POSTING=on", () => {
  assert.equal(facebookLiveStatus({}).ok, false);
  assert.equal(facebookLiveStatus({ FB_PAGE_TOKEN: "t" }).ok, false, "no page id = no default page");
  assert.equal(facebookLiveStatus({ FB_PAGE_TOKEN: "t", FB_PAGE_ID: "1" }).ok, false, "switch off");
  assert.equal(facebookLiveStatus({ FB_PAGE_TOKEN: "t", FB_PAGE_ID: "1", FB_LIVE_POSTING: "on" }).ok, true);
});

test("with token and page but switch off, nothing is sent to Facebook", async () => {
  const calls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: any) => {
    calls.push(String(url));
    return new Response("{}", { status: 200 });
  }) as typeof fetch;
  try {
    const post = generateFacebookPost("morning", new Date("2026-10-15T05:00:00Z"));
    const result = await publishFacebookPost({ FB_PAGE_TOKEN: "t", FB_PAGE_ID: "1" }, post);
    assert.equal(result.simulated, true);
    assert.equal(calls.filter((u) => u.includes("graph.facebook.com")).length, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});

// --- One post a day + every real post has an image (16.10.2026) ---
import { runScheduledFacebookAgent, FB_DAILY_SLOT } from "./facebook-agent.ts";

/** Minimal D1 stand-in: only marketing_flags claims matter here. */
function fakeDb() {
  const flags = new Set<string>();
  return {
    flags,
    exec: async () => null,
    prepare(sql: string) {
      let args: any[] = [];
      const stmt = {
        bind: (...a: any[]) => ((args = a), stmt),
        run: async () => {
          if (/INSERT OR IGNORE INTO marketing_flags/.test(sql)) {
            if (flags.has(args[0])) return { meta: { changes: 0 } };
            flags.add(args[0]);
            return { meta: { changes: 1 } };
          }
          if (/DELETE FROM marketing_flags/.test(sql)) flags.delete(args[0]);
          return { meta: { changes: 0 } };
        },
        all: async () => ({ results: [] }),
        first: async () => null,
      };
      return stmt;
    },
  };
}

const poolItem = { kind: "field" as const, url: "https://al-haasfalt.com/blog/x/", title: "כותרת", text: "תקציר המאמר", art: "road" };
// Sunday 18.10.2026 13:00 Israel (UTC+3) = 10:00 UTC; 08:00 Israel = 05:00 UTC.
const sundayNoon = new Date("2026-10-18T10:00:00Z");
const sundayMorning = new Date("2026-10-18T05:00:00Z");

test("daily post: only the noon window posts", async () => {
  assert.equal(FB_DAILY_SLOT, "noon");
  const r: any = await runScheduledFacebookAgent({ DB: fakeDb() }, sundayMorning, async () => "https://al-haasfalt.com/i.png", async () => [poolItem]);
  assert.ok(r.skipped, "the morning window must not post");
});

test("daily post: a second run on the same day is skipped once one published", async () => {
  const db = fakeDb();
  const sent: any[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_u: any, init: any) => (sent.push(JSON.parse(init.body)), new Response("ok", { status: 200 }))) as any;
  try {
    const env = { DB: db, MAKE_WEBHOOK_URL: "https://hook.eu2.make.com/abc", FB_LIVE_POSTING: "on" };
    const first: any = await runScheduledFacebookAgent(env, sundayNoon, async () => "https://al-haasfalt.com/i.png", async () => [poolItem]);
    assert.equal(first.simulated, false);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].image_url, "https://al-haasfalt.com/i.png");
    const second: any = await runScheduledFacebookAgent(env, new Date(sundayNoon.getTime() + 60_000), async () => "https://al-haasfalt.com/i.png", async () => [poolItem]);
    assert.ok(second.skipped, "only one post a day");
    assert.equal(sent.length, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("no image = nothing published, and the day stays free for a retry", async () => {
  const db = fakeDb();
  const sent: any[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_u: any, init: any) => (sent.push(init.body), new Response("ok", { status: 200 }))) as any;
  try {
    const env = { DB: db, MAKE_WEBHOOK_URL: "https://hook.eu2.make.com/abc", FB_LIVE_POSTING: "on" };
    const r: any = await runScheduledFacebookAgent(env, sundayNoon, async () => null, async () => [poolItem]);
    assert.equal(r.simulated, true);
    assert.equal(r.ok, false);
    assert.equal(sent.length, 0, "nothing goes to Make without an image");
    assert.equal(db.flags.size, 0, "day claim released");
  } finally {
    globalThis.fetch = realFetch;
  }
});
