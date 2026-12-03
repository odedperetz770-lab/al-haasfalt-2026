/**
 * Scroll reveal for [data-reveal] and [data-reveal-group] children.
 * Content is hidden only when <html> carries .js-reveal (set by the head script,
 * never under reduced motion), so no-JS visitors always see everything.
 */
export function initReveal(): void {
  (window as unknown as { __revealReady?: boolean }).__revealReady = true;
  const root = document.documentElement;
  root.classList.remove("js-reveal");

  document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
    el.classList.add("is-revealed");
  });
  document.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
    Array.from(group.children).forEach((child) => {
      const el = child as HTMLElement;
      el.dataset.revealItem = "1";
      el.classList.add("is-revealed");
    });
  });
}
