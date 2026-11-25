// Pure helper (no astro:content) so it can be unit-tested; re-exported from posts.ts.
export type SeasonalPost = { data: { date: string; seasonal?: { from: string; to: string } } };

function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * The date a post counts as "published" for sorting and display. A post with `seasonal`
 * (recurring every year, e.g. winter lights 11-01 to 03-31) gets the start date of the current
 * season while today is inside its window; otherwise its normal date. The window may wrap the
 * year end. The site is static, so this is recomputed on every build, not on every visit.
 */
export function effectivePostDate(post: SeasonalPost, today: Date = new Date()): string {
  const s = post.data.seasonal;
  if (!s) return post.data.date;
  const md = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const wraps = s.from > s.to;
  const inside = wraps ? md >= s.from || md <= s.to : md >= s.from && md <= s.to;
  if (!inside) return post.data.date;
  const [fm, fd] = s.from.split("-").map(Number);
  // Wrapped window and we are in the new-year part: the season started last year.
  const year = wraps && md <= s.to ? today.getFullYear() - 1 : today.getFullYear();
  const start = isoDay(new Date(year, fm - 1, fd));
  // Never earlier than the original date (dateModified must not precede datePublished).
  return start > post.data.date ? start : post.data.date;
}

