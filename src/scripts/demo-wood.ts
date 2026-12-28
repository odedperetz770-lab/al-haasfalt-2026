/** "שבבים": push the plane along the board. Behind it the wood is clean, and shavings fly while it moves. */
import { gsap } from "gsap";
import { cinema } from "./demo-film";

export function start() {
  const moving = cinema();
  const plank = document.querySelector<HTMLElement>("[data-plank]")!;
  const range = plank.querySelector("input")!;
  const kinds = [...document.querySelectorAll<HTMLButtonElement>("[data-kind]")];
  const said = [...document.querySelectorAll<HTMLElement>(".said p")];
  let last = Number(range.value);
  const curl = (x: number) => {
    const c = document.createElement("i");
    c.className = "curl";
    c.style.left = `${x}%`;
    c.style.top = `${20 + Math.random() * 55}%`;
    plank.appendChild(c);
    const s = 0.6 + Math.random() * 0.9;
    gsap.fromTo(c, { scale: 0.2, rotation: Math.random() * 180 }, { scale: s, scaleY: s * 0.8, x: -40 - Math.random() * 150, y: (Math.random() - 0.5) * 160, rotation: `+=${200 + Math.random() * 300}`, duration: 0.9, ease: "power3.out" });
    gsap.to(c, { autoAlpha: 0, y: "+=60", duration: 0.7, delay: 1.1, onComplete: () => c.remove() });
  };
  const move = (v: number) => {
    plank.style.setProperty("--x", `${v}%`);
    if (moving && Math.abs(v - last) > 2.2 && plank.querySelectorAll(".curl").length < 26) { curl(v); last = v; }
  };
  range.addEventListener("input", () => { gsap.killTweensOf(range); move(Number(range.value)); });
  const pass = () => {
    if (!moving) return;
    range.value = "97";
    last = 97;
    gsap.fromTo(range, { value: 97 }, { value: 30, duration: 1.9, ease: "power2.inOut", onUpdate: () => move(Number(range.value)) });
  };
  kinds.forEach((b, i) => b.addEventListener("click", () => {
    kinds.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    said.forEach((p, k) => p.toggleAttribute("data-on", k === i));
    plank.dataset.wood = b.dataset.kind;
    pass();
  }));
  if (moving) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); pass(); } }, { threshold: 0.6 }).observe(plank);
}
