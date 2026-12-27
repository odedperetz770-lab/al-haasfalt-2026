import type { APIRoute } from "astro";
import { getAllPosts, getCoverImage, getPostSlug, getUniqueCoverImages } from "../lib/posts";
import { BLOG_DUPLICATE_CANONICAL } from "../lib/blog-duplicates";
import { getSeoDescription } from "../lib/seo-content";
import { getPostPillar, getPillarBadge } from "../lib/blog-categories";

// Full-site search index for the blog's client-side search - the paginated
// listing page only ever has ~18 posts in the DOM at once, which isn't
// enough to search against. This endpoint gives the client script every
// post's title, excerpt (from the actual body), and labels in one fetch.
export const GET: APIRoute = async () => {
  // Duplicates of another article stay out, so the numbers match the blog page.
  const posts = (await getAllPosts()).filter((p) => !BLOG_DUPLICATE_CANONICAL[getPostSlug(p)]);
  const pillars = new Map<string, "sales" | "legal" | "ceramics">();
  for (const post of posts) {
    pillars.set(
      getPostSlug(post),
      getPostPillar({
        title: post.data.title,
        category: (post.data as { category?: string }).category,
        labels: post.data.labels,
        body: post.body,
      }),
    );
  }

  // Assign balanced non-repeating covers per pillar so switching to "מכירות שטח"
  // never shows duplicate photos side by side.
  const coverBySlug = new Map<string, string>();
  for (const pillarKey of ["sales", "legal", "ceramics"] as const) {
    const group = posts.filter((p) => pillars.get(getPostSlug(p)) === pillarKey);
    const assigned = getUniqueCoverImages(group);
    for (const [slug, src] of assigned) coverBySlug.set(slug, src);
  }

  const index = posts.map((post) => {
    const slug = getPostSlug(post);
    const pillar = pillars.get(slug) ?? "sales";
    const badge = getPillarBadge(pillar);

    return {
      slug,
      title: post.data.title,
      excerpt: getSeoDescription(post.data.title, post.body ?? "", 160),
      body: getSeoDescription(post.data.title, post.body ?? "", 20000),
      labels: post.data.labels,
      topics: post.data.topics ?? [],
      category: badge.label,
      pillar,
      date: post.data.date,
      image: coverBySlug.get(slug) ?? getCoverImage(post),
    };
  });

  return new Response(JSON.stringify(index), {
    headers: { "Content-Type": "application/json" },
  });
};
