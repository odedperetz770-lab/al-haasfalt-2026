import type { APIRoute } from "astro";
import { getAllPosts, getCoverImage, getPostSlug } from "../lib/posts";
import { getSeoDescription } from "../lib/seo-content";
import { getPostPillar, getPillarBadge } from "../lib/blog-categories";

// Full-site search index for the blog's client-side search - the paginated
// listing page only ever has ~10 posts in the DOM at once, which isn't
// enough to search against. This endpoint gives the client script every
// post's title, excerpt (from the actual body), and labels in one fetch.
export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const index = posts.map((post) => {
    const pillar = getPostPillar({
      title: post.data.title,
      category: (post.data as { category?: string }).category,
      labels: post.data.labels,
      body: post.body,
    });
    const badge = getPillarBadge(pillar);

    return {
      slug: getPostSlug(post),
      title: post.data.title,
      excerpt: getSeoDescription(post.data.title, post.body ?? "", 160),
      body: getSeoDescription(post.data.title, post.body ?? "", 20000),
      labels: post.data.labels,
      category: badge.label,
      pillar,
      date: post.data.date,
      image: getCoverImage(post),
    };
  });

  return new Response(JSON.stringify(index), {
    headers: { "Content-Type": "application/json" },
  });
};
