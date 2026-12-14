/**
 * Israeli phone numbers in free text (CVs, letters, uploads), one rule for the whole site.
 *
 * Text from PDFs and Word files writes numbers in many ways: 052-1234567, 052 123 4567,
 * (052) 1234567, 052.123.4567, +972-52-1234567, +972 (0)52..., with en-dashes, and with
 * invisible direction marks that Hebrew documents put between the digits. The old patterns
 * (one per file) caught only the first two, so a CV with "(052) 1234567" showed "no phone".
 */

/** Direction marks and similar invisible characters that PDFs insert into Hebrew text. */
const INVISIBLE = /[​-‏‪-‮⁦-⁩﻿­]/g;
/** Every dash-like character, folded to "-". */
const DASHES = /[‐-―−﹘﹣－]/g;

export function normalizePhoneText(text: string): string {
  return (text ?? "").replace(INVISIBLE, "").replace(DASHES, "-").replace(/ /g, " ");
}

/** A run that may be a phone number: digits with spaces, dashes, dots, slashes or brackets between them. */
const CANDIDATE = /(?:\+\s*)?\(?\d[\d\s().\/-]{7,22}\d/g;

/** Digits of a candidate as a local Israeli number (0XXXXXXXX[X]), or null. */
export function toIlPhone(candidate: string): string | null {
  const direct = digitsToIlPhone(candidate);
  if (direct) return direct;
  // Hebrew PDFs often return the parts of a number in visual (reversed) order:
  // "(052) 123-4567" is read as "123-4567 (052)". Try the parts the other way round.
  const parts = candidate.trim().split(/\s+/);
  return parts.length > 1 ? digitsToIlPhone(parts.reverse().join(" ")) : null;
}

function digitsToIlPhone(candidate: string): string | null {
  let d = candidate.replace(/\D/g, "");
  if (d.length > 15) return null;
  // Only a number written with a leading 0 or the 972 country code counts: "2019-2024" is a year range.
  let international = false;
  if (d.startsWith("00972")) { d = d.slice(5); international = true; }
  else if (d.startsWith("972")) { d = d.slice(3); international = true; }
  if (international && !d.startsWith("0")) d = `0${d}`;
  // "+972 (0)52 ..." leaves a doubled zero.
  if (international && d.startsWith("00")) d = d.slice(1);
  if (/^(\d)\1{6}$/.test(d.slice(-7))) return null; // repeated dummy subscriber digits (e.g. 050-0000000)
  if (/^0(5\d|7\d)\d{7}$/.test(d)) return d; // mobile and 07x: 10 digits
  if (/^0[23489]\d{7}$/.test(d)) return d; // landline: 9 digits
  return null;
}

/** 052-1234567 / 03-1234567 for display. */
export function formatIlPhone(local: string): string {
  const prefix = /^0[57]/.test(local) ? 3 : 2;
  return `${local.slice(0, prefix)}-${local.slice(prefix)}`;
}

export interface FoundPhone {
  /** The text as it appeared (after removing invisible marks). */
  raw: string;
  /** Display form, e.g. 052-1234567. */
  phone: string;
  index: number;
}

/** All Israeli phone numbers in the text, in order, without duplicates. */
export function findIlPhones(text: string): FoundPhone[] {
  const clean = normalizePhoneText(text);
  const out: FoundPhone[] = [];
  const seen = new Set<string>();
  for (const m of clean.matchAll(CANDIDATE)) {
    const push = (part: string) => {
      const local = toIlPhone(part);
      if (!local || seen.has(local)) return false;
      seen.add(local);
      out.push({ raw: part.trim(), phone: formatIlPhone(local), index: (m.index ?? 0) + Math.max(m[0].indexOf(part), 0) });
      return true;
    };
    // A run can hold two numbers ("052-1234567 / 03-7654321"): the whole run first, else each part.
    if (push(m[0])) continue;
    for (const part of m[0].split(/\s*[\/|,;]\s*|\s{2,}/)) push(part);
  }
  return out;
}

export function hasIlPhone(text: string): boolean {
  return findIlPhones(text).length > 0;
}

/** Replaces every Israeli phone number (any of the forms above) with the given text. */
export function maskIlPhones(text: string, replacement: string): string {
  const clean = normalizePhoneText(text);
  return clean.replace(CANDIDATE, (run) => {
    if (toIlPhone(run)) return replacement;
    // Mask each phone inside a run of several.
    return run.replace(/(?:\+\s*)?\(?\d[\d\s().-]{7,16}\d/g, (part) => (toIlPhone(part) ? replacement : part));
  });
}
