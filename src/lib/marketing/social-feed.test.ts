import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LECTURE_SOCIAL_ITEMS,
  consumeDailyLinkedInPost,
  consumeSocialPost,
  getIsraelDateStr,
  sanitizeSocialText,
  selectNextSocialItem,
  type SocialPool,
} from "./social-feed.ts";

function makeFakeSocialDb() {
  const history: Array<{ id: number; channel: string; kind: string; item_id: string; url: string; created_at: string }> = [];
  const daily = new Map<string, string>();
  let nextId = 1;

  const db = {
    prepare(sql: string) {
      const normalized = sql.replace(/\s+/g, " ").trim();
      let bindings: any[] = [];
      return {
        bind(...args: any[]) {
          bindings = args;
          return this;
        },
        async run() {
          if (normalized.startsWith("INSERT INTO social_feed_history")) {
            history.push({
              id: nextId++,
              channel: String(bindings[0]),
              kind: String(bindings[1]),
              item_id: String(bindings[2]),
              url: String(bindings[3]),
              created_at: String(bindings[4]),
            });
          } else if (normalized.startsWith("INSERT OR REPLACE INTO social_daily_pick")) {
            daily.set(String(bindings[0]), String(bindings[1]));
          }
          return { success: true, meta: { changes: 1 } };
        },
        async all() {
          if (normalized.includes("FROM social_feed_history")) {
            const [channel, kind, limit] = bindings;
            const filtered = history
              .filter((r) => r.channel === String(channel) && r.kind === String(kind))
              .sort((a, b) => b.id - a.id)
              .slice(0, Number(limit || 50))
              .map((r) => ({ item_id: r.item_id }));
            return { results: filtered };
          }
          return { results: [] };
        },
        async first() {
          if (normalized.includes("FROM social_daily_pick")) {
            const val = daily.get(String(bindings[0]));
            return val ? { payload_json: val } : null;
          }
          return null;
        },
      };
    },
  } as unknown as D1Database;

  return { db, history, daily };
}

const SAMPLE_POOL: SocialPool = {
  lectures: [...LECTURE_SOCIAL_ITEMS],
  services: [
    {
      kind: "service",
      id: "cv-polish",
      title: "שדרוג קורות חיים",
      text: "תיאור שירות 1",
      postText: "שדרוג קורות חיים https://al-haasfalt.com/services/cv-polish/",
      instagramText: "שדרוג קורות חיים",
      linkedinText: "שדרוג קורות חיים https://al-haasfalt.com/services/cv-polish/",
      imageUrl: "https://al-haasfalt.com/og/cv-polish.jpg",
      url: "https://al-haasfalt.com/services/cv-polish/",
    },
    {
      kind: "service",
      id: "driver-shield",
      title: "מגן נהג",
      text: "תיאור שירות 2",
      postText: "מגן נהג https://al-haasfalt.com/services/driver-shield/",
      instagramText: "מגן נהג",
      linkedinText: "מגן נהג https://al-haasfalt.com/services/driver-shield/",
      imageUrl: "https://al-haasfalt.com/og/driver-shield.jpg",
      url: "https://al-haasfalt.com/services/driver-shield/",
    },
  ],
  articles: [
    {
      kind: "article",
      id: "post-a",
      pillar: "field",
      title: "מאמר שטח א",
      text: "תקציר א",
      postText: "מאמר שטח א https://al-haasfalt.com/blog/post-a/",
      instagramText: "מאמר שטח א",
      linkedinText: "מאמר שטח א https://al-haasfalt.com/blog/post-a/",
      imageUrl: "https://al-haasfalt.com/images/blog/a.jpg",
      url: "https://al-haasfalt.com/blog/post-a/",
    },
    {
      kind: "article",
      id: "post-b",
      pillar: "field",
      title: "מאמר שטח ב",
      text: "תקציר ב",
      postText: "מאמר שטח ב https://al-haasfalt.com/blog/post-b/",
      instagramText: "מאמר שטח ב",
      linkedinText: "מאמר שטח ב https://al-haasfalt.com/blog/post-b/",
      imageUrl: "https://al-haasfalt.com/images/blog/b.jpg",
      url: "https://al-haasfalt.com/blog/post-b/",
    },
  ],
};

describe("social-feed", () => {
  it("contains all 9 clean lecture visuals with zero duration mentions", () => {
    assert.equal(LECTURE_SOCIAL_ITEMS.length, 9);
    for (const item of LECTURE_SOCIAL_ITEMS) {
      assert.ok(item.imageUrl.endsWith(".jpg"));
      assert.ok(!/90 דקות|70 דקות|דקות/.test(item.text));
      assert.ok(!/משפטי|ASPHALT MATCH/.test(item.text));
      assert.ok(item.text.includes("https://al-haasfalt.com/services/lectures/"));
    }
  });

  it("sanitizes restricted terms and prices", () => {
    const clean = sanitizeSocialText("דיון משפטי על 5 ₪ ועל ASPHALT MATCH ב-050-1234567");
    assert.ok(!/משפטי|₪|ASPHALT MATCH|050-1234567/.test(clean));
  });

  it("cycles lectures sequentially without skipping", async () => {
    const { db } = makeFakeSocialDb();
    const pickedIds: string[] = [];
    for (let i = 0; i < 10; i++) {
      const res = await consumeSocialPost({ db, pool: SAMPLE_POOL, kind: "lecture", isShabbat: false });
      assert.equal(res.post, true);
      pickedIds.push(res.id!);
    }
    assert.deepEqual(pickedIds.slice(0, 9), LECTURE_SOCIAL_ITEMS.map((l) => l.id));
    assert.equal(pickedIds[9], LECTURE_SOCIAL_ITEMS[0].id);
  });

  it("avoids repeating services or articles until full cycle and skips Shabbat", async () => {
    const { db } = makeFakeSocialDb();
    const s1 = await consumeSocialPost({ db, pool: SAMPLE_POOL, kind: "service", isShabbat: false, rand: () => 0 });
    const s2 = await consumeSocialPost({ db, pool: SAMPLE_POOL, kind: "service", isShabbat: false, rand: () => 0 });
    assert.notEqual(s1.id, s2.id);

    const shabbat = await consumeSocialPost({ db, pool: SAMPLE_POOL, kind: "service", isShabbat: true });
    assert.equal(shabbat.post, false);
    assert.equal(shabbat.reason, "Shabbat in Israel");
  });

  it("keeps LinkedIn idempotent per Israel day unless next=1 and never repeats immediately", async () => {
    const { db } = makeFakeSocialDb();
    const day1 = new Date("2026-12-17T08:00:00Z");
    const day2 = new Date("2026-12-18T08:00:00Z");
    assert.equal(getIsraelDateStr(day1), "2026-12-17");

    const p1a = await consumeDailyLinkedInPost({ db, pool: SAMPLE_POOL, isShabbat: false, now: day1, rand: () => 0 });
    const p1b = await consumeDailyLinkedInPost({ db, pool: SAMPLE_POOL, isShabbat: false, now: day1, rand: () => 0.99 });
    assert.equal(p1a.url, p1b.url);

    const p2 = await consumeDailyLinkedInPost({ db, pool: SAMPLE_POOL, isShabbat: false, now: day2, rand: () => 0 });
    assert.notEqual(p1a.url, p2.url);

    const pNext = await consumeDailyLinkedInPost({ db, pool: SAMPLE_POOL, isShabbat: false, now: day2, next: true, rand: () => 0 });
    assert.notEqual(p2.url, pNext.url);
  });

  it("selectNextSocialItem never returns null on non-empty input", () => {
    const res = selectNextSocialItem(SAMPLE_POOL.articles, ["post-a", "post-b"], { rand: () => 0 });
    assert.equal(res?.id, "post-b");
  });
});
