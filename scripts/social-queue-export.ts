/**
 * Writes the draft social queue to docs/marketing/social-queue-draft.json for Oded to review.
 * Run: node --experimental-strip-types --no-warnings scripts/social-queue-export.ts [YYYY-MM-DD] [weeks]
 * Nothing is posted.
 */
import { writeFileSync } from "node:fs";
import { buildDraftQueue } from "../src/lib/marketing/social-queue.ts";

const start = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const weeks = Number(process.argv[3] ?? 4);
const queue = buildDraftQueue(start, weeks);
writeFileSync(new URL("../docs/marketing/social-queue-draft.json", import.meta.url), `${JSON.stringify(queue, null, 2)}\n`);
console.log(`${queue.length} drafts, ${queue.filter((i) => i.problems.length).length} flagged by the text check`);

// Official page round (facebook.com/ASPHALTodedperetz): one post per service, Sunday to Thursday.
import { buildOfficialRound } from "../src/lib/marketing/social-queue.ts";
const round = buildOfficialRound(process.argv[4] ?? start);
writeFileSync(new URL("../docs/marketing/official-page-round.json", import.meta.url), `${JSON.stringify(round, null, 2)}\n`);
console.log(`${round.length} official-page posts, ${round[0].date} to ${round[round.length - 1].date}`);
