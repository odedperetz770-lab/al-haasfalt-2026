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

/** Trim to whole sentences (or whole words cleanly, without trailing ellipsis) within maxLength. */
export function clampToCleanSentence(raw: string, maxLength = 155): string {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  const slice = text.slice(0, maxLength + 1);
  const lastStop = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("?"), slice.lastIndexOf("!"), slice.lastIndexOf("。"));
  if (lastStop >= 45) {
    return slice.slice(0, lastStop + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  const end = lastSpace >= Math.floor(maxLength * 0.45) ? lastSpace : maxLength;
  return text.slice(0, end).replace(/[\s,;:.\-–—]+$/, "").trim();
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
  return clampToCleanSentence(text, maxLength);
}

/** Use explicit frontmatter description when present (clamped cleanly), else extract from body without ellipsis. */
export function resolveBlogDescription(
  frontmatterDesc: string | undefined,
  title: string,
  body: string,
  maxLength = 155
): string {
  const cleanFm = (frontmatterDesc ?? "").replace(/\s+/g, " ").trim();
  if (cleanFm.length >= 30) {
    return clampToCleanSentence(cleanFm, maxLength);
  }
  return getSeoDescription(title, body, maxLength);
}

const GENERIC_COVER_ALT_RE = /^(בלוג מכירות(\s+ה?שטח)?(\s+של עודד(\s+פרץ)?)?|עודד פרץ(\s+בלוג)?(\s+מכירות שטח)?|מכירות שטח(\s+מעשי)?|אומנות ה.+בלוג מכירות שטח)$/i;

export function getCoverAlt(title: string, body: string): string {
  const first = extractBodyImages(body ?? "").find((img) => {
    const a = (img.alt ?? "").replace(/\s+/g, " ").trim();
    if (a.length <= 2) return false;
    if (GENERIC_COVER_ALT_RE.test(a)) return false;
    if (a.includes("בלוג מכירות שטח") && a.length < 48) return false;
    return true;
  });
  if (first?.alt?.trim()) return first.alt.trim();
  return title;
}

export function blogCanonicalPath(postId: string): string {
  const original = BLOG_DUPLICATE_CANONICAL[postId];
  return `/blog/${original ?? postId}/`;
}
