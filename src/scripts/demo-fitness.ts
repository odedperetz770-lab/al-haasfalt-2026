/** "סטודיו דופק": each way to train is a slab that falls, hits the floor and shakes the section. */
import { gsap } from "gsap";
import { cinema, swipe } from "./demo-film";

export function start() {
  const root = document.querySelector<HTMLElement>(".slabs")!;
  if (!cinema()) return;
  const slabs = gsap.utils.toArray<HTMLElement>(".slab", root);
  const btn = root.querySelector<HTMLButtonElement>(".slabs__next")!;
  root.classList.add("is-live");
  btn.hidden = false;
  let at = 0, busy = false;
  const mark = () => slabs.forEach((s, i) => s.setAttribute("aria-hidden", String(i !== at)));
  gsap.set(slabs.slice(1), { autoAlpha: 0 });
  mark();
  const drop = () => {
    if (busy) return;
    busy = true;
    const old = slabs[at], next = slabs[(at + 1) % slabs.length];
    at = (at + 1) % slabs.length;
    mark();
    gsap.set(next, { zIndex: 5, autoAlpha: 1, yPercent: -108, rotation: -2.5 });
    gsap.timeline({ onComplete() { gsap.set(old, { autoAlpha: 0, scaleY: 1 }); gsap.set(next, { zIndex: 1 }); busy = false; } })
      .to(next, { yPercent: 0, duration: 0.5, ease: "power4.in" })
      .to(old, { scaleY: 0.9, transformOrigin: "50% 100%", duration: 0.12 }, "-=.1")
      .to(next, { rotation: 0, duration: 0.14, ease: "power2.out" })
      .fromTo(next, { x: 0, y: 0 }, { keyframes: { x: [0, -16, 13, -8, 5, 0], y: [0, 14, -9, 6, -3, 0] }, duration: 0.5, ease: "none" }, "<")
      .from(next.querySelector(".slab__big"), { scaleY: 0.8, transformOrigin: "50% 100%", duration: 0.6, ease: "elastic.out(1.1, .4)" }, "<")
      .from(next.querySelectorAll("h3, p"), { autoAlpha: 0, x: 70, duration: 0.5, stagger: 0.08, ease: "power3.out" }, "<.1");
  };
  btn.addEventListener("click", drop);
  swipe(root, drop);
}
