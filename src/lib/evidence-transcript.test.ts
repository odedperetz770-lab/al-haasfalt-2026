import assert from "node:assert/strict";
import {
  EVIDENCE_TRANSCRIPT_LIVE,
  SAMPLE_TRANSCRIPT_SEGMENTS,
  TRANSCRIBER_AFFIDAVIT_TEXT,
  formatTranscriptTime,
  segmentsFromText,
  segmentsFromWhisper,
  transcriptHtml,
} from "./evidence-transcript.ts";
import { PRICES } from "../config/prices.ts";

assert.equal(EVIDENCE_TRANSCRIPT_LIVE, false);
assert.equal(typeof PRICES.evidence_transcript, "number");

// Timestamps and speakers.
const a = segmentsFromText("[0:05] דובר א: שלום\n01:02:03 דוברת ב: מה שלומך\n\nשורה בלי כלום");
assert.equal(a.length, 3);
assert.deepEqual(a[0], { n: 1, time: "00:05", speaker: "דובר א", text: "שלום" });
assert.deepEqual(a[1], { n: 2, time: "01:02:03", speaker: "דוברת ב", text: "מה שלומך" });
assert.deepEqual(a[2], { n: 3, text: "שורה בלי כלום" });

// Long lines wrap on word boundaries; time and speaker stay on the first piece only.
const long = Array.from({ length: 40 }, (_, i) => `מילה${i}`).join(" ");
const w = segmentsFromText(`[00:10] דובר א: ${long}`);
assert.ok(w.length > 2);
assert.ok(w.every((s) => s.text.length <= 70));
assert.equal(w[0].time, "00:10");
assert.equal(w[1].time, undefined);
assert.equal(w[1].speaker, undefined);
assert.equal(w.map((s) => s.text).join(" "), long);
assert.deepEqual(w.map((s) => s.n), w.map((_, i) => i + 1));
assert.deepEqual(segmentsFromText("  \n "), []);

// Whisper shapes.
assert.equal(formatTranscriptTime(75.9), "01:15");
assert.equal(formatTranscriptTime(3725), "1:02:05");
const fromSegs = segmentsFromWhisper({ text: "x", segments: [{ start: 3, text: " שלום " }, { start: 9.4, text: "להתראות" }, { start: 12, text: "  " }] });
assert.deepEqual(fromSegs, [{ n: 1, time: "00:03", text: "שלום" }, { n: 2, time: "00:09", text: "להתראות" }]);
const fromWords = segmentsFromWhisper({ words: [{ word: "שלום", start: 1 }, { word: "עולם", start: 2 }] });
assert.deepEqual(fromWords, [{ n: 1, time: "00:01", text: "שלום עולם" }]);
assert.deepEqual(segmentsFromWhisper({ text: "רק טקסט" }), [{ n: 1, text: "רק טקסט" }]);
assert.deepEqual(segmentsFromWhisper("טקסט פשוט"), [{ n: 1, text: "טקסט פשוט" }]);
assert.deepEqual(segmentsFromWhisper(null), []);

// Sheet: escaped, highlights as a background (no underline), affidavit annex on its own page.
const html = transcriptHtml({
  title: "שיחה <b>1</b>",
  caseRef: "תיק 5",
  segments: [{ n: 1, time: "00:01", speaker: "דובר א", text: "<script>x</script>" }, { n: 2, text: "שורה שנייה" }],
  highlighted: new Set([2]),
  affidavit: { name: "דנה כהן", idNumber: "123456782", date: "30.10.2026" },
});
assert.ok(!html.includes("<script>") && !html.includes("<b>1"));
assert.ok(html.includes("&lt;script&gt;"));
assert.equal(html.match(/data-highlighted/g)?.length, 1);
assert.ok(!/underline/.test(html));
assert.ok(/page-break-before:always/.test(html));
assert.ok(html.includes("נספח: תצהיר עורך/ת התמלול"));
assert.ok(html.includes(TRANSCRIBER_AFFIDAVIT_TEXT.replace("{name}", "דנה כהן")));
assert.ok(html.includes("חתימה:"));
assert.ok(!/משפטי/.test(html));
assert.ok(SAMPLE_TRANSCRIPT_SEGMENTS.length >= 3 && SAMPLE_TRANSCRIPT_SEGMENTS.length <= 5);

console.log("evidence-transcript tests passed");
