/**
 * Free-draft guard and milestones bar of the agreement / letter forms (X3 stage 4).
 * Pure helpers and COPY constants; the markup lives in DocDraftGuard.astro / DocMilestones.astro.
 */

export const DRAFT_GUARD_NOTE = "שאר הטיוטה ייפתח אחרי התשלום והבדיקה";

export const MILESTONE_LABELS = ["פרטי המסמך", "פרטי משלוח", "אישור ותשלום"] as const;

export type MilestoneStatus = "done" | "current" | "pending";

/** done / current / pending per step; the current step is the first one not done. */
export function milestoneStatuses(done: readonly boolean[]): MilestoneStatus[] {
  const first = done.findIndex((d) => !d);
  return done.map((d, i) => (d ? "done" : i === first ? "current" : "pending"));
}

/** Browser only: paints #doc-milestones from the three "done" flags. */
export function paintMilestones(done: readonly boolean[]): void {
  const steps = document.querySelectorAll<HTMLElement>("#doc-milestones .dm-step");
  const statuses = milestoneStatuses(done);
  steps.forEach((li, i) => {
    li.dataset.status = statuses[i] ?? "pending";
    if (statuses[i] === "current") li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
    const dot = li.querySelector(".dm-dot");
    if (dot) dot.textContent = statuses[i] === "done" ? "✓" : String(i + 1);
  });
}
