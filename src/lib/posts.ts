import { getCollection, type CollectionEntry } from "astro:content";
import { assignUniqueCovers, pickCoverImage, type CoverPostInput } from "./blog-covers";
import { BLOG_DUPLICATE_CANONICAL } from "./blog-duplicates";
import { getPostPillar, type PostPillar } from "./blog-categories";
import { effectivePostDate } from "./seasonal";
import { LEGAL_FACTS } from "./legal-facts";
import { replaceFactTokens } from "./remark-legal-facts";
import { buildIndex, relatedFor, relatedForTopic, type RankIndex } from "./related-ranking";

export type PostEntry = CollectionEntry<"blog-posts">;

export { effectivePostDate };

export async function getAllPosts(): Promise<PostEntry[]> {
  const today = new Date();
  // draft: true keeps a post out of every page, feed, search index and the sitemap (e.g. articles waiting for a lawyer).
  const posts = (await getCollection("blog-posts", (p) => !p.data.draft)).map((p) => {
    // Facts tokens must never reach SEO text, excerpts, search index or feeds.
    // HTML comments (e.g. the TODO note for Oded) are internal and must not become an excerpt.
    const body = p.body ? replaceFactTokens(p.body.replace(/<!--[\s\S]*?-->/g, ""), LEGAL_FACTS, p.id) : p.body;
    const date = effectivePostDate(p, today);
    return date === p.data.date && body === p.body ? p : { ...p, body, data: { ...p.data, date } };
  });
  return posts.sort(
    (a, b) => new Date(b.data.date).getTime() - new Date(a.data.date).getTime(),
  );
}

/** The blog area of a post: שטח, פורצלן, כללי, or "legal" for the hidden ones. */
export function pillarOf(post: PostEntry): PostPillar {
  return getPostPillar({ id: getPostSlug(post), title: post.data.title, category: (post.data as { category?: string }).category, labels: post.data.labels, body: post.body });
}

/** Everything a visitor may be shown or linked to: all posts except the hidden document articles (Oded, 1.1.2027). */
export async function getVisiblePosts(): Promise<PostEntry[]> {
  return (await getAllPosts()).filter((p) => pillarOf(p) !== "legal");
}

export { getSeoDescription } from "./seo-content";

export function getExcerpt(body: string, maxLength = 150, titleToStrip?: string): string {
  let cleaned = body
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1");

  // Strip leading headers or title repetition if present
  if (titleToStrip) {
    const escapedTitle = titleToStrip.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(new RegExp(`^\\s*(?:#{1,6}\\s*)?\\*\\*?${escapedTitle}\\*\\*?\\s*`, "i"), "");
    cleaned = cleaned.replace(new RegExp(`^\\s*(?:#{1,6}\\s*)?${escapedTitle}\\s*`, "i"), "");
  }

  // Also strip any other generic markdown headers at start
  cleaned = cleaned.replace(/^(\s*#{1,6}\s+[^\n]+\n+)+/, "");

  const plain = cleaned
    .replace(/[#*_>`~-]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // If after stripping markdown plain starts with title, strip it
  let finalPlain = plain;
  if (titleToStrip) {
    const normTitle = titleToStrip.replace(/[#*_>`~-]/g, "").replace(/\s+/g, " ").trim();
    if (normTitle && finalPlain.startsWith(normTitle)) {
      finalPlain = finalPlain.slice(normTitle.length).replace(/^[:\-\s–—]+/, "").trim();
    }
  }

  return finalPlain.length > maxLength ? `${finalPlain.slice(0, maxLength).trim()}...` : finalPlain;
}

function toCoverInput(post: PostEntry): CoverPostInput {
  return {
    id: post.id,
    title: post.data.title,
    labels: post.data.labels,
    body: post.body,
    images: post.data.images,
  };
}

/** Stable card/OG cover: first non-branded in-article photo, else a topic-rotated thumbnail. */
export function getCoverImage(post: PostEntry): string {
  return pickCoverImage(toCoverInput(post));
}

/** Unique covers for a visible grid so related גיוס posts do not share one café photo. */
export function getUniqueCoverImages(posts: PostEntry[]): Map<string, string> {
  const srcs = assignUniqueCovers(posts.map(toCoverInput));
  const map = new Map<string, string>();
  posts.forEach((post, i) => {
    map.set(getPostSlug(post), srcs[i] ?? getCoverImage(post));
  });
  return map;
}

const WORDS_PER_MINUTE = 180;

export function getReadingTime(body: string): number {
  const wordCount = body
    .replace(/```[\s\S]*?```/g, "")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE));
}

/**
 * URL-facing slug for a post. Uses the collection entry id (derived from the
 * unique, disambiguated filename) rather than `data.slug`, which mirrors
 * Blogger's own URL slug and is NOT unique across posts.
 */
export function getPostSlug(post: PostEntry): string {
  return post.id;
}

let rankCache: { posts: PostEntry[]; index: RankIndex } | null = null;

function rankIndex(posts: PostEntry[]): RankIndex {
  if (rankCache?.posts === posts) return rankCache.index;
  const index = buildIndex(
    posts
      .filter((p) => !BLOG_DUPLICATE_CANONICAL[getPostSlug(p)])
      .map((p) => ({
        id: getPostSlug(p),
        title: p.data.title,
        labels: p.data.labels,
        body: p.body ?? "",
        date: p.data.date,
        related: p.data.related ?? [],
        topics: p.data.topics ?? [],
      })),
  );
  rankCache = { posts, index };
  return index;
}

/**
 * Related posts (see related-ranking.ts): manual `related` first, then rare shared
 * labels and text similarity. On an article page pass its slug as excludeSlug; on a
 * service page the needles describe the topic. Below the relevance threshold nothing
 * is added — fillIfShort (default off) only tops up the single-article aside.
 */
export function pickRelatedPosts(
  posts: PostEntry[],
  needles: string[],
  opts: { count?: number; excludeSlug?: string; fillIfShort?: boolean } = {},
): PostEntry[] {
  const count = opts.count ?? 3;
  const index = rankIndex(posts);
  const bySlug = new Map(posts.map((p) => [getPostSlug(p), p]));
  const hits = opts.excludeSlug && index.byId.has(opts.excludeSlug)
    ? relatedFor(index, opts.excludeSlug, { count })
    : relatedForTopic(index, needles, { count, exclude: opts.excludeSlug ? [opts.excludeSlug] : [] });
  const picked = hits.map((h) => bySlug.get(h.id)).filter((p): p is PostEntry => Boolean(p));
  if (!opts.fillIfShort || picked.length >= count) return picked;
  const used = new Set([...picked.map(getPostSlug), opts.excludeSlug]);
  const rest = posts.filter((p) => !used.has(getPostSlug(p)) && !BLOG_DUPLICATE_CANONICAL[getPostSlug(p)]);
  return [...picked, ...rest].slice(0, count);
}

const HUMAN_COVER_HINT =
  /קבוצ|אנשי|יושב|שולחן|אמון|הקשבה|לקוח|מלמד|חיוך|פנים|שיתוף|נאמנ/;

function coverHasHumanCue(post: PostEntry): boolean {
  const alt = (post.body ?? "").match(/!\[([^\]]*)\]/);
  return HUMAN_COVER_HINT.test(`${post.data.title} ${alt?.[1] ?? ""}`);
}

/**
 * One real post for a banner: topic overlap, must have getCoverImage,
 * optionally prefer an empathetic/human cover (alt/title cues). Never uses data.slug.
 */
export function pickCoveredRelatedPost(
  posts: PostEntry[],
  needles: string[],
  opts: { preferHuman?: boolean } = {},
): PostEntry | undefined {
  const ranked = pickRelatedPosts(posts, needles, { count: Math.min(24, Math.max(posts.length, 1)), fillIfShort: false });
  const withCover = ranked.filter((p) => getCoverImage(p));
  if (opts.preferHuman) {
    const human = withCover.find(coverHasHumanCue);
    if (human) return human;
  }
  return withCover[0];
}
