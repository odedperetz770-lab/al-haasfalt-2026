import assert from "node:assert/strict";
import { FB_SERVICE_SLUGS, LAUNCH_LABEL, buildPoolPostText, stripPrices, labeledImagePage, pickPoolItem, validPoolItems, type PoolItem } from "./fb-pool.ts";
import { generatePoolPost } from "./facebook-agent.ts";
import { articleCardHtml, pickArticleArt } from "./article-card.ts";

const item = (kind: PoolItem["kind"], n: number): PoolItem => ({
  kind,
  url: `https://al-haasfalt.com/${kind}/${n}/`,
  title: `כותרת ${kind} ${n}`,
  text: `תקציר ${n}`,
  image: kind === "service" ? `https://al-haasfalt.com/img/${kind}-${n}.jpg` : undefined,
  art: kind === "service" ? undefined : "road",
});
const pool = [item("field", 1), item("field", 2), item("ceramics", 1), item("service", 1), item("service", 2)];

// Never the same kind twice in a row while another kind exists.
for (let i = 0; i < 50; i++) {
  const picked = pickPoolItem(pool, new Set(), "field", Math.random)!;
  assert.notEqual(picked.kind, "field");
}

// All three kinds come up over many draws.
const kinds = new Set(Array.from({ length: 200 }, () => pickPoolItem(pool, new Set(), null)!.kind));
assert.deepEqual([...kinds].sort(), ["ceramics", "field", "service"]);

// Recently posted items are skipped while others are left; once all were used, any item is fine.
const firstOnly = () => 0; // always the first choice
assert.equal(pickPoolItem(pool, new Set([pool[0].url]), "service", firstOnly)!.url, pool[1].url);
assert.equal(pickPoolItem([pool[2]], new Set([pool[2].url]), null, firstOnly)!.url, pool[2].url);
assert.equal(pickPoolItem([], new Set(), null), null);

// Post text: direct link, the small launch line, no MATCH, no "בהרצה".
const text = buildPoolPostText(pool[0]);
assert.ok(text.includes(pool[0].url));
assert.ok(text.includes(LAUNCH_LABEL));
assert.ok(!/MATCH|בהרצה/.test(text));
assert.ok(buildPoolPostText(pool[3]).includes("לשירות:"));

// The service image page shows the service card and the label.
const page = labeledImagePage(pool[3].image!);
assert.ok(page.includes(pool[3].image!) && page.includes(LAUNCH_LABEL));

// Article cards: title, topic illustration, label, and no photo.
assert.equal(pickArticleArt("ceramics", "כל כותרת"), "tiles");
assert.equal(pickArticleArt("field", "איך לעבור ראיון עבודה"), "interview");
assert.equal(pickArticleArt("field", "בוקר על הכביש"), "road");
const card = articleCardHtml("כותרת <מאמר>", "field", "road");
assert.ok(card.includes("כותרת &lt;מאמר&gt;") && card.includes(LAUNCH_LABEL) && card.includes("<svg") && !card.includes("<img"));

// Bad entries are dropped: articles need an illustration, services an https image.
assert.equal(validPoolItems([pool[0], { ...pool[1], url: "http://x" }, { ...pool[2], art: "" }, { ...pool[3], image: "" }, null]).length, 1);
assert.deepEqual(validPoolItems("nope"), []);

// The generated post links to the item and carries its image and kind.
const post = generatePoolPost("noon", pool[3]);
assert.equal(post.articleUrl, pool[3].url);
assert.equal(post.imageSrc, pool[3].image);
assert.equal(post.kind, "service");

console.log("fb-pool tests passed");

// Paused topics stay out of the posts.
const { isPausedTopic } = await import("./fb-pool.ts");
for (const title of ["מעגלי סוכנים: חיבור מחדש לארגון", "מעגל סוכנים: כלי לחיזוק", "כיצד סוכן שטח צריך להתכונן לראיון עבודה", "מדוע יועץ חיצוני בעל ניסיון", "שירותי ייעוץ למערך מכירות", "סינון מועמדים לשטח"]) {
  assert.ok(isPausedTopic({ title, url: "https://al-haasfalt.com/blog/x/" }), title);
}
assert.ok(isPausedTopic({ title: "שאלות לראיון סוכן שטח", url: "https://al-haasfalt.com/tools/interview-questions/" }));
for (const title of ["מלכודת ה-3,000 ש\"ח", "בדיקת חוזה עבודה", "אריחי פורצלן: גוף לבן"]) {
  assert.ok(!isPausedTopic({ title, url: "https://al-haasfalt.com/blog/y/" }), title);
}
console.log("paused topics tests passed");

// No prices in posts, and only the main + CV services are in the Facebook pool.
assert.equal(stripPrices("קורות חיים לבכירים, ב-5 ₪:"), "קורות חיים לבכירים:");
assert.equal(stripPrices("המאגר פתוח ב-5 ₪ בלבד (תעריף הרצה):"), "המאגר פתוח:");
assert.ok(!/₪/.test(buildPoolPostText({ ...pool[3], text: "שירות מצוין, ב-5 ₪:" })));
assert.ok(FB_SERVICE_SLUGS.has("cv-polish") && FB_SERVICE_SLUGS.has("goready") && !FB_SERVICE_SLUGS.has("interview-prep"));
assert.equal(stripPrices("שירות ב-5 ש״ח:"), "שירות:");
assert.equal(stripPrices("שירות ב-5 ש\"ח:"), "שירות:");
assert.ok(!/₪|ש["״”]ח/.test(buildPoolPostText({ ...pool[0], title: "כמה עולה כלי ב-5 ₪", text: "אפשר להתחיל ב-5 ש״ח בלבד" })));
console.log("fb-pool price tests ok");
