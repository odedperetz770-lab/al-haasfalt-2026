import { generateText, type GenerateEnv } from "./ai-generate";
import { transcribeWithWhisper, type WorkersAi } from "./whisper";
// Whisper (Workers AI) transcription + Claude first read of a candidate screening video. Explicitly
// NOT a "micro-expression" or "vocal tonality" detector - no such
// legitimate, scientifically-grounded API exists, and candidate-screening
// astro correctly no longer claims one exists. This gives Oded a written
// starting point (what the candidate actually said, initial impressions of
// clarity/confidence) before he watches the video himself and makes the
// real judgment call - same "AI-assisted, human-verified" pattern as
// GoReady's document analysis.



export interface ScreeningVideoAnalysis {
  contentSummary: string;
  notableObservations: string[];
}

export type { WorkersAi } from "./whisper";

/** Speech in the video -> Hebrew text, via Whisper on Workers AI. "" when there is no speech or it fails. */
export async function transcribeScreeningVideo(ai: WorkersAi, videoBuffer: ArrayBuffer): Promise<string> {
  return transcribeWithWhisper(ai, videoBuffer);
}

/**
 * The candidate's answer, transcribed by Whisper and read by Claude. Claude
 * cannot watch video or hear audio, so it works from the transcript only and
 * says nothing about body language or tone.
 */
export async function analyzeScreeningVideo(
  env: GenerateEnv & { AI?: WorkersAi },
  videoBuffer: ArrayBuffer,
  _mimeType: string,
  context?: { questionText?: string; knowledgeBrief?: string },
): Promise<(ScreeningVideoAnalysis & { transcript: string }) | null> {
  if (!env.AI || videoBuffer.byteLength > 25 * 1024 * 1024) return null;
  const transcript = await transcribeScreeningVideo(env.AI, videoBuffer);
  if (!transcript) {
    return { transcript: "", contentSummary: "לא זוהה דיבור בהקלטה (או שהתמלול נכשל) — יש לצפות בסרטון.", notableObservations: [] };
  }
  const questionLine = context?.questionText ? `השאלה שהמועמד נשאל: "${context.questionText}".\n` : "";
  const kbLine = context?.knowledgeBrief ? `רקע (לשימוש כרקע בלבד, לא להמציא מעבר לזה): ${context.knowledgeBrief}\n` : "";
  const prompt = `אתה עוזר למנהל גיוס לקרוא תמלול של תשובת וידאו קצרה של מועמד.
${questionLine}${kbLine}
התמלול (נוצר אוטומטית ועשוי להכיל שגיאות תמלול):
"""${transcript.slice(0, 8000)}"""

המשימה: תקציר עובדתי קצר (עד 3 משפטים) של מה שהמועמד אמר, ועד כמה ענה על השאלה בפועל. ב-notableObservations כתוב עד 3 נקודות קצרות וענייניות בלבד (בהירות, דוגמאות קונקרטיות, התאמה לשאלה, מה חסר).
אסור: הערכה פסיכולוגית, שפת גוף, טון דיבור או מראה — אין לך גישה לסרטון, רק לתמלול. אל תמציא מה שלא נאמר.
ההחלטה הסופית היא של המנהל שצופה בסרטון.

החזר JSON בלבד: { "contentSummary": string, "notableObservations": string[] }`;
  const result = await generateText(env, "video_summary", { prompt, json: true, maxTokens: 16000 });
  const parsed = JSON.parse(result.text) as ScreeningVideoAnalysis;
  return { ...parsed, transcript };
}
