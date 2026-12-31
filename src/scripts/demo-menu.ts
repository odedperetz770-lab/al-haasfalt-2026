/**
 * The menu of a demo site and the way it moves between places (Oded, 29.12.2026: "תפריטים, תנועה, מעברים").
 * Every trade turns the page its own way: tiles flip, vent slats close, a door shuts and opens, a spotlight narrows.
 */
import { gsap } from "gsap";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
type Turn = { n: number; css: (i: number) => string; in: (el: HTMLElement[]) => gsap.core.Timeline; out: (el: HTMLElement[]) => gsap.core.Timeline };
const T = (el: HTMLElement[], from: gsap.TweenVars, to: gsap.TweenVars) => gsap.timeline().fromTo(el, from, { duration: 0.42, ease: "power2.in", ...to });
const box = (l: number, t: number, w: number, h: number) => `left:${l}%;top:${t}%;width:calc(${w}% + 1px);height:calc(${h}% + 1px);`;
const wide = () => innerWidth > innerHeight;

const TURNS: Record<string, () => Turn> = {
  tiles: () => {
    const c = wide() ? 6 : 4, r = wide() ? 4 : 7, late = { amount: 0.34, grid: [r, c] as [number, number], from: "end" as const };
    return {
      n: c * r, css: (i) => box((i % c) * (100 / c), Math.floor(i / c) * (100 / r), 100 / c, 100 / r) + `filter:brightness(${1 + ((i * 7) % 5) * 0.045});`,
      in: (e) => T(e, { rotationY: -92, transformPerspective: 900 }, { rotationY: 0, stagger: late }),
      out: (e) => T(e, { rotationY: 0 }, { rotationY: 92, stagger: late, ease: "power2.out" }),
    };
  },
  // a wall is built in courses and comes down again
  renovation: () => {
    const c = wide() ? 7 : 4, r = wide() ? 8 : 12;
    return {
      n: r * (c + 1), css: (i) => { const y = Math.floor(i / (c + 1)), x = (i % (c + 1)) - (y % 2) * 0.5; return box(x * (100 / c), y * (100 / r), 100 / c, 100 / r) + `filter:brightness(${1 + ((i * 7) % 5) * 0.05});`; },
      in: (e) => T(e, { y: -160, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.24, stagger: { amount: 0.36, from: "end" } }),
      out: (e) => T(e, {}, { y: () => innerHeight * 0.9, rotation: (i) => ((i * 37) % 50) - 25, autoAlpha: 0, duration: 0.5, stagger: { amount: 0.34 } }),
    };
  },
  contractor: () => ({
    n: 11, css: (i) => box(0, i * (100 / 11), 100, 100 / 11),
    in: (e) => T(e, { scaleY: 0, transformOrigin: "50% 0%" }, { scaleY: 1, stagger: 0.02 }),
    out: (e) => T(e, { transformOrigin: "50% 100%" }, { scaleY: 0, stagger: 0.02, ease: "power2.out" }),
  }),
  clinic: () => ({
    n: 1, css: () => box(0, 0, 100, 100),
    in: (e) => T(e, { clipPath: "circle(0% at 36% 52%)" }, { clipPath: "circle(120% at 36% 52%)", duration: 0.7, ease: "sine.inOut" }),
    out: (e) => T(e, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.6, ease: "sine.out" }),
  }),
  advisor: () => ({
    n: 2, css: (i) => box(i * 50, 0, 50, 100) + "box-shadow:inset 0 0 0 1px var(--acc);",
    in: (e) => T(e, { rotationY: (i) => (i ? 95 : -95), transformPerspective: 1600, transformOrigin: (i) => (i ? "100% 50%" : "0% 50%") }, { rotationY: 0, duration: 0.6, ease: "power3.in" }),
    out: (e) => T(e, {}, { rotationY: (i) => (i ? 95 : -95), duration: 0.8, ease: "power2.inOut" }),
  }),
  fitness: () => ({
    n: 5, css: (i) => box(i * 20, 0, 20, 100) + (i === 2 ? "background:var(--acc);" : ""),
    in: (e) => T(e, { yPercent: -102 }, { yPercent: 0, duration: 0.34, stagger: 0.05, ease: "power4.in" }),
    out: (e) => T(e, {}, { yPercent: 102, duration: 0.4, stagger: 0.04, ease: "power3.in" }),
  }),
  catering: () => ({
    n: 1, css: () => box(-10, -12, 120, 124),
    in: (e) => T(e, { yPercent: 104, borderRadius: "50% 50% 0 0 / 22% 22% 0 0" }, { yPercent: 0, duration: 0.6, ease: "power3.inOut" }),
    out: (e) => T(e, { borderRadius: "0 0 50% 50% / 0 0 22% 22%" }, { yPercent: -104, duration: 0.65, ease: "power3.inOut" }),
  }),
  flowers: () => ({
    n: 8, css: (i) => (i === 7 ? "left:50%;top:50%;width:260vmax;height:260vmax;margin:-130vmax;" : `left:${[8, 78, 40, 16, 88, 58, 30][i]}%;top:${[18, 12, 46, 82, 70, 94, 4][i]}%;width:78vmax;height:78vmax;margin:-39vmax;background:${["#f7ccd6", "#fbe3e4", "#f1aebd", "#fdeeee", "#f6bfcb", "#fbdfe2", "#f4b8c6"][i]};`) + "border-radius:50%;",
    in: (e) => T(e, { scale: 0 }, { scale: 1, duration: 0.42, stagger: 0.035, ease: "power2.out" }),
    out: (e) => T([...e].reverse(), {}, { scale: 0, duration: 0.36, stagger: 0.025, ease: "power2.in" }),
  }),
  wood: () => ({
    n: 1, css: () => box(-8, 0, 116, 100) + "background:linear-gradient(90deg,#a77c4a,#f1d6a6 3%,#c9a06a 5%,var(--base) 8% 92%,#c9a06a 95%,#f1d6a6 97%,#a77c4a);",
    in: (e) => T(e, { xPercent: 104 }, { xPercent: 0, duration: 0.6, ease: "power2.inOut" }),
    out: (e) => T(e, {}, { xPercent: -104, duration: 0.65, ease: "power2.inOut" }),
  }),
  barber: () => ({
    n: 9, css: (i) => box(-20 + i * 15.6, 0, 15.8, 100) + `transform-origin:50% 50%;background:${["#f3f1ec", "#c5282f", "var(--base)"][i % 3]};`,
    in: (e) => T(e, { skewX: -14, scaleX: 0 }, { scaleX: 1, duration: 0.42, stagger: { each: 0.035, from: "end" } }),
    out: (e) => T(e, {}, { scaleX: 0, duration: 0.42, stagger: { each: 0.035, from: "end" }, ease: "power2.out" }),
  }),
  stage: () => ({
    n: 1, css: () => box(0, 0, 100, 100) + "background:radial-gradient(circle at 36% 52%, transparent var(--r), #060506 calc(var(--r) + 2px));",
    in: (e) => T(e, { "--r": "90vmax" }, { "--r": "-1vmax", duration: 0.6, ease: "power2.inOut" }),
    out: (e) => T(e, { "--r": "-1vmax" }, { "--r": "90vmax", duration: 0.8, ease: "power2.in" }),
  }),
};

export function menu() {
  const root = document.documentElement, page = document.querySelector<HTMLElement>("[data-demo-page] .page")!;
  const top = page.querySelector<HTMLElement>(".top")!, nav = top.querySelector("nav")!, links = [...nav.querySelectorAll("a")];
  const kind = document.querySelector<HTMLElement>(".demo-intro")!.dataset.motion!;
  const film = page.querySelector<HTMLElement>(".film"), clips = film?.dataset.film?.split(",") ?? [];

  const cover = Object.assign(document.createElement("div"), { className: "turn", ariaHidden: "true" });
  page.appendChild(cover);
  let busy = false, later: (() => void) | null = null;
  /** Covers the screen, changes what is behind it, and opens it again. */
  const turn = async (change: () => void) => {
    if (calm) return change();
    if (busy) { later = change; return; } // a quick press is kept, never lost
    busy = true;
    const t = TURNS[kind]();
    cover.innerHTML = Array.from({ length: t.n }, (_, i) => `<i style="${t.css(i)}"></i>`).join("");
    const el = [...cover.children] as HTMLElement[];
    cover.style.visibility = "visible";
    await t.in(el);
    change();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await t.out(el);
    cover.style.visibility = "hidden";
    cover.innerHTML = "";
    busy = false;
    if (later) { const next = later; later = null; void turn(next); }
  };

  const sheet = document.createElement("div");
  sheet.className = "menu";
  sheet.id = "demo-menu";
  sheet.inert = true;
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "תפריט");
  const pic = (i: number) => links[i].dataset.pic ?? clips[i % clips.length];
  sheet.innerHTML = `<div class="menu__pics" aria-hidden="true">${links.map((_, i) => `<img src="/videos/demo/${pic(i)}-wide.webp" alt="" loading="lazy">`).join("")}</div>
    <ul>${links.map((a, i) => `<li><a href="${a.getAttribute("href")}"><img src="/videos/demo/${pic(i)}-wide.webp" alt="" loading="lazy"><b>${a.textContent}</b>${a.dataset.note ? `<small>${a.dataset.note}</small>` : ""}</a></li>`).join("")}</ul>
    ${nav.dataset.foot ? `<p class="menu__foot">${nav.dataset.foot}</p>` : ""}`;
  const face = getComputedStyle(page.querySelector("section:not(.film) h2")!);
  sheet.style.setProperty("--head", face.fontFamily);
  sheet.style.setProperty("--head-weight", face.fontWeight);
  page.appendChild(sheet);
  const pics = [...sheet.querySelectorAll<HTMLElement>(".menu__pics img")], rows = [...sheet.querySelectorAll<HTMLAnchorElement>("li a")];
  const show = (i: number) => { pics.forEach((p, k) => p.toggleAttribute("data-on", k === i)); rows.forEach((r, k) => r.toggleAttribute("data-on", k === i)); };
  rows.forEach((r, i) => { r.addEventListener("pointerenter", () => show(i)); r.addEventListener("focus", () => show(i)); });

  const burger = document.createElement("button");
  burger.type = "button";
  burger.className = "top__menu";
  burger.innerHTML = "<span>תפריט</span><i></i><i></i>";
  burger.setAttribute("aria-controls", "demo-menu");
  top.appendChild(burger);
  let open = false;
  const set = (on: boolean) => {
    open = on;
    top.classList.toggle("is-open", on);
    root.classList.toggle("menu-open", on);
    sheet.classList.toggle("is-on", on);
    sheet.inert = !on;
    [...page.children].forEach((x) => { if (x !== top && x !== sheet && x !== cover) (x as HTMLElement).inert = on; });
    burger.setAttribute("aria-expanded", String(on));
    burger.firstElementChild!.textContent = on ? "סגירה" : "תפריט";
    if (!on) return;
    show(Math.max(0, here));
    if (!calm) gsap.fromTo(rows, { y: 46, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.07, delay: 0.25, ease: "power3.out" });
  };
  burger.setAttribute("aria-expanded", "false");
  burger.addEventListener("click", () => turn(() => set(!open)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && open) turn(() => { set(false); burger.focus(); }); });

  // every link inside the sample turns the page
  page.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const to = document.querySelector<HTMLElement>(a.getAttribute("href")!);
    turn(() => {
      if (open) set(false);
      const note = to?.previousElementSibling; // the owner's note above a part, when it is on
      (note?.matches(".why:not([hidden])") ? note : to)?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
      solid();
    });
  });

  let here = -1;
  const places = links.map((a) => page.querySelector<HTMLElement>(a.getAttribute("href")!));
  const solid = () => {
    top.classList.toggle("is-solid", scrollY > (film ? film.offsetTop + film.offsetHeight - 90 : 40));
    let best = -1e9;
    here = -1;
    places.forEach((p, i) => { const y = p?.getBoundingClientRect().top ?? 1e9; if (y < innerHeight * 0.45 && y > best) { best = y; here = i; } });
    links.forEach((a, i) => (i === here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  addEventListener("scroll", solid, { passive: true });
  solid();
}
