/**
 * Is this text keyboard noise? (Oded, 28.12.2026: a paid report was written on "\גAFD" and "\ADשג".)
 * Checked before payment, so the customer is asked to write again instead of paying for a report about nothing.
 * It only catches clear cases: a real sentence, in Hebrew or English, with names and numbers, always passes.
 */
import { isGarbled } from "./text-sense.ts";

const HE = "א-ת";
/** One token that no one writes on purpose. A Hebrew prefix before a Latin name ("בCRM", "ל-SAP") is fine. */
const isNoise = (t: string): boolean =>
  new RegExp(`[A-Za-z][${HE}]`).test(t) || // Latin letters that turn into Hebrew ones
  /\\[^\s\\]/.test(t) || // a stray backslash
  new RegExp(`[ךםןףץ][${HE}]{2,}`).test(t) || // a final letter in the middle of a word
  /(.)\1{4,}/.test(t); // one key held down

export function looksGarbled(text: string): boolean {
  if (isGarbled(text)) return true; // broken encoding, a row of the keyboard
  const tokens = text.split(/[\s,.;:!?()"/]+/).filter((t) => new RegExp(`[A-Za-z${HE}]`).test(t));
  const words = tokens.filter((t) => !isNoise(t) && new RegExp(`[A-Za-z${HE}]{2,}`).test(t));
  if (!tokens.length || words.length < 2) return true;
  return tokens.length - words.length > words.length;
}
export const GARBLED_MESSAGE = "לא הצלחנו להבין את הטקסט כאן. כתבו משפט או שניים במילים רגילות, והדוח יהיה מדויק יותר.";

/** The whole questionnaire as it is sent: blocks of "label: text", one blank line between them. Returns the bad label. */
export function garbledBlock(full: string, labels: readonly string[]): string | null {
  for (const block of full.split(/\n{2,}/)) {
    const label = labels.find((l) => block.startsWith(`${l}:`));
    if (label && looksGarbled(block.slice(label.length + 1))) return label;
  }
  return null;
}
