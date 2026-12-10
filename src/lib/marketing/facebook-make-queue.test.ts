import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  FACEBOOK_QUEUE_SLOTS,
  buildFacebookPayloadForSlot,
  consumeNextFacebookPost,
  isAuthorizedFacebookNextKey,
  toInstagramCaption,
} from "./facebook-make-queue";

function createFakeD1() {
  const slots = new Map<number, Record<string, unknown>>();
  let state = { next_slot: 1, cycle_number: 0, total_dispatched: 0 };

  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      return {
        bind(...values: unknown[]) {
          args = values;
          return this;
        },
        async run() {
          if (sql.includes("INSERT OR REPLACE INTO facebook_make_queue_slots")) {
            slots.set(Number(args[0]), { slot_index: args[0], service_key: args[1] });
          } else if (sql.includes("UPDATE facebook_make_queue_state")) {
            state = {
              next_slot: Number(args[0]),
              cycle_number: Number(args[1]),
              total_dispatched: state.total_dispatched + 1,
            };
          }
          return { success: true };
        },
        async first<T>() {
          if (sql.includes("SELECT COUNT(*) AS cnt FROM facebook_make_queue_slots")) {
            return { cnt: slots.size } as T;
          }
          if (sql.includes("SELECT next_slot, cycle_number, total_dispatched FROM facebook_make_queue_state")) {
            return { ...state } as T;
          }
          return null;
        },
      };
    },
  } as unknown as D1Database;

  return { db, getState: () => state, getSlotCount: () => slots.size };
}

describe("facebook-make-queue", () => {
  it("defines 14 weighted slots with 3x weight on flagship services and no consecutive repeats", () => {
    assert.equal(FACEBOOK_QUEUE_SLOTS.length, 14);
    const counts = new Map<string, number>();
    for (let i = 0; i < FACEBOOK_QUEUE_SLOTS.length; i++) {
      const s = FACEBOOK_QUEUE_SLOTS[i];
      assert.equal(s.slot, i + 1);
      counts.set(s.service_key, (counts.get(s.service_key) || 0) + 1);
      const next = FACEBOOK_QUEUE_SLOTS[(i + 1) % FACEBOOK_QUEUE_SLOTS.length];
      assert.notEqual(s.service_key, next.service_key, `slot ${s.slot} repeats back-to-back`);
    }
    assert.equal(counts.get("cv"), 3);
    assert.equal(counts.get("field-sales-lecture"), 3);
    assert.equal(counts.get("small-claims"), 3);
    assert.equal(counts.get("b2b-database"), 1);
    assert.equal(counts.get("driver-shield"), 1);
    assert.equal(counts.get("contract-check"), 1);
    assert.equal(counts.get("go-ready"), 1);
    assert.equal(counts.get("right-timing"), 1);
  });

  it("keeps URLs out of post_text, puts target URL in comment_text, and references real public images", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    for (const s of FACEBOOK_QUEUE_SLOTS) {
      assert.ok(s.image_url.startsWith("https://al-haasfalt.com/images/services/"));
      const rel = s.image_url.replace("https://al-haasfalt.com/", "");
      assert.ok(fs.existsSync(path.join(publicDir, rel)), `missing image ${rel}`);
      assert.equal(s.post_variants.length, 3);
      assert.equal(s.comment_variants.length, 3);
      for (const post of s.post_variants) {
        assert.doesNotMatch(post, /https?:\/\//i, `slot ${s.slot} post_text must not contain URL`);
        assert.match(post, /#/, `slot ${s.slot} post_text should include hashtags`);
        const ig = toInstagramCaption(post);
        assert.ok(ig.includes("בביו"), `slot ${s.slot} instagram_caption should point to bio`);
        assert.doesNotMatch(ig, /בתגובה הראשונה/, `slot ${s.slot} instagram_caption should not mention first comment`);
      }
      for (const comment of s.comment_variants) {
        assert.ok(comment.includes(s.target_url), `slot ${s.slot} comment_text must include ${s.target_url}`);
      }
    }
  });

  it("rotates variants across weekly cycles and advances D1 state cleanly", async () => {
    const fake = createFakeD1();
    const firstCycleSlot1 = await consumeNextFacebookPost(fake.db);
    assert.equal(firstCycleSlot1.slot, 1);
    assert.equal(fake.getSlotCount(), 14);
    assert.equal(fake.getState().next_slot, 2);
    assert.equal(fake.getState().cycle_number, 0);

    // Dry run does not advance state
    const preview = await consumeNextFacebookPost(fake.db, { dryRun: true });
    assert.equal(preview.slot, 2);
    assert.equal(fake.getState().next_slot, 2);

    // Consume remaining 13 slots to complete week 1
    for (let i = 2; i <= 14; i++) {
      const item = await consumeNextFacebookPost(fake.db);
      assert.equal(item.slot, i);
    }
    assert.equal(fake.getState().next_slot, 1);
    assert.equal(fake.getState().cycle_number, 1);

    // Week 2 slot 1 uses variant index 1 (different text than week 1)
    const secondCycleSlot1 = await consumeNextFacebookPost(fake.db);
    assert.equal(secondCycleSlot1.slot, 1);
    assert.notEqual(secondCycleSlot1.post_text, firstCycleSlot1.post_text);
    assert.equal(secondCycleSlot1.post_text, buildFacebookPayloadForSlot(1, 1).post_text);
  });

  it("enforces secret key auth with 503 when unset and 401 when wrong", () => {
    assert.deepEqual(isAuthorizedFacebookNextKey("abc", undefined, undefined), {
      ok: false,
      status: 503,
      error: "SOCIAL_NEXT_SECRET / FACEBOOK_NEXT_SECRET is not configured in Cloudflare Environment Variables.",
    });
    assert.equal(isAuthorizedFacebookNextKey("wrong", "super-secret").ok, false);
    assert.equal(isAuthorizedFacebookNextKey("", "super-secret").ok, false);
    assert.equal(isAuthorizedFacebookNextKey("super-secret", "super-secret").ok, true);
    assert.equal(isAuthorizedFacebookNextKey("fallback-secret", undefined, "fallback-secret").ok, true);
  });
});
