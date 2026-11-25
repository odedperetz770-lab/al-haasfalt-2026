import assert from "node:assert/strict";
import { SHARE_CARDS } from "../../data/share-cards.ts";
import { FB_SERVICE_SLUGS } from "./fb-pool.ts";
import { SOCIAL_SERVICES, buildCaption, buildDraftQueue } from "./social-queue.ts";

// Every planned service has an approved share card to post from.
for (const s of SOCIAL_SERVICES) assert.ok(SHARE_CARDS[s.path], `share card for ${s.path}`);

const q = buildDraftQueue("2026-11-06", 4);
assert.equal(q.length, 20, "5 slots a week for 4 weeks");
assert.equal(q[0].date, "2026-11-08", "starts on the next Sunday");
for (const i of q) {
  const day = new Date(`${i.date}T00:00:00Z`).getUTCDay();
  assert.ok(day <= 4, `no Friday/Saturday post (${i.date})`);
  assert.equal(i.status, "draft");
  assert.ok(i.caption.includes(i.url), "caption carries the link");
  assert.doesNotMatch(i.caption, /₪|ש"ח|wa\.me|@[\w-]+\./, "no price, WhatsApp or email");
  assert.equal(i.approval, FB_SERVICE_SLUGS.has(i.service) ? "ok" : "needs-oded");
  if (i.platform === "tiktok") assert.equal(i.image, null);
  else assert.match(String(i.image), /^https:\/\/al-haasfalt\.com\/og\/[a-z0-9-]+\.jpg$/);
}

// Prices in the share text never reach a caption.
const docs = buildCaption({ path: "/documents/letters", audience: "employers" }, "instagram").caption;
assert.doesNotMatch(docs, /5\s*₪/);

// The text check stops a caption that breaks a rule (GoReady's share text says "משפטי").
const goready = q.find((i) => i.service === "goready");
assert.ok(goready && goready.problems.some((p) => p.includes("משפטי")), "GoReady caption is flagged until its wording changes");

console.log("social-queue: ok");

// Official page round: every service once, image + link + "אתר בהרצה", Sunday to Thursday.
import { OFFICIAL_ROUND, TRIAL_LABEL, buildOfficialRound } from "./social-queue.ts";
const round = buildOfficialRound("2026-11-08");
assert.equal(round.length, OFFICIAL_ROUND.length);
assert.equal(new Set(round.map((p) => p.slug)).size, round.length, "one post per service");
assert.equal(new Set(round.map((p) => p.date)).size, round.length, "one post a day");
for (const p of round) {
  assert.ok(new Date(`${p.date}T00:00:00Z`).getUTCDay() <= 4, `no Friday/Saturday (${p.date})`);
  assert.deepEqual(p.problems, [], `${p.slug} passes the text check`);
  assert.ok(p.message.includes(p.url) && p.message.endsWith(TRIAL_LABEL));
  assert.doesNotMatch(p.message, /₪|משפטי|match/i);
}
assert.ok(round.every((p) => !/match|contract-construction|interview/.test(p.slug)));
console.log("official round: ok");
assert.ok(round.every((p) => !/[—–-]:\n/.test(p.message)), "no dangling dash before the colon");

// TikTok carousels: 3 slides each, no contact details, link on the last slide, no lectures.
import { buildTikTokRound } from "./social-queue.ts";
const tt = buildTikTokRound("2026-11-08");
assert.equal(tt.length, round.length - 1, "every service with a catalog price, lectures left out");
for (const c of tt) {
  assert.equal(c.slides.length, 3);
  assert.deepEqual(c.problems, [], `${c.slug} slides pass the rules`);
  assert.ok(c.url.includes(c.slides[2].body), "last slide carries the link");
  assert.equal(c.image_urls.length, 3);
  assert.ok(c.caption.includes(c.url) && c.caption.includes("אתר בהרצה"));
}
console.log("tiktok carousels: ok");
assert.ok(tt.every((c) => c.slides.every((s) => !/[·:—–-]$/.test(s.sub) && !/[·:—–-]$/.test(s.title))), "no dangling separator");
