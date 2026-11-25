import { openLawBookToText, extractSection, SERVICE_STATUTES, LAW_CATALOG } from "./israeli-law-source.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const wiki = `{{ח:התחלה}}
{{ח:כותרת|חוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס״א–2001}}
{{ח:פתיח-התחלה}}
{{ח:מאגר|2000283}} {{ח:תיבה|ס״ח תשס״א, 378|חוק|https://fs.knesset.gov.il/x.pdf}}
{{ח:סוגר}}
{{ח:סעיף|2|חובה ליתן הודעה מוקדמת|תיקון: תשע״ד}}
{{ח:תת|(א)}} מעסיק המבקש לפטר עובד ייתן לו הודעה מוקדמת, לפי {{ח:חיצוני|חוק פיצויי פיטורים#סעיף 12|בסעיף 12 לחוק פיצויי פיטורים}}.
{{ח:סעיף|3|הודעה מוקדמת לעובד במשכורת}}
{{ח:ת}} עובד במשכורת זכאי להודעה מוקדמת.
{{ח:סעיף|14ג|עסקת מכר מרחוק}}
{{ח:ת}} טקסט.`;
const text = openLawBookToText(wiki);
assert(!text.includes("{{") && !text.includes("}}"), "all templates resolved");
assert(text.includes("בסעיף 12 לחוק פיצויי פיטורים"), "link text kept, target dropped");
const s2 = extractSection(text, "2", 2000)!;
assert(s2.startsWith("סעיף 2. חובה ליתן הודעה מוקדמת"), `section heading, got ${s2.slice(0, 40)}`);
assert(s2.includes("(א) מעסיק") && !s2.includes("סעיף 3."), "stops at the next section");
assert(extractSection(text, "14ג", 500)?.includes("עסקת מכר מרחוק"), "Hebrew-letter section numbers");
assert(extractSection(text, "99", 500) === null, "missing section -> null, never a guess");

// Every law a service cites is in the catalog the weekly sync resolves.
for (const refs of Object.values(SERVICE_STATUTES)) {
  for (const r of refs) assert(LAW_CATALOG.includes(r.law), `catalog missing ${r.law}`);
}
