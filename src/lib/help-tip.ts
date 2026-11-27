/**
 * Shared markup + placement math for the "?" help tip (see components/HelpTip.astro and
 * lib/help-tip-runtime.ts). Pure: no DOM access, so it can be used from Astro frontmatter, from
 * client-side template strings (forms built in JS) and from unit tests.
 */
import { FIELD_HELP, type FieldHelpKey, type HelpLang } from "../data/field-help";

export const HELP_TIP_LABEL_PREFIX: Record<HelpLang, string> = {
  he: "הסבר על השדה: ",
  ar: "شرح الحقل: ",
  en: "Help for field: ",
};

export const HELP_TIP_DIR: Record<HelpLang, "rtl" | "ltr"> = { he: "rtl", ar: "rtl", en: "ltr" };

/** Margin kept between the bubble and the viewport edge. */
export const HELP_TIP_MARGIN = 8;

export function escHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

let counter = 0;
export function nextHelpTipId(): string {
  counter += 1;
  // Browser-generated ids use another prefix so they can never collide with ids rendered at build time.
  return `${typeof document === "undefined" ? "ht" : "htb"}-${counter}`;
}

export interface HelpTipMarkupInput {
  /** Visible label of the field (used for the button's aria-label). */
  label: string;
  /** Bubble text. */
  text: string;
  lang: HelpLang;
  /** Unique id of the bubble; generated when omitted. */
  id?: string;
}

/** Same markup the HelpTip component renders. Use it inside JS-built forms. */
export function helpTipHtml(input: HelpTipMarkupInput): string {
  const id = input.id || nextHelpTipId();
  const label = HELP_TIP_LABEL_PREFIX[input.lang] + input.label.replace(/\s*\*\s*$/, "").trim();
  return (
    `<span class="ht-wrap" data-ht>` +
    `<button type="button" class="ht-btn" aria-label="${escHtml(label)}" aria-expanded="false" aria-controls="${id}" aria-describedby="${id}">` +
    `<span class="ht-dot" aria-hidden="true">?</span></button>` +
    `<span class="ht-bubble" id="${id}" hidden dir="${HELP_TIP_DIR[input.lang]}" lang="${input.lang}">` +
    `<span class="ht-arrow" aria-hidden="true"></span><strong class="ht-text">${escHtml(input.text)}</strong></span>` +
    `</span>`
  );
}

export function helpTipHtmlForKey(key: FieldHelpKey, label: string, lang: HelpLang): string {
  return helpTipHtml({ label, lang, text: FIELD_HELP[key][lang] });
}

export interface BubblePlacementInput {
  /** Centre x and the top/bottom y of the visible "?" circle, in viewport px. */
  centerX: number;
  dotTop: number;
  dotBottom: number;
  /** Measured bubble size. */
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
}

export interface BubblePlacement {
  left: number;
  top: number;
  /** Arrow centre, measured from the bubble's left edge. */
  arrowX: number;
  side: "below" | "above";
}

const GAP = 10;
const ARROW_EDGE = 14;

/**
 * Keeps the bubble fully inside the viewport (8px margin on both sides, RTL or LTR) and moves
 * the arrow so it still points at the "?". Opens below the button, flips above when there is no room.
 */
export function placeBubble(p: BubblePlacementInput): BubblePlacement {
  const M = HELP_TIP_MARGIN;
  const maxLeft = Math.max(M, p.viewportWidth - p.width - M);
  const left = Math.min(Math.max(p.centerX - p.width / 2, M), maxLeft);
  let top = p.dotBottom + GAP;
  let side: "below" | "above" = "below";
  if (top + p.height > p.viewportHeight - M && p.dotTop - GAP - p.height >= M) {
    top = p.dotTop - GAP - p.height;
    side = "above";
  }
  const arrowX = Math.min(Math.max(p.centerX - left, ARROW_EDGE), Math.max(ARROW_EDGE, p.width - ARROW_EDGE));
  return { left, top, arrowX, side };
}
