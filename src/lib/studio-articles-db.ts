/**
 * Article Studio (Item 3.7 / Follow-up 4): D1-backed draft storage, preview,
 * one-click publish to /blog/<slug>/, unpublish back to draft, delete, and sitemap injection.
 */
import type { D1Database } from "@cloudflare/workers-types";

export interface StudioArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  image: string;
  category: string;
  seo_title: string;
  seo_description: string;
  service_link: string;
  status: "draft" | "published";
  author: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export function sanitizeSlug(raw: string): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0590-\u05ff-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function esc(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function ensureStudioArticlesTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS studio_articles (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        excerpt TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'מכירות שטח',
        seo_title TEXT NOT NULL DEFAULT '',
        seo_description TEXT NOT NULL DEFAULT '',
        service_link TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'draft',
        author TEXT NOT NULL DEFAULT 'editor',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        published_at TEXT
      )`,
    )
    .run();
}

export async function listStudioArticles(db: D1Database): Promise<StudioArticleRow[]> {
  await ensureStudioArticlesTable(db);
  const { results } = await db
    .prepare(`SELECT * FROM studio_articles ORDER BY updated_at DESC LIMIT 200`)
    .all<StudioArticleRow>();
  return results ?? [];
}

export async function listPublishedStudioSlugs(db: D1Database): Promise<Array<{ slug: string; updated_at: string }>> {
  await ensureStudioArticlesTable(db);
  const { results } = await db
    .prepare(`SELECT slug, updated_at FROM studio_articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 200`)
    .all<{ slug: string; updated_at: string }>();
  return results ?? [];
}

export async function listPublishedStudioArticles(db: D1Database): Promise<StudioArticleRow[]> {
  await ensureStudioArticlesTable(db);
  const { results } = await db
    .prepare(`SELECT * FROM studio_articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 50`)
    .all<StudioArticleRow>();
  return results ?? [];
}

export function renderPublishedStudioCardsHtml(rows: StudioArticleRow[]): string {
  return rows
    .map((r) => {
      const img = r.image || "/images/blog/nano/field-visit-blog.webp";
      return `<article data-studio-article="${esc(r.slug)}" class="bg-white rounded-2xl border border-[#D7DDC8] overflow-hidden shadow-xs flex flex-col"><a href="/blog/${encodeURIComponent(r.slug)}/" class="block no-underline"><img src="${esc(img)}" alt="${esc(r.title)}" width="640" height="360" loading="lazy" class="w-full aspect-video object-cover block"><div class="p-4"><span class="inline-block text-xs font-extrabold text-[#3F4A28] bg-[#EEF0E6] px-2.5 py-1 rounded-full mb-2">${esc(r.category)}</span><h2 class="text-lg font-extrabold text-[#222120] m-0 leading-snug">${esc(r.title)}</h2>${r.excerpt ? `<p class="text-sm text-[#4B4F57] mt-2 mb-0">${esc(r.excerpt)}</p>` : ""}</div></a></article>`;
    })
    .join("");
}

export async function getPublishedStudioArticle(db: D1Database, slug: string): Promise<StudioArticleRow | null> {
  await ensureStudioArticlesTable(db);
  const clean = sanitizeSlug(slug);
  if (!clean) return null;
  const row = await db
    .prepare(`SELECT * FROM studio_articles WHERE slug = ? AND status = 'published' LIMIT 1`)
    .bind(clean)
    .first<StudioArticleRow>();
  return row ?? null;
}

export async function upsertStudioArticle(
  db: D1Database,
  input: {
    id?: string;
    slug: string;
    title: string;
    excerpt?: string;
    body?: string;
    image?: string;
    category?: string;
    seoTitle?: string;
    seoDescription?: string;
    serviceLink?: string;
    author?: string;
  },
): Promise<StudioArticleRow> {
  await ensureStudioArticlesTable(db);
  const now = new Date().toISOString();
  const slug = sanitizeSlug(input.slug || input.title);
  if (!slug) throw new Error("חסר slug תקין למאמר");
  const title = String(input.title || "").trim().slice(0, 200);
  if (!title) throw new Error("חסרה כותרת למאמר");

  const existing = input.id
    ? await db.prepare(`SELECT * FROM studio_articles WHERE id = ?`).bind(input.id).first<StudioArticleRow>()
    : await db.prepare(`SELECT * FROM studio_articles WHERE slug = ?`).bind(slug).first<StudioArticleRow>();

  const id = existing?.id || input.id || `art-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const status = existing?.status || "draft";
  const createdAt = existing?.created_at || now;
  const publishedAt = existing?.published_at || null;

  await db
    .prepare(
      `INSERT INTO studio_articles (id, slug, title, excerpt, body, image, category, seo_title, seo_description, service_link, status, author, created_at, updated_at, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         slug=excluded.slug, title=excluded.title, excerpt=excluded.excerpt, body=excluded.body,
         image=excluded.image, category=excluded.category, seo_title=excluded.seo_title,
         seo_description=excluded.seo_description, service_link=excluded.service_link,
         updated_at=excluded.updated_at`,
    )
    .bind(
      id,
      slug,
      title,
      String(input.excerpt || "").trim().slice(0, 500),
      String(input.body || "").trim().slice(0, 40000),
      String(input.image || "/images/blog/nano/field-visit-blog.webp").trim().slice(0, 500),
      String(input.category || "מכירות שטח").trim().slice(0, 80),
      String(input.seoTitle || title).trim().slice(0, 120),
      String(input.seoDescription || input.excerpt || "").trim().slice(0, 160),
      String(input.serviceLink || "/services/").trim().slice(0, 200),
      status,
      String(input.author || "editor").trim().slice(0, 80),
      createdAt,
      now,
      publishedAt,
    )
    .run();

  return (await db.prepare(`SELECT * FROM studio_articles WHERE id = ?`).bind(id).first<StudioArticleRow>())!;
}

export async function setStudioArticleStatus(
  db: D1Database,
  id: string,
  status: "draft" | "published",
): Promise<StudioArticleRow | null> {
  await ensureStudioArticlesTable(db);
  const now = new Date().toISOString();
  await db
    .prepare(`UPDATE studio_articles SET status = ?, updated_at = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, ?) ELSE published_at END WHERE id = ?`)
    .bind(status, now, status, now, id)
    .run();
  return (await db.prepare(`SELECT * FROM studio_articles WHERE id = ?`).bind(id).first<StudioArticleRow>()) ?? null;
}

export async function deleteStudioArticle(db: D1Database, id: string): Promise<boolean> {
  await ensureStudioArticlesTable(db);
  const res = await db.prepare(`DELETE FROM studio_articles WHERE id = ?`).bind(id).run();
  return Boolean(res.success);
}

/** Render a published Studio article as a complete, mobile-friendly Hebrew blog page with canonical & olive styling. */
export function renderPublishedStudioArticleHtml(row: StudioArticleRow): string {
  const canonical = `https://al-haasfalt.com/blog/${encodeURIComponent(row.slug)}/`;
  const seoTitle = row.seo_title || `${row.title} | על האספלט`;
  const seoDesc = row.seo_description || row.excerpt || row.title;
  const paragraphs = row.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      if (p.startsWith("## ")) return `<h2>${esc(p.slice(3))}</h2>`;
      if (p.startsWith("### ")) return `<h3>${esc(p.slice(4))}</h3>`;
      return `<p>${esc(p).replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");

  const imgHtml = row.image
    ? `<img src="${esc(row.image)}" alt="${esc(row.title)}" width="1200" height="675" style="width:100%;height:auto;border-radius:14px;margin:1rem 0 1.5rem;display:block;object-fit:cover;">`
    : "";

  const ctaHref = row.service_link && row.service_link.startsWith("/") ? row.service_link : "/services/";

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(seoTitle)}</title>
  <meta name="description" content="${esc(seoDesc)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(seoTitle)}">
  <meta property="og:description" content="${esc(seoDesc)}">
  <meta property="og:url" content="${canonical}">
  ${row.image ? `<meta property="og:image" content="${esc(row.image.startsWith("http") ? row.image : `https://al-haasfalt.com${row.image}`)}">` : ""}
  <style>
    body{margin:0;background:#F8F9F5;color:#222120;font-family:"Assistant","Heebo",system-ui,sans-serif;line-height:1.7}
    header{background:#2B331B;color:#fff;padding:14px 18px}
    header a{color:#EEF0E6;text-decoration:none;font-weight:800;margin-inline-end:16px}
    main{max-width:780px;margin:28px auto;padding:0 16px 64px}
    article{background:#fff;border:1px solid #D7DDC8;border-radius:16px;padding:24px}
    .cat{display:inline-block;background:#EEF0E6;color:#3F4A28;font-weight:800;font-size:13px;padding:4px 12px;border-radius:999px;margin-bottom:10px}
    h1{font-size:clamp(26px,5vw,38px);line-height:1.18;margin:0 0 12px;color:#222120}
    h2{font-size:22px;margin:24px 0 8px;color:#2B331B}
    h3{font-size:18px;margin:18px 0 6px;color:#3F4A28}
    .excerpt{font-size:17px;color:#4B4F57;margin:0 0 14px}
    .cta{margin-top:28px;padding:18px;border-radius:12px;background:#EEF0E6;border:1px solid #C5CEB0}
    .cta a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:10px;background:#3F4A28;color:#fff;font-weight:800;text-decoration:none;margin-top:8px}
  </style>
</head>
<body>
  <header>
    <a href="/">על האספלט</a>
    <a href="/blog/">בלוג ומאמרים</a>
    <a href="/services/">כל השירותים</a>
  </header>
  <main>
    <article>
      <span class="cat">${esc(row.category)}</span>
      <h1>${esc(row.title)}</h1>
      ${row.excerpt ? `<p class="excerpt">${esc(row.excerpt)}</p>` : ""}
      ${imgHtml}
      <div class="body">${paragraphs}</div>
      <div class="cta">
        <strong>צריכים כלי מעשי מהשטח?</strong><br>
        <a href="${esc(ctaHref)}">למעבר לשירות המתאים ←</a>
      </div>
    </article>
  </main>
</body>
</html>`;
}
