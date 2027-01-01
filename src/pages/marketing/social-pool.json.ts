import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE_URL } from "../../consts";
import { SHARE_CARDS } from "../../data/share-cards";
import { getPostPillar } from "../../lib/blog-categories";
import { BLOG_DUPLICATE_CANONICAL } from "../../lib/seo-content";
import { getAllPosts, getCoverImage, getExcerpt, getPostSlug } from "../../lib/posts";
import { isPausedTopic, LAUNCH_LABEL } from "../../lib/marketing/fb-pool";
import {
  LECTURE_SOCIAL_ITEMS,
  sanitizeSocialText,
  type SocialPool,
  type SocialPoolItem,
} from "../../lib/marketing/social-feed";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

const SKIP_SERVICE_PATHS = new Set([
  "/services",
  "/documents",
  "/documents/agreements",
  "/documents/letters",
  "/appeal",
  "/services/labor",
  "/services/legal-tech",
  "/services/cv",
  "/goready",
  "/services/contract-construction",
  "/services/lectures",
]);

const BRANDED_OG_OVERRIDES: Record<string, string> = {
  "/database": "/images/og/database-og.jpg",
  "/services/right-timing": "/images/og/right-timing-og.jpg",
  "/services/cv-polish": "/images/og/cv-og.jpg",
  "/services/cv-custom": "/images/og/cv-og.jpg",
  "/services/small-claim-filing": "/images/og/small-claim-og.jpg",
  "/services/driver-shield": "/images/og/driver-shield-og.jpg",
};

const CONVERTED_COVER_MAP: Record<string, string> = {
  "/images/hero/phone-availability.png": "/images/marketing/covers/phone-availability.jpg",
  "/images/blog/covers/recruitment.png": "/images/marketing/covers/recruitment.jpg",
  "/images/blog/covers/office.png": "/images/marketing/covers/office.jpg",
  "/images/hero/daily-plan.png": "/images/marketing/covers/daily-plan.jpg",
  "/images/blog/covers/management.png": "/images/marketing/covers/management.jpg",
  "/images/blog/covers/field-road.png": "/images/marketing/covers/field-road.jpg",
  "/images/hero/road-departure.png": "/images/marketing/covers/road-departure.jpg",
  "/images/blog/covers/handshake.png": "/images/marketing/covers/handshake.jpg",
  "/images/blog/2026-06-30-blog-post_20-1.webp": "/images/marketing/covers/blog-2026-06-30-20.jpg",
  "/images/blog/body-language/open-palms.webp": "/images/marketing/covers/body-language-open-palms.jpg",
};

const PILLAR_FALLBACK_JPGS: Record<"field" | "ceramics" | "legal", string[]> = {
  field: [
    "/images/marketing/covers/road-departure.jpg",
    "/images/marketing/covers/field-road.jpg",
    "/images/marketing/covers/daily-plan.jpg",
    "/images/marketing/covers/recruitment.jpg",
  ],
  ceramics: [
    "/images/marketing/covers/field-road.jpg",
    "/images/marketing/covers/handshake.jpg",
  ],
  legal: [
    "/images/marketing/covers/management.jpg",
    "/images/marketing/covers/office.jpg",
  ],
};

function publicFileExists(relUrl: string): boolean {
  const clean = relUrl.replace(/^\/+/, "");
  return fs.existsSync(path.join(PUBLIC_DIR, clean));
}

function resolveArticleJpgUrl(rawCover: string, pillar: "field" | "ceramics" | "legal", idx: number): string {
  const candidate = String(rawCover ?? "").trim().split(/\s+/)[0];
  if (candidate.startsWith("/") && /\.(jpe?g)$/i.test(candidate) && publicFileExists(candidate)) {
    return `${SITE_URL}${candidate}`;
  }
  if (candidate.startsWith("/")) {
    const sibling = candidate.replace(/\.(webp|png)$/i, ".jpg");
    if (sibling !== candidate && publicFileExists(sibling)) {
      return `${SITE_URL}${sibling}`;
    }
    const mapped = CONVERTED_COVER_MAP[candidate];
    if (mapped && publicFileExists(mapped)) {
      return `${SITE_URL}${mapped}`;
    }
  }
  const fallbacks = PILLAR_FALLBACK_JPGS[pillar] ?? PILLAR_FALLBACK_JPGS.field;
  return `${SITE_URL}${fallbacks[idx % fallbacks.length]}`;
}

function postSummary(body: string, title: string): string {
  const text = getExcerpt(body, 280, title)
    .replace(/[\[\]{}|]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s:;,.–—-]+/, "")
    .replace(/\.\.\.$/, "")
    .trim();
  const clean = sanitizeSocialText(text);
  if (clean.length <= 240) return clean;
  const cut = clean.slice(0, 240);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 160)).trim()}…`;
}

export const GET: APIRoute = async () => {
  // 1. Active services (all verified non-paused services with .jpg share cards)
  const seenSlugs = new Set<string>();
  const services: SocialPoolItem[] = [];
  for (const [route, card] of Object.entries(SHARE_CARDS)) {
    if (SKIP_SERVICE_PATHS.has(route) || seenSlugs.has(card.slug)) continue;
    if (card.art === "match" || isPausedTopic({ title: `${card.headline} ${card.sub}`, url: route })) continue;
    const ogOverride = BRANDED_OG_OVERRIDES[route];
    const ogPath = ogOverride && publicFileExists(ogOverride) ? ogOverride : `/og/${card.slug}.jpg`;
    if (!publicFileExists(ogPath)) continue;
    seenSlugs.add(card.slug);

    const url = `${SITE_URL}${route}/`;
    const cleanTitle = sanitizeSocialText(card.headline);
    const cleanMessage = sanitizeSocialText(card.message).replace(/[:]+$/, "");
    const cleanSub = sanitizeSocialText(card.sub);

    const postText = [
      `${cleanTitle} — ${cleanSub}`,
      cleanMessage,
      `👈 לשירות באתר: ${url}`,
      `${LAUNCH_LABEL} · al-haasfalt.com`,
      "#סוכני_שטח #מכירות_שטח #על_האספלט",
    ].join("\n\n");

    const instagramText = [
      `${cleanTitle} — ${cleanSub}`,
      cleanMessage,
      "הקישור לשירות בביו 👆 (al-haasfalt.com)",
      "#סוכני_שטח #מכירות_שטח #על_האספלט",
    ].join("\n\n");

    const linkedinText = [
      `${cleanTitle} — ${cleanSub}`,
      cleanMessage,
      `לפרטים המלאים באתר:\n${url}`,
      "#מכירות_שטח #סוכני_שטח #B2B #על_האספלט",
    ].join("\n\n");

    services.push({
      kind: "service",
      id: card.slug,
      title: cleanTitle,
      text: cleanMessage,
      postText,
      instagramText,
      linkedinText,
      imageUrl: `${SITE_URL}${ogPath}`,
      url,
    });
  }

  // 2. Published non-duplicate, non-paused blog articles with guaranteed .jpg cover URLs
  const pending = new Set(
    (await getCollection("blog-posts"))
      .filter((p) => (p.body ?? "").includes("TODO: תוכן ממתין לאישור עודד"))
      .map((p) => p.id),
  );
  const posts = (await getAllPosts()).filter(
    (p) => !BLOG_DUPLICATE_CANONICAL[getPostSlug(p)] && !pending.has(p.id),
  );

  const articles: SocialPoolItem[] = [];
  let fallbackIdx = 0;
  for (const post of posts) {
    const slug = getPostSlug(post);
    const url = `${SITE_URL}/blog/${slug}/`;
    if (isPausedTopic({ title: post.data.title, url })) continue;

    const rawPillar = getPostPillar({
      id: slug,
      title: post.data.title,
      category: (post.data as { category?: string }).category,
      labels: post.data.labels,
      body: post.body,
    });
    // The hidden document articles are not promoted (Oded, 1.1.2027).
    if (rawPillar === "legal") continue;
    const pillar: "field" | "ceramics" | "legal" = rawPillar === "sales" || rawPillar === "general" ? "field" : rawPillar;

    const cleanTitle = sanitizeSocialText(post.data.title);
    const summary = postSummary(post.body ?? "", post.data.title);
    const rawCover = (typeof post.data.image === "string" && post.data.image) || getCoverImage(post);
    const imageUrl = resolveArticleJpgUrl(rawCover, pillar, fallbackIdx++);

    const tags =
      pillar === "ceramics"
        ? "#קרמיקה #אריחי_פורצלן #על_האספלט"
        : "#מכירות_שטח #סוכני_שטח #מכירותB2B #על_האספלט";

    const leadText = summary ? `${cleanTitle}\n\n${summary}` : cleanTitle;

    const postText = [
      leadText,
      `👈 לקריאת המאמר המלא: ${url}`,
      `${LAUNCH_LABEL} · al-haasfalt.com`,
      tags,
    ].join("\n\n");

    const instagramText = [
      leadText,
      "לקריאת המאמר המלא — הקישור בביו 👆 (al-haasfalt.com)",
      tags,
    ].join("\n\n");

    const linkedinText = [
      leadText,
      `לקריאת המדריך המלא באתר:\n${url}`,
      tags,
    ].join("\n\n");

    articles.push({
      kind: "article",
      id: slug,
      pillar,
      title: cleanTitle,
      text: summary || cleanTitle,
      postText,
      instagramText,
      linkedinText,
      imageUrl,
      url,
    });
  }

  const payload: SocialPool = {
    lectures: [...LECTURE_SOCIAL_ITEMS],
    services,
    articles,
  };

  return new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
