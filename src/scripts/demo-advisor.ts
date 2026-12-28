/** "מפתח משכנתאות": sheets in a file. The top one turns over on its spine (on the right, as in a Hebrew file). */
import { gsap } from "gsap";
import { cinema, swipe } from "./demo-film";

export function start() {
  const root = document.querySelector<HTMLElement>(".file")!;
  const nav = root.querySelector<HTMLElement>(".file__nav")!;
  if (!cinema()) { nav.hidden = true; return; }
  const box = root.querySelector<HTMLElement>(".sheets")!;
  const sheets = gsap.utils.toArray<HTMLElement>(".sheet", box);
  box.classList.add("is-live");
  let order = sheets.map((_, i) => i), busy = false;
  // Lower sheets peek out a little, like paper that was put down by hand.
  const pile = (i: number) => ({ zIndex: 10 - i, rotation: [0, -1.4, 1.1, -0.6][i], x: [0, -10, 8, -4][i], y: [0, 8, 14, 18][i] });
  const lay = (dur: number) => order.forEach((s, i) => {
    sheets[s].setAttribute("aria-hidden", String(i !== 0));
    gsap.to(sheets[s], { ...pile(i), duration: dur, ease: "power2.out" });
  });
  lay(0);
  const go = (step: number) => {
    if (busy) return;
    busy = true;
    const done = () => { busy = false; };
    if (step > 0) {
      const top = sheets[order[0]];
      gsap.set(top, { zIndex: 20 });
      gsap.timeline({ onComplete: done })
        .to(top, { rotationY: 100, duration: 0.85, ease: "power2.in" })
        .add(() => { order = [...order.slice(1), order[0]]; lay(0.5); gsap.set(top, { rotationY: 0, ...pile(sheets.length - 1) }); }, "-=.12");
    } else {
      const last = sheets[order[order.length - 1]];
      order = [order[order.length - 1], ...order.slice(0, -1)];
      gsap.set(last, { rotationY: 100 });
      lay(0.5);
      gsap.set(last, { ...pile(0), zIndex: 20 });
      gsap.to(last, { rotationY: 0, duration: 0.95, ease: "power2.out", onComplete: done });
    }
  };
  root.querySelector(".file__next")!.addEventListener("click", () => go(1));
  root.querySelector(".file__prev")!.addEventListener("click", () => go(-1));
  swipe(box, go);
}
