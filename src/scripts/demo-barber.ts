/** "קו ישר": the scissors cross the paper, the slip drops, and the next service hangs behind it. */
import { gsap } from "gsap";
import { cinema, swipe } from "./demo-film";

export function start() {
  if (!cinema()) return;
  const roll = document.querySelector<HTMLElement>("[data-roll]")!;
  const slips = gsap.utils.toArray<HTMLElement>(".slip", roll);
  const btn = document.querySelector<HTMLButtonElement>(".cuts__next")!;
  const snips = roll.querySelector<SVGElement>(".snips")!;
  roll.classList.add("is-live");
  btn.hidden = false;
  let at = 0, busy = false;
  const stack = () => slips.forEach((s, i) => {
    const back = (i - at + slips.length) % slips.length;
    s.setAttribute("aria-hidden", String(back !== 0));
    gsap.set(s, { zIndex: slips.length - back, autoAlpha: back < 2 ? 1 : 0, x: 0, y: 0, rotation: 0 });
  });
  stack();
  const cut = () => {
    if (busy) return;
    busy = true;
    const slip = slips[at], W = roll.clientWidth, w = snips.getBoundingClientRect().width || 180;
    const [a, b] = [roll.querySelector(".snip--a"), roll.querySelector(".snip--b")];
    gsap.timeline({ onComplete() { at = (at + 1) % slips.length; stack(); busy = false; } })
      .set(snips, { autoAlpha: 1, x: -w, y: -w * 0.25 })
      .to(snips, { x: W, duration: 0.95, ease: "none" })
      .fromTo(a, { rotation: 16, svgOrigin: "90 50" }, { rotation: 1, duration: 0.12, repeat: 7, yoyo: true, ease: "sine.inOut" }, 0)
      .fromTo(b, { rotation: -16, svgOrigin: "90 50" }, { rotation: -1, duration: 0.12, repeat: 7, yoyo: true, ease: "sine.inOut" }, 0)
      .to(slip, { rotation: -5, transformOrigin: "100% 0%", duration: 0.55, ease: "power2.in" }, 0.35)
      .set(snips, { autoAlpha: 0 })
      .to(slip, { y: innerHeight, rotation: 14, x: -80, duration: 0.75, ease: "power2.in" }, 0.9);
  };
  btn.addEventListener("click", cut);
  swipe(roll, cut);
}
