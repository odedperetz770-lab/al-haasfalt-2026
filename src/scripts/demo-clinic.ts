/** "קליניקת מרווה": circles that breathe slowly, and answers that surface out of a soft blur. */
import { gsap } from "gsap";
import { cinema } from "./demo-film";

export function start() {
  const moving = cinema();
  const root = document.querySelector<HTMLElement>(".where")!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>(".areas button")];
  const cards = [...root.querySelectorAll<HTMLElement>(".answer")];
  if (moving) {
    const breath = gsap.fromTo(root.querySelectorAll(".breath span"), { scale: 0.72 }, { scale: 1.45, duration: 5, ease: "sine.inOut", yoyo: true, repeat: 11, stagger: 0.45, paused: true });
    new IntersectionObserver(([e]) => (e.isIntersecting ? breath.play() : breath.pause())).observe(root);
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => {
    const old = cards.findIndex((c) => c.hasAttribute("data-on"));
    if (old === i) return;
    tabs.forEach((x, k) => x.setAttribute("aria-pressed", String(k === i)));
    const swap = () => cards.forEach((c, k) => c.toggleAttribute("data-on", k === i));
    if (!moving) return swap();
    gsap.killTweensOf(cards);
    gsap.timeline()
      .to(cards[old], { autoAlpha: 0, filter: "blur(14px)", scale: 1.03, duration: 0.4, ease: "sine.in", clearProps: "all" })
      .add(swap)
      .fromTo(cards[i], { autoAlpha: 0, filter: "blur(18px)", scale: 0.96 }, { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: 0.9, ease: "sine.out", clearProps: "all" });
  }));
}
