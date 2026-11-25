import { extractSegments, applyTranslations, localizeDocumentHtml, batchSegments, parseTranslationReply } from "./doc-translate.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const page = `<!doctype html><html lang="he" dir="rtl"><head><title>כתב הגנה</title><style>.x{content:"לא"}</style></head>
<body><h1>כתב הגנה</h1><p>הנתבע: <strong>דנה דוגמה</strong>, ת.ז 123456782</p>
<p>סכום: 1,500 ₪ &amp; הוצאות</p><script>var s = "לא לתרגם";</script><p>כתב הגנה</p><p>Total 5</p></body></html>`;

const segs = extractSegments(page);
assert(segs.join("|") === "כתב הגנה|הנתבע:|דנה דוגמה|, ת.ז 123456782|סכום: 1,500 ₪ & הוצאות", `segments: ${segs.join("|")}`);
assert(!segs.some((s) => s.includes("לא לתרגם")), "script text is not a segment");
assert(!segs.includes("לא"), "style text is not a segment");

const map = new Map([
  ["כתב הגנה", "لائحة دفاع"],
  ["הנתבע:", "المدعى عليه:"],
  ["דנה דוגמה", "דנה דוגמה"],
  [", ת.ז 123456782", "، رقم الهوية 123456782"],
  ["סכום: 1,500 ₪ & הוצאות", "المبلغ: 1,500 ₪ & المصاريف"],
]);
const ar = applyTranslations(page, map);
assert(ar.includes("<h1>لائحة دفاع</h1>") && ar.includes("<p>لائحة دفاع</p>"), "repeated text translated everywhere");
assert(ar.includes("المبلغ: 1,500 ₪ &amp; المصاريف"), "translation is escaped back into HTML");
assert(ar.includes('var s = "לא לתרגם";'), "scripts untouched");
assert(ar.includes("<title>כתב הגנה</title>"), "head untouched");
assert(ar.includes("<p>Total 5</p>"), "non-Hebrew text untouched");

const onlyAr = localizeDocumentHtml(page, "ar", map, "/*f*/");
assert(/<html lang="ar"/.test(onlyAr) && /<body lang="ar">/.test(onlyAr), "Arabic page is marked lang=ar");
assert(onlyAr.includes("/*f*/") && !onlyAr.includes("<h1>כתב הגנה</h1>"), "Arabic page: font added, Hebrew body replaced");

const both = localizeDocumentHtml(page, "bi", map, "/*f*/");
assert(both.includes("<h1>כתב הגנה</h1>") && both.includes('<section class="doc-lang-break" lang="ar" dir="rtl"><h1>لائحة دفاع</h1>'), "bilingual: Hebrew then Arabic from a new page");
assert((both.match(/<body/g) || []).length === 1, "bilingual is one document");
assert(localizeDocumentHtml(page, "he", map, "/*f*/") === page, "Hebrew is unchanged");

const batches = batchSegments(["a".repeat(50), "b".repeat(50), "c".repeat(50)], 120, 80);
assert(batches.length === 2 && batches[0].length === 2, "batches respect the size limit");

assert(parseTranslationReply('{"items":["x","y"]}', ["1", "2"])?.join() === "x,y", "valid reply");
assert(parseTranslationReply('{"items":["x"]}', ["1", "2"]) === null, "wrong count rejected");
assert(parseTranslationReply('{"items":["x",""]}', ["1", "2"]) === null, "empty item rejected");
assert(parseTranslationReply("not json", ["1"]) === null, "bad JSON rejected");

const arrow = applyTranslations('<html><body><a>&larr; חזרה</a></body></html>', new Map([["&larr; חזרה", "&larr; العودة"]]));
assert(arrow.includes("<a>&larr; العودة</a>"), "an entity the source had is not escaped twice");

console.log("doc-translate tests ok");
