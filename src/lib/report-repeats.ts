/** Finds and removes sentences that a written report says twice, in different sections. */
const key = (s: string) => s.replace(/[^\u05D0-\u05EAa-zA-Z0-9]+/g, " ").trim();
const sentences = (t: string) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

/** Sentences of five words or more that appear in more than one field. */
export function repeatedSentences(fields: Record<string, string>): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const [field, text] of Object.entries(fields)) {
    for (const s of sentences(text)) {
      const k = key(s);
      if (k.split(" ").length < 5) continue;
      const first = seen.get(k);
      if (first !== undefined && first !== field) { if (!out.includes(s)) out.push(s); }
      else if (first === undefined) seen.set(k, field);
    }
  }
  return out;
}

/** Windows that give the same reason: each window has to say something of its own. */
export function sameWindowReasons(windows: Array<{ use?: unknown; sky?: unknown }> | undefined): boolean {
  const list = Array.isArray(windows) ? windows : [];
  for (const f of ["use", "sky"] as const) {
    const keys = list.map((w) => key(String(w?.[f] ?? ""))).filter(Boolean);
    if (new Set(keys).size < keys.length) return true;
  }
  return false;
}

/** The text without sentences already said earlier in the report. Never returns an empty section. */
export function makeRepeatFilter(): (text: string) => string {
  const said = new Set<string>();
  return (text) => {
    const fresh: string[] = [];
    for (const s of sentences(text)) {
      const k = key(s);
      if (k.split(" ").length >= 5 && said.has(k)) continue;
      said.add(k);
      fresh.push(s);
    }
    return fresh.length === sentences(text).length || !fresh.length ? text : fresh.join(" ");
  };
}
