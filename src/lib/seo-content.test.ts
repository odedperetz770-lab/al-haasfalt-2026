import { BLOG_DUPLICATE_CANONICAL, blogCanonicalPath, getCoverAlt, getSeoDescription, resolveBlogDescription } from "./seo-content.ts";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const sample = `## כותרת חוזרת

יש רגע שכל איש מכירות שטח מכיר: סוף החודש מתקרב, היעד עוד לא נסגר.

### כותרת משנה
עוד פסקה.`;

const desc = getSeoDescription("כותרת חוזרת", sample);
assert(!desc.startsWith("כותרת חוזרת"), `description should skip repeated H1, got ${desc}`);
assert(desc.includes("איש מכירות שטח"), "description should keep first real paragraph");
assert(desc.length <= 160, `description too long: ${desc.length}`);

assert(!desc.endsWith("…"), `description should not end with ellipsis, got ${desc}`);
const longSample = "זהו משפט פתיחה ראשון שמסביר בצורה ברורה וישירה מה הבעיה בשטח. במשפט השני מוסיפים עוד פירוט ארוך מאוד שגולש הרבה מעבר למאה חמישים וחמישה תווים כדי לבדוק חיתוך נקי בלי שלוש נקודות בסוף.";
const cleanLongDesc = getSeoDescription("אחר", longSample);
assert(!cleanLongDesc.endsWith("…") && cleanLongDesc.endsWith("."), `should cut on first complete sentence, got ${cleanLongDesc}`);
assert(resolveBlogDescription("תיאור מותאם אישית מהפרונטמטר באורך מספיק עבור הבדיקה הזו.", "כותרת", sample).startsWith("תיאור מותאם"), "resolveBlogDescription prefers frontmatter description");

const alt = getCoverAlt("כותרת", "![לחיצת יד בין שני אנשים](/images/x.png)\n\nטקסט");
assert(alt === "לחיצת יד בין שני אנשים", `alt from markdown, got ${alt}`);

assert(blogCanonicalPath("2026-08-06-blog-post_80") === "/blog/2026-07-08-blog-post_80/", "duplicate post points at canonical");
assert(blogCanonicalPath("unique-post") === "/blog/unique-post/", "unique post is its own canonical");
assert(Object.keys(BLOG_DUPLICATE_CANONICAL).length === 9, "nine known duplicate/consolidated posts");

const postsDir = join(dirname(fileURLToPath(import.meta.url)), "../content/blog-posts");
const { readdirSync } = await import("node:fs");
const files = readdirSync(postsDir).filter((f) => f.endsWith(".md"));
const seen = new Map<string, string>();
let empty = 0;
for (const file of files) {
  const raw = readFileSync(join(postsDir, file), "utf8");
  const parts = raw.split(/^---$/m);
  const fm = parts[1] ?? "";
  const body = parts.slice(2).join("---");
  const title = (fm.match(/^title:\s*"(.*)"/m)?.[1] ?? "").replace(/\\"/g, '"');
  const id = file.replace(/\.md$/, "");
  if (BLOG_DUPLICATE_CANONICAL[id]) continue;
  const d = getSeoDescription(title, body);
  if (d.length < 40) empty++;
  const prev = seen.get(d);
  assert(!prev, `duplicate seo description for ${id} and ${prev}: ${d.slice(0, 80)}`);
  seen.set(d, id);
}
assert(empty === 0, `${empty} posts with thin descriptions`);
assert(seen.size >= 150, `expected ~156 unique descriptions, got ${seen.size}`);

console.log(`seo-content tests ok (${seen.size} unique article descriptions)`);
