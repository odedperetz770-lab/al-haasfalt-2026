/** "שולחן פתוח": a plate rolls off the table and the next one is served. */
import { gsap } from "gsap";
import { cinema, swipe } from "./demo-film";

function plates(root: HTMLElement) {
  const items = gsap.utils.toArray<HTMLElement>(".dish", root);
  const count = root.querySelector(".dishes__at")!;
  let at = 0, busy = false;
  gsap.set(items.slice(1), { autoAlpha: 0 });
  root.classList.add("is-live");
  const go = (step: number) => {
    if (busy) return;
    busy = true;
    const next = (at + step + items.length) % items.length;
    const out = items[at], into = items[next];
    const w = innerWidth;
    gsap.set(root, { "--next": into.dataset.tone! });
    gsap.set(into, { autoAlpha: 1 });
    gsap.timeline({ onComplete() { gsap.set(root, { "--tone": into.dataset.tone!, "--r": "0%" }); gsap.set(out, { autoAlpha: 0 }); busy = false; } })
      .fromTo(root, { "--r": "0%" }, { "--r": "150%", duration: 1.25, ease: "power2.inOut" }, 0)
      .fromTo(out.querySelector(".plate"), { x: 0, rotation: 0 }, { x: -step * w * 0.9, rotation: -step * 200, duration: 1, ease: "power2.in" }, 0)
      .fromTo(into.querySelector(".plate"), { x: step * w * 0.95, rotation: step * 240 }, { x: 0, rotation: 0, duration: 1.25, ease: "power3.out" }, 0.45)
      .to(out.querySelectorAll("h3 span, p span"), { yPercent: -115, duration: 0.45, stagger: 0.05, ease: "power2.in" }, 0)
      .fromTo(into.querySelectorAll("h3 span, p span"), { yPercent: 115 }, { yPercent: 0, duration: 0.8, stagger: 0.07, ease: "power3.out" }, 0.85);
    at = next;
    count.textContent = `${at + 1} מתוך ${items.length}`;
    items.forEach((d, i) => d.setAttribute("aria-hidden", String(i !== at)));
  };
  items.forEach((d, i) => d.setAttribute("aria-hidden", String(i !== 0)));
  root.querySelector(".dishes__next")!.addEventListener("click", () => go(1));
  root.querySelector(".dishes__prev")!.addEventListener("click", () => go(-1));
  swipe(root, go);
}

export function start() {
  const dishes = document.querySelector<HTMLElement>(".dishes");
  if (cinema() && dishes) plates(dishes);
}
