/** "עלי כותרת": pull a petal, it falls, and the bouquet for that occasion appears. The flower grows back at the end. */
import { gsap } from "gsap";
import { cinema } from "./demo-film";

export function start() {
  const moving = cinema();
  const petals = [...document.querySelectorAll<HTMLButtonElement>(".petal")];
  const cards = [...document.querySelectorAll<HTMLElement>(".answers article")];
  const turn = (i: number) => (i * 360) / petals.length;
  const show = (i: number) => {
    petals.forEach((p, k) => p.setAttribute("aria-pressed", String(k === i)));
    cards.forEach((c, k) => c.toggleAttribute("data-on", k === i));
    if (moving) gsap.fromTo(cards[i].children, { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, clearProps: "all", duration: 0.6, stagger: 0.08, ease: "power3.out" });
  };
  if (moving) {
    petals.forEach((p, i) => gsap.set(p, { rotation: turn(i), transformOrigin: "50% 100%" }));
    gsap.from(petals, { scale: 0, duration: 0.9, stagger: 0.07, ease: "back.out(1.4)", scrollTrigger: { trigger: ".daisy", start: "top 75%" } });
  }
  petals.forEach((p, i) => p.addEventListener("click", () => {
    show(i);
    if (!moving || gsap.isTweening(p)) return;
    const side = Math.sin((turn(i) * Math.PI) / 180) >= 0 ? 1 : -1;
    gsap.timeline()
      .set(p, { zIndex: 4 })
      .to(p, { scale: 1.08, duration: 0.14, ease: "power2.out" })
      .to(p, { y: 460, duration: 1.7, ease: "power1.in" }, 0.14)
      .to(p, { x: side * 90, duration: 0.85, repeat: 1, yoyo: true, ease: "sine.inOut" }, 0.14)
      .to(p, { rotation: turn(i) + side * 130, duration: 1.7, ease: "sine.inOut" }, 0.14)
      .to(p, { autoAlpha: 0, duration: 0.4 }, 1.45)
      .set(p, { x: 0, y: 0, rotation: turn(i), scale: 0, zIndex: 0, autoAlpha: 1 })
      .to(p, { scale: 1, duration: 0.9, ease: "back.out(1.4)" }, "+=.5");
  }));
}
