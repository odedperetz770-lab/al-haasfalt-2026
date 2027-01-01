/**
 * One place for "this field is missing" (Oded, 28.12.2026): the message sits right under the field itself, in Hebrew,
 * with a red border, and the page scrolls to it. It goes away as soon as the field is changed.
 */
const NODE = "fv-error";

/** The visible box of a field: for a searchable list it is the search input, not the hidden value. */
const shown = (el: HTMLElement): HTMLElement =>
  el.getClientRects().length ? el : (el.closest<HTMLElement>("[data-searchable-choice]")?.querySelector<HTMLElement>("input[type='search'], input:not([type='hidden'])") ?? el);

export function clearFieldError(field: HTMLElement): void {
  field.classList.remove("fv-invalid");
  field.removeAttribute("aria-invalid");
  const id = field.getAttribute("data-inline-error");
  if (id) document.getElementById(id)?.remove();
  field.removeAttribute("data-inline-error");
}

export function showFieldError(target: HTMLElement, message: string, focus = true): void {
  // Small claim: a field folded into the "already filled" box has to be opened before it can show an error.
  if (target.closest("div[hidden]")) document.getElementById("sc-carried-edit")?.click();
  const field = shown(target);
  clearFieldError(field);
  const p = document.createElement("p");
  p.id = `err-${field.id || Math.random().toString(36).slice(2)}`;
  p.className = NODE;
  p.setAttribute("role", "alert");
  p.textContent = message;
  // Inside a list box the message goes under the whole box, not between the input and its options.
  const box = field.closest<HTMLElement>("[data-searchable-choice]") ?? (field.matches("input[type='checkbox'], input[type='radio']") ? (field.closest("label") ?? field) : field);
  box.insertAdjacentElement("afterend", p);
  field.classList.add("fv-invalid");
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("data-inline-error", p.id);
  const off = () => { clearFieldError(field); field.removeEventListener("input", off); field.removeEventListener("change", off); };
  field.addEventListener("input", off);
  field.addEventListener("change", off);
  if (!focus) return;
  field.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  field.focus({ preventScroll: true });
}

/** The words of the field's own label, without the star. */
export function labelOf(el: HTMLElement): string {
  const label = (el.id && document.querySelector<HTMLElement>(`label[for="${CSS.escape(el.id)}"]`)) || el.closest("label");
  const copy = label?.cloneNode(true) as HTMLElement | undefined;
  copy?.querySelectorAll("button, [hidden], .hidden, [aria-hidden='true'], input, textarea, select").forEach((x) => x.remove());
  return (copy?.textContent ?? "").replace(/\s+/g, " ").replace(/\*/g, "").trim().slice(0, 60);
}
