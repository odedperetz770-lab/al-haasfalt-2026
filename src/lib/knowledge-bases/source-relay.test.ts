import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { collectPackSources, listFailingSources, relayMirrorText } from "./source-mirror.ts";

function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  const prepare = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      bind(...values: unknown[]) {
        args = values;
        return stmt;
      },
      async run() {
        sqlite.prepare(sql).run(...(args as any[]));
        return { success: true };
      },
      async first<T>() {
        return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null;
      },
      async all<T>() {
        return { results: sqlite.prepare(sql).all(...(args as any[])) as T[] };
      },
    };
    return stmt;
  };
  return { db: { prepare } as any, sqlite };
}

const sources = collectPackSources();
const wiki = sources.find((s) => s.kind === "wiki")!;
const govil = sources.find((s) => /^https:\/\/(www\.)?gov\.il\//.test(s.url));
const kolzchut = sources.find((s) => /kolzchut\.org\.il/.test(s.url));
assert.ok(wiki, "packs list at least one Wikisource law");

const { db, sqlite } = fakeD1();
const longText = "סעיף 1. ".repeat(80);
const res = await relayMirrorText(db, [
  { url: wiki.url, text: longText, status: 200 },
  { url: "https://evil.example/page", text: longText },
  { url: wiki.url, text: "קצר" },
  ...(kolzchut ? [{ url: kolzchut.url, text: longText }] : []),
]);
assert.equal(res.stored, 1, "only the registered source with real text is stored");
assert.equal(res.rejected.length, kolzchut ? 3 : 2);
const row = sqlite.prepare(`SELECT ok, char_count FROM knowledge_source_mirror WHERE url = ?`).get(wiki.url) as any;
assert.equal(row.ok, 1);
assert.equal(row.char_count, longText.length);

// Failing list: Wikisource yes, gov.il never (it blocks every automated client).
sqlite.prepare(`UPDATE knowledge_source_mirror SET ok = 0 WHERE url = ?`).run(wiki.url);
if (govil) {
  sqlite.prepare(`INSERT INTO knowledge_source_mirror (url, title, kind, ok) VALUES (?, 't', 'html', 0)`).run(govil.url);
}
const failing = await listFailingSources(db);
assert.ok(failing.some((s) => s.url === wiki.url));
assert.ok(!failing.some((s) => /gov\.il/.test(s.url)));

console.log("source-relay: ok");
