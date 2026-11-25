// Shared helpers for the "extras" attached to a generated document: an attachments
// appendix (file + the user's own note), an optional cover letter, and the
// email / WhatsApp hand-off. Pure functions: the browser UI lives in
// components/DocumentExtras.astro.

export interface ExtraAttachment {
  name: string;
  note: string;
}

export interface DocExtras {
  attachments: ExtraAttachment[];
  /** Empty string = the user did not ask for a cover letter. */
  coverLetter: string;
}

const HEB_LETTERS = ["א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ", "ק", "ר", "ש", "ת"];

/** "נספח א׳", "נספח ב׳" ... falls back to digits after 22 attachments. */
export function appendixLabel(index: number): string {
  return index < HEB_LETTERS.length ? `נספח ${HEB_LETTERS[index]}׳` : `נספח ${index + 1}`;
}

export function appendixLines(attachments: ExtraAttachment[]): string[] {
  return attachments.map((a, i) => {
    const note = a.note.trim();
    return `${appendixLabel(i)}: ${a.name}${note ? ` - הערות: ${note}` : ""}`;
  });
}

/** Plain text block appended to the document body (copy / Word / email / WhatsApp). */
export function extrasToText(extras: DocExtras): string {
  const parts: string[] = [];
  if (extras.coverLetter.trim()) parts.push(`מכתב מקדים:\n${extras.coverLetter.trim()}`);
  if (extras.attachments.length) parts.push(["נספחים:", ...appendixLines(extras.attachments)].join("\n"));
  return parts.join("\n\n");
}

export function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** wa.me with no phone number opens WhatsApp's own contact picker. */
export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
