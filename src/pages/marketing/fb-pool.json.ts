import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { getAllPosts, getExcerpt, getPostSlug } from "../../lib/posts";
import { BLOG_DUPLICATE_CANONICAL } from "../../lib/seo-content";
import { getPostPillar } from "../../lib/blog-categories";
import { SHARE_CARDS } from "../../data/share-cards";
import { isMatchHref } from "../../lib/match-visibility";
import { SITE_URL } from "../../consts";
import { type PoolItem, isPausedTopic, FB_SERVICE_SLUGS } from "../../lib/marketing/fb-pool";
import { pickArticleArt } from "../../lib/marketing/article-card";

// Content pool for the Facebook agent (see src/lib/marketing/fb-pool.ts): every field and
// ceramics article (drawn as a brand card with a topic illustration - article covers include
// stock and generated photos, so they are not used), and every service with its share card.

/**
 * The post's opening as plain text for a Facebook post: no markdown leftovers (stray brackets
 * from broken links), no repeat of the title, cut at a word boundary.
 */
function postSummary(body: string, title: string): string {
  const text = getExcerpt(body, 2000, title)
    .replace(/[\[\]{}|]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s:;,.–—-]+/, "")
    .replace(/\.\.\.$/, "")
    .trim();
  if (text.length <= 280) return text;
  const cut = text.slice(0, 280);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 200)).trim()}…`;
}

export const GET: APIRoute = async () => {
  // Posts still waiting for Oded's approval (TODO note in the raw source) stay out of the share pool.
  const pending = new Set((await getCollection("blog-posts")).filter((p) => (p.body ?? "").includes("TODO: תוכן ממתין לאישור עודד")).map((p) => p.id));
  const posts = (await getAllPosts()).filter((p) => !BLOG_DUPLICATE_CANONICAL[getPostSlug(p)] && !pending.has(p.id));
  const articles: PoolItem[] = posts.flatMap((post): PoolItem[] => {
    const pillar = getPostPillar({
      id: getPostSlug(post),
      title: post.data.title,
      category: (post.data as { category?: string }).category,
      labels: post.data.labels,
      body: post.body,
    });
    // "field" = the field-sales pillar; the few legal-pillar posts are not field content.
    if (pillar === "legal") return [];
    const kind = pillar === "ceramics" ? "ceramics" : "field";
    return [{
      kind,
      url: `${SITE_URL}/blog/${getPostSlug(post)}/`,
      title: post.data.title,
      text: postSummary(post.body ?? "", post.data.title),
      art: pickArticleArt(kind, post.data.title),
    }];
  });

  // One card per service image ("/goready" and "/services/goready" share one); MATCH stays hidden.
  const seen = new Set<string>();
  const services: PoolItem[] = [];
  for (const [path, card] of Object.entries(SHARE_CARDS)) {
    if (card.art === "match" || isMatchHref(path) || seen.has(card.slug) || !FB_SERVICE_SLUGS.has(card.slug)) continue;
    seen.add(card.slug);
    services.push({
      kind: "service",
      url: `${SITE_URL}${path}/`,
      title: card.headline,
      text: card.message,
      image: `${SITE_URL}/og/${card.slug}.jpg`,
    });
  }

  // Paused topics (agent circles, consulting, interview prep, screening) stay out until they launch.
  const pool = [...articles, ...services].filter((i) => !isPausedTopic(i));
  return new Response(JSON.stringify(pool), {
    headers: { "Content-Type": "application/json" },
  });
};
