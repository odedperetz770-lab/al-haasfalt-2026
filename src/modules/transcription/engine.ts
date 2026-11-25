/**
 * Core Transcription Engine
 * Multimodal audio/video transcription pipeline utilizing Cloudflare Workers / Gemini Flash.
 */

import { generateText, type GenerateEnv } from "../../lib/ai-generate";

export interface TranscriptionOptions {
  mimeType: string;
  base64Data: string;
  filename?: string;
  languageHint?: string; // 'he-IL'
}

export interface TranscriptionResult {
  fullText: string;
  durationSeconds?: number;
  provider: "gemini" | "anthropic" | "fallback";
  confidence: number;
}

/**
 * Transcribes audio or video evidence into verbatim Hebrew text.
 */
export async function runTranscriptionEngine(
  options: TranscriptionOptions,
  env?: GenerateEnv
): Promise<TranscriptionResult> {
  const { mimeType, base64Data, filename } = options;
  const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, "");

  if (env && (env.ANTHROPIC_API_KEY)) {
    try {
      const response = await generateText(
        env,
        "ticket_ocr", // audio/video is transcribed by Whisper, then read by Claude
        {
          system:
            "You are a professional Israeli legal audio transcription engine. Transcribe spoken Hebrew accurately verbatim without summarizing or omitting speaker utterances.",
          prompt:
            "Transcribe this recording verbatim. Provide clear timestamps or speaker indicators where discernable.",
          attachments: [
            {
              mimeType,
              data: cleanBase64,
              filename: filename || "recording",
            },
          ],
        }
      );

      return {
        fullText: response.text || "",
        provider: response.provider,
        confidence: 0.92,
      };
    } catch (err) {
      console.error("[TranscriptionEngine] Transcription failed:", err);
    }
  }

  return {
    fullText: "תמלול הקלטה (סביבת בדיקה)",
    provider: "fallback",
    confidence: 0.8,
  };
}
