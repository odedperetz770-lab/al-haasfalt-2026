// Free revision of an AI-written document (article, proofreading): the decision
// and the storage steps, kept apart from the worker so they can be tested with a
// D1 stand-in. Agreements and letters (built from form fields) are never re-made
// here; they stay with Oded's one-tap link.

import type { D1Database } from "@cloudflare/workers-types";
import { MAX_REVISION_SUBMISSIONS } from "./revision-window";
import { ARTICLE_SYSTEM, articleFixture, articlePrompt, parseArticleReply, type ArticleInput } from "./documents-articles";
import { PROOFREAD_SYSTEM, isProofreadTone, parseProofreadReply, proofreadFixture, proofreadPrompt, type ProofreadTone } from "./documents-proofread";

export interface RevisionNote { at: string; message: string }

/** Article / proofreading orders whose stored input is enough to write the text again. */
export function canAutoRevise(payload: Record<string, any>): boolean {
  if (payload.docKind === "article") return !!payload.values && typeof payload.values === "object";
  if (payload.docKind === "proofread") return typeof payload.proofread?.original === "string";
  return false;
}

/**
 * True when the document really went out to the customer: deliverDocument stamps
 * payload.deliveredAt; older orders are recognised by the delivery event. A secure
 * link alone proves nothing (the payment email carries one too).
 */
export async function wasDocumentDelivered(db: D1Database, id: string, payloadJson: string | null | undefined): Promise<boolean> {
  try {
    if (JSON.parse(payloadJson || "{}")?.deliveredAt) return true;
  } catch {}
  const ev = await db
    .prepare(
      `SELECT 1 AS x FROM event_log
       WHERE request_id = ? AND event_type = 'EMAIL_SENT'
         AND json_extract(metadata_json, '$.action') IN ('approve_document', 'auto_deliver_document') LIMIT 1`,
    )
    .bind(id)
    .first<{ x: number }>();
  return !!ev;
}

export function docRevisionNoteTexts(payload: Record<string, any>): string[] {
  return (Array.isArray(payload.revisionNotes) ? payload.revisionNotes : []).map((n: any) => String(n?.message ?? "")).filter(Boolean);
}

/**
 * One atomic statement: the order goes to PAID, the note is appended (at most
 * MAX_REVISION_SUBMISSIONS are kept) and the job is set, only if no job is
 * pending. Returns null when a job is already there.
 */
export async function claimDocRevision(
  db: D1Database,
  id: string,
  message: string,
  origin: string,
  nowIso = new Date().toISOString(),
): Promise<{ previousNotes: RevisionNote[] } | null> {
  const row = await db.prepare("SELECT payload_json FROM service_requests WHERE id = ?").bind(id).first<{ payload_json: string }>();
  let payload: Record<string, any> = {};
  try { payload = JSON.parse(row?.payload_json || "{}"); } catch {}
  const previousNotes: RevisionNote[] = Array.isArray(payload.revisionNotes) ? payload.revisionNotes : [];
  const notes = [...previousNotes, { at: nowIso, message }].slice(-MAX_REVISION_SUBMISSIONS);
  const job = { kind: "doc_revision", requirePaid: true, origin };
  const res = await db
    .prepare(
      `UPDATE service_requests
         SET status = 'PAID',
             payload_json = json_set(payload_json, '$.revisionNotes', json(?), '$.aiJob', json(?)),
             updated_at = ?
       WHERE id = ? AND json_extract(payload_json, '$.aiJob') IS NULL`,
    )
    .bind(JSON.stringify(notes), JSON.stringify(job), nowIso, id)
    .run();
  return ((res as any)?.meta?.changes ?? 0) === 1 ? { previousNotes } : null;
}

/** Undo claimDocRevision when the quota refused the submission after all. */
export async function rollbackDocRevision(db: D1Database, id: string, previousStatus: string, previousNotes: RevisionNote[]): Promise<void> {
  await db
    .prepare(
      `UPDATE service_requests
         SET status = ?, payload_json = json_set(json_remove(payload_json, '$.aiJob'), '$.revisionNotes', json(?)), updated_at = ?
       WHERE id = ? AND json_extract(payload_json, '$.aiJob.kind') = 'doc_revision'`,
    )
    .bind(previousStatus, JSON.stringify(previousNotes), new Date().toISOString(), id)
    .run();
}

export type DocGenerate = (
  task: "article_writing" | "document_proofreading",
  args: { system: string; prompt: string; json: true; maxTokens: number },
  fixture: () => string,
) => Promise<string>;

/**
 * Writes the article / proofreading again with the customer's notes in the prompt
 * (same task, system prompt and limits as at intake). Returns the new payload, or
 * null when the order is not one of those kinds. The article image is kept as is.
 */
export async function regenerateDocPayload(payload: Record<string, any>, gen: DocGenerate): Promise<Record<string, any> | null> {
  const notes = docRevisionNoteTexts(payload);
  if (payload.docKind === "article" && canAutoRevise(payload)) {
    const input = payload.values as ArticleInput;
    const reply = await gen("article_writing", { system: ARTICLE_SYSTEM, prompt: articlePrompt(input, notes), json: true, maxTokens: 8000 }, () => articleFixture(input));
    return { ...payload, article: parseArticleReply(reply, input) };
  }
  if (payload.docKind === "proofread" && canAutoRevise(payload)) {
    const original: string = payload.proofread.original;
    const tone: ProofreadTone = isProofreadTone(payload.values?.tone) ? payload.values.tone : "keep";
    const reply = await gen("document_proofreading", { system: PROOFREAD_SYSTEM, prompt: proofreadPrompt(original, tone, notes), json: true, maxTokens: 12000 }, () => proofreadFixture(original));
    return { ...payload, proofread: parseProofreadReply(reply, original, tone) };
  }
  return null;
}
