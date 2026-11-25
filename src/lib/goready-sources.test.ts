import assert from "node:assert/strict";
import { attachSources, CLIENT_WORDS } from "./goready-ai-analysis.ts";
import { renderGoReadyReportPage } from "./goready-report-html.ts";

const files = ["חוזה.pdf", "WhatsApp 1.png"];
const r = attachSources(
  {
    summary: "s",
    timeline: [
      { date: "1.1.2026", event: "נחתם חוזה", source: "חוזה.pdf" },
      { date: "2.1.2026", event: "הודעה", source: "whatsapp 1.png" },
      { date: "3.1.2026", event: "המצאה", source: "פסק דין 123/45" },
      { date: "4.1.2026", event: "שיחה", source: CLIENT_WORDS },
    ],
    parties: [{ name: "חברת א", role: "המעסיק לפי החוזה", source: "חוזה.pdf" }, { name: " ", role: "x" }],
    contradictions: [],
    keyQuotes: ["ציטוט ישן בלי מקור", { text: "השכר 8,000 ₪", source: "חוזה.pdf" }, { text: "מומצא", source: "לא קיים.pdf" }],
  },
  files,
);
assert.equal(r.timeline[0].source, "חוזה.pdf");
assert.equal(r.timeline[1].source, "WhatsApp 1.png", "case-insensitive match returns the real filename");
assert.equal(r.timeline[2].source, undefined, "a source that is not an uploaded file is dropped");
assert.equal(r.timeline[3].source, CLIENT_WORDS);
assert.equal(r.parties?.length, 1, "empty party names are dropped");
assert.deepEqual(r.keyQuotes, [{ text: "ציטוט ישן בלי מקור" }, { text: "השכר 8,000 ₪", source: "חוזה.pdf" }, { text: "מומצא" }]);

const html = renderGoReadyReportPage({
  serviceRequestId: "abcdef123456",
  contactName: "בדיקה",
  contactEmail: "a@b.co",
  contactPhone: "0500000000",
  freeText: "",
  createdAt: "2026-10-02T10:00:00Z",
  files: files.map((filename) => ({ filename, mimeType: "application/pdf", size: 1024 })),
  analysis: r,
} as Parameters<typeof renderGoReadyReportPage>[0]);
assert.ok(html.includes("מקור: מוצג ת/1"), "file sources show as exhibit numbers");
assert.ok(html.includes("לא צוין מקור"), "items without a verified source say so");
assert.ok(html.includes("מי מופיע בחומר") && html.includes("חברת א"));
assert.ok(!html.includes("ציטוטים מחייבים"));
console.log("goready sources ok");
