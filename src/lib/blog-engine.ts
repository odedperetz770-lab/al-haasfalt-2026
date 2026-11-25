import { D1Database } from '@cloudflare/workers-types';

/**
 * ====================================================================
 * Blog Engine for "Al-Haasfalt"
 * Version: 1.0.0
 * Features:
 * - D1 SQLite blog posts storage and retrieval
 * - SEO slug resolution
 * - Reading time calculation (words per minute heuristic)
 * ====================================================================
 */

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  author: string;
  category: string;
  readingTimeMinutes: number;
  featuredImageUrl?: string;
  publishedAt: string;
  updatedAt: string;
}

export class BlogEngine {
  private d1: D1Database;

  constructor(d1: D1Database) {
    this.d1 = d1;
  }

  public async getPostBySlug(slug: string): Promise<BlogPost | null> {
    const row = await this.d1.prepare(`
      SELECT * FROM blog_posts WHERE slug = ? LIMIT 1
    `).bind(slug).first<any>();

    if (!row) return null;

    return this.mapRowToBlogPost(row);
  }

  public async listPosts(category?: string, limit = 20): Promise<BlogPost[]> {
    let query = `SELECT * FROM blog_posts`;
    const params: any[] = [];

    if (category) {
      query += ` WHERE category = ?`;
      params.push(category);
    }

    query += ` ORDER BY published_at DESC LIMIT ?`;
    params.push(limit);

    const { results } = await this.d1.prepare(query).bind(...params).all<any>();
    return (results || []).map(r => this.mapRowToBlogPost(r));
  }

  public async createPost(post: Omit<BlogPost, 'id' | 'readingTimeMinutes' | 'publishedAt' | 'updatedAt'>): Promise<BlogPost> {
    const id = crypto.randomUUID();
    const readingTime = this.calculateReadingTime(post.content);
    const now = new Date().toISOString();

    await this.d1.prepare(`
      INSERT INTO blog_posts (
        id, slug, title, summary, content, author, category,
        reading_time_minutes, featured_image_url, published_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id,
      post.slug,
      post.title,
      post.summary,
      post.content,
      post.author || 'על האספלט',
      post.category || 'כללי',
      readingTime,
      post.featuredImageUrl || null,
      now,
      now
    ).run();

    return {
      id,
      ...post,
      readingTimeMinutes: readingTime,
      publishedAt: now,
      updatedAt: now
    };
  }

  private calculateReadingTime(text: string): number {
    const words = text.trim().split(/\s+/).length;
    // Heuristic: ~200 words per minute for Hebrew/English technical articles
    return Math.max(1, Math.ceil(words / 200));
  }

  private mapRowToBlogPost(row: any): BlogPost {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      content: row.content,
      author: row.author,
      category: row.category,
      readingTimeMinutes: row.reading_time_minutes || 3,
      featuredImageUrl: row.featured_image_url,
      publishedAt: row.published_at,
      updatedAt: row.updated_at
    };
  }
}
