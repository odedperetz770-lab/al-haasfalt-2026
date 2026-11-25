/**
 * Arabic UI dictionaries keyed by the Hebrew text of one DOM text node. The build turns
 * emoji into line icons (src/lib/mono-emoji.ts), which leaves the text node without its
 * emoji, so every key that starts or ends with one also gets an emoji-free twin.
 */
const EMOJI = "(?:\\p{Extended_Pictographic}|\\p{Variation_Selector}|\\p{Join_Control}|\\p{Regional_Indicator})+";
const LEAD = new RegExp(`^${EMOJI}\\s*`, "u");
const TRAIL = new RegExp(`\\s*${EMOJI}$`, "u");
const bareOf = (s: string) => s.replace(LEAD, "").replace(TRAIL, "");

export function withEmojiFreeKeys(dict: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = { ...dict };
  for (const [he, ar] of Object.entries(dict)) {
    const bare = bareOf(he);
    if (bare !== he && bare && !(bare in out)) out[bare] = bareOf(ar);
  }
  return out;
}
