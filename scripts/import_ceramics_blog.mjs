import fs from 'node:fs';
import path from 'node:path';

const FEED_URL = 'https://oded-ceramics.blogspot.com/feeds/posts/default?alt=json';

function cleanHtmlToMarkdown(html) {
  let md = html;
  
  // Clean Blogger specific tags/classes/styles
  md = md.replace(/<style[\s\S]*?<\/style>/gi, '');
  md = md.replace(/<script[\s\S]*?<\/script>/gi, '');
  
  // Headers
  md = md.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n');
  md = md.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n');
  md = md.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n');
  md = md.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n');

  // Tables
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (match, tableBody) => {
    // Basic table extraction
    const rows = [];
    const rowMatches = tableBody.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) || [];
    for (const r of rowMatches) {
      const cells = [];
      const cellMatches = r.match(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/gi) || [];
      for (const c of cellMatches) {
        const text = c.replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' ');
        cells.push(text);
      }
      if (cells.length > 0) {
        rows.push(`| ${cells.join(' | ')} |`);
      }
    }
    if (rows.length > 0) {
      const colCount = (rows[0].match(/\|/g) || []).length - 1;
      const separator = `| ${Array(colCount).fill('---').join(' | ')} |`;
      return `\n\n${rows[0]}\n${separator}\n${rows.slice(1).join('\n')}\n\n`;
    }
    return '';
  });

  // Images
  md = md.replace(/<a[^>]*href="([^"]+)"[^>]*>\s*<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>\s*<\/a>/gi, '\n\n![$3]($2)\n\n');
  md = md.replace(/<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>/gi, '\n\n![$2]($1)\n\n');
  md = md.replace(/<img[^>]*src="([^"]+)"[^>]*>/gi, '\n\n![]($1)\n\n');

  // Links
  md = md.replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');

  // Bold & Italic
  md = md.replace(/<(b|strong)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
  md = md.replace(/<(i|em)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');

  // Lists
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n* $1');
  md = md.replace(/<\/?(ul|ol)[^>]*>/gi, '\n');

  // Paragraphs & Divs & Breaks
  md = md.replace(/<br\s*\/?>/gi, '\n\n');
  md = md.replace(/<hr\s*\/?>/gi, '\n\n---\n\n');
  md = md.replace(/<\/?p[^>]*>/gi, '\n\n');
  md = md.replace(/<\/?div[^>]*>/gi, '\n');
  md = md.replace(/<\/?span[^>]*>/gi, '');

  // Strip all other remaining HTML tags
  md = md.replace(/<[^>]+>/g, '');

  // HTML entities
  md = md.replace(/&nbsp;/g, ' ')
         .replace(/&amp;/g, '&')
         .replace(/&quot;/g, '"')
         .replace(/&#39;/g, "'")
         .replace(/&lt;/g, '<')
         .replace(/&gt;/g, '>');

  // Normalize excessive newlines and whitespace
  md = md.replace(/[ \t]+/g, ' ');
  md = md.replace(/\n\s*\n\s*\n+/g, '\n\n');
  
  return md.trim();
}

async function run() {
  let feedData;
  try {
    const res = await fetch(FEED_URL);
    feedData = await res.json();
  } catch (err) {
    console.error('Fetch failed, checking local backup...', err.message);
    return;
  }

  const entries = feedData?.feed?.entry || [];
  console.log(`Found ${entries.length} entries in feed.`);

  const outDir = path.resolve('src/content/blog-posts');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  let createdCount = 0;

  for (const entry of entries) {
    const title = entry.title?.$t?.trim() || 'ללא כותרת';
    const published = entry.published?.$t || new Date().toISOString();
    const date = published.split('T')[0];
    
    // Extract permalink slug or generate from title / date
    const altLink = (entry.link || []).find((l) => l.rel === 'alternate')?.href || '';
    let slug = '';
    const matchSlug = altLink.match(/\/(\d{4}\/\d{2}\/)?([^/.]+)\.html/);
    if (matchSlug && matchSlug[2]) {
      slug = matchSlug[2];
    } else {
      slug = `ceramics-${date}-${createdCount + 1}`;
    }

    const filename = `${date}-ceramics-${slug.replace(/[^a-zA-Z0-9_-]/g, '') || `post-${createdCount + 1}`}.md`;
    const targetFile = path.join(outDir, filename);

    // Extract categories / labels
    const rawCategories = (entry.category || []).map((c) => c.term?.trim()).filter(Boolean);
    const labels = Array.from(new Set([
      'אריחי פורצלן',
      'קרמיקה',
      ...rawCategories
    ]));

    // Extract images
    const rawHtml = entry.content?.$t || entry.summary?.$t || '';
    const imgMatches = [...rawHtml.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
    const images = imgMatches.filter((src) => !src.includes('nature-3188987') && !src.includes('blank.gif'));

    // Convert html body to markdown
    const mdBody = cleanHtmlToMarkdown(rawHtml);

    // Construct frontmatter
    const frontmatter = [
      '---',
      `title: ${JSON.stringify(title)}`,
      `date: "${date}"`,
      `pubDate: "${date}"`,
      `author: "עודד פרץ"`,
      `slug: ${JSON.stringify(slug)}`,
      `permalink: ${JSON.stringify(altLink || `https://oded-ceramics.blogspot.com/${date}/${slug}.html`)}`,
      `category: "אריחי פורצלן"`,
      `labels: ${JSON.stringify(labels)}`,
      `topics: ["אריחי פורצלן וקרמיקה", "עיצוב ואדריכלות", "מדריכים טכניים"]`,
      `images: ${JSON.stringify(images.slice(0, 5))}`,
      ...(images.length > 0 ? [`heroImage: ${JSON.stringify(images[0])}`] : []),
      '---',
      '',
      `## ${title}`,
      '',
      mdBody,
      ''
    ].join('\n');

    fs.writeFileSync(targetFile, frontmatter, 'utf8');
    console.log(`Wrote: ${filename} (${title})`);
    createdCount++;
  }

  console.log(`Successfully created ${createdCount} ceramics articles.`);
}

run();
