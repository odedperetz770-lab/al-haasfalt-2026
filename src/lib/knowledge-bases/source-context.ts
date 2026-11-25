/**
 * In-memory copy of the mirrored source texts (knowledge_source_mirror),
 * loaded once per isolate by primeSourceMirror(). Kept import-free so
 * packs.ts can read it without a circular import.
 */

export interface MirroredSource {
  url: string;
  title: string;
  text: string;
  fetchedAt: string;
}

let cache: Map<string, MirroredSource> = new Map();
let loadedAt = 0;

export function setMirrorCache(rows: MirroredSource[]): void {
  cache = new Map(rows.map((r) => [r.url, r]));
  loadedAt = Date.now();
}

export function mirrorCacheAgeMs(): number {
  return loadedAt ? Date.now() - loadedAt : Infinity;
}

export function mirroredSource(url: string): MirroredSource | undefined {
  return cache.get(url);
}

/**
 * Prompt block with the real text of a service's loaded sources. The budget
 * is split evenly; sources that are not loaded are simply absent.
 */
export function sourceContextBlock(sources: Array<{ source_name: string; source_url: string }>, budgetChars = 6000): string {
  const loaded = sources
    .map((s) => ({ name: s.source_name, row: cache.get(s.source_url) }))
    .filter((s): s is { name: string; row: MirroredSource } => Boolean(s.row && s.row.text));
  if (!loaded.length) return "";
  const per = Math.max(600, Math.floor(budgetChars / loaded.length));
  const parts = loaded.map(({ name, row }) => {
    const date = row.fetchedAt ? row.fetchedAt.slice(0, 10) : "";
    const text = row.text.length > per ? row.text.slice(0, per) + "…" : row.text;
    return `### ${name}\nמקור: ${row.url} (נטען ${date})\n${text}`;
  });
  return [
    "",
    "מקורות שנטענו בפועל (טקסט מלא או תקציר). מותר להסתמך ולצטט רק מהם או מסעיפי החוק שסופקו. אם משהו לא מופיע כאן — כתבו שאין לכם מקור לכך, אל תנחשו:",
    ...parts,
  ].join("\n\n");
}
