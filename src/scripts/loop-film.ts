/**
 * Quiet looping films behind content: <video data-loop="id" data-wide data-tall>. The still picture under the film
 * stays until the film really plays. A film loads only near the screen, plays only on screen, and never when the
 * visitor asked for less motion (system setting, the site's own stop-motion switch, or data saver).
 * [data-loop-pause="id"] is its pause button. Other scripts hold a film with the "ah:loop" event {id, stopped}.
 */
import { setVideo } from "./video-source";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const html = document.documentElement;
/** The film waits for the page itself: pictures and text come first on a slow phone. */
const loaded = new Promise<void>((r) => (document.readyState === "complete" ? r() : addEventListener("load", () => r(), { once: true })));
const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

document.querySelectorAll<HTMLVideoElement>("video[data-loop]").forEach((v) => {
  const id = v.dataset.loop!;
  const btn = document.querySelector<HTMLButtonElement>(`[data-loop-pause="${id}"]`);
  let near = false, seen = false, stopped = false;
  const still = () => saver || calm.matches || html.classList.contains("ah-stop-motion");
  const sync = async () => {
    const off = still();
    v.hidden = off;
    if (btn) {
      btn.hidden = off;
      btn.textContent = stopped ? "▶" : "❚❚";
      btn.setAttribute("aria-label", stopped ? "הפעלת הסרט" : "עצירת הסרט");
    }
    if (near && !off && !stopped) await loaded;
    if (near && !still() && !stopped) await setVideo(v, matchMedia("(max-width: 767px)").matches ? v.dataset.tall! : v.dataset.wide!);
    if (seen && !still() && !stopped && v.src) v.play().catch(() => {});
    else v.pause();
  };
  v.addEventListener("playing", () => v.classList.add("is-live"));
  btn?.addEventListener("click", () => { stopped = !stopped; sync(); });
  document.addEventListener("ah:loop", (e) => {
    const d = (e as CustomEvent<{ id: string; stopped: boolean }>).detail;
    if (d.id === id && d.stopped !== stopped) { stopped = d.stopped; sync(); }
  });
  calm.addEventListener("change", sync);
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ["class"] });
  new IntersectionObserver((es) => { near = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: "300px 0px" }).observe(v.parentElement!);
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.15 }).observe(v.parentElement!);
  sync();
});
