/**
 * Sets a video's file. Our host answers a byte-range request with the whole file, and Safari on iPhone refuses to
 * play such a video, so the file is fetched whole and handed over as a blob. Falls back to the plain address, also
 * when the page's content policy (set in the Worker) has no `media-src blob:` and the browser refuses the blob.
 */
const files = new Map<string, Promise<string>>();

export async function setVideo(video: HTMLVideoElement, url: string): Promise<void> {
  if (video.dataset.file === url) return;
  video.dataset.file = url;
  if (!files.has(url)) files.set(url, fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => URL.createObjectURL(b)).catch(() => url));
  const src = await files.get(url)!;
  if (video.dataset.file !== url) return;
  video.src = src;
  if (src === url) return;
  video.preload = "auto";
  const refused = await new Promise<boolean>((done) => {
    video.addEventListener("loadedmetadata", () => done(false), { once: true });
    video.addEventListener("error", () => done(true), { once: true });
    setTimeout(() => done(false), 1500);
  });
  if (!refused) return;
  files.set(url, Promise.resolve(url));
  if (video.dataset.file === url) video.src = url;
}
