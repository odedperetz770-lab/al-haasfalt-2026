/** Client files, straight to R2 in 8MB parts. A dropped connection continues from the last part. */
import { inspectUpload } from "../upload-security.ts";
import { fileKind, fileProblem, PART_BYTES, partCount, type FileKind } from "../../data/site-order.ts";
import { fileById, listFiles, type Db, type FileRow, type OrderRow } from "./db.ts";

export interface Bucket {
  createMultipartUpload(key: string, o?: unknown): Promise<{ uploadId: string }>;
  resumeMultipartUpload(key: string, uploadId: string): {
    uploadPart(n: number, body: ArrayBuffer): Promise<{ partNumber: number; etag: string }>;
    complete(parts: { partNumber: number; etag: string }[]): Promise<{ size: number }>;
    abort(): Promise<void>;
  };
  get(key: string): Promise<{ body: ReadableStream | null; size: number } | null>;
  delete(key: string): Promise<unknown>;
}

export type Out<T> = { ok: true; value: T } | { ok: false; error: string; status: number };
const no = (error: string, status = 400) => ({ ok: false as const, error, status });
const safeName = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u001f/\\]/g, "").trim().slice(-120) : "");

export async function startFile(db: Db, bucket: Bucket, order: OrderRow, raw: { name?: unknown; type?: unknown; size?: unknown }, now: string): Promise<Out<{ id: string; partBytes: number; have: number[] }>> {
  const name = safeName(raw.name);
  const type = String(raw.type ?? "").toLowerCase();
  const size = Number(raw.size);
  if (!name) return no("חסר שם לקובץ.");
  const files = await listFiles(db, order.id);
  const same = files.find((f) => !f.done && f.name === name && f.size === size && f.type === type);
  if (same) return { ok: true, value: { id: same.id, partBytes: PART_BYTES, have: Object.keys(JSON.parse(same.parts)).map(Number) } };
  const count: Record<FileKind, number> = { image: 0, video: 0, doc: 0 };
  for (const f of files) count[f.kind]++;
  const problem = fileProblem({ type, size }, count);
  if (problem) return no(problem);
  const id = crypto.randomUUID();
  const key = `site-orders/${order.id}/${id}`;
  const { uploadId } = await bucket.createMultipartUpload(key, { httpMetadata: { contentType: type } });
  await db
    .prepare(`INSERT INTO site_order_files (id, order_id, kind, name, type, size, r2_key, upload_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, order.id, fileKind(type), name, type, size, key, uploadId, now)
    .run();
  return { ok: true, value: { id, partBytes: PART_BYTES, have: [] } };
}

export async function putPart(db: Db, bucket: Bucket, order: OrderRow, id: string, n: number, body: ArrayBuffer): Promise<Out<true>> {
  const f = await fileById(db, order.id, id);
  if (!f || f.done || !f.upload_id) return no("הקובץ לא נמצא.", 404);
  const total = partCount(f.size);
  const want = n === total ? f.size - PART_BYTES * (total - 1) : PART_BYTES;
  if (!Number.isInteger(n) || n < 1 || n > total || body.byteLength !== want) return no("חלק לא תקין של הקובץ.");
  // The first bytes say what the file really is, whatever its name claims.
  if (n === 1) {
    const check = inspectUpload({ filename: f.name, declaredType: f.type, bytes: new Uint8Array(body), maxBytes: PART_BYTES });
    if (check.decision === "REJECT") {
      await removeFile(db, bucket, order, id);
      return no("תוכן הקובץ לא תואם לסוג שלו, ולכן הוא לא נשמר.");
    }
  }
  const part = await bucket.resumeMultipartUpload(f.r2_key, f.upload_id).uploadPart(n, body);
  // json_set and not read-then-write: parts can arrive together.
  await db.prepare(`UPDATE site_order_files SET parts = json_set(parts, ?, ?) WHERE id = ?`).bind(`$."${n}"`, part.etag, id).run();
  return { ok: true, value: true };
}

export async function finishFile(db: Db, bucket: Bucket, order: OrderRow, id: string): Promise<Out<{ id: string; name: string }>> {
  const f = await fileById(db, order.id, id);
  if (!f) return no("הקובץ לא נמצא.", 404);
  if (f.done) return { ok: true, value: { id, name: f.name } };
  const parts = Object.entries(JSON.parse(f.parts) as Record<string, string>).map(([n, etag]) => ({ partNumber: Number(n), etag })).sort((a, b) => a.partNumber - b.partNumber);
  if (parts.length !== partCount(f.size)) return no("ההעלאה לא הושלמה. אפשר לבחור את הקובץ שוב, והיא תמשיך מאותה נקודה.", 409);
  await bucket.resumeMultipartUpload(f.r2_key, f.upload_id!).complete(parts);
  await db.prepare(`UPDATE site_order_files SET done = 1, upload_id = NULL WHERE id = ?`).bind(id).run();
  return { ok: true, value: { id, name: f.name } };
}

export async function removeFile(db: Db, bucket: Bucket, order: Pick<OrderRow, "id">, id: string): Promise<void> {
  const f = await fileById(db, order.id, id);
  if (!f) return;
  await dropObject(bucket, f);
  await db.prepare(`DELETE FROM site_order_files WHERE id = ?`).bind(id).run();
}

const dropObject = async (bucket: Bucket, f: FileRow) => {
  if (f.done) await bucket.delete(f.r2_key);
  else if (f.upload_id) await bucket.resumeMultipartUpload(f.r2_key, f.upload_id).abort().catch(() => {});
};

export async function removeAllFiles(db: Db, bucket: Bucket, orderId: string): Promise<number> {
  const files = await listFiles(db, orderId);
  for (const f of files) await removeFile(db, bucket, { id: orderId }, f.id);
  return files.length;
}
