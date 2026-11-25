import {
  parseLawIntoSections,
  queryRelevantSections,
  formatSectionsForPrompt,
  BUILTIN_CANONICAL_CHUNKS,
  CANONICAL_TARGET_LAWS,
  ingestCanonicalLaws,
  countStatutoryChunks,
} from "./statutory-rag";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Verify 4 canonical laws are covered in built-in dataset
for (const targetLaw of CANONICAL_TARGET_LAWS) {
  const hasLaw = BUILTIN_CANONICAL_CHUNKS.some((c) => c.law_name === targetLaw);
  assert(hasLaw, `BUILTIN_CANONICAL_CHUNKS must include ${targetLaw}`);
}

// 2. Test Section Parser (Extracting strictly by סעיף)
const sampleLawText = `
סעיף 1. כריתת חוזה
חוזה נכרת בדרך של הצעה וקיבול לפי הוראות פרק זה.

סעיף 12. תום לב במשא ומתן
במשא ומתן לקראת כריתתו של חוזה חייב אדם לנהוג בדרך מקובלת ובתום לב.

סעיף 14. טעות
מי שהתקשר בחוזה עקב טעות וניתן להניח שלולא הטעות לא היה מתקשר בחוזה.
`;

const parsedSections = parseLawIntoSections("חוק החוזים (חלק כללי)", sampleLawText);
assert(parsedSections.length === 3, `Expected 3 parsed sections, got ${parsedSections.length}`);
assert(parsedSections[0].section_number === "1", "First section number is 1");
assert(parsedSections[0].topic === "כריתת חוזה", "First section topic is כריתת חוזה");
assert(parsedSections[1].section_number === "12", "Second section number is 12");
assert(parsedSections[1].topic === "תום לב במשא ומתן", "Second section topic is תום לב במשא ומתן");
assert(parsedSections[2].section_number === "14", "Third section number is 14");
assert(parsedSections[2].topic === "טעות", "Third section topic is טעות");

// 3. Test Retrieval Engine (Top 3 relevant sections)
// Case A: Contracts & Deception / Error
const contractQuery = "הספק הטעה אותי לגבי טיב המוצר ואני רוצה לבטל את החוזה ולדרוש השבה";
const contractResults = await queryRelevantSections(null, contractQuery, { limit: 3 });
assert(contractResults.length === 3, "Returns top 3 sections for contract query");
assert(
  contractResults.some((s) => s.topic.includes("הטעיה") || s.topic.includes("ביטול") || s.topic.includes("השבה")),
  "Retrieved sections must include relevant contract remedy/deception sections"
);

// Case B: Wage Delay & Offsets
const wageQuery = "המעסיק עיכב לי את תשלום העמלות וביצע קיזוז שכר ללא אישור";
const wageResults = await queryRelevantSections(null, wageQuery, { limit: 3 });
assert(wageResults.length === 3, "Returns top 3 sections for wage query");
assert(
  wageResults.some((s) => s.law_name.includes("הגנת השכר")),
  "Retrieved sections must include Wage Protection Act"
);

// Case C: Small Claims jurisdiction
const smallClaimsQuery = "הגשת כתב תביעה בבית המשפט לתביעות קטנות וסמכות מקומית";
const smallClaimsResults = await queryRelevantSections(null, smallClaimsQuery, { limit: 3 });
assert(smallClaimsResults.length === 3, "Returns top 3 sections for small claims query");
assert(
  smallClaimsResults.some((s) => s.law_name.includes("תביעות קטנות")),
  "Retrieved sections must include Small Claims Court Regulations"
);

// 4. Test Prompt Formatter
const formattedPrompt = formatSectionsForPrompt(contractResults);
assert(formattedPrompt.includes("סעיפי חקיקה ישראלית רלוונטיים"), "Prompt includes header");
assert(formattedPrompt.includes("חוק החוזים"), "Prompt includes cited law name");

// 5. Ingestion: builtins + israeli_law_texts parsed into chunks, counts read from a fake D1.
type LawText = { law_id: number; title: string; text: string; char_count: number; fetched_at: string };
function makeFakeD1(lawTexts: LawText[], opts: { withBatch?: boolean; noLawTable?: boolean } = {}) {
  const chunks = new Map<string, { law_name: string }>();
  const sources = new Map<number, { text_fetched_at: string }>();
  const pending = () =>
    lawTexts
      .filter((t) => t.char_count > 0 && (!sources.has(t.law_id) || sources.get(t.law_id)!.text_fetched_at < t.fetched_at))
      .sort((a, b) => Number(sources.has(a.law_id)) - Number(sources.has(b.law_id)) || a.fetched_at.localeCompare(b.fetched_at) || a.law_id - b.law_id);
  const stmt = (sql: string, args: any[] = []) => ({
    bind: (...a: any[]) => stmt(sql, a),
    run: async () => {
      if (sql.includes("INSERT INTO statutory_law_chunks (")) chunks.set(args[0], { law_name: args[1] });
      else if (sql.includes("INSERT INTO statutory_law_chunk_sources")) sources.set(args[0], { text_fetched_at: args[2] });
      return { success: true };
    },
    all: async () => {
      if (sql.includes("FROM israeli_law_texts")) {
        if (opts.noLawTable) throw new Error("no such table: israeli_law_texts");
        return { results: pending().slice(0, args[0]) };
      }
      return { results: [] };
    },
    first: async () => {
      if (sql.includes("COUNT(*) AS n FROM israeli_law_texts")) return { n: pending().length };
      if (sql.includes("FROM statutory_law_chunks")) {
        return { cnt: chunks.size, laws: new Set([...chunks.values()].map((c) => c.law_name)).size };
      }
      return null;
    },
  });
  const db: any = { prepare: (sql: string) => stmt(sql), chunks, sources };
  if (opts.withBatch) db.batch = async (list: any[]) => Promise.all(list.map((x) => x.run()));
  return db;
}

const lawText = (id: number, title: string, sections: number, fetched_at: string): LawText => {
  const text = Array.from({ length: sections }, (_, i) => `סעיף ${i + 1}. כותרת ${i + 1}\nתוכן הסעיף ${i + 1} של ${title}.`).join("\n\n");
  return { law_id: id, title, text, char_count: text.length, fetched_at };
};
const texts: LawText[] = Array.from({ length: 20 }, (_, i) =>
  lawText(1000 + i, `חוק בדיקה ${i + 1}`, 3, `2026-09-${String(10 + i).padStart(2, "0")}T00:00:00Z`),
);
texts.push({ law_id: 9999, title: "ריק", text: "", char_count: 0, fetched_at: "2026-09-01T00:00:00Z" });

const builtinLawsCount = new Set(BUILTIN_CANONICAL_CHUNKS.map((c) => c.law_name)).size;
const fake = makeFakeD1(texts, { withBatch: true });
const run1 = await ingestCanonicalLaws(fake);
assert(run1.lawTextsChunkedThisRun === 15, `bounded to 15 laws per call, got ${run1.lawTextsChunkedThisRun}`);
assert(run1.lawTextsPending === 5, `5 laws left, got ${run1.lawTextsPending}`);
assert(run1.upsertedThisRun === BUILTIN_CANONICAL_CHUNKS.length + 15 * 3, "builtins + 3 sections x 15 laws");
assert(run1.totalIngested === fake.chunks.size, "totalIngested comes from the DB");
assert(run1.lawsCount === builtinLawsCount + 15, `lawsCount from DB, got ${run1.lawsCount}`);
assert(fake.sources.has(1000) && !fake.sources.has(1015), "oldest fetched laws chunked first");

const run2 = await ingestCanonicalLaws(fake);
assert(run2.lawTextsChunkedThisRun === 5 && run2.lawTextsPending === 0, "second call finishes the rest");
assert(run2.lawsCount === builtinLawsCount + 20, "all 20 law texts chunked");
const sizeAfter = fake.chunks.size;

const run3 = await ingestCanonicalLaws(fake);
assert(run3.lawTextsChunkedThisRun === 0, "nothing left to chunk");
assert(fake.chunks.size === sizeAfter && run3.totalIngested === sizeAfter, "idempotent: no duplicate chunks");

// A re-fetched (newer) law text is chunked again.
texts[0] = { ...lawText(1000, "חוק בדיקה 1", 4, "2026-10-01T00:00:00Z") };
const run4 = await ingestCanonicalLaws(fake);
assert(run4.lawTextsChunkedThisRun === 1, "re-fetched law text is re-chunked");
assert(fake.chunks.size === sizeAfter + 1, "the new 4th section is added");

// No batch() on the DB and no israeli_law_texts table yet: builtins still load.
const bare = makeFakeD1([], { noLawTable: true });
const bareRun = await ingestCanonicalLaws(bare);
assert(bareRun.totalIngested === BUILTIN_CANONICAL_CHUNKS.length, "builtins ingested without batch()");
assert(bareRun.lawsCount === builtinLawsCount, `${builtinLawsCount} builtin laws`);
assert(bareRun.lawTextsChunkedThisRun === 0, "missing law table is skipped");

const countResult = await countStatutoryChunks(fake);
assert(countResult.chunksCount === fake.chunks.size, "count reads the DB");

console.log("statutory-rag: ok");
