// Cloudflare R2 helpers for private CV file storage. Keys are random UUIDs -
// never derived from filenames, service request ids, or anything guessable.

export function generateStorageKey(originalFilename: string): string {
  const ext = originalFilename.includes(".") ? originalFilename.slice(originalFilename.lastIndexOf(".")) : "";
  return `cv/${crypto.randomUUID()}${ext}`;
}

export async function putCvFile(bucket: R2Bucket, key: string, data: ArrayBuffer, contentType: string): Promise<void> {
  await bucket.put(key, data, { httpMetadata: { contentType } });
}

export async function getCvFile(bucket: R2Bucket, key: string): Promise<R2ObjectBody | null> {
  return bucket.get(key);
}
