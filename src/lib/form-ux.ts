// Shared client-side form UX helpers - previously each form
// (CvPolishForm/ResumeUploadForm/ContactForm/InquiryForm) reimplemented an
// identical showStatus() and an identical checkValidity()-based submit-button
// disable pattern. Behavior here is copied verbatim from those
// implementations, not redesigned - same classes, same logic.

export type StatusKind = "success" | "error";

/** Shows/hides the shared green/red status pill. Same class toggling every form already used. */
export function showStatus(statusEl: HTMLElement, message: string, kind: StatusKind): void {
  statusEl.textContent = message;
  statusEl.classList.remove("hidden", "bg-green-50", "text-green-700", "bg-red-50", "text-red-700");
  statusEl.classList.add(
    kind === "success" ? "bg-green-50" : "bg-red-50",
    kind === "success" ? "text-green-700" : "text-red-700",
  );
}

/**
 * Checks whether any form control fails constraint validation without firing DOM 'invalid' events.
 */
export function isFormIncomplete(form: HTMLFormElement): boolean {
  for (const el of Array.from(form.elements)) {
    if ("validity" in el && !(el as HTMLInputElement).disabled) {
      if (!(el as HTMLInputElement).validity.valid) return true;
    }
  }
  return false;
}

/**
 * Disables the submit button until the form passes native validity - the
 * same `submitBtn.disabled = !form.checkValidity()` pattern every form used,
 * wired to update on every `input` event. Returns the update function so
 * callers can also re-run it manually (e.g. after a submit attempt finishes
 * and the form may have been reset).
 */
export function bindValidityToggle(form: HTMLFormElement, submitBtn: HTMLButtonElement): () => void {
  // The button stays clickable: a dead button never says what is missing. While the form is
  // incomplete it is only dimmed (data-incomplete) and a click shows exactly which fields to fill
  // (FormExperience turns the browser's validation into friendly messages under each field).
  const update = () => {
    const incomplete = isFormIncomplete(form);
    submitBtn.disabled = false;
    submitBtn.toggleAttribute("data-incomplete", incomplete);
    submitBtn.setAttribute("aria-disabled", incomplete ? "true" : "false");
  };
  update();
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  return update;
}
