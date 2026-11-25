/**
 * Up to four lines of share text, built only from the customer's own fields.
 * No fixed marketing sentences, and never Oded's contact details.
 */
export interface CvShareFields {
  name?: string;
  desiredRole?: string;
  topAchievement?: string;
  email?: string;
  phone?: string;
}

const ACHIEVEMENT_MAX = 140;

function clean(s: string | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

export function buildCvShareText(f: CvShareFields): string {
  const lines: string[] = [];
  const name = clean(f.name);
  const role = clean(f.desiredRole);
  if (name) lines.push(name);
  if (role) lines.push(role);

  const firstLine =
    (f.topAchievement ?? "")
      .split(/\r?\n/)
      .map((l) => clean(l.replace(/^[\s•·\-–*]+/, "")))
      .find(Boolean) ?? "";
  if (firstLine) {
    lines.push(firstLine.length > ACHIEVEMENT_MAX ? `${firstLine.slice(0, ACHIEVEMENT_MAX - 1).trimEnd()}…` : firstLine);
  }

  const contact = [clean(f.email), clean(f.phone)].filter(Boolean).join(" | ");
  if (contact) lines.push(contact);
  return lines.slice(0, 4).join("\n");
}
