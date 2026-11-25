/**
 * Speech → text with Whisper on Cloudflare Workers AI (free daily allowance on
 * the Workers plan). Claude cannot hear audio, so recordings and video soundtracks
 * are transcribed here first and Claude reads the transcript.
 */
export interface WorkersAi {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Hebrew-first transcript; "" when there is no speech or both models fail. */
export async function transcribeWithWhisper(ai: WorkersAi, audio: ArrayBuffer | Uint8Array, language = "he"): Promise<string> {
  const bytes = audio instanceof Uint8Array ? audio : new Uint8Array(audio);
  try {
    const out = (await ai.run("@cf/openai/whisper-large-v3-turbo", { audio: toBase64(bytes), language })) as { text?: string };
    if (out?.text?.trim()) return out.text.trim();
  } catch (e) {
    console.warn("[whisper] large-v3-turbo failed, trying whisper", e);
  }
  try {
    const out = (await ai.run("@cf/openai/whisper", { audio: [...bytes] })) as { text?: string };
    return out?.text?.trim() ?? "";
  } catch (e) {
    console.warn("[whisper] failed", e);
    return "";
  }
}
