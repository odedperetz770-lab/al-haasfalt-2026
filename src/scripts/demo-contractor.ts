/** "קור וזרם": raising a breaker lights the room on that service. Works as plain buttons without motion. */
import { gsap } from "gsap";
import { cinema } from "./demo-film";

export function start() {
  const moving = cinema();
  const board = document.querySelector<HTMLElement>(".board")!;
  const arms = [...board.querySelectorAll<HTMLButtonElement>(".brk")];
  const cards = [...board.querySelectorAll<HTMLElement>(".svc")];
  const show = (i: number) => {
    arms.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    const swap = () => cards.forEach((c, k) => c.toggleAttribute("data-on", k === i));
    if (!moving) return swap();
    // The lamp dies, blinks twice like an old filament, and holds.
    gsap.killTweensOf(board);
    gsap.timeline()
      .to(board, { "--lamp": 0.06, duration: 0.09 })
      .add(swap)
      .to(board, { "--lamp": 0.7, duration: 0.05 }, "+=.16").to(board, { "--lamp": 0.18, duration: 0.06 })
      .to(board, { "--lamp": 0.85, duration: 0.05 }, "+=.05").to(board, { "--lamp": 0.45, duration: 0.05 })
      .to(board, { "--lamp": 1, duration: 0.5, ease: "power2.out" });
    gsap.fromTo(cards[i].children, { x: 50, autoAlpha: 0 }, { x: 0, autoAlpha: 1, clearProps: "all", duration: 0.55, stagger: 0.07, delay: 0.32, ease: "power3.out" });
  };
  arms.forEach((b, i) => b.addEventListener("click", () => show(i)));
}
