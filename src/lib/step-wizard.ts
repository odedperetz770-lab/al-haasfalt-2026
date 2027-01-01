// Shared multi-step form wizard - CvPolishForm and ResumeUploadForm each
// reimplemented an identical panel/indicator state machine (same classes,
// same focus-management, same next/back wiring). Extracted verbatim from
// both - the only caller-specific piece was a file-upload check baked into
// the step-2 "next" handler, which is now the onBeforeAdvance callback so
// this module never needs to know about files, CVs, or resumes.
//
// Contract (unchanged from before extraction): panels are marked
// `data-step-panel="N"` and toggle `hidden`/`flex`; indicators are marked
// `data-step-indicator="N"` and get the same active/inactive class swap;
// "next"/"back" buttons are marked `data-step-next="N"` / `data-step-back="N"`.

export interface StepWizardOptions {
  /** Called before advancing past `step`. Return false to block the advance (e.g. a failed check). Runs after the built-in required-field validation for that panel already passed. */
  onBeforeAdvance?: (step: number) => boolean;
  /** Runs before the built-in field check of that panel. Return false to block (show your own message next to the field). */
  onBeforeCheck?: (step: number) => boolean;
  /** Called whenever the active step changes (forward, backward, or via browser popstate). */
  onStepChange?: (step: number) => void;
  /** Optional hash prefix for this wizard (defaults to "step" or "${form.id}-step"). */
  stepPrefix?: string;
}

export interface StepWizardHandle {
  showStep: (step: number, moveFocus?: boolean, skipPush?: boolean) => void;
}

/** Minimal shape covering HTMLInputElement/HTMLSelectElement/HTMLTextAreaElement's overlap that this module actually uses. */
type ValidatableField = HTMLElement & {
  type?: string;
  willValidate: boolean;
  validity: ValidityState;
  checkValidity(): boolean;
  reportValidity(): boolean;
};

export function setupStepWizard(form: HTMLFormElement, opts: StepWizardOptions = {}): StepWizardHandle {
  const panels = Array.from(form.querySelectorAll<HTMLElement>("[data-step-panel]"));
  const indicators = Array.from(form.querySelectorAll<HTMLElement>("[data-step-indicator]"));
  const prefix = opts.stepPrefix || (form.id ? `${form.id}-step` : "step");

  let currentStep = 1;

  // moveFocus=false on the initial render: focusing the step-1 heading on
  // page load scrolled phones straight past the hero and price to the form.
  const showStep = (step: number, moveFocus = true, skipPush = false) => {
    if (step < 1 || step > panels.length) return;
    const prev = currentStep;
    currentStep = step;

    panels.forEach((panel) => {
      const isTarget = panel.dataset.stepPanel === String(step);
      panel.classList.toggle("hidden", !isTarget);
      panel.classList.toggle("flex", isTarget);
    });
    indicators.forEach((ind) => {
      const n = Number(ind.dataset.stepIndicator);
      ind.classList.toggle("bg-primary-dark", n <= step);
      ind.classList.toggle("text-accent-gold", n <= step);
      ind.classList.toggle("bg-primary-dark/10", n > step);
      ind.classList.toggle("text-text-dark/40", n > step);
      ind.setAttribute("aria-current", n === step ? "step" : "false");
    });
    const heading = form.querySelector<HTMLElement>(`[data-step-panel="${step}"] [data-step-heading]`);
    if (moveFocus) heading?.focus();
    if (step > 1 && moveFocus) {
      try {
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch {
        // Fallback for older browsers
      }
    }

    // Inside a service page shell, the sticky bar shows this wizard's step ("שלב X מתוך Y"): one counter per page
    // (final round 13.12.2026, item 1). Same contract the small claim wizard and FormWizard use.
    if (form.closest("[data-svc-flow], .svc-flow")) {
      (window as unknown as { __svcExternalProgress?: { cur: number; total: number } }).__svcExternalProgress = { cur: step, total: panels.length };
      window.dispatchEvent(new Event("svc:progress"));
    }

    if (opts.onStepChange) {
      opts.onStepChange(step);
    }

    if (!skipPush && (step !== prev || window.location.hash !== `#${prefix}-${step}`)) {
      try {
        const newHash = `#${prefix}-${step}`;
        history.pushState({ stepWizard: step, formId: form.id }, "", window.location.pathname + window.location.search + newHash);
      } catch (_) {}
    }
  };

  const validateRequiredInPanel = (step: number): boolean => {
    const panel = form.querySelector<HTMLElement>(`[data-step-panel="${step}"]`);
    if (!panel) return true;
    // Queried as HTMLElement + narrowed via a local type, not a
    // HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement union directly
    // on querySelectorAll<>() - that union doesn't satisfy querySelectorAll's
    // `Element` constraint under this project's global @cloudflare/workers-
    // types (tsconfig.json's root `types` array applies it to every .ts file,
    // unlike Astro's client <script> blocks, which is why this compiled fine
    // inline before extraction). Runtime behavior is unchanged either way.
    const bad = (Array.from(panel.querySelectorAll<HTMLElement>("input, select, textarea")) as ValidatableField[]).filter(
      (field) => field.type !== "file" && field.willValidate && !field.validity.valid && field.getClientRects().length > 0,
    );
    if (bad.length) {
      // FormExperience writes its message under each field only after a submit. "Continue" is a submit of this step:
      // without the flag the page jumped to the empty field and said nothing (28.12.2026).
      form.dataset.fxSubmitted = "1";
      bad.forEach((field) => field.checkValidity());
      const first = bad[0];
      if (!first.getAttribute("aria-invalid")) {
        delete form.dataset.fxSubmitted;
        first.reportValidity();
      }
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus({ preventScroll: true });
      return false;
    }
    return true;
  };

  form.querySelectorAll<HTMLButtonElement>("[data-step-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = Number(btn.dataset.stepNext);
      if (opts.onBeforeCheck && !opts.onBeforeCheck(step)) return;
      if (!validateRequiredInPanel(step)) return;
      if (opts.onBeforeAdvance && !opts.onBeforeAdvance(step)) return;
      showStep(step + 1);
    });
  });

  form.querySelectorAll<HTMLButtonElement>("[data-step-back]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = Number(btn.dataset.stepBack);
      showStep(step - 1);
    });
  });

  // Read initial step from URL hash if matching
  let initStep = 1;
  const hashPattern = new RegExp(`^#(?:${prefix}|step)-(\\d+)$`, "i");
  const match = window.location.hash.match(hashPattern);
  if (match) {
    const parsed = parseInt(match[1], 10);
    if (parsed >= 1 && parsed <= panels.length) initStep = parsed;
  }
  try {
    if (!history.state || history.state.stepWizard === undefined) {
      history.replaceState({ stepWizard: initStep, formId: form.id }, "", window.location.href);
    }
  } catch (_) {}

  showStep(initStep, false, true);

  window.addEventListener("popstate", (e) => {
    let target = -1;
    if (e.state && typeof e.state.stepWizard === "number") {
      target = e.state.stepWizard;
    } else {
      const m = window.location.hash.match(hashPattern);
      if (m) {
        target = parseInt(m[1], 10);
      } else if (!window.location.hash || window.location.hash === "#" || window.location.hash === "") {
        target = 1;
      }
    }
    if (target >= 1 && target <= panels.length && target !== currentStep) {
      showStep(target, false, true);
    }
  });

  return { showStep };
}
