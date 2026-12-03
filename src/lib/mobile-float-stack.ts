// Phones: keeps the floating layers (bottom bar, cookie banner, accessibility
// button, back-to-top) stacked instead of piled on top of each other.
//
// Publishes two CSS custom properties on <html>:
//   --mobile-bar-h        height of the mobile bottom bar (0 when hidden, e.g. desktop)
//   --mobile-float-bottom the taller of the bar and the cookie banner, plus any visible
//                         [data-float-stack-item] bar stacked above it (opt-in, e.g. the CV ATS bar)
// The cookie banner covers the bar while it is showing (bottom: 0, at least
// --mobile-bar-h tall) and the small floating buttons sit above whichever is
// taller (bottom: --mobile-float-bottom + gap).

export interface FloatStackInput {
  barHeight: number;
  bannerHeight: number;
  /** Total height of visible [data-float-stack-item] bars that sit above the bottom bar (default 0). */
  extraHeight?: number;
}

export interface FloatStack {
  bar: number;
  floatBottom: number;
}

const px = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);

export function computeFloatStack({ barHeight, bannerHeight, extraHeight }: FloatStackInput): FloatStack {
  const bar = px(barHeight);
  return { bar, floatBottom: Math.max(bar, px(bannerHeight)) + px(extraHeight ?? 0) };
}

function isEditableField(el: EventTarget | null): boolean {
  if (!el || !(el instanceof Element)) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === "textarea") return true;
  if (tag === "input") {
    const type = (el as HTMLInputElement).type?.toLowerCase();
    return !["button", "submit", "reset", "checkbox", "radio", "file", "image", "range", "color", "hidden"].includes(type);
  }
  return el.getAttribute("contenteditable") === "true";
}

let observers: Array<{ disconnect(): void }> = [];
let activeCleanups: Array<() => void> = [];

export function installMobileFloatStack(doc: Document = document): void {
  if (typeof document === "undefined" && !doc) return;

  // Safe to call again after a client-side navigation: old observers are dropped.
  observers.forEach((o) => o.disconnect());
  observers = [];
  activeCleanups.forEach((c) => c());
  activeCleanups = [];

  const root = doc.documentElement;
  const sync = () => {
    // offsetHeight is 0 for display:none (md:hidden bar on desktop, banner after a choice).
    const bar = doc.getElementById("mobile-bottom-bar");
    const banner = doc.getElementById("cookie-consent-banner");
    const { bar: barPx, floatBottom } = computeFloatStack({
      barHeight: bar?.offsetHeight ?? 0,
      bannerHeight: banner?.offsetHeight ?? 0,
      // Opt-in extra bars stacked above the bottom bar; offsetHeight is 0 while hidden / on desktop.
      extraHeight: Array.from(doc.querySelectorAll<HTMLElement>("[data-float-stack-item]")).reduce(
        (sum, el) => sum + (el.offsetHeight || 0),
        0,
      ),
    });
    root.style.setProperty("--mobile-bar-h", `${barPx}px`);
    root.style.setProperty("--mobile-float-bottom", `${floatBottom}px`);
  };
  sync();
  // ResizeObserver also fires when an element flips to display:none (crossing md, banner hidden).
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(sync);
    observers.push(ro);
    for (const id of ["mobile-bottom-bar", "cookie-consent-banner"]) {
      const el = doc.getElementById(id);
      if (el) ro.observe(el);
    }
    doc.querySelectorAll<HTMLElement>("[data-float-stack-item]").forEach((el) => ro.observe(el));
  }
  const banner = doc.getElementById("cookie-consent-banner");
  if (banner && typeof MutationObserver === "function") {
    const mo = new MutationObserver(sync);
    mo.observe(banner, { attributes: true, attributeFilter: ["class", "hidden", "style"] });
    observers.push(mo);
  }

  // Mobile virtual keyboard: hide bottom bar on focusin (input/textarea) to avoid covering inputs, restore on focusout.
  // Skip inputs inside #legal-concierge-panel (which is a z-[70] modal above the bottom bar) so opening/closing the
  // assistant never slides or traps #mobile-bottom-bar off-screen.
  let blurTimer: ReturnType<typeof setTimeout> | null = null;

  const isInsideConciergeModal = (el: EventTarget | null): boolean =>
    el instanceof Element && !!el.closest("#legal-concierge-panel");

  const onFocusIn = (e: Event) => {
    if (blurTimer) {
      clearTimeout(blurTimer);
      blurTimer = null;
    }
    if (isInsideConciergeModal(e.target)) return;
    if (isEditableField(e.target)) {
      const bar = doc.getElementById("mobile-bottom-bar");
      if (bar) {
        bar.classList.add("translate-y-full", "pointer-events-none");
        bar.setAttribute("aria-hidden", "true");
      }
    }
  };

  const onFocusOut = (e: Event) => {
    if (isInsideConciergeModal(e.target)) return;
    if (isEditableField(e.target)) {
      blurTimer = setTimeout(() => {
        const bar = doc.getElementById("mobile-bottom-bar");
        if (bar) {
          bar.classList.remove("translate-y-full", "pointer-events-none");
          bar.removeAttribute("aria-hidden");
        }
      }, 100);
    }
  };

  doc.addEventListener("focusin", onFocusIn, { passive: true });
  doc.addEventListener("focusout", onFocusOut, { passive: true });

  // Mobile scroll behavior: tuck secondary floating buttons, and on narrow screens (<= 600px)
  // hide #legal-concierge-trigger-wrap on scroll down and restore it on scroll up so it never covers clickable options.
  const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
  let lastScrollY = win ? win.scrollY : 0;
  let scrollStopTimer: ReturnType<typeof setTimeout> | null = null;

  const onScroll = () => {
    if (!win) return;
    const currentY = win.scrollY;
    if (win.innerWidth >= 768) return;

    const delta = currentY - lastScrollY;
    const floatBtns = doc.querySelectorAll<HTMLElement>(
      "[data-a11y-root], #whatsapp-floating-wrap, #a11y-floating-wrap"
    );
    const conciergeWrap =
      win.innerWidth <= 600 && doc.documentElement.classList.contains("svc-focus")
        ? doc.getElementById("legal-concierge-trigger-wrap")
        : null;

    if (delta > 8 && currentY > 100) {
      // Actively scrolling down: tuck floating buttons down
      floatBtns.forEach((btn) => {
        btn.classList.add("translate-y-24", "opacity-0", "pointer-events-none");
      });
      conciergeWrap?.classList.add("translate-y-24", "opacity-0", "pointer-events-none");
    } else if (delta < -8 || currentY <= 80) {
      // Scrolling up or near page top: restore floating buttons
      floatBtns.forEach((btn) => {
        btn.classList.remove("translate-y-24", "opacity-0", "pointer-events-none");
      });
      conciergeWrap?.classList.remove("translate-y-24", "opacity-0", "pointer-events-none");
    }

    if (scrollStopTimer) clearTimeout(scrollStopTimer);
    scrollStopTimer = setTimeout(() => {
      // Restore secondary buttons after user finishes scrolling (concierge stays hidden until scroll up)
      floatBtns.forEach((btn) => {
        btn.classList.remove("translate-y-24", "opacity-0", "pointer-events-none");
      });
    }, 1200);

    lastScrollY = currentY;
  };

  if (win) {
    win.addEventListener("scroll", onScroll, { passive: true });
  }

  activeCleanups.push(() => {
    if (blurTimer) clearTimeout(blurTimer);
    if (scrollStopTimer) clearTimeout(scrollStopTimer);
    doc.removeEventListener("focusin", onFocusIn);
    doc.removeEventListener("focusout", onFocusOut);
    if (win) {
      win.removeEventListener("scroll", onScroll);
    }
  });
}
