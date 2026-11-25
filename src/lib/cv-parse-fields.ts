/**
 * Rule-based extraction of name / email / phone from CV text (no AI, no upload).
 * Returns a field only when it is clear; otherwise the field is left undefined.
 */
import { findIlPhones } from "./il-phone.ts";

export interface CvContactFields {
  name?: string;
  email?: string;
  phone?: string;
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const HEADING_RE = /^(קורות\s*חיים|קו"ח|קוח|curriculum\s*vitae|resume|résumé|cv)$/i;
const NAME_RE = /^[֐-׿A-Za-z][֐-׿A-Za-z'"׳״.\-]*$/;

function parsePhone(text: string): string | undefined {
  // One rule for the whole site (il-phone.ts): brackets, dots, en-dashes, +972 and PDF direction marks.
  return findIlPhones(text)[0]?.phone;
}

function parseName(text: string): string | undefined {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/ /g, " ").trim();
    if (!line) continue;
    // Only the first non-empty line may be the name.
    if (/[\d@]/.test(line) || HEADING_RE.test(line)) return undefined;
    const words = line.split(/\s+/);
    if (words.length < 2 || words.length > 4) return undefined;
    if (!words.every((w) => NAME_RE.test(w))) return undefined;
    return words.join(" ");
  }
  return undefined;
}

export function parseCvContactFields(text: string): CvContactFields {
  const t = text ?? "";
  const out: CvContactFields = {};
  const name = parseName(t);
  if (name) out.name = name;
  const email = t.match(EMAIL_RE)?.[0];
  if (email) out.email = email;
  const phone = parsePhone(t);
  if (phone) out.phone = phone;
  return out;
}
