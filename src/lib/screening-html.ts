// Hand-rendered HTML for candidate screening ("Last Mile") - the candidate
// video-recording page, the admin review/approval page, and the employer
// report portal. Same reasoning as cv-polish-html.ts/before-sign-html.ts:
// the site builds fully static, these routes need per-request D1 data, so
// they're served directly from the Worker rather than as Astro pages.

import { shell, escapeHtml } from "./admin-shell";
import { knowledgeAppendixHtml } from "./knowledge-report";
import type { ScreeningRequestRow, ScreeningCandidateRow, ScreeningVideoRow, ScreeningReportRow } from "./screening-db";
import type { QuestionItem } from "../data/question-bank";

/** Shared invite copy: recording is desktop-only; the phone number is only for sending the link. */
export function screeningInviteMessage(candidateName: string, companyName: string, inviteUrl: string): string {
  return `שלום ${candidateName}, הוזמנת לראיון וידאו קצר (3-5 דקות) במסגרת סינון מועמדים של ${companyName}.\nיש להקליט ממחשב בלבד, לא מטלפון.\n${inviteUrl}`;
}

export function screeningWhatsAppHref(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const wa = digits.startsWith("972") ? digits : digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
  return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
}

// ---------------------------------------------------------------------------
// Candidate-facing recording page - /screening/record/{token}
// ---------------------------------------------------------------------------

export function renderScreeningRecordPage(args: {
  candidate: ScreeningCandidateRow;
  questions: QuestionItem[];
  companyName: string;
  token: string;
}): string {
  const { candidate, questions, companyName, token } = args;

  const cards = questions
    .map(
      (q, i) => `
    <div class="rec-card" data-qcard data-qid="${escapeHtml(q.id)}"${i > 0 ? " hidden" : ""}>
      <div class="rec-card-head">
        <span class="rec-num">שאלה ${i + 1} מתוך ${questions.length}</span>
        <span class="rec-timer" data-timer hidden><span class="dot"></span><span data-seconds>60</span>s</span>
      </div>
      <p class="rec-question">${escapeHtml(q.question)}</p>
      <div class="rec-video-wrap">
        <video data-preview autoplay playsinline muted hidden></video>
        <video data-playback controls hidden></video>
        <div class="rec-placeholder" data-placeholder>
          <p>לחצו «התחל הקלטה» — המצלמה נפתחת בדפדפן במחשב. הקלטה של דקה אחת; אין עצירה מוקדמת ואין הקלטה מחדש.</p>
        </div>
      </div>
      <div class="rec-actions">
        <button type="button" data-btn-start class="btn btn-primary">התחל הקלטה</button>
      </div>
      <p class="rec-status" data-status hidden></p>
    </div>`,
    )
    .join("");

  const body = `
    <div class="card">
      <h1 style="margin-top:0">שלום ${escapeHtml(candidate.full_name)}</h1>
      <p class="muted">${escapeHtml(companyName)} מזמינה אותך לראיון וידאו קצר (3–5 דקות): 5 שאלות שטח, דקה לתשובה, בלי אפשרות לערוך מחדש.</p>
      <p class="rec-desktop-note">יש להקליט ממחשב בלבד, לא מטלפון.</p>
      <p class="muted">המצלמה נפתחת בדפדפן במחשב. ההקלטות נשמרות במאגר מאובטח. המערכת מסכמת את תוכן התשובה בלבד.</p>
    </div>
    ${cards}
    <div class="card" data-all-done hidden style="text-align:center">
      <p style="font-weight:700; color:#15803d">תודה! כל התשובות נשלחו בהצלחה. ${escapeHtml(companyName)} תקבל את חוות הדעת בהמשך התהליך.</p>
    </div>
  `;

  const script = `
<script>
(function() {
  const token = ${JSON.stringify(token)};
  const cards = Array.from(document.querySelectorAll('[data-qcard]'));
  let completedCount = 0;

  function pickMime() {
    const types = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    return types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
  }

  function showNextCard() {
    const next = cards.find((c) => c.dataset.done !== '1' && c.hidden);
    if (next) {
      next.hidden = false;
      next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  cards.forEach((card) => {
    const qid = card.dataset.qid;
    const questionText = card.querySelector('.rec-question').textContent;
    let mediaRecorder, recordedChunks = [], stream, timerInterval, secondsLeft = 60, mimeType = 'video/webm';

    const preview = card.querySelector('[data-preview]');
    const playback = card.querySelector('[data-playback]');
    const placeholder = card.querySelector('[data-placeholder]');
    const timerEl = card.querySelector('[data-timer]');
    const secondsEl = card.querySelector('[data-seconds]');
    const statusEl = card.querySelector('[data-status]');
    const btnStart = card.querySelector('[data-btn-start]');

    function showStatus(text, kind) {
      statusEl.hidden = false;
      statusEl.textContent = text;
      statusEl.className = 'rec-status ' + (kind || '');
    }

    async function uploadRecording() {
      if (recordedChunks.length === 0) return;
      showStatus('מעלה סרטון למאגר המאובטח...', '');
      const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
      const ext = mimeType.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
      const formData = new FormData();
      formData.append('video', blob, 'video_' + qid + '.' + ext);
      formData.append('questionId', qid);
      formData.append('questionText', questionText);
      formData.append('candidateToken', token);
      try {
        const res = await fetch('/api/screening/upload-video', { method: 'POST', body: formData });
        const data = await res.json();
        if (res.ok && data.ok) {
          showStatus('נשלח בהצלחה. אין אפשרות להקליט מחדש.', 'ok');
          btnStart.hidden = true;
          card.dataset.done = '1';
          completedCount++;
          if (completedCount === cards.length) {
            document.querySelector('[data-all-done]').hidden = false;
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
          } else {
            showNextCard();
          }
        } else {
          throw new Error(data.error || 'שגיאה בהעלאה');
        }
      } catch (err) {
        showStatus('שגיאה בהעלאה: ' + err.message + ' — נסו שוב לשלוח.', 'err');
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn-success';
        retry.textContent = 'נסה שוב להעלות';
        retry.addEventListener('click', () => { retry.remove(); uploadRecording(); });
        card.querySelector('.rec-actions').appendChild(retry);
      }
    }

    btnStart.addEventListener('click', async () => {
      if (card.dataset.done === '1') return;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', aspectRatio: { ideal: 9 / 16 }, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: true });
        preview.srcObject = stream;
        preview.hidden = false;
        playback.hidden = true;
        placeholder.hidden = true;
        timerEl.hidden = false;
        recordedChunks = [];
        mimeType = pickMime() || 'video/webm';
        const opts = mimeType ? { mimeType: mimeType } : undefined;
        mediaRecorder = opts ? new MediaRecorder(stream, opts) : new MediaRecorder(stream);
        mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
          playback.src = URL.createObjectURL(blob);
          preview.hidden = true;
          playback.hidden = false;
          timerEl.hidden = true;
          btnStart.hidden = true;
          if (stream) stream.getTracks().forEach((t) => t.stop());
          uploadRecording();
        };
        mediaRecorder.start();
        btnStart.hidden = true;
        secondsLeft = 60;
        secondsEl.textContent = secondsLeft;
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
          secondsLeft--;
          secondsEl.textContent = secondsLeft;
          if (secondsLeft <= 0) {
            clearInterval(timerInterval);
            if (mediaRecorder.state === 'recording') mediaRecorder.stop();
          }
        }, 1000);
      } catch (err) {
        alert('לא ניתן לגשת למצלמה ולמיקרופון. אשרו הרשאות בדפדפן במחשב (לא בטלפון).');
      }
    });
  });
})();
</script>`;

  const style = `
<style>
  .rec-card { background:var(--white); border:1px solid rgba(10,25,47,0.1); border-radius:12px; padding:1.5rem; margin-bottom:1.5rem; }
  .rec-card-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem; }
  .rec-num { font-size:0.8rem; font-weight:700; color:var(--gold); text-transform:uppercase; }
  .rec-timer { display:inline-flex; align-items:center; gap:0.4rem; background:rgba(0,0,0,0.75); color:#fff; font-weight:700; font-size:0.85rem; padding:0.2rem 0.6rem; border-radius:999px; }
  .rec-timer .dot { width:8px; height:8px; border-radius:50%; background:#ef4444; }
  .rec-question { font-weight:700; font-size:1.1rem; margin:0 0 1rem; }
  .rec-video-wrap { position:relative; background:#0f172a; border-radius:10px; overflow:hidden; aspect-ratio:16/9; display:flex; align-items:center; justify-content:center; margin-bottom:1rem; }
  .rec-video-wrap video { width:100%; height:100%; object-fit:cover; }
  .rec-placeholder { color:rgba(255,255,255,0.6); text-align:center; padding:1rem; }
  .rec-actions { display:flex; gap:0.75rem; flex-wrap:wrap; }
  .btn-primary { background:var(--gold); color:var(--navy); }
  .btn-danger { background:#dc2626; color:#fff; }
  .btn-success { background:#059669; color:#fff; }
  .rec-status { margin-top:0.75rem; font-weight:700; font-size:0.9rem; }
  .rec-status.ok { color:#15803d; }
  .rec-status.err { color:#b91c1c; }
  .rec-desktop-note { font-weight:700; color:#92400e; background:#fffbeb; border:1px solid #f5d78e; border-radius:8px; padding:0.75rem 1rem; }
</style>`;

  return shell("הקלטת תשובות - " + candidate.full_name, style + body + script, "סינון מועמדים - הקלטת וידאו");
}

function renderScreeningAiBlock(raw: string | null): string {
  if (!raw) return "";
  let sourceLabel = "קריאה ראשונית — בדוק מול הסרטון";
  let body = raw;
  try {
    const parsed = JSON.parse(raw) as {
      analysisSource?: string;
      speechToTextTranscript?: string;
      summaryRecommendation?: string;
      weightedScores?: Record<string, number>;
    };
    if (parsed && typeof parsed === "object") {
      const src = parsed.analysisSource;
      sourceLabel =
        src === "generic-fallback"
          ? "נפילה כללית (אין תמליל מ-Gemini) — ציונים 80 וטקסט ברירת מחדל אינם אבחון של המועמד"
          : src === "gemini"
            ? "Gemini על הסרטון — עדיין לא תחליף לצפייה שלך"
            : "JSON שמור מניתוח מולטימודלי — בדוק אם יש תמליל אמיתי";
      const scores = parsed.weightedScores
        ? `ציונים: ${JSON.stringify(parsed.weightedScores)}`
        : "";
      body = [parsed.speechToTextTranscript, parsed.summaryRecommendation, scores].filter(Boolean).join("\n\n");
    }
  } catch {
    body = raw;
  }
  return `<div style="background:#fffbea; border:1px solid #f5d78e; border-radius:8px; padding:0.75rem; margin-top:0.75rem">
    <p style="margin:0 0 0.4rem; font-weight:700; color:#92620a">מה שהמערכת כתבה · ${escapeHtml(sourceLabel)}</p>
    <p style="margin:0; white-space:pre-wrap">${escapeHtml(body)}</p>
  </div>`;
}

export function renderScreeningAdminDetail(args: {
  screeningRequest: ScreeningRequestRow;
  candidates: ScreeningCandidateRow[];
  videosByCandidate: Map<string, ScreeningVideoRow[]>;
  report: ScreeningReportRow | null;
  origin: string;
}): string {
  const { screeningRequest: sr, candidates, videosByCandidate, report, origin } = args;

  const candidateBlocks = candidates
    .map((c) => {
      const videos = videosByCandidate.get(c.id) ?? [];
      const videoRows = videos
        .map(
          (v) => `
        <div class="card" style="margin-bottom:0.75rem">
          <p style="font-weight:700; margin:0 0 0.4rem">${escapeHtml(v.question_text)}</p>
          <video controls style="width:100%; max-width:420px; border-radius:8px; background:#000" src="/api/screening/video-stream/${escapeHtml(v.storage_key.split("/")[1]?.split("_")[0] ?? "")}"></video>
          ${renderScreeningAiBlock(v.ai_content_summary)}
        </div>`,
        )
        .join("");
      const inviteUrl = `${origin}/screening/record/${c.invite_token}`;
      const waHref = screeningWhatsAppHref(c.phone, screeningInviteMessage(c.full_name, sr.company_name, inviteUrl));
      return `
      <div class="card">
        <h3 style="margin-top:0">מועמד/ת ${c.slot}: ${escapeHtml(c.full_name)} <span class="muted">(${escapeHtml(c.phone)})</span></h3>
        <p><strong>קישור הקלטה:</strong> <a href="${escapeHtml(inviteUrl)}">${escapeHtml(inviteUrl)}</a></p>
        <p class="muted">אחרי התשלום נשלח מייל למועמד עם קישור ההקלטה. wa.me נוסף לשליחה ידנית לנייד.</p>
        <p><a class="btn" href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">שליחה בוואטסאפ</a></p>
        ${c.role_definition ? `<p><strong>הגדרת תפקיד:</strong> ${escapeHtml(c.role_definition)}</p>` : ""}
        ${c.dilemma ? `<p><strong>הדילמה:</strong> ${escapeHtml(c.dilemma)}</p>` : ""}
        ${c.notes ? `<p><strong>הערות:</strong> ${escapeHtml(c.notes)}</p>` : ""}
        ${c.cv_file_key ? `<p><a class="btn" href="/admin/screening/${sr.id}/cv/${c.id}">הצגת קורות חיים</a></p>` : ""}
        <p class="muted">${c.video_completed_at ? `כל הסרטונים התקבלו (${videos.length})` : `ממתין לסרטונים (${videos.length} התקבלו עד כה)`}</p>
        ${videoRows || `<p class="muted">טרם התקבלו סרטונים.</p>`}
      </div>`;
    })
    .join("");

  const body = `
    <p><a href="/admin">&larr; חזרה לרשימת הבקשות</a></p>
    <div class="card">
      <h1 style="margin-top:0">${escapeHtml(sr.company_name)}</h1>
      <p class="muted">איש קשר: ${escapeHtml(sr.hr_email)}${sr.hr_phone ? " · " + escapeHtml(sr.hr_phone) : ""}</p>
      <span class="badge">${escapeHtml(sr.status)}</span>
    </div>
    ${candidateBlocks}
    <div class="card">
      <h2 style="margin-top:0">חוות דעת השוואתית (אישית, לא נשלחת אוטומטית)</h2>
      <form method="POST" action="/admin/screening/${sr.id}/report">
        <textarea name="comparativeAssessment" rows="10" placeholder="לכל מועמד: יתרונות, חסרונות, והמלצה חד-משמעית — 🟢 גייס מיד | 🟡 גייס עם השגחה | 🔴 הימנע מגיוס">${escapeHtml(report?.comparative_assessment ?? "")}</textarea>
        <button type="submit">שמירת טיוטה</button>
      </form>
      <form method="POST" action="/admin/screening/${sr.id}/publish" style="margin-top:1rem" onsubmit="return confirm('לשלוח את חוות הדעת למעסיק? פעולה זו תשלח מייל.');">
        <button type="submit" style="background:#059669; color:#fff">פרסום ושליחה למעסיק</button>
      </form>
    </div>
  `;

  return shell(`סינון מועמדים - ${sr.company_name}`, body, "אספלט - סינון מועמדים");
}

// ---------------------------------------------------------------------------
// Employer-facing report portal
// ---------------------------------------------------------------------------

export function renderScreeningReportPendingPage(): string {
  return shell(
    "הדוח בהכנה",
    `<div class="card"><h1 style="margin-top:0">הדוח עדיין בהכנה</h1><p>הדוח יישלח כשכל המועמדים ישלימו את ההקלטות. הדוח יישלח אליך במייל ברגע שיהיה מוכן.</p></div>`,
    "אספלט - סינון מועמדים",
  );
}

export function renderScreeningReportPage(args: {
  screeningRequest: ScreeningRequestRow;
  candidates: ScreeningCandidateRow[];
  report: ScreeningReportRow;
}): string {
  const { screeningRequest: sr, candidates, report } = args;
  const body = `
    <div class="card">
      <h1 style="margin-top:0">חוות דעת - ${escapeHtml(sr.company_name)}</h1>
      <p class="muted">מועמדים שנבדקו: ${candidates.map((c) => escapeHtml(c.full_name)).join(", ")}</p>
    </div>
    <div class="card">
      <h2 style="margin-top:0">חוות הדעת של על האספלט</h2>
      <div style="white-space:pre-wrap; line-height:1.8">${escapeHtml(report.comparative_assessment ?? "")}</div>
    </div>
    <p class="muted">חוות דעת זו מבוססת על צפייה אישית בהקלטות הווידאו ואינה מהווה ניתוח אוטומטי או ייעוץ משפטי/פסיכולוגי.</p>
    ${knowledgeAppendixHtml("candidate-screening")}
  `;
  return shell(`חוות דעת - ${sr.company_name}`, body, "אספלט - סינון מועמדים");
}
