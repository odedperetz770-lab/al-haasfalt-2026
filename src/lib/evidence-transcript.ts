// TODO: תוכן ממתין לאישור עודד — the page text and the transcriber's affidavit (TRANSCRIBER_AFFIDAVIT_TEXT) are drafts.
/**
 * Evidence transcript (X3 stage 6, item 2): a numbered, timed transcript of a recording or pasted text,
 * with the customer's highlighted lines and an affidavit annex. HIDDEN until Oded approves the wording.
 * Pure helpers only; the Worker route and the page call them. No law citations, no amounts.
 */

/** Page and API stay off (404 / neutral stub) while this is false. Local QA: DOC_AI_FIXTURE. */
export const EVIDENCE_TRANSCRIPT_LIVE = false;

export const EVIDENCE_TRANSCRIPT_MAX_AUDIO_BYTES = 8 * 1024 * 1024;
export const EVIDENCE_TRANSCRIPT_MAX_TEXT_CHARS = 30_000;
const WRAP_AT = 70;

export interface TranscriptSegment {
  n: number;
  time?: string;
  speaker?: string;
  text: string;
}

export interface TranscriptAffidavit {
  name: string;
  idNumber?: string;
  date: string;
}

/** Draft wording; {name} is replaced with the transcriber's name. */
export const TRANSCRIBER_AFFIDAVIT_TEXT =
  "אני הח״מ, {name}, מצהיר/ה כי התמליל המצורף נערך על ידי מתוך ההקלטה שנמסרה לי, וכי הוא משקף את תוכן ההקלטה כפי ששמעתי אותו, למיטב הבנתי ויכולתי. קטעים שלא נשמעו בבירור סומנו בתמליל.";

/** Fixed sample for DOC_AI_FIXTURE / no Workers AI binding (Hebrew, 4 lines with times). */
export const SAMPLE_TRANSCRIPT_SEGMENTS: TranscriptSegment[] = [
  { n: 1, time: "00:03", text: "(דוגמה) שלום, אני מתקשר בקשר להזמנה מהשבוע שעבר." },
  { n: 2, time: "00:09", text: "(דוגמה) המוצר לא הגיע עד היום ולא קיבלתי עדכון." },
  { n: 3, time: "00:16", text: "(דוגמה) נאמר לי שהוא ישלח תוך שלושה ימים." },
  { n: 4, time: "00:24", text: "(דוגמה) אני מבקש לקבל תשובה בכתב." },
];

export function formatTranscriptTime(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Wraps on word boundaries; a single word longer than the width stays whole. */
function wrapText(text: string, width = WRAP_AT): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      out.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}

const TIME_PREFIX = /^\s*(?:\[\s*(\d{1,2}(?::\d{2}){1,2})\s*\]|(\d{1,2}(?::\d{2}){1,2})(?=\s))\s*/;
const SPEAKER_PREFIX = /^\s*((?:דובר|דוברת)\s+[^\s:]{1,8})\s*:\s*/;

function normalizeTime(raw: string): string {
  return raw.split(":").map((p) => p.padStart(2, "0")).join(":");
}

/** Pasted text → numbered lines. Optional leading `[mm:ss]` / `hh:mm:ss` and `דובר א:` per line. */
export function segmentsFromText(text: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  for (const raw of String(text ?? "").replace(/\r/g, "").split("\n")) {
    let rest = raw.trim();
    if (!rest) continue;
    let time: string | undefined;
    let speaker: string | undefined;
    const t = rest.match(TIME_PREFIX);
    if (t) {
      time = normalizeTime(t[1] ?? t[2]);
      rest = rest.slice(t[0].length);
    }
    const sp = rest.match(SPEAKER_PREFIX);
    if (sp) {
      speaker = sp[1].replace(/\s+/g, " ");
      rest = rest.slice(sp[0].length);
    }
    wrapText(rest).forEach((piece, i) => {
      const seg: TranscriptSegment = { n: segments.length + 1, text: piece };
      if (i === 0 && time) seg.time = time;
      if (i === 0 && speaker) seg.speaker = speaker;
      segments.push(seg);
    });
  }
  return segments;
}

/** Workers AI Whisper output (`segments` with `start`, else `words`, else plain `text`, or a plain string) → numbered lines with mm:ss. */
export function segmentsFromWhisper(result: unknown): TranscriptSegment[] {
  if (typeof result === "string") return segmentsFromText(result);
  const r = (result ?? {}) as { text?: unknown; segments?: unknown; words?: unknown };
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const out: TranscriptSegment[] = [];
  if (Array.isArray(r.segments) && r.segments.length) {
    for (const s of r.segments as Array<{ start?: unknown; text?: unknown }>) {
      const text = typeof s?.text === "string" ? s.text.trim() : "";
      if (!text) continue;
      const start = num(s.start);
      wrapText(text).forEach((piece, i) => {
        const seg: TranscriptSegment = { n: out.length + 1, text: piece };
        if (i === 0 && start !== null) seg.time = formatTranscriptTime(start);
        out.push(seg);
      });
    }
    if (out.length) return out;
  }
  if (Array.isArray(r.words) && r.words.length) {
    let line = "";
    let start: number | null = null;
    const flush = () => {
      if (!line) return;
      const seg: TranscriptSegment = { n: out.length + 1, text: line };
      if (start !== null) seg.time = formatTranscriptTime(start);
      out.push(seg);
      line = "";
      start = null;
    };
    for (const w of r.words as Array<{ word?: unknown; start?: unknown }>) {
      const word = typeof w?.word === "string" ? w.word.trim() : "";
      if (!word) continue;
      if (line && line.length + 1 + word.length > WRAP_AT) flush();
      if (!line) start = num(w.start);
      line = line ? `${line} ${word}` : word;
    }
    flush();
    if (out.length) return out;
  }
  return segmentsFromText(typeof r.text === "string" ? r.text : "");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const MARK = "background:#F1DFD2";
const CELL = "padding:3px 6px;border-bottom:1px solid #E8DFD2";

/** A4 sheet: header, numbered table with highlighted lines (background mark), then the affidavit annex on its own page. */
export function transcriptHtml(args: {
  title: string;
  caseRef?: string;
  segments: TranscriptSegment[];
  highlighted: Set<number>;
  affidavit: TranscriptAffidavit;
}): string {
  const { title, caseRef, segments, highlighted, affidavit } = args;
  const rows = segments
    .map((s) => {
      const hl = highlighted.has(s.n);
      const who = s.speaker ? `<strong>${esc(s.speaker)}:</strong> ` : "";
      return `<tr${hl ? ` data-highlighted="1" style="${MARK}"` : ""}><td style="width:2.2em;${CELL};color:#6B5B4E;text-align:center">${s.n}</td><td style="width:4.2em;${CELL};color:#6B5B4E;direction:ltr;text-align:center">${s.time ? esc(s.time) : ""}</td><td style="${CELL}">${who}${esc(s.text)}</td></tr>`;
    })
    .join("");
  const affidavitText = esc(TRANSCRIBER_AFFIDAVIT_TEXT.replace("{name}", affidavit.name || "________"));
  const idLine = affidavit.idNumber ? `<p style="margin:4px 0">ת״ז: ${esc(affidavit.idNumber)}</p>` : "";
  return `<div dir="rtl" lang="he" style="font-family:Heebo,Arial,sans-serif;color:#2E2118;line-height:1.7;font-size:11pt">
<header style="border-bottom:2px solid #2E2118;margin-bottom:12px;padding-bottom:6px"><h1 style="margin:0;font-size:16pt">${esc(title)}</h1>${caseRef ? `<p style="margin:2px 0;color:#6B5B4E">${esc(caseRef)}</p>` : ""}</header>
<table style="width:100%;border-collapse:collapse"><tbody>${rows}</tbody></table>
<section style="page-break-before:always;break-before:page;padding-top:12px"><h2 style="font-size:14pt;margin:0 0 10px">נספח: תצהיר עורך/ת התמלול</h2>
<p>${affidavitText}</p>${idLine}
<p style="margin:4px 0">תאריך: ${esc(affidavit.date)}</p>
<p style="margin-top:36px">חתימה: ______________________</p>
<p style="margin-top:20px">שם מלא: ${esc(affidavit.name || "______________________")}</p></section>
</div>`;
}
