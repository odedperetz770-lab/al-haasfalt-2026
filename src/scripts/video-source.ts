/**
 * Sets a video's file. Our host answers a byte-range request with the whole file, and Safari on iPhone refuses to
 * play such a video, so the file is fetched whole and handed over as a blob. Falls back to the plain address.
 */
const files = new Map<string, Promise<string>>();

export async function setVideo(video: HTMLVideoElement, url: string): Promise<void> {
  if (video.dataset.file === url) return;
  video.dataset.file = url;
  if (!files.has(url)) files.set(url, fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => URL.createObjectURL(b)).catch(() => url));
  const src = await files.get(url)!;
  if (video.dataset.file === url) video.src = src;
}
