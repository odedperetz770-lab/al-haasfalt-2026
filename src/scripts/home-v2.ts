/**
 * Home v2 behaviour (19.12.2026): field/legal switch, slider, menu, scroll reveal.
 * Plain DOM, no libraries. Everything respects prefers-reduced-motion.
 */
type World = "field" | "legal";

const STORAGE_KEY = "ah-world";
const INTERVAL = 5000;
const TOUCH_RESUME = 4000;
const root = document.documentElement;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

const currentWorld = (): World => (root.getAttribute("data-world") === "legal" ? "legal" : "field");

/* ── Slider ───────────────────────────────────────────── */
class Slider {
  el: HTMLElement;
  slides: HTMLElement[];
  dots: HTMLButtonElement[];
  toggleBtn: HTMLButtonElement | null;
  index = 0;
  timer: number | undefined;
  holds = new Set<string>();
  userStopped = false;
  touchX = 0;
  touchY = 0;
  touchTimer: number | undefined;

  constructor(el: HTMLElement) {
    this.el = el;
    this.slides = [...el.querySelectorAll<HTMLElement>("[data-hv-slide]")];
    this.dots = [...el.querySelectorAll<HTMLButtonElement>("[data-hv-dot]")];
    this.toggleBtn = el.querySelector<HTMLButtonElement>("[data-hv-toggle]");
    el.style.setProperty("--hv-interval", `${INTERVAL}ms`);

    el.querySelector("[data-hv-next]")?.addEventListener("click", () => this.go(this.index + 1, true));
    el.querySelector("[data-hv-prev]")?.addEventListener("click", () => this.go(this.index - 1, true));
    this.dots.forEach((d, i) => d.addEventListener("click", () => this.go(i, true)));
    this.toggleBtn?.addEventListener("click", () => {
      this.userStopped = !this.userStopped;
      this.toggleBtn!.setAttribute("aria-pressed", String(this.userStopped));
      this.toggleBtn!.setAttribute("aria-label", this.userStopped ? "הפעלת ההחלפה האוטומטית" : "עצירת ההחלפה האוטומטית");
      this.schedule();
    });

    // Pause on hover (mouse), on keyboard focus inside, and while a finger is on it.
    el.addEventListener("mouseenter", () => this.hold("hover"));
    el.addEventListener("mouseleave", () => this.release("hover"));
    el.addEventListener("focusin", (e) => {
      if ((e.target as HTMLElement).matches(":focus-visible")) this.hold("focus");
    });
    el.addEventListener("focusout", (e) => {
      if (!el.contains(e.relatedTarget as Node)) this.release("focus");
    });
    el.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      this.touchX = t.clientX;
      this.touchY = t.clientY;
      window.clearTimeout(this.touchTimer);
      this.hold("touch");
    }, { passive: true });
    el.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0];
      const dx = t.clientX - this.touchX;
      const dy = t.clientY - this.touchY;
      // RTL: the next slide comes from the left, so a swipe to the right shows it.
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) this.go(this.index + (dx > 0 ? 1 : -1), true);
      this.touchTimer = window.setTimeout(() => this.release("touch"), TOUCH_RESUME);
    }, { passive: true });
    el.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); this.go(this.index + 1, true); }
      else if (e.key === "ArrowRight") { e.preventDefault(); this.go(this.index - 1, true); }
    });
  }

  visible(): boolean {
    return this.el.offsetParent !== null;
  }

  hold(reason: string) {
    this.holds.add(reason);
    this.schedule();
  }

  release(reason: string) {
    if (!this.holds.delete(reason)) return;
    this.schedule(true);
  }

  playing(): boolean {
    return !reduced.matches && !this.userStopped && !document.hidden && this.visible() && this.slides.length > 1;
  }

  /** (Re)arms the timer. `restart` starts a full interval again after a pause. */
  schedule(restart = false) {
    window.clearTimeout(this.timer);
    const play = this.playing();
    const paused = this.holds.size > 0;
    this.el.classList.toggle("is-playing", play);
    this.el.classList.toggle("is-paused", play && paused);
    if (!play || paused) return;
    if (restart) this.restartFill();
    this.timer = window.setTimeout(() => this.go(this.index + 1), INTERVAL);
  }

  restartFill() {
    const fill = this.dots[this.index]?.querySelector<HTMLElement>(".hv-dot__fill");
    if (!fill) return;
    fill.style.animation = "none";
    void fill.offsetWidth;
    fill.style.animation = "";
  }

  go(n: number, _user = false) {
    const total = this.slides.length;
    const next = ((n % total) + total) % total;
    if (next !== this.index) {
      const prev = this.slides[this.index];
      const cur = this.slides[next];
      prev.classList.remove("is-active");
      prev.setAttribute("aria-hidden", "true");
      prev.inert = true;
      cur.classList.add("is-active");
      cur.removeAttribute("aria-hidden");
      cur.inert = false;
      this.dots[this.index]?.classList.remove("is-active");
      this.dots[this.index]?.removeAttribute("aria-current");
      this.dots[next]?.classList.add("is-active");
      this.dots[next]?.setAttribute("aria-current", "true");
      this.index = next;
    }
    this.restartFill();
    this.schedule();
  }

  reset() {
    this.go(0);
  }
}

const sliders = [...document.querySelectorAll<HTMLElement>("[data-hv-slider]")].map((el) => new Slider(el));
const refreshSliders = () => sliders.forEach((s) => s.schedule(true));
document.addEventListener("visibilitychange", refreshSliders);
reduced.addEventListener?.("change", refreshSliders);
refreshSliders();

/* ── Field / legal switch ─────────────────────────────── */
const switchBtns = [...document.querySelectorAll<HTMLButtonElement>("[data-world-btn]")];
const announce = document.querySelector<HTMLElement>("[data-hv-announce]");

function syncSwitch(w: World) {
  switchBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.worldBtn === w)));
  // Stage 2.2: hidden world blocks carry aria-hidden + inert so assistive tech & keyboard skip them.
  document.querySelectorAll<HTMLElement>("[data-world-only]").forEach((el) => {
    const hidden = el.dataset.worldOnly !== w;
    if (hidden) {
      el.setAttribute("aria-hidden", "true");
      el.inert = true;
    } else {
      el.removeAttribute("aria-hidden");
      el.inert = false;
    }
  });
}

function setWorld(w: World) {
  if (w === currentWorld()) return;
  // Keep the reader where they are: the swapped blocks have about the same height, and the browser's
  // scroll anchoring would otherwise jump when its anchor element is hidden.
  const y = window.scrollY;
  root.setAttribute("data-world", w);
  window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  try { localStorage.setItem(STORAGE_KEY, w); } catch { /* private mode: the choice lasts for this page only */ }
  syncSwitch(w);
  sliders.forEach((s) => (s.visible() ? s.reset() : s.schedule()));
  // Blocks of the new world that were hidden may already be on screen: show them without waiting.
  document.querySelectorAll<HTMLElement>(`[data-world-only="${w}"] .hv-reveal, [data-world-only="${w}"].hv-reveal`).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-in");
  });
  if (announce) announce.textContent = w === "legal" ? "מוצג עכשיו: ליגל" : "מוצג עכשיו: שטח";
}

syncSwitch(currentWorld());
switchBtns.forEach((b) => b.addEventListener("click", () => setWorld(b.dataset.worldBtn === "legal" ? "legal" : "field")));
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) setWorld(e.newValue === "legal" ? "legal" : "field");
});

/* ── Menu ─────────────────────────────────────────────── */
const header = document.querySelector<HTMLElement>("[data-hv-header]");
const menuBtn = document.querySelector<HTMLButtonElement>("[data-hv-menu-btn]");
const menu = document.querySelector<HTMLElement>("[data-hv-menu]");

function setMenu(open: boolean) {
  if (!menuBtn || !menu) return;
  menuBtn.setAttribute("aria-expanded", String(open));
  menu.classList.toggle("is-open", open);
  menu.inert = !open;
}
menuBtn?.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (e) => {
  if (menuBtn?.getAttribute("aria-expanded") === "true" && header && !header.contains(e.target as Node)) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuBtn?.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuBtn.focus();
  }
});
menu?.addEventListener("click", (e) => {
  // The "לשירותי ליגל / לשירותי שטח" link swaps the world in place, so the menu stays open (BaseLayout handles it).
  const a = (e.target as HTMLElement).closest("a");
  if (a && !a.hasAttribute("data-world-switch")) setMenu(false);
});

/* ── Scroll reveal, once per element ──────────────────── */
(window as unknown as { __hvReady?: boolean }).__hvReady = true;
const revealEls = [...document.querySelectorAll<HTMLElement>(".hv-reveal")];
if (!root.classList.contains("hv-js") || !("IntersectionObserver" in window)) {
  revealEls.forEach((el) => el.classList.add("is-in"));
} else {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.isIntersecting) {
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      }
    }
  }, { rootMargin: "100000px 0px -4% 0px", threshold: 0 });
  revealEls.forEach((el) => io.observe(el));
}

/* ── Random stories per visit (static HTML stays fixed for SEO/no-JS) ── */
(function randomizeHomeStories() {
  const poolEl = document.getElementById("hv-story-pool");
  if (!poolEl?.textContent) return;
  type PoolStory = {
    href: string; title: string; cover960: string; cover320: string;
    alt: string; excerpt: string; date: string; iso: string; minutes: number;
  };
  let pool: Record<World, PoolStory[]>;
  try { pool = JSON.parse(poolEl.textContent); } catch { return; }

  const shuffle = <T,>(arr: T[]): T[] => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  for (const w of ["field", "legal"] as World[]) {
    const items = pool[w];
    if (!Array.isArray(items) || items.length <= 5) continue;
    const section = document.querySelector<HTMLElement>(`section[aria-labelledby="hv-stories-${w}"]`);
    if (!section) continue;
    const picked = shuffle(items).slice(0, 5);
    const [lead, ...rest] = picked;

    const leadCard = section.querySelector<HTMLAnchorElement>(".hv-story-lead");
    if (leadCard && lead) {
      leadCard.href = lead.href;
      const img = leadCard.querySelector<HTMLImageElement>("img");
      if (img) { img.src = lead.cover960; img.alt = lead.alt; img.loading = "lazy"; }
      const titleEl = leadCard.querySelector<HTMLElement>(".hv-story-lead__title");
      if (titleEl) titleEl.textContent = lead.title;
      const exEl = leadCard.querySelector<HTMLElement>(".hv-story-lead__excerpt");
      if (exEl) exEl.textContent = lead.excerpt;
      const metaEl = leadCard.querySelector<HTMLElement>(".hv-meta");
      if (metaEl) metaEl.innerHTML = `<time datetime="${lead.iso}">${lead.date}</time>, ${lead.minutes} דק׳ קריאה`;
    }

    const listCards = [...section.querySelectorAll<HTMLAnchorElement>(".hv-story-list .hv-story")];
    listCards.forEach((card, i) => {
      const s = rest[i];
      if (!s) return;
      card.href = s.href;
      const img = card.querySelector<HTMLImageElement>("img");
      if (img) { img.src = s.cover320; img.alt = s.alt; img.loading = "lazy"; }
      const titleEl = card.querySelector<HTMLElement>(".hv-story__title");
      if (titleEl) titleEl.textContent = s.title;
      const timeEl = card.querySelector<HTMLElement>("time");
      if (timeEl) { timeEl.setAttribute("datetime", s.iso); timeEl.textContent = s.date; }
    });
  }
})();
