/**
 * Scroll reveal for [data-reveal] and [data-reveal-group] children.
 * Content is hidden only when <html> carries .js-reveal (set by the head script,
 * never under reduced motion), so no-JS visitors always see everything.
 */
export function initReveal(): void {
  (window as unknown as { __revealReady?: boolean }).__revealReady = true;
  const root = document.documentElement;
  const reduced =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    root.classList.contains("ah-stop-motion");

  const targets = new Set<HTMLElement>();
  document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => targets.add(el));
  document.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      const el = child as HTMLElement;
      el.dataset.revealItem = "1";
      el.style.setProperty("--reveal-delay", `${i * 70}ms`);
      targets.add(el);
    });
  });

  if (reduced || !("IntersectionObserver" in window)) {
    root.classList.remove("js-reveal");
    targets.forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).classList.add("is-revealed");
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.12 },
  );
  targets.forEach((el) => {
    if (!el.classList.contains("is-revealed")) observer.observe(el);
  });
}
