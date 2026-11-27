/**
 * Merging a deferred-job result into the payload that is CURRENTLY stored.
 *
 * The runner loads the row, claims it (writes aiJob.startedAt / attempts) and then hands
 * a stale snapshot to the finisher. A finisher that writes its own object as the whole
 * payload wipes customer data (documentLanguage, tosAcceptedAt, rawInput, links, ...)
 * and resets aiJob.attempts, which made failing jobs retry forever.
 * mergeJobPayload always starts from the stored payload.
 */

export type JobPayload = Record<string, any>;

export function mergeJobPayload(
  stored: JobPayload | null | undefined,
  updates: JobPayload | null | undefined,
  opts: { done: boolean; remove?: string[] },
): JobPayload {
  const base: JobPayload = stored && typeof stored === "object" ? stored : {};
  // An undefined update never erases a stored key (JSON.stringify would drop it anyway).
  const defined = Object.fromEntries(Object.entries(updates ?? {}).filter(([, v]) => v !== undefined));
  const merged: JobPayload = { ...base, ...defined };
  for (const k of opts.remove ?? []) delete merged[k];
  if (opts.done) {
    delete merged.aiJob;
    return merged;
  }
  const storedJob = base.aiJob && typeof base.aiJob === "object" ? base.aiJob : undefined;
  if (storedJob) {
    const nextJob = defined.aiJob && typeof defined.aiJob === "object" ? defined.aiJob : storedJob;
    // The claim bookkeeping always comes from the stored row, never from a stale snapshot.
    merged.aiJob = { ...nextJob, attempts: storedJob.attempts, startedAt: storedJob.startedAt };
    if (storedJob.attempts === undefined) delete merged.aiJob.attempts;
    if (storedJob.startedAt === undefined) delete merged.aiJob.startedAt;
  } else if (!(updates && updates.aiJob)) {
    delete merged.aiJob;
  }
  return merged;
}

/** Customer-facing text for a CV job that finally failed. */
export const CV_POLISH_FINAL_FAILURE_EMAIL_TEXT =
  "חלה תקלה בהפקת קורות החיים שלך. אנחנו מטפלים בזה ונחזור אליך עם הקובץ או עם החזר מלא.";
export const CV_CUSTOM_FAILURE_VIEW_TEXT = "חלה תקלה בהפקה. אנחנו מטפלים בזה ונחזור אליך.";

/** Parses a stored payload_json defensively. */
export function parsePayloadJson(raw: string | null | undefined): JobPayload {
  try {
    const v = JSON.parse(raw || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

// ---- Article image (doc_article_image) retry policy -------------------------------------------------

export const ARTICLE_IMAGE_MAX_ATTEMPTS = 3;

/** After a failed image generation: keep the delivery pending (retry on the next run) or give up and deliver without it. */
export function articleImageFailureStep(prevAttempts: number): { attempts: number; action: "retry" | "deliver_without_image" } {
  const attempts = (Number.isFinite(prevAttempts) && prevAttempts > 0 ? Math.floor(prevAttempts) : 0) + 1;
  return { attempts, action: attempts >= ARTICLE_IMAGE_MAX_ATTEMPTS ? "deliver_without_image" : "retry" };
}

/** Real image type from the first bytes (FLUX may answer PNG or WebP; JPEG is the fallback). */
export function sniffImageMime(bytes: Uint8Array): "image/png" | "image/webp" | "image/jpeg" {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "image/png";
  if (bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "image/webp";
  return "image/jpeg";
}

/** File extension for a stored image mime type (a WebP must not be served as .jpg). */
export function imageExtForMime(mime: string): "png" | "webp" | "jpg" {
  return mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
}
