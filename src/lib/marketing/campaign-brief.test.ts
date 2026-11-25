import assert from "node:assert/strict";
import { buildClaudeRequest, campaignKindForDay, checkCampaignText, demandBySlug, pickCampaignArticle, pickCampaignService, sameSecret, serviceSlug } from "./campaign-brief.ts";
import type { PoolItem } from "./fb-pool.ts";

const svc = (slug: string, title: string, text: string, root = false): PoolItem => ({
  kind: "service",
  url: root ? `https://al-haasfalt.com/${slug}/` : `https://al-haasfalt.com/services/${slug}/`,
  title,
  text,
});
const pool: PoolItem[] = [
  svc("cv-polish", "שדרוג קורות חיים", "קורות חיים שעוברים סינון ATS, ב-5 ₪ בלבד"),
  svc("database", "מאגר לקוחות", "7,072 נקודות מכירה לפי אזור וענף", true),
  { kind: "field", url: "https://al-haasfalt.com/blog/x/", title: "מאמר", text: "טקסט" },
];

assert.equal(serviceSlug("https://al-haasfalt.com/services/cv-polish/"), "cv-polish");
assert.equal(serviceSlug("https://al-haasfalt.com/database/"), "database");

// Demand picks the most asked-about service; articles are never picked.
assert.equal(demandBySlug(["[שירות] - מאגר לקוחות B2B", "מאגר"]).get("database"), 2);
assert.equal(pickCampaignService(pool, ["מאגר לקוחות", "מאגר"], 0)?.title, "מאגר לקוחות");
// No demand: rotation by day, still only services.
const titles = new Set([0, 1].map((d) => pickCampaignService(pool, [], d)?.title));
assert.deepEqual([...titles].sort(), ["מאגר לקוחות", "שדרוג קורות חיים"].sort());
assert.equal(pickCampaignService([pool[2]], [], 0), null, "no service in pool -> nothing to post");
// Facts carry no price.
assert.equal(pickCampaignService(pool, ["קורות חיים"], 0)?.facts.includes("₪"), false);

const db = { url: "https://al-haasfalt.com/database/", facts: "7,072 נקודות מכירה לפי אזור וענף" };
const good = `מיפוי שטח לוקח חודשים. במאגר יש 7,072 נקודות מכירה לפי אזור וענף, מוכן לסבב הראשון. ${db.url}`;
assert.deepEqual(checkCampaignText(good, db), []);
const has = (text: string, word: string) => checkCampaignText(text, db).some((p) => p.includes(word));
assert(has(`${good} התקשרו 050-1234567`, "phone"));
assert(has(`${good} wa.me/972501234567`, "WhatsApp"));
assert(has(`${good} כתבו ל-oded@example.com`, "email"));
assert(has(`ליווי משפטי מלא לסוכני שטח במחיר מצחיק, בדקו עכשיו את השירות. ${db.url}`, "משפטי"));
assert(has(`${good} רק ב-5 ₪`, "price"));
assert(has(`יש לנו 127 לקוחות בנהריה ובגליל המערבי, מוכנים לסבב מחר בבוקר. ${db.url}`, "127"), "invented numbers are rejected");
assert(has("מיפוי שטח לוקח חודשים, ואצלנו הכול מוכן ומסודר לפי אזור וענף.", "link"));

// The Claude request carries only the approved service text and link.
const dbService = pickCampaignService(pool, ["מאגר"], 0)!;
const req = buildClaudeRequest(dbService) as any;
assert.equal(req.model, "claude-sonnet-5-5");
assert.equal(req.fallbacks, "default");
assert.equal(req.output_config.format.schema.required[0], "post_text");
assert(req.messages[0].content.includes(dbService.url));
assert.equal("temperature" in req, false, "sampling params are rejected by the API");

// Alternating days: service, then a field-sales article (never ceramics), each article once per cycle.
assert.equal(campaignKindForDay(20384), "service");
assert.equal(campaignKindForDay(20385), "article");
const articlePool: PoolItem[] = [
  ...pool,
  { kind: "field", url: "https://al-haasfalt.com/blog/b/", title: "מאמר ב", text: "תקציר ב" },
  { kind: "ceramics", url: "https://al-haasfalt.com/blog/c/", title: "קרמיקה", text: "אריחים" },
];
const seen = new Set([1, 3, 5, 7].map((d) => pickCampaignArticle(articlePool, d)?.url));
assert.deepEqual([...seen].sort(), ["https://al-haasfalt.com/blog/b/", "https://al-haasfalt.com/blog/x/"]);
assert.equal(pickCampaignArticle(pool.slice(0, 2), 1), null, "no articles -> null (worker falls back to a service)");
const art = pickCampaignArticle(articlePool, 1)!;
assert(art.facts.startsWith(art.title), "article facts carry title + excerpt");
const artReq = buildClaudeRequest(art, "article") as any;
assert(artReq.system.includes("מאמר") && artReq.messages[0].content.includes(art.url));

assert.equal(sameSecret("abc123", "abc123"), true);
assert.equal(sameSecret("abc124", "abc123"), false);
assert.equal(sameSecret("", ""), false, "an unset secret never matches");

console.log("campaign-brief ok");

// Numbers in the article link are not claims (23.10.2026: the first article post was blocked by its own URL).
{
  const url = "https://al-haasfalt.com/blog/2024-11-15-blog-post_14/";
  const problems = checkCampaignText(`יום אחרי יום בשטח.
המדריך המלא כאן:
${url}`, { url, facts: "אומנות המכירות בשטח" });
  assert.ok(!problems.some((p) => p.startsWith("number not in")), problems.join("; "));
}

