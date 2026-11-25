import { extractBodyImages } from "./blog-covers";
import { BLOG_DUPLICATE_CANONICAL } from "./blog-duplicates";

export { BLOG_DUPLICATE_CANONICAL };

function stripMarkdown(body: string): string {
  return body
    .replace(/!\[.*?\]\(.*?\)/g, " ")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`~]/g, " ")
    .replace(/\\"/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function lettersOnly(value: string): string {
  return value.replace(/[^\u0590-\u05FFa-zA-Z0-9]+/g, "").toLowerCase();
}

/** Meta description from the article body — not the H1, not image alts, not keyword stuffing. */
export function getSeoDescription(title: string, body: string, maxLength = 155): string {
  let text = stripMarkdown(body ?? "");
  const titleKey = lettersOnly(title).slice(0, 24);
  if (titleKey && lettersOnly(text).startsWith(titleKey)) {
    const cut = text.indexOf(" ", Math.min(title.length, text.length));
    const rest = (cut > 0 ? text.slice(cut) : text.slice(title.length)).replace(/^[\s:.\-—–]+/, "");
    if (rest.length > 48) text = rest;
  }
  if (text.length <= maxLength) return text;
  const slice = text.slice(0, maxLength + 1);
  const lastStop = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("?"), slice.lastIndexOf("!"), slice.lastIndexOf("。"));
  const lastSpace = slice.lastIndexOf(" ");
  const end = lastStop >= 120 ? lastStop + 1 : lastSpace > 120 ? lastSpace : maxLength;
  return `${text.slice(0, end).trim()}…`;
}

export function getCoverAlt(title: string, body: string): string {
  const first = extractBodyImages(body ?? "").find((img) => (img.alt ?? "").trim().length > 2);
  if (first?.alt?.trim()) return first.alt.trim();
  return title;
}

export function blogCanonicalPath(postId: string): string {
  const original = BLOG_DUPLICATE_CANONICAL[postId];
  return `/blog/${original ?? postId}/`;
}
